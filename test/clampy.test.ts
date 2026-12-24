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
      const response = clampy.clamp(element);
      expect(response.original).toEqual('toto');
      expect(response).toBeInstanceOf(clampy.ClampResponse);
      expect(Object.keys(response).sort()).toEqual(['clamped', 'original']);
      expect('didClamp' in response).toBe(false);
      expect(clampy.clamp(element, { reportDidClamp: false })).toStrictEqual(response);
    } finally {
      Object.defineProperty(globalThis, 'window', {
        configurable: true,
        value: previousWindow,
      });
    }
  })
})
