"""
CADAM Tool Executor for Fusion 360
Handles direct CAD tool calls from Claude via the CADAM bridge.
"""

import adsk.core
import adsk.fusion
import math
import traceback


def execute_tool(app, ui, tool_name: str, params: dict) -> dict:
    """
    Dispatch a CADAM tool call to the appropriate handler.

    Returns a dict with at minimum:
      {success: bool, result: any, error: str}
    """
    try:
        design = app.activeProduct
        if not isinstance(design, adsk.fusion.Design):
            return {'success': False, 'error': 'No active Fusion design'}

        root = design.rootComponent

        dispatch = {
            'create_sketch':    lambda: create_sketch(root, params),
            'extrude_profile':  lambda: extrude_profile(root, params),
            'add_feature':      lambda: add_feature(root, params, design),
            'apply_material':   lambda: apply_material(app, design, params),
            'create_floor_plan':lambda: create_floor_plan_3d(root, params),
            'validate_design':  lambda: validate_design(root, params),
            'get_design_state': lambda: get_design_state(design, root),
        }

        handler = dispatch.get(tool_name)
        if handler is None:
            return {'success': False, 'error': f'Unknown tool: {tool_name}'}

        return handler()

    except Exception as e:
        return {
            'success':   False,
            'error':     str(e),
            'traceback': traceback.format_exc(),
        }


# ── Tool implementations ──────────────────────────────────────────────────────

def create_sketch(root, params: dict) -> dict:
    """Create a 2D sketch on a specified plane."""
    plane_name = params.get('plane', 'xy').lower()
    planes = {
        'xy': root.xYConstructionPlane,
        'xz': root.xZConstructionPlane,
        'yz': root.yZConstructionPlane,
    }
    plane  = planes.get(plane_name, root.xYConstructionPlane)
    sketch = root.sketches.add(plane)
    sketch.name = params.get('name', 'CADAM Sketch')

    shape = params.get('shape', 'rectangle').lower()

    if shape == 'rectangle':
        w = params.get('width',  10) / 10   # mm → cm
        d = params.get('depth',  10) / 10
        sketch.sketchCurves.sketchLines.addTwoPointRectangle(
            adsk.core.Point3D.create(0, 0, 0),
            adsk.core.Point3D.create(w, d, 0)
        )

    elif shape == 'circle':
        r = params.get('radius', 5) / 10
        sketch.sketchCurves.sketchCircles.addByCenterRadius(
            adsk.core.Point3D.create(0, 0, 0), r
        )

    elif shape == 'polygon':
        sides  = int(params.get('sides', 6))
        r      = params.get('radius', 5) / 10
        points = [
            adsk.core.Point3D.create(
                r * math.cos(2 * math.pi * i / sides),
                r * math.sin(2 * math.pi * i / sides),
                0
            )
            for i in range(sides)
        ]
        lines = sketch.sketchCurves.sketchLines
        for i in range(sides):
            lines.addByTwoPoints(points[i], points[(i + 1) % sides])

    elif shape == 'ellipse':
        rx = params.get('radiusX', 10) / 10
        ry = params.get('radiusY',  5) / 10
        sketch.sketchCurves.sketchEllipses.add(
            adsk.core.Point3D.create(0, 0, 0),
            adsk.core.Point3D.create(rx, 0, 0),
            adsk.core.Point3D.create(0, ry, 0)
        )

    return {
        'success':    True,
        'sketchId':   sketch.entityToken,
        'sketchName': sketch.name,
        'shape':      shape,
    }


def extrude_profile(root, params: dict) -> dict:
    """Extrude the first profile of a named sketch."""
    sketch_name = params.get('sketchName', '')
    height      = params.get('height', 10) / 10   # mm → cm
    operation   = params.get('operation', 'new').lower()
    taper_angle = params.get('taperAngle', 0)       # degrees

    op_map = {
        'new':  adsk.fusion.FeatureOperations.NewBodyFeatureOperation,
        'cut':  adsk.fusion.FeatureOperations.CutFeatureOperation,
        'join': adsk.fusion.FeatureOperations.JoinFeatureOperation,
        'intersect': adsk.fusion.FeatureOperations.IntersectFeatureOperation,
    }

    # Find the sketch by name
    sketch = None
    for s in root.sketches:
        if s.name == sketch_name:
            sketch = s
            break

    if sketch is None:
        return {'success': False, 'error': f'Sketch "{sketch_name}" not found'}
    if sketch.profiles.count == 0:
        return {'success': False, 'error': f'Sketch "{sketch_name}" has no closed profiles'}

    ext_feats = root.features.extrudeFeatures
    ext_input = ext_feats.createInput(
        sketch.profiles.item(0),
        op_map.get(operation, op_map['new'])
    )
    ext_input.setDistanceExtent(False, adsk.core.ValueInput.createByReal(height))

    if taper_angle != 0:
        ext_input.taperAngle = adsk.core.ValueInput.createByReal(
            math.radians(taper_angle)
        )

    extrude = ext_feats.add(ext_input)
    return {'success': True, 'featureId': extrude.entityToken}


def add_feature(root, params: dict, design) -> dict:
    """Add a parametric feature to existing bodies."""
    feature_type = params.get('featureType', '').lower()

    if feature_type == 'fillet':
        return _add_fillet(root, params)

    elif feature_type == 'chamfer':
        return _add_chamfer(root, params)

    elif feature_type == 'shell':
        return _add_shell(root, params)

    elif feature_type == 'hole':
        return _add_hole(root, params)

    elif feature_type == 'pattern_rectangular':
        return _add_rectangular_pattern(root, params, design)

    elif feature_type == 'pattern_circular':
        return _add_circular_pattern(root, params, design)

    elif feature_type == 'mirror':
        return _add_mirror(root, params, design)

    else:
        return {
            'success': True,
            'feature': feature_type,
            'note':    f'Feature type "{feature_type}" is not yet implemented',
        }


def _add_fillet(root, params: dict) -> dict:
    radius = params.get('radius', 1) / 10   # mm → cm
    bodies = root.bRepBodies
    if bodies.count == 0:
        return {'success': False, 'error': 'No bodies to fillet'}

    body_name = params.get('bodyName', '')
    target_body = None
    if body_name:
        for i in range(bodies.count):
            if bodies.item(i).name == body_name:
                target_body = bodies.item(i)
                break
    if target_body is None:
        target_body = bodies.item(0)

    edges = adsk.core.ObjectCollection.create()
    for edge in target_body.edges:
        edges.add(edge)

    fillet_input = root.features.filletFeatures.createInput()
    fillet_input.addConstantRadiusEdgeSet(
        edges,
        adsk.core.ValueInput.createByReal(radius),
        True
    )
    root.features.filletFeatures.add(fillet_input)
    return {'success': True, 'feature': 'fillet', 'radius_mm': params.get('radius', 1)}


def _add_chamfer(root, params: dict) -> dict:
    distance = params.get('distance', 1) / 10
    bodies   = root.bRepBodies
    if bodies.count == 0:
        return {'success': False, 'error': 'No bodies to chamfer'}

    body = bodies.item(0)
    edges = adsk.core.ObjectCollection.create()
    for edge in body.edges:
        edges.add(edge)

    chamfer_feats = root.features.chamferFeatures
    chamfer_input = chamfer_feats.createInput(edges, True)
    chamfer_input.setToEqualDistance(adsk.core.ValueInput.createByReal(distance))
    chamfer_feats.add(chamfer_input)
    return {'success': True, 'feature': 'chamfer'}


def _add_shell(root, params: dict) -> dict:
    thickness = params.get('thickness', 2) / 10
    bodies    = root.bRepBodies
    if bodies.count == 0:
        return {'success': False, 'error': 'No bodies to shell'}

    body = bodies.item(0)

    # Find the highest face to remove
    top_face = None
    max_z    = float('-inf')
    for face in body.faces:
        bb = face.boundingBox
        if bb.maxPoint.z > max_z:
            max_z    = bb.maxPoint.z
            top_face = face

    if top_face is None:
        return {'success': False, 'error': 'Could not identify top face for shell'}

    remove_faces = adsk.core.ObjectCollection.create()
    remove_faces.add(top_face)

    shell_input = root.features.shellFeatures.createInput(remove_faces, False)
    shell_input.insideThickness = adsk.core.ValueInput.createByReal(thickness)
    root.features.shellFeatures.add(shell_input)
    return {'success': True, 'feature': 'shell'}


def _add_hole(root, params: dict) -> dict:
    diameter = params.get('diameter', 5) / 10
    depth    = params.get('depth',   10) / 10
    x        = params.get('x', 0) / 10
    y        = params.get('y', 0) / 10

    bodies = root.bRepBodies
    if bodies.count == 0:
        return {'success': False, 'error': 'No bodies to drill hole into'}

    # Find the top face of the first body
    body     = bodies.item(0)
    top_face = None
    max_z    = float('-inf')
    for face in body.faces:
        bb = face.boundingBox
        if bb.maxPoint.z > max_z:
            max_z    = bb.maxPoint.z
            top_face = face

    if top_face is None:
        return {'success': False, 'error': 'Could not find top face for hole placement'}

    hole_feats = root.features.holeFeatures
    hole_input = hole_feats.createSimpleInput(
        adsk.core.ValueInput.createByReal(diameter)
    )
    hole_input.setPositionByPoint(
        top_face,
        adsk.core.Point3D.create(x, y, max_z)
    )
    hole_input.setDistanceExtent(adsk.core.ValueInput.createByReal(depth))
    hole_feats.add(hole_input)
    return {'success': True, 'feature': 'hole'}


def _add_rectangular_pattern(root, params: dict, design) -> dict:
    qty_x    = int(params.get('quantityX', 2))
    qty_y    = int(params.get('quantityY', 2))
    dist_x   = params.get('distanceX', 10) / 10
    dist_y   = params.get('distanceY', 10) / 10

    bodies = root.bRepBodies
    if bodies.count == 0:
        return {'success': False, 'error': 'No bodies to pattern'}

    input_bodies = adsk.core.ObjectCollection.create()
    input_bodies.add(bodies.item(0))

    x_axis = root.xConstructionAxis
    y_axis = root.yConstructionAxis

    pat_input = root.features.rectangularPatternFeatures.createInput(
        input_bodies,
        x_axis,
        adsk.core.ValueInput.createByReal(qty_x),
        adsk.core.ValueInput.createByReal(dist_x),
        adsk.fusion.PatternDistanceType.SpacingPatternDistanceType
    )
    pat_input.setDirectionTwo(
        y_axis,
        adsk.core.ValueInput.createByReal(qty_y),
        adsk.core.ValueInput.createByReal(dist_y)
    )
    root.features.rectangularPatternFeatures.add(pat_input)
    return {'success': True, 'feature': 'pattern_rectangular'}


def _add_circular_pattern(root, params: dict, design) -> dict:
    quantity  = int(params.get('quantity', 4))
    total_deg = params.get('totalAngle', 360)

    bodies = root.bRepBodies
    if bodies.count == 0:
        return {'success': False, 'error': 'No bodies to pattern'}

    input_bodies = adsk.core.ObjectCollection.create()
    input_bodies.add(bodies.item(0))

    z_axis = root.zConstructionAxis

    pat_input = root.features.circularPatternFeatures.createInput(
        input_bodies, z_axis
    )
    pat_input.quantity    = adsk.core.ValueInput.createByReal(quantity)
    pat_input.totalAngle  = adsk.core.ValueInput.createByReal(math.radians(total_deg))
    pat_input.isSymmetric = (total_deg == 360)
    root.features.circularPatternFeatures.add(pat_input)
    return {'success': True, 'feature': 'pattern_circular'}


def _add_mirror(root, params: dict, design) -> dict:
    plane_name = params.get('plane', 'xy').lower()
    planes = {
        'xy': root.xYConstructionPlane,
        'xz': root.xZConstructionPlane,
        'yz': root.yZConstructionPlane,
    }
    mirror_plane = planes.get(plane_name, root.xYConstructionPlane)

    bodies = root.bRepBodies
    if bodies.count == 0:
        return {'success': False, 'error': 'No bodies to mirror'}

    input_bodies = adsk.core.ObjectCollection.create()
    input_bodies.add(bodies.item(0))

    mirror_input = root.features.mirrorFeatures.createInput(input_bodies, mirror_plane)
    root.features.mirrorFeatures.add(mirror_input)
    return {'success': True, 'feature': 'mirror'}


def apply_material(app, design, params: dict) -> dict:
    """Apply a Fusion appearance to bodies."""
    material_name = params.get('materialName', 'Steel - Satin')
    body_name     = params.get('bodyName', '')

    material_map = {
        'brushed_aluminum':    'Aluminum - Satin',
        'polished_chrome':     'Chrome - Polished',
        'matte_black_plastic': 'Plastic - Black Matte',
        'dark_walnut':         'Wood - American Walnut',
        'light_oak':           'Wood - Oak',
        'stainless_steel':     'Steel - Satin',
        'brass':               'Brass - Polished',
        'copper':              'Copper - Polished',
        'white_plastic':       'Plastic - White Matte',
        'glass_clear':         'Glass',
        'red_brick':           'Brick - Smooth',
        'concrete':            'Concrete - Precast',
    }
    fusion_name = material_map.get(material_name, material_name)

    try:
        lib = _find_appearance_library(app)
        if not lib:
            return {'success': False, 'error': 'No appearance library found'}

        appearance = lib.appearances.itemByName(fusion_name)
        if not appearance:
            # Case-insensitive fallback
            for i in range(lib.appearances.count):
                a = lib.appearances.item(i)
                if a.name.lower() == fusion_name.lower():
                    appearance = a
                    break

        if not appearance:
            return {'success': False, 'error': f'Appearance "{fusion_name}" not found'}

        root      = design.rootComponent
        applied   = []
        for body in root.bRepBodies:
            if not body_name or body.name == body_name:
                body.appearance = appearance
                applied.append(body.name)

        return {'success': True, 'applied': fusion_name, 'bodies': applied}

    except Exception as e:
        return {'success': False, 'error': str(e)}


def get_design_state(design, root) -> dict:
    """Return a snapshot of the current design state."""
    bodies    = root.bRepBodies
    body_data = []

    for i in range(bodies.count):
        body = bodies.item(i)
        bb   = body.boundingBox
        body_data.append({
            'name':      body.name,
            'volume':    body.volume,
            'isManifold': body.isManifold,
            'bbox': {
                'x': round((bb.maxPoint.x - bb.minPoint.x) * 10, 4),  # cm → mm
                'y': round((bb.maxPoint.y - bb.minPoint.y) * 10, 4),
                'z': round((bb.maxPoint.z - bb.minPoint.z) * 10, 4),
            },
        })

    params = {}
    for p in design.userParameters:
        params[p.name] = {
            'value':      p.value,
            'expression': p.expression,
            'unit':       p.unit,
        }

    sketches = []
    for s in root.sketches:
        sketches.append({'name': s.name, 'profiles': s.profiles.count})

    return {
        'success':        True,
        'bodyCount':      bodies.count,
        'bodies':         body_data,
        'userParameters': params,
        'componentCount': root.allOccurrences.count,
        'sketchCount':    root.sketches.count,
        'sketches':       sketches,
        'featureCount':   root.features.count,
    }


def validate_design(root, params: dict) -> dict:
    """Run configurable checks on the current design."""
    checks = params.get('checks', ['printability'])
    issues = []

    bodies = root.bRepBodies
    if bodies.count == 0:
        issues.append({
            'type':    'error',
            'message': 'No bodies in design',
        })
        return {'success': True, 'issues': issues, 'passed': False}

    for i in range(bodies.count):
        body = bodies.item(i)

        if 'printability' in checks:
            if not body.isManifold:
                issues.append({
                    'type':       'error',
                    'body':       body.name,
                    'message':    f'Body "{body.name}" is not manifold (not printable)',
                    'suggestion': 'Check for open edges or self-intersections',
                })

        if 'proportions' in checks:
            bb   = body.boundingBox
            dims = [
                (bb.maxPoint.x - bb.minPoint.x) * 10,
                (bb.maxPoint.y - bb.minPoint.y) * 10,
                (bb.maxPoint.z - bb.minPoint.z) * 10,
            ]
            if min(dims) < 0.5:
                issues.append({
                    'type':       'warning',
                    'body':       body.name,
                    'message':    f'Body "{body.name}" has a dimension under 0.5 mm — may be too thin to print',
                    'dimensions': dims,
                })
            max_ratio = max(dims) / max(min(dims), 0.001)
            if max_ratio > 100:
                issues.append({
                    'type':    'warning',
                    'body':    body.name,
                    'message': f'Body "{body.name}" has an extreme aspect ratio ({max_ratio:.0f}:1)',
                })

        if 'volume' in checks:
            if body.volume < 1e-6:
                issues.append({
                    'type':    'error',
                    'body':    body.name,
                    'message': f'Body "{body.name}" has near-zero volume',
                })

    return {
        'success':    True,
        'issues':     issues,
        'passed':     len(issues) == 0,
        'bodyCount':  bodies.count,
    }


def create_floor_plan_3d(root, params: dict) -> dict:
    """Extrude a floor plan from room data into a simple 3D model."""
    FEET_TO_CM    = 30.48 / 10      # 1 ft in Fusion cm units
    wall_height   = 9  * FEET_TO_CM
    wall_thickness= 0.5 * FEET_TO_CM

    rooms    = params.get('rooms', [])
    scale    = params.get('scale', 1.0)  # additional scale factor
    created  = 0

    for room in rooms:
        x  = room.get('x', 0)      * FEET_TO_CM * scale
        y  = room.get('y', 0)      * FEET_TO_CM * scale
        w  = room.get('width', 10) * FEET_TO_CM * scale
        d  = room.get('depth', 10) * FEET_TO_CM * scale
        wt = wall_thickness * scale

        # Skip degenerate rooms
        if w < wt * 2 or d < wt * 2:
            continue

        sketch      = root.sketches.add(root.xYConstructionPlane)
        room_name   = room.get('name', f'Room_{created + 1}')
        sketch.name = f'FloorPlan_{room_name}'
        lines       = sketch.sketchCurves.sketchLines

        # Outer wall rectangle
        lines.addTwoPointRectangle(
            adsk.core.Point3D.create(x,      y,      0),
            adsk.core.Point3D.create(x + w,  y + d,  0)
        )
        # Inner rectangle creates the wall-thickness profile
        lines.addTwoPointRectangle(
            adsk.core.Point3D.create(x + wt,      y + wt,      0),
            adsk.core.Point3D.create(x + w - wt,  y + d - wt,  0)
        )

        # The profile between outer and inner rectangles forms the walls
        if sketch.profiles.count > 0:
            ext_feats = root.features.extrudeFeatures
            ext_input = ext_feats.createInput(
                sketch.profiles.item(0),
                adsk.fusion.FeatureOperations.NewBodyFeatureOperation
            )
            ext_input.setDistanceExtent(
                False,
                adsk.core.ValueInput.createByReal(wall_height * scale)
            )
            ext_feats.add(ext_input)
            created += 1

    return {
        'success':    True,
        'roomCount':  len(rooms),
        'extruded':   created,
    }


# ── Utility ───────────────────────────────────────────────────────────────────

def _find_appearance_library(app) -> adsk.core.MaterialLibrary:
    """Return the Fusion Appearance Library by trying several known names."""
    preferred = [
        'Fusion 360 Appearance Library',
        'Fusion Appearance Library',
        'Autodesk Appearance Library',
    ]
    for name in preferred:
        lib = app.materialLibraries.itemByName(name)
        if lib:
            return lib
    if app.materialLibraries.count > 0:
        return app.materialLibraries.item(0)
    return None
