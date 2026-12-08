import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { WrappedArt } from './WrappedArt';
import { SlideArt } from './wrappedSlides';

describe('<WrappedArt />', () => {
  it('draws a shape for every kind of slide', () => {
    const arts: SlideArt[] = ['confetti', 'bubbles', 'people', 'path', 'megaphone', 'calendar', 'trophy', 'podium'];
    const drawings = arts.map((art) => render(<WrappedArt art={art} />).container.innerHTML);

    drawings.forEach((drawing) => expect(drawing).toContain('<svg'));
    expect(new Set(drawings).size).toBe(arts.length);
  });
});
