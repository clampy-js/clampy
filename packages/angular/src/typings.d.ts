/* SystemJS module definition */
declare var module: NodeModule;
interface NodeModule {
  id: string;
}

declare module '@clampy-js/clampy/dist/clampy.umd.js' {
  const clampy: {
    clamp(element: HTMLElement, options?: Record<string, unknown>): {
      original: string;
      clamped?: string;
    };
  };
  export = clampy;
}
