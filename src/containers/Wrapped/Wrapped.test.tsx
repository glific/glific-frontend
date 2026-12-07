import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MockedProvider } from '@apollo/client/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getWrappedQuery, statsOnlyWrappedData, wrappedData } from 'mocks/Wrapped';
import { WrappedBanner } from './WrappedBanner';
import { CountUp } from './WrappedSlideshow';
import { buildSlides, formatNumber, getWrappedYear, hourPersona } from './wrappedSlides';
import { linkedInShareUrl, renderShareCard, shareStats, shareText } from './shareCard';

const logo = { width: 309, height: 188 };
const loadImageMock = vi.fn(() => Promise.resolve(logo as HTMLImageElement | null));
vi.mock('./loadImage', () => ({ loadImage: () => loadImageMock() }));

vi.mock('i18next', () => ({
  t: (str: string, values: Record<string, unknown> = {}) =>
    str.replace(/{{(\w+)}}/g, (_match, key) => String(values[key] ?? '')),
}));

const renderBanner = (mocks = [getWrappedQuery()]) =>
  render(
    <MockedProvider mocks={mocks} addTypename={false}>
      <WrappedBanner />
    </MockedProvider>
  );

describe('wrappedSlides', () => {
  it('shows Wrapped in December and January only', () => {
    expect(getWrappedYear(new Date(2026, 11, 4))).toBe(2026);
    expect(getWrappedYear(new Date(2027, 0, 20))).toBe(2026);
    expect(getWrappedYear(new Date(2026, 5, 1))).toBeNull();
  });

  it('names the busiest hour', () => {
    expect(hourPersona(7).emoji).toBe('🐦');
    expect(hourPersona(13).emoji).toBe('☀️');
    expect(hourPersona(19).emoji).toBe('🌆');
    expect(hourPersona(2).emoji).toBe('🦉');
  });

  it('formats dates in the app language', () => {
    const englishDay = buildSlides(wrappedData).find((slide) => slide.key === 'day');
    const hindiDay = buildSlides(wrappedData, 'hi').find((slide) => slide.key === 'day');
    expect(englishDay?.headline).toBe('messages on 14 July');
    expect(hindiDay?.headline).toContain('जुलाई');
  });

  it('builds every slide when BigQuery rankings are present', () => {
    expect(buildSlides(wrappedData).map((slide) => slide.key)).toEqual([
      'intro',
      'messages',
      'reach',
      'flows',
      'template',
      'rhythm',
      'day',
      'people',
      'percentile',
      'outro',
    ]);
  });

  it('falls back to stats totals without BigQuery rankings', () => {
    const slides = buildSlides(statsOnlyWrappedData);

    expect(slides.map((slide) => slide.key)).toEqual([
      'intro',
      'messages',
      'reach',
      'flows',
      'template',
      'rhythm',
      'outro',
    ]);
    expect(slides.find((slide) => slide.key === 'reach')?.value).toBe(statsOnlyWrappedData.newContacts);
    expect(slides.find((slide) => slide.key === 'flows')?.value).toBe(statsOnlyWrappedData.flowsStarted);
    expect(slides.find((slide) => slide.key === 'template')?.value).toBe(statsOnlyWrappedData.hsm);
  });

  it('shows the contact when there is no staff member', () => {
    const slides = buildSlides({ ...wrappedData, topStaff: null });
    const people = slides.find((slide) => slide.key === 'people');

    expect(people?.headline).toBe('Asha');
    expect(people?.list).toBeUndefined();
  });

  it('falls back to the masked phone for a contact without a name', () => {
    const nameless = { ...wrappedData.topContact!, name: null };

    const contactOnly = buildSlides({ ...wrappedData, topStaff: null, topContact: nameless });
    expect(contactOnly.find((slide) => slide.key === 'people')?.headline).toBe('9198765*****');

    const withStaff = buildSlides({ ...wrappedData, topContact: nameless, contactsResponded: null });
    expect(withStaff.find((slide) => slide.key === 'people')?.list?.[1].label).toBe('Most engaged: 9198765*****');
    const blankStaff = buildSlides({ ...wrappedData, topStaff: { name: '', messages: 3 }, topContact: null });
    expect(blankStaff.find((slide) => slide.key === 'people')).toBeUndefined();
    expect(withStaff.find((slide) => slide.key === 'reach')?.caption).toBeUndefined();
  });

  it('skips slides with nothing to show', () => {
    const slides = buildSlides({
      ...statsOnlyWrappedData,
      newContacts: 0,
      flowsStarted: 0,
      hsm: 0,
      busiestHour: null,
    });

    expect(slides.map((slide) => slide.key)).toEqual(['intro', 'messages', 'outro']);
  });
});

describe('<WrappedBanner />', () => {
  const originalMatchMedia = window.matchMedia;

  beforeEach(() => {
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: query.includes('reduce'),
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 10));
    localStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
    window.matchMedia = originalMatchMedia;
  });

  it('opens the slideshow from the banner and moves between slides', async () => {
    renderBanner();

    await waitFor(() => expect(screen.getByTestId('wrapped-banner')).toBeInTheDocument());
    fireEvent.click(screen.getByRole('button', { name: /See your Wrapped/ }));

    await waitFor(() => expect(screen.getByTestId('wrapped-slide')).toBeInTheDocument());
    expect(screen.getByText("A year of conversations that mattered. Let's look back.")).toBeInTheDocument();

    fireEvent.click(screen.getByText('Unwrap it'));
    expect(screen.getByText('Messages')).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText(formatNumber(184230))).toBeInTheDocument());

    fireEvent.keyDown(screen.getByTestId('wrapped-slide'), { key: 'ArrowRight' });
    expect(screen.getByText('Reach')).toBeInTheDocument();

    fireEvent.keyDown(screen.getByTestId('wrapped-slide'), { key: 'ArrowLeft' });
    fireEvent.click(screen.getByLabelText('Previous slide'));
    expect(screen.getByText("A year of conversations that mattered. Let's look back.")).toBeInTheDocument();
  });

  it('ends on a thank-you slide that can restart or close', async () => {
    renderBanner();

    await waitFor(() => expect(screen.getByTestId('wrapped-banner')).toBeInTheDocument());
    fireEvent.click(screen.getByRole('button', { name: /See your Wrapped/ }));
    await waitFor(() => expect(screen.getByTestId('wrapped-slide')).toBeInTheDocument());

    fireEvent.click(screen.getByText('Unwrap it'));
    for (let step = 0; step < 12; step += 1) {
      fireEvent.click(screen.getByLabelText('Next slide'));
    }

    expect(screen.getByText('Thank you')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Watch again'));
    expect(screen.getByText("A year of conversations that mattered. Let's look back.")).toBeInTheDocument();

    fireEvent.click(screen.getByText('Unwrap it'));
    for (let step = 0; step < 12; step += 1) {
      fireEvent.click(screen.getByLabelText('Next slide'));
    }
    fireEvent.click(screen.getByLabelText('Close'));

    await waitFor(() => expect(screen.queryByTestId('wrapped-slide')).not.toBeInTheDocument());
  });

  it('closes the slideshow with the close button', async () => {
    renderBanner();

    await waitFor(() => expect(screen.getByTestId('wrapped-banner')).toBeInTheDocument());
    fireEvent.click(screen.getByRole('button', { name: /See your Wrapped/ }));
    await waitFor(() => expect(screen.getByTestId('wrapped-slide')).toBeInTheDocument());

    fireEvent.click(screen.getByLabelText('Close'));
    await waitFor(() => expect(screen.queryByTestId('wrapped-slide')).not.toBeInTheDocument());
  });

  it('stays hidden once dismissed', async () => {
    const { unmount } = renderBanner();

    await waitFor(() => expect(screen.getByTestId('wrapped-banner')).toBeInTheDocument());
    fireEvent.click(screen.getByLabelText('Dismiss'));

    expect(screen.queryByTestId('wrapped-banner')).not.toBeInTheDocument();
    expect(localStorage.getItem('glific_wrapped_dismissed_2026')).toBe('true');

    unmount();
    renderBanner([]);
    expect(screen.queryByTestId('wrapped-banner')).not.toBeInTheDocument();
  });

  it('stays hidden for an organization with no messages', async () => {
    renderBanner([getWrappedQuery({ ...wrappedData, messages: 0 })]);

    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(screen.queryByTestId('wrapped-banner')).not.toBeInTheDocument();
  });

  it('still shows the banner when storage cannot be read', async () => {
    const getItem = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    renderBanner();

    await waitFor(() => expect(screen.getByTestId('wrapped-banner')).toBeInTheDocument());
    getItem.mockRestore();
  });

  it('stays hidden outside December and January', () => {
    vi.setSystemTime(new Date(2026, 5, 10));
    renderBanner([]);

    expect(screen.queryByTestId('wrapped-banner')).not.toBeInTheDocument();
  });
});

describe('<CountUp />', () => {
  it('counts up to the value', async () => {
    render(<CountUp value={1200} />);

    await waitFor(() => expect(screen.getByText(formatNumber(1200))).toBeInTheDocument(), { timeout: 3000 });
  });
});

const mockCanvas = (
  context: unknown = new Proxy(
    {},
    {
      get: (target: any, key) => target[key] ?? (() => ({ width: 100 })),
      set: (target: any, key, value) => {
        target[key] = value;
        return true;
      },
    }
  )
) => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context as any);
  vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(function toBlob(callback) {
    callback(new Blob(['png'], { type: 'image/png' }));
  });
};

describe('share card', () => {
  afterEach(() => vi.restoreAllMocks());

  it('keeps only org totals on the public card', () => {
    expect(shareStats(wrappedData).map((stat) => stat.label)).toEqual([
      'people reached',
      'flow runs',
      'templates sent',
      'biggest month',
    ]);
    expect(shareStats(wrappedData)[3].value).toBe('July');
    expect(shareStats({ ...wrappedData, contactsReached: null, flowsStarted: 0, hsm: 0, busiestMonth: null })).toEqual([
      { value: formatNumber(5320), label: 'new contacts' },
    ]);
    expect(shareStats({ ...wrappedData, contactsReached: null, newContacts: 0 })[0].label).toBe('flow runs');
  });

  it('builds a prefilled LinkedIn post', () => {
    expect(shareText(wrappedData)).toContain('#GlificWrapped');
    expect(linkedInShareUrl('hi there')).toBe('https://www.linkedin.com/feed/?shareActive=true&text=hi%20there');
  });

  it('draws a PNG, with or without the percentile badge', async () => {
    mockCanvas();
    expect(await renderShareCard(wrappedData)).toBeInstanceOf(Blob);
    expect(await renderShareCard(statsOnlyWrappedData)).toBeInstanceOf(Blob);
  });

  it('shrinks text that is too wide for the card', async () => {
    const measureText = vi.fn(() => ({ width: 5000 }));
    mockCanvas(new Proxy({ measureText }, { get: (target: any, key) => target[key] ?? (() => {}), set: () => true }));
    await renderShareCard(wrappedData);
    expect(measureText.mock.calls.length).toBeGreaterThan(20);
  });

  it('falls back to the wordmark when the logo cannot load', async () => {
    const fillText = vi.fn();
    mockCanvas(
      new Proxy({ fillText }, { get: (target: any, key) => target[key] ?? (() => ({ width: 100 })), set: () => true })
    );
    loadImageMock.mockResolvedValueOnce(null);
    await renderShareCard(wrappedData);
    expect(fillText).toHaveBeenCalledWith('GLIFIC', expect.any(Number), expect.any(Number));
  });

  it('returns nothing when canvas is unavailable', async () => {
    mockCanvas(null);
    expect(await renderShareCard(wrappedData)).toBeNull();
  });

  it('falls back to a text-only LinkedIn post when the card cannot be drawn', async () => {
    mockCanvas(null);
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 10));
    window.matchMedia = vi.fn().mockReturnValue({ matches: true }) as any;
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    const open = vi.spyOn(window, 'open').mockReturnValue(null);

    renderBanner();
    await waitFor(() => expect(screen.getByTestId('wrapped-banner')).toBeInTheDocument());
    fireEvent.click(screen.getByRole('button', { name: /See your Wrapped/ }));
    await waitFor(() => expect(screen.getByTestId('wrapped-slide')).toBeInTheDocument());
    fireEvent.click(screen.getByText('Unwrap it'));
    for (let step = 0; step < 12; step += 1) {
      fireEvent.click(screen.getByLabelText('Next slide'));
    }

    await waitFor(() => expect(screen.getByText('Share on LinkedIn')).not.toBeDisabled());
    expect(screen.queryByText('Download')).not.toBeInTheDocument();
    fireEvent.click(screen.getByText('Share on LinkedIn'));
    expect(click).not.toHaveBeenCalled();
    expect(open).toHaveBeenCalledWith(expect.stringContaining('linkedin.com'), '_blank', 'noopener,noreferrer');
    vi.useRealTimers();
  });

  it('downloads the card and opens LinkedIn from the last slide', async () => {
    mockCanvas();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 10));
    window.matchMedia = vi.fn().mockReturnValue({ matches: true }) as any;
    const createObjectURL = vi.fn(() => 'blob:card');
    URL.createObjectURL = createObjectURL;
    URL.revokeObjectURL = vi.fn();
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    const open = vi.spyOn(window, 'open').mockReturnValue(null);

    renderBanner();
    await waitFor(() => expect(screen.getByTestId('wrapped-banner')).toBeInTheDocument());
    fireEvent.click(screen.getByRole('button', { name: /See your Wrapped/ }));
    await waitFor(() => expect(screen.getByTestId('wrapped-slide')).toBeInTheDocument());
    fireEvent.click(screen.getByText('Unwrap it'));
    for (let step = 0; step < 12; step += 1) {
      fireEvent.click(screen.getByLabelText('Next slide'));
    }

    await waitFor(() => expect(screen.getByText('Download')).not.toBeDisabled());
    fireEvent.click(screen.getByText('Download'));
    expect(click).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByText('Share on LinkedIn'));
    expect(click).toHaveBeenCalledTimes(2);
    expect(open).toHaveBeenCalledWith(expect.stringContaining('linkedin.com'), '_blank', 'noopener,noreferrer');
    vi.useRealTimers();
  });
});
