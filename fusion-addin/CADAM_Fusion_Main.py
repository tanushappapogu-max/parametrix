"""
CADAM Fusion 360 Add-in
Loads CADAM React UI and bridges it with Fusion 360 API.

Handles incoming messages:
  render_openscad   – translate OpenSCAD and render in Fusion
  update_parameter  – update a Fusion user parameter
  export_model      – export STL / STEP / F3D / IGES
  apply_material    – apply a Fusion appearance to bodies
  tool_call         – execute a direct CAD tool via fusion_tool_executor
  get_design_state  – return model state back to CADAM

Sends outgoing messages:
  render_complete          – success / error after render
  design_state_{requestId} – model dimensions, parameters, body count
  parameter_updated        – confirmation after parameter change
"""

import adsk.core
import adsk.fusion
import traceback
import json
import os
import re
import math

# ── Global state ──────────────────────────────────────────────────────────────
_app: adsk.core.Application = None
_ui: adsk.core.UserInterface = None
_handlers = []          # Keep references alive; Fusion GC will break events otherwise
_palette: adsk.core.Palette = None

# ── Configuration ─────────────────────────────────────────────────────────────
ADDIN_NAME   = 'CADAM'
ADDIN_ID     = 'com.cadam.fusion360'
PALETTE_ID   = 'CADAMPalette'
CADAM_URL    = 'http://localhost:3000?fusion=true'
PANEL_ID     = 'CADAMPanel'
TOOLBAR_TAB  = 'ToolsTab'

# ── Entry points ──────────────────────────────────────────────────────────────

def run(context):
    """Called by Fusion when the add-in is started."""
    global _app, _ui
    try:
        _app = adsk.core.Application.get()
        _ui  = _app.userInterface
        _setup_command()
    except Exception:
        if _ui:
            _ui.messageBox(f'CADAM failed to start:\n{traceback.format_exc()}')


def stop(context):
    """Called by Fusion when the add-in is stopped."""
    global _palette
    try:
        if _palette:
            _palette.deleteMe()
            _palette = None
        _cleanup_ui()
    except Exception:
        if _ui:
            _ui.messageBox(f'CADAM stop error:\n{traceback.format_exc()}')


# ── UI setup helpers ──────────────────────────────────────────────────────────

def _setup_command():
    cmd_defs = _ui.commandDefinitions

    # Remove stale definition from a previous run
    existing = cmd_defs.itemById(ADDIN_ID)
    if existing:
        existing.deleteMe()

    # Icon path (optional – place a 16×16 and 32×32 PNG next to the .py)
    resource_dir = os.path.join(os.path.dirname(os.path.realpath(__file__)), 'resources')
    if not os.path.isdir(resource_dir):
        resource_dir = ''

    cmd_def = cmd_defs.addButtonDefinition(
        ADDIN_ID,
        ADDIN_NAME,
        'Open the CADAM AI CAD assistant',
        resource_dir
    )

    on_created = _CommandCreatedHandler()
    cmd_def.commandCreated.add(on_created)
    _handlers.append(on_created)

    _add_to_toolbar(cmd_def)


def _add_to_toolbar(cmd_def):
    """Place the CADAM button in the Utilities / Tools tab."""
    try:
        toolbar = _ui.allToolbarTabs.itemById(TOOLBAR_TAB)
        if not toolbar:
            # Fallback: use the first available tab
            toolbar = _ui.allToolbarTabs.item(0)

        panel = toolbar.toolbarPanels.itemById(PANEL_ID)
        if not panel:
            panel = toolbar.toolbarPanels.add(PANEL_ID, ADDIN_NAME, '', False)

        ctrl = panel.controls.addCommand(cmd_def)
        ctrl.isPromotedByDefault = True
        ctrl.isPromoted = True
    except Exception:
        # Non-fatal – the command still works from the Add-Ins menu
        pass


def _cleanup_ui():
    if not _ui:
        return

    # Remove command definition
    cmd_def = _ui.commandDefinitions.itemById(ADDIN_ID)
    if cmd_def:
        cmd_def.deleteMe()

    # Remove panel / controls
    try:
        toolbar = _ui.allToolbarTabs.itemById(TOOLBAR_TAB)
        if toolbar:
            panel = toolbar.toolbarPanels.itemById(PANEL_ID)
            if panel:
                panel.deleteMe()
    except Exception:
        pass


# ── Command handlers ──────────────────────────────────────────────────────────

class _CommandCreatedHandler(adsk.core.CommandCreatedEventHandler):
    def __init__(self):
        super().__init__()

    def notify(self, args):
        try:
            cmd = args.command
            on_execute = _CommandExecuteHandler()
            cmd.execute.add(on_execute)
            _handlers.append(on_execute)
        except Exception:
            if _ui:
                _ui.messageBox(f'CADAM command created error:\n{traceback.format_exc()}')


class _CommandExecuteHandler(adsk.core.CommandEventHandler):
    def __init__(self):
        super().__init__()

    def notify(self, args):
        global _palette
        try:
            # Toggle visibility if palette already exists
            if _palette:
                _palette.isVisible = not _palette.isVisible
                return

            _palette = _ui.palettes.add(
                PALETTE_ID,
                ADDIN_NAME,
                CADAM_URL,
                True,   # isVisible
                True,   # showCloseButton
                True,   # isResizable
                500,    # width
                800,    # height
                True    # useNewBrowser
            )

            on_html  = _CADAMBridgeHandler()
            _palette.incomingFromHTML.add(on_html)
            _handlers.append(on_html)

            on_close = _PaletteClosedHandler()
            _palette.closed.add(on_close)
            _handlers.append(on_close)

        except Exception:
            if _ui:
                _ui.messageBox(f'CADAM palette error:\n{traceback.format_exc()}')


class _PaletteClosedHandler(adsk.core.UserInterfaceGeneralEventHandler):
    def __init__(self):
        super().__init__()

    def notify(self, args):
        global _palette
        _palette = None


# ── Bridge handler ────────────────────────────────────────────────────────────

class _CADAMBridgeHandler(adsk.core.HTMLEventHandler):
    """
    Receives JSON messages from the CADAM React UI (via postMessage / Fusion
    palette bridge) and dispatches to the appropriate handler.
    """

    def __init__(self):
        super().__init__()
        self._translator = _OpenSCADToFusion()

    # ------------------------------------------------------------------
    def notify(self, args):
        try:
            data   = json.loads(args.data)
            action = data.get('action', '')

            if action == 'render_openscad':
                self._handle_render_openscad(data)

            elif action == 'update_parameter':
                self._handle_update_parameter(data)

            elif action == 'export_model':
                self._handle_export_model(data)

            elif action == 'apply_material':
                self._handle_apply_material(data)

            elif action == 'tool_call':
                self._handle_tool_call(data)

            elif action == 'get_design_state':
                self._handle_get_design_state(data)

            else:
                self._send({'type': 'error', 'message': f'Unknown action: {action}'})

        except json.JSONDecodeError as e:
            self._send({'type': 'error', 'message': f'Invalid JSON: {e}'})
        except Exception:
            self._send({'type': 'error', 'message': traceback.format_exc()})

    # ------------------------------------------------------------------
    # Action: render_openscad
    # ------------------------------------------------------------------
    def _handle_render_openscad(self, data):
        scad_code  = data.get('code', '')
        request_id = data.get('requestId', '')
        try:
            cmds = self._translator.translate(scad_code)
            self._translator.execute_commands(cmds)
            self._send({
                'type':      'render_complete',
                'success':   True,
                'requestId': request_id,
            })
        except Exception as e:
            self._send({
                'type':      'render_complete',
                'success':   False,
                'error':     str(e),
                'traceback': traceback.format_exc(),
                'requestId': request_id,
            })

    # ------------------------------------------------------------------
    # Action: update_parameter
    # ------------------------------------------------------------------
    def _handle_update_parameter(self, data):
        name       = data.get('name', '')
        value      = data.get('value')
        request_id = data.get('requestId', '')
        try:
            design = _app.activeProduct
            if not isinstance(design, adsk.fusion.Design):
                raise RuntimeError('No active Fusion design')

            param = design.userParameters.itemByName(name)
            if param:
                param.expression = str(value)
                self._send({
                    'type':       'parameter_updated',
                    'name':       name,
                    'value':      value,
                    'success':    True,
                    'requestId':  request_id,
                })
            else:
                # Create new parameter if it doesn't exist
                design.userParameters.add(
                    name,
                    adsk.core.ValueInput.createByReal(float(value)),
                    'mm',
                    ''
                )
                self._send({
                    'type':      'parameter_updated',
                    'name':      name,
                    'value':     value,
                    'success':   True,
                    'created':   True,
                    'requestId': request_id,
                })
        except Exception as e:
            self._send({
                'type':      'parameter_updated',
                'success':   False,
                'error':     str(e),
                'requestId': request_id,
            })

    # ------------------------------------------------------------------
    # Action: export_model
    # ------------------------------------------------------------------
    def _handle_export_model(self, data):
        fmt        = data.get('format', 'f3d').lower()
        request_id = data.get('requestId', '')
        try:
            design = _app.activeProduct
            if not isinstance(design, adsk.fusion.Design):
                raise RuntimeError('No active Fusion design')

            export_mgr = design.exportManager
            home_dir   = os.path.expanduser('~')
            base_path  = os.path.join(home_dir, 'Downloads', 'CADAM_export')

            if fmt == 'stl':
                opts = export_mgr.createSTLExportOptions(design.rootComponent)
                opts.filename = base_path + '.stl'
                export_mgr.execute(opts)
                out = opts.filename

            elif fmt == 'step':
                opts = export_mgr.createSTEPExportOptions(base_path + '.step')
                export_mgr.execute(opts)
                out = base_path + '.step'

            elif fmt == 'iges':
                opts = export_mgr.createIGESExportOptions(base_path + '.igs')
                export_mgr.execute(opts)
                out = base_path + '.igs'

            else:  # f3d (default)
                opts = export_mgr.createFusionArchiveExportOptions(base_path + '.f3d')
                export_mgr.execute(opts)
                out = base_path + '.f3d'

            self._send({
                'type':      'export_complete',
                'success':   True,
                'format':    fmt,
                'path':      out,
                'requestId': request_id,
            })
        except Exception as e:
            self._send({
                'type':      'export_complete',
                'success':   False,
                'format':    fmt,
                'error':     str(e),
                'requestId': request_id,
            })

    # ------------------------------------------------------------------
    # Action: apply_material
    # ------------------------------------------------------------------
    def _handle_apply_material(self, data):
        material_name = data.get('materialName', '')
        body_name     = data.get('bodyName', '')    # optional – target specific body
        request_id    = data.get('requestId', '')
        try:
            design = _app.activeProduct
            if not isinstance(design, adsk.fusion.Design):
                raise RuntimeError('No active Fusion design')

            result = _apply_appearance(_app, design, material_name, body_name)
            result['requestId'] = request_id
            result['type']      = 'material_applied'
            self._send(result)
        except Exception as e:
            self._send({
                'type':      'material_applied',
                'success':   False,
                'error':     str(e),
                'requestId': request_id,
            })

    # ------------------------------------------------------------------
    # Action: tool_call
    # ------------------------------------------------------------------
    def _handle_tool_call(self, data):
        tool_name  = data.get('toolName', '')
        params     = data.get('params', {})
        request_id = data.get('requestId', '')
        try:
            from fusion_tool_executor import execute_tool
            result             = execute_tool(_app, _ui, tool_name, params)
            result['type']     = 'tool_result'
            result['toolName'] = tool_name
            result['requestId']= request_id
            self._send(result)
        except ImportError:
            self._send({
                'type':      'tool_result',
                'success':   False,
                'toolName':  tool_name,
                'error':     'fusion_tool_executor module not found',
                'requestId': request_id,
            })
        except Exception as e:
            self._send({
                'type':      'tool_result',
                'success':   False,
                'toolName':  tool_name,
                'error':     str(e),
                'traceback': traceback.format_exc(),
                'requestId': request_id,
            })

    # ------------------------------------------------------------------
    # Action: get_design_state
    # ------------------------------------------------------------------
    def _handle_get_design_state(self, data):
        request_id = data.get('requestId', '')
        try:
            design = _app.activeProduct
            if not isinstance(design, adsk.fusion.Design):
                raise RuntimeError('No active Fusion design')

            root   = design.rootComponent
            bodies = root.bRepBodies

            body_list = []
            for i in range(bodies.count):
                body = bodies.item(i)
                bb   = body.boundingBox
                body_list.append({
                    'name':   body.name,
                    'volume': body.volume,
                    'bbox': {
                        'x': round((bb.maxPoint.x - bb.minPoint.x) * 10, 4),  # cm → mm
                        'y': round((bb.maxPoint.y - bb.minPoint.y) * 10, 4),
                        'z': round((bb.maxPoint.z - bb.minPoint.z) * 10, 4),
                    }
                })

            param_dict = {}
            for p in design.userParameters:
                param_dict[p.name] = {'value': p.value, 'expression': p.expression, 'unit': p.unit}

            self._send({
                'type':           f'design_state_{request_id}',
                'success':        True,
                'bodyCount':      bodies.count,
                'bodies':         body_list,
                'userParameters': param_dict,
                'componentCount': root.allOccurrences.count,
                'requestId':      request_id,
            })
        except Exception as e:
            self._send({
                'type':      f'design_state_{request_id}',
                'success':   False,
                'error':     str(e),
                'requestId': request_id,
            })

    # ------------------------------------------------------------------
    def _send(self, payload: dict):
        """Send a JSON payload back to the CADAM React UI."""
        global _palette
        if _palette:
            try:
                _palette.sendInfoToHTML('fromFusion', json.dumps(payload))
            except Exception:
                pass


# ── OpenSCAD → Fusion translator ──────────────────────────────────────────────

class _OpenSCADToFusion:
    """
    Parse a subset of OpenSCAD syntax and convert it to a list of command
    dicts, then execute those commands via the Fusion 360 API.

    Supported constructs:
      cube([w,d,h])
      cylinder(h=h, r=r)
      sphere(r=r)
      translate([x,y,z]) { … }
      color([r,g,b]) { … }
      difference() { base; cutter; }
      union() { a; b; }
      linear_extrude(height=h) { … }
      <variable> = <value>;   → Fusion user parameter
    """

    def __init__(self):
        self._body_counter = 0

    # ------------------------------------------------------------------ public
    def translate(self, scad_code: str) -> list:
        """Return a list of command dicts representing the OpenSCAD program."""
        tokens = self._tokenise(scad_code)
        cmds, _ = self._parse_block(tokens, 0)
        return cmds

    def execute_commands(self, commands: list):
        """Execute translated commands against the active Fusion design."""
        design = _app.activeProduct
        if not isinstance(design, adsk.fusion.Design):
            raise RuntimeError('No active Fusion design')
        root = design.rootComponent

        # Push user parameters first so they can be referenced
        for cmd in commands:
            if cmd['type'] == 'parameter':
                self._exec_parameter(design, cmd)

        # Then geometry
        bodies_before = root.bRepBodies.count
        for cmd in commands:
            if cmd['type'] == 'parameter':
                continue
            self._exec(root, design, cmd)

    # ----------------------------------------------------------------- parsing
    def _tokenise(self, code: str) -> list:
        """Very lightweight tokeniser – returns a flat list of tokens."""
        # Remove line comments
        code = re.sub(r'//[^\n]*', '', code)
        # Remove block comments
        code = re.sub(r'/\*.*?\*/', '', code, flags=re.DOTALL)
        # Split on meaningful delimiters while keeping them
        raw = re.split(r'(\s+|[{}();,\[\]])', code)
        return [t for t in raw if t and not t.isspace()]

    def _parse_block(self, tokens: list, pos: int) -> tuple:
        """Parse tokens from pos until end or closing brace. Return (cmds, new_pos)."""
        cmds = []
        while pos < len(tokens):
            tok = tokens[pos]

            if tok == '}':
                return cmds, pos + 1

            # ── Parameter assignment: name = value ;
            if pos + 3 < len(tokens) and tokens[pos + 1] == '=':
                try:
                    value = float(tokens[pos + 2])
                    cmds.append({'type': 'parameter', 'name': tok, 'value': value})
                    pos += 4  # name = value ;
                    continue
                except ValueError:
                    pass

            # ── cube
            if tok == 'cube':
                cmd, pos = self._parse_cube(tokens, pos)
                cmds.append(cmd)
                continue

            # ── cylinder
            if tok == 'cylinder':
                cmd, pos = self._parse_cylinder(tokens, pos)
                cmds.append(cmd)
                continue

            # ── sphere
            if tok == 'sphere':
                cmd, pos = self._parse_sphere(tokens, pos)
                cmds.append(cmd)
                continue

            # ── translate
            if tok == 'translate':
                cmd, pos = self._parse_transform('translate', tokens, pos)
                cmds.append(cmd)
                continue

            # ── color
            if tok == 'color':
                cmd, pos = self._parse_transform('color', tokens, pos)
                cmds.append(cmd)
                continue

            # ── difference
            if tok == 'difference':
                cmd, pos = self._parse_csg('difference', tokens, pos)
                cmds.append(cmd)
                continue

            # ── union
            if tok == 'union':
                cmd, pos = self._parse_csg('union', tokens, pos)
                cmds.append(cmd)
                continue

            # ── linear_extrude
            if tok == 'linear_extrude':
                cmd, pos = self._parse_linear_extrude(tokens, pos)
                cmds.append(cmd)
                continue

            pos += 1

        return cmds, pos

    # ── Primitive parsers ──────────────────────────────────────────────────────

    def _parse_cube(self, tokens, pos):
        """cube([w,d,h]) or cube(size)"""
        raw   = self._extract_arg_string(tokens, pos)
        pos  += self._tokens_consumed(tokens, pos)
        nums  = [float(n) for n in re.findall(r'[\d.]+', raw)]
        if len(nums) >= 3:
            size = nums[:3]
        elif len(nums) == 1:
            size = [nums[0], nums[0], nums[0]]
        else:
            size = [10, 10, 10]
        return {'type': 'cube', 'size': size}, pos

    def _parse_cylinder(self, tokens, pos):
        """cylinder(h=h, r=r) or cylinder(h=h, r1=r1, r2=r2)"""
        raw   = self._extract_arg_string(tokens, pos)
        pos  += self._tokens_consumed(tokens, pos)
        h_m   = re.search(r'h\s*=\s*([\d.]+)', raw)
        r_m   = re.search(r'r\s*=\s*([\d.]+)', raw)
        r1_m  = re.search(r'r1\s*=\s*([\d.]+)', raw)
        h     = float(h_m.group(1)) if h_m else 10.0
        r     = float(r_m.group(1)) if r_m else (float(r1_m.group(1)) if r1_m else 5.0)
        return {'type': 'cylinder', 'h': h, 'r': r}, pos

    def _parse_sphere(self, tokens, pos):
        """sphere(r=r) or sphere(r)"""
        raw   = self._extract_arg_string(tokens, pos)
        pos  += self._tokens_consumed(tokens, pos)
        r_m   = re.search(r'r\s*=\s*([\d.]+)', raw) or re.search(r'([\d.]+)', raw)
        r     = float(r_m.group(1)) if r_m else 5.0
        return {'type': 'sphere', 'r': r}, pos

    def _parse_transform(self, kind, tokens, pos):
        """translate([x,y,z]) { … } or color([r,g,b]) { … }"""
        raw   = self._extract_arg_string(tokens, pos)
        pos  += self._tokens_consumed(tokens, pos)
        nums  = [float(n) for n in re.findall(r'[\d.]+', raw)]

        # consume optional { block }
        children = []
        if pos < len(tokens) and tokens[pos] == '{':
            children, pos = self._parse_block(tokens, pos + 1)

        return {'type': kind, 'values': nums, 'children': children}, pos

    def _parse_csg(self, kind, tokens, pos):
        """difference() { … } / union() { … }"""
        # skip () and whitespace
        pos  += self._tokens_consumed(tokens, pos)
        children = []
        if pos < len(tokens) and tokens[pos] == '{':
            children, pos = self._parse_block(tokens, pos + 1)
        return {'type': kind, 'children': children}, pos

    def _parse_linear_extrude(self, tokens, pos):
        """linear_extrude(height=h) { … }"""
        raw  = self._extract_arg_string(tokens, pos)
        pos += self._tokens_consumed(tokens, pos)
        h_m  = re.search(r'height\s*=\s*([\d.]+)', raw) or re.search(r'([\d.]+)', raw)
        h    = float(h_m.group(1)) if h_m else 10.0
        children = []
        if pos < len(tokens) and tokens[pos] == '{':
            children, pos = self._parse_block(tokens, pos + 1)
        return {'type': 'linear_extrude', 'height': h, 'children': children}, pos

    # ── Helpers ───────────────────────────────────────────────────────────────

    def _extract_arg_string(self, tokens, pos) -> str:
        """Return everything between the first ( and matching ) as a string."""
        start = pos
        depth = 0
        result = []
        while pos < len(tokens):
            t = tokens[pos]
            if t == '(':
                depth += 1
            elif t == ')':
                depth -= 1
                if depth == 0:
                    pos += 1
                    break
            elif depth > 0:
                result.append(t)
            pos += 1
        return ''.join(result)

    def _tokens_consumed(self, tokens, start_pos) -> int:
        """Return how many tokens are consumed by the argument list (including parens)."""
        pos   = start_pos
        depth = 0
        while pos < len(tokens):
            t = tokens[pos]
            if t == '(':
                depth += 1
            elif t == ')':
                depth -= 1
                if depth == 0:
                    return pos - start_pos + 2  # +1 for the token itself, +1 to advance past
            pos += 1
        return pos - start_pos

    # ── Execution ─────────────────────────────────────────────────────────────

    def _exec(self, root, design, cmd):
        t = cmd['type']
        if t == 'cube':
            self._exec_cube(root, cmd['size'])
        elif t == 'cylinder':
            self._exec_cylinder(root, cmd['r'], cmd['h'])
        elif t == 'sphere':
            self._exec_sphere(root, cmd['r'])
        elif t == 'translate':
            self._exec_translate(root, design, cmd)
        elif t == 'color':
            self._exec_color(root, design, _app, cmd)
        elif t == 'difference':
            self._exec_difference(root, design, cmd)
        elif t == 'union':
            self._exec_union(root, design, cmd)
        elif t == 'linear_extrude':
            self._exec_linear_extrude(root, design, cmd)

    def _exec_parameter(self, design, cmd):
        name  = cmd['name']
        value = cmd['value']
        param = design.userParameters.itemByName(name)
        if param:
            param.expression = str(value)
        else:
            try:
                design.userParameters.add(
                    name,
                    adsk.core.ValueInput.createByReal(value / 10),  # mm → cm
                    'mm',
                    ''
                )
            except Exception:
                pass

    # ── Primitives ────────────────────────────────────────────────────────────

    def _exec_cube(self, root, size):
        w, d, h = size[0] / 10, size[1] / 10, size[2] / 10  # mm → cm
        sketch = root.sketches.add(root.xYConstructionPlane)
        sketch.sketchCurves.sketchLines.addTwoPointRectangle(
            adsk.core.Point3D.create(0, 0, 0),
            adsk.core.Point3D.create(w, d, 0)
        )
        self._extrude(root, sketch, h, adsk.fusion.FeatureOperations.NewBodyFeatureOperation)

    def _exec_cylinder(self, root, radius, height):
        r, h = radius / 10, height / 10
        sketch = root.sketches.add(root.xYConstructionPlane)
        sketch.sketchCurves.sketchCircles.addByCenterRadius(
            adsk.core.Point3D.create(0, 0, 0), r
        )
        self._extrude(root, sketch, h, adsk.fusion.FeatureOperations.NewBodyFeatureOperation)

    def _exec_sphere(self, root, radius):
        r = radius / 10
        sketch = root.sketches.add(root.xYConstructionPlane)
        # Semi-circle for revolve: center at origin, arc from (0,-r) to (0,r) through (r,0)
        arcs = sketch.sketchCurves.sketchArcs
        arc = arcs.addByCenterStartSweep(
            adsk.core.Point3D.create(0, 0, 0),
            adsk.core.Point3D.create(r, 0, 0),
            math.pi  # 180 degrees
        )
        # Axis of revolution: Y axis through origin
        lines = sketch.sketchCurves.sketchLines
        axis_line = lines.addByTwoPoints(
            adsk.core.Point3D.create(0, -r * 1.1, 0),
            adsk.core.Point3D.create(0,  r * 1.1, 0)
        )
        if sketch.profiles.count > 0:
            rev_input = root.features.revolveFeatures.createInput(
                sketch.profiles.item(0),
                axis_line,
                adsk.fusion.FeatureOperations.NewBodyFeatureOperation
            )
            rev_input.setAngleExtent(False, adsk.core.ValueInput.createByReal(2 * math.pi))
            root.features.revolveFeatures.add(rev_input)

    # ── Transforms / CSG ─────────────────────────────────────────────────────

    def _exec_translate(self, root, design, cmd):
        vals = cmd.get('values', [0, 0, 0])
        x = (vals[0] / 10) if len(vals) > 0 else 0
        y = (vals[1] / 10) if len(vals) > 1 else 0
        z = (vals[2] / 10) if len(vals) > 2 else 0

        count_before = root.bRepBodies.count
        for child in cmd.get('children', []):
            self._exec(root, design, child)
        count_after = root.bRepBodies.count

        if count_after > count_before and (x != 0 or y != 0 or z != 0):
            vec = adsk.core.Vector3D.create(x, y, z)
            transform = adsk.core.Matrix3D.create()
            transform.translation = vec
            move_feats = root.features.moveFeatures
            bodies_coll = adsk.core.ObjectCollection.create()
            for i in range(count_before, count_after):
                bodies_coll.add(root.bRepBodies.item(i))
            move_input = move_feats.createInput2(bodies_coll)
            move_input.defineAsFreeMove(transform)
            move_feats.add(move_input)

    def _exec_color(self, root, design, app, cmd):
        vals = cmd.get('values', [0.5, 0.5, 0.5])
        r = vals[0] if len(vals) > 0 else 0.5
        g = vals[1] if len(vals) > 1 else 0.5
        b = vals[2] if len(vals) > 2 else 0.5

        appearance_name = _color_to_appearance(r, g, b)

        count_before = root.bRepBodies.count
        for child in cmd.get('children', []):
            self._exec(root, design, child)
        count_after = root.bRepBodies.count

        if count_after > count_before:
            try:
                lib = _find_appearance_library(app)
                if lib:
                    appearance = lib.appearances.itemByName(appearance_name)
                    if appearance:
                        for i in range(count_before, count_after):
                            root.bRepBodies.item(i).appearance = appearance
            except Exception:
                pass

    def _exec_difference(self, root, design, cmd):
        children = cmd.get('children', [])
        if len(children) < 2:
            return

        count_before = root.bRepBodies.count
        # Build base body
        self._exec(root, design, children[0])
        base_count = root.bRepBodies.count

        # Build tool bodies
        for child in children[1:]:
            self._exec(root, design, child)

        tool_count = root.bRepBodies.count

        if base_count > count_before and tool_count > base_count:
            try:
                tool_bodies = adsk.core.ObjectCollection.create()
                for i in range(base_count, tool_count):
                    tool_bodies.add(root.bRepBodies.item(i))

                combine_feats = root.features.combineFeatures
                combine_input = combine_feats.createInput(
                    root.bRepBodies.item(count_before),
                    tool_bodies
                )
                combine_input.operation  = adsk.fusion.FeatureOperations.CutFeatureOperation
                combine_input.isKeepToolBodies = False
                combine_feats.add(combine_input)
            except Exception:
                pass

    def _exec_union(self, root, design, cmd):
        children = cmd.get('children', [])
        if len(children) < 2:
            return

        count_before = root.bRepBodies.count
        for child in children:
            self._exec(root, design, child)
        count_after = root.bRepBodies.count

        if count_after - count_before >= 2:
            try:
                tool_bodies = adsk.core.ObjectCollection.create()
                for i in range(count_before + 1, count_after):
                    tool_bodies.add(root.bRepBodies.item(i))

                combine_feats = root.features.combineFeatures
                combine_input = combine_feats.createInput(
                    root.bRepBodies.item(count_before),
                    tool_bodies
                )
                combine_input.operation  = adsk.fusion.FeatureOperations.JoinFeatureOperation
                combine_input.isKeepToolBodies = False
                combine_feats.add(combine_input)
            except Exception:
                pass

    def _exec_linear_extrude(self, root, design, cmd):
        height   = cmd.get('height', 10) / 10  # mm → cm
        children = cmd.get('children', [])
        # Children should produce sketch profiles; re-extrude last sketch
        sketch_count_before = root.sketches.count
        for child in children:
            self._exec(root, design, child)
        sketch_count_after = root.sketches.count

        if sketch_count_after > sketch_count_before:
            last_sketch = root.sketches.item(sketch_count_after - 1)
            if last_sketch.profiles.count > 0:
                self._extrude(root, last_sketch, height,
                              adsk.fusion.FeatureOperations.NewBodyFeatureOperation)

    # ── Utility ───────────────────────────────────────────────────────────────

    @staticmethod
    def _extrude(root, sketch, height, operation):
        if sketch.profiles.count == 0:
            return None
        ext_feats = root.features.extrudeFeatures
        ext_input = ext_feats.createInput(sketch.profiles.item(0), operation)
        ext_input.setDistanceExtent(False, adsk.core.ValueInput.createByReal(height))
        return ext_feats.add(ext_input)


# ── Material helpers ──────────────────────────────────────────────────────────

def _color_to_appearance(r: float, g: float, b: float) -> str:
    """Map an RGB triple (0-1 range) to the best matching Fusion appearance name."""
    # Near white
    if r > 0.85 and g > 0.85 and b > 0.85:
        return 'Plastic - White Matte'
    # Near black
    if r < 0.2 and g < 0.2 and b < 0.2:
        return 'Plastic - Black Matte'
    # Blue dominant
    if b > r and b > g:
        return 'Glass'
    # Warm brown (wood)
    if r > g > b and r > 0.4:
        return 'Wood - American Walnut'
    # Gray (steel range)
    if abs(r - g) < 0.1 and abs(g - b) < 0.1 and 0.5 < r < 0.9:
        return 'Steel - Satin'
    # Default
    return 'Steel - Satin'


def _apply_appearance(app, design, material_name: str, body_name: str = '') -> dict:
    """Apply a named appearance to all bodies (or a specific body)."""
    # Canonical mapping from CADAM names to Fusion library names
    material_map = {
        'brushed_aluminum':   'Aluminum - Satin',
        'polished_chrome':    'Chrome - Polished',
        'matte_black_plastic':'Plastic - Black Matte',
        'dark_walnut':        'Wood - American Walnut',
        'light_oak':          'Wood - Oak',
        'stainless_steel':    'Steel - Satin',
        'brass':              'Brass - Polished',
        'copper':             'Copper - Polished',
        'white_plastic':      'Plastic - White Matte',
        'glass_clear':        'Glass',
        'red_brick':          'Brick - Smooth',
        'concrete':           'Concrete - Precast',
    }
    fusion_name = material_map.get(material_name, material_name)

    lib = _find_appearance_library(app)
    if not lib:
        return {'success': False, 'error': 'Appearance library not found'}

    appearance = lib.appearances.itemByName(fusion_name)
    if not appearance:
        # Try case-insensitive search
        for i in range(lib.appearances.count):
            a = lib.appearances.item(i)
            if a.name.lower() == fusion_name.lower():
                appearance = a
                break

    if not appearance:
        return {'success': False, 'error': f'Appearance "{fusion_name}" not found in library'}

    root   = design.rootComponent
    bodies = root.bRepBodies
    applied_to = []
    for i in range(bodies.count):
        body = bodies.item(i)
        if not body_name or body.name == body_name:
            body.appearance = appearance
            applied_to.append(body.name)

    return {'success': True, 'applied': fusion_name, 'bodies': applied_to}


def _find_appearance_library(app) -> adsk.core.MaterialLibrary:
    """Return the Fusion 360 Appearance Library, trying several known names."""
    preferred = [
        'Fusion 360 Appearance Library',
        'Fusion Appearance Library',
        'Autodesk Appearance Library',
    ]
    for name in preferred:
        lib = app.materialLibraries.itemByName(name)
        if lib:
            return lib
    # Fallback: return first available library
    if app.materialLibraries.count > 0:
        return app.materialLibraries.item(0)
    return None
