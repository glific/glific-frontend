import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { WrappedArt } from './WrappedArt';
import { SlideArt } from './wrappedSlides';

describe('<WrappedArt />', () => {
  it('shows an icon for every kind of slide', () => {
    const arts: SlideArt[] = ['confetti', 'bubbles', 'people', 'path', 'megaphone', 'calendar', 'trophy', 'podium'];
    arts.forEach((art) => render(<WrappedArt art={art} />));

    arts.forEach((art) => expect(screen.getByTestId(`art-${art}`)).toHaveAttribute('aria-hidden', 'true'));
    const drawings = arts.map((art) => screen.getByTestId(`art-${art}`).innerHTML);
    expect(new Set(drawings).size).toBe(arts.length);
  });
});
