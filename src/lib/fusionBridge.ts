import React from 'react';

export const isFusionMode = (): boolean =>
  typeof window !== 'undefined' &&
  window.location.search.includes('fusion=true');

declare global {
  interface Window {
    adsk?: { fusionSendData: (action: string, data: string) => void };
    fusionJavaScriptHandler?: {
      handle: (action: string, data: string) => void;
    };
  }
}

export type FusionRenderStatus = 'idle' | 'rendering' | 'success' | 'error';

export type FusionToolCall = {
  tool: string;
  params: Record<string, unknown>;
};

function sendToFusionRaw(action: string, data: Record<string, unknown>) {
  if (!isFusionMode()) return;
  window.adsk?.fusionSendData('fromHTML', JSON.stringify({ action, ...data }));
}

export const fusionBridge = {
  sendOpenSCAD(code: string) {
    sendToFusionRaw('render_openscad', { code });
  },
  updateParameter(name: string, value: number | string) {
    sendToFusionRaw('update_parameter', { name, value });
  },
  exportModel(format: 'stl' | 'step' | 'f3d' | 'iges') {
    sendToFusionRaw('export_model', { format });
  },
  applyMaterial(
    component: string,
    material: string,
    color?: [number, number, number],
  ) {
    sendToFusionRaw('apply_material', { component, material, color });
  },
  executeToolCall(call: FusionToolCall) {
    sendToFusionRaw('tool_call', call);
  },
  getDesignState(): Promise<Record<string, unknown>> {
    return new Promise((resolve) => {
      const id = Math.random().toString(36).slice(2);
      const prev = window.fusionJavaScriptHandler;
      const timeout = setTimeout(() => {
        window.fusionJavaScriptHandler = prev;
        resolve({});
      }, 3000);
      window.fusionJavaScriptHandler = {
        handle: (action, data) => {
          if (action === `design_state_${id}`) {
            clearTimeout(timeout);
            window.fusionJavaScriptHandler = prev;
            try {
              resolve(JSON.parse(data));
            } catch {
              resolve({});
            }
          } else {
            prev?.handle(action, data);
          }
        },
      };
      sendToFusionRaw('get_design_state', { requestId: id });
    });
  },
};

export function useFusionBridge() {
  const [renderStatus, setRenderStatus] =
    React.useState<FusionRenderStatus>('idle');
  const [isConnected] = React.useState(isFusionMode());

  React.useEffect(() => {
    if (!isFusionMode()) return;
    const prevHandler = window.fusionJavaScriptHandler;
    window.fusionJavaScriptHandler = {
      handle: (action, data) => {
        if (action === 'fromFusion') {
          try {
            const msg = JSON.parse(data);
            if (msg.type === 'render_complete') {
              setRenderStatus(msg.success ? 'success' : 'error');
            }
          } catch (_e) {
            /* ignore parse errors */
          }
        }
        prevHandler?.handle(action, data);
      },
    };
    return () => {
      window.fusionJavaScriptHandler = prevHandler;
    };
  }, []);

  const renderInFusion = React.useCallback((code: string) => {
    setRenderStatus('rendering');
    fusionBridge.sendOpenSCAD(code);
  }, []);

  return { isConnected, renderStatus, renderInFusion, bridge: fusionBridge };
}
