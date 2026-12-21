import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadImage } from './loadImage';

const stubImage = (event: 'onload' | 'onerror') => {
  vi.stubGlobal(
    'Image',
    class {
      onload = () => {};

      onerror = () => {};

      set src(_value: string) {
        setTimeout(() => this[event]());
      }
    }
  );
};

describe('loadImage', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('resolves the image once it loads', async () => {
    stubImage('onload');
    expect(await loadImage('/logo.svg')).not.toBeNull();
  });

  it('resolves null when the image fails', async () => {
    stubImage('onerror');
    expect(await loadImage('/missing.svg')).toBeNull();
  });
});
