import * as clampy from '../src/clampy';

describe('Clampy dummy test', () => {
  it('Clampy returns clamped element', () => {
    const element = {
      clientHeight: 10,
      innerHTML: 'toto',
      scrollHeight: 10,
      style: {},
    } as unknown as HTMLElement;
    const previousWindow = globalThis.window;

    Object.defineProperty(globalThis, 'window', {
      configurable: true,
      value: {
        getComputedStyle: () => ({
          getPropertyValue: (property: string) =>
            property === 'line-height' ? '10px' : '16px',
        }),
      },
    });

    try {
      expect(clampy.clamp(element).original).toEqual('toto');
    } finally {
      Object.defineProperty(globalThis, 'window', {
        configurable: true,
        value: previousWindow,
      });
    }
  })
})
