import { describe, expect, it, vi } from 'vitest';
import 'i18n/config';
import { wrappedData } from 'mocks/Wrapped';
import { renderShareCard } from './shareCard';
import { buildSlides } from './wrappedSlides';

vi.mock('./loadImage', () => ({ loadImage: () => Promise.resolve(null) }));

// Uses the real i18next, which HTML-escapes interpolated values unless told not to.
describe('names with special characters', () => {
  it('keeps them as typed on the slides', () => {
    const slides = buildSlides({
      ...wrappedData,
      topStaff: { name: 'Health & Care', messages: 3 },
      topContact: { name: "O'Brien", phone: '9198765*****', messages: 2 },
    });

    expect(slides.find((slide) => slide.key === 'people')?.list?.map((item) => item.label)).toEqual([
      'Most active staff member: Health & Care',
      "Most engaged beneficiary: O'Brien",
    ]);
  });

  it('keeps them as typed on the share card', async () => {
    const fillText = vi.fn();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
      new Proxy({ fillText }, { get: (target: any, key) => target[key] ?? (() => ({ width: 10 })), set: () => true })
    );
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((callback) => callback(new Blob(['png'])));

    await renderShareCard(wrappedData, 'Health & Care');

    expect(fillText).toHaveBeenCalledWith("HEALTH & CARE'S 2026", expect.any(Number), expect.any(Number));
  });
});
