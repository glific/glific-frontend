import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MockedProvider } from '@apollo/client/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getWrappedQuery, statsOnlyWrappedData, wrappedData } from 'mocks/Wrapped';
import { WrappedBanner } from './WrappedBanner';
import { CountUp } from './CountUp';
import { WrappedSlideshow } from './WrappedSlideshow';
import { buildSlides, formatNumber, getWrappedYear } from './wrappedSlides';
import { linkedInShareUrl, renderShareCard, shareStats, shareText, whatsAppShareUrl } from './shareCard';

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
  it('shows Wrapped from 2 December to the end of January', () => {
    expect(getWrappedYear(new Date(2026, 11, 4))).toBe(2026);
    expect(getWrappedYear(new Date(2027, 0, 20))).toBe(2026);
    expect(getWrappedYear(new Date(2026, 5, 1))).toBeNull();
    expect(getWrappedYear(new Date(2026, 11, 1))).toBeNull();
    expect(getWrappedYear(new Date(2026, 11, 2))).toBe(2026);
  });

  it('formats dates in the app language', () => {
    const englishDay = buildSlides(wrappedData).find((slide) => slide.key === 'day');
    const hindiDay = buildSlides(wrappedData, 'hi').find((slide) => slide.key === 'day');
    expect(englishDay?.headline).toBe('14 July');
    expect(englishDay?.caption).toBe(`${formatNumber(3120)} messages on your busiest day of the year.`);
    expect(hindiDay?.headline).toContain('जुलाई');
  });

  it('builds every slide when BigQuery rankings are present', () => {
    const slides = buildSlides(wrappedData);
    expect(slides.map((slide) => slide.key)).toEqual([
      'intro',
      'messages',
      'reach',
      'flows',
      'broadcast',
      'month',
      'day',
      'people',
      'percentile',
      'outro',
    ]);
    expect(slides[1].list).toEqual([
      { label: 'Incoming', value: wrappedData.inbound },
      { label: 'Outgoing', value: wrappedData.outbound },
    ]);
    expect(slides[2].headline).toBe('beneficiaries heard from you this year');
    expect(slides[2].caption).toBe(`${formatNumber(5320)} new beneficiaries joined you this year.`);
    expect(slides.find((slide) => slide.key === 'people')?.list?.map((item) => item.label)).toEqual([
      'Most active staff member: Ravi',
      'Most engaged beneficiary: Asha',
    ]);
  });

  it('falls back to stats totals without BigQuery rankings', () => {
    const slides = buildSlides(statsOnlyWrappedData);

    expect(slides.map((slide) => slide.key)).toEqual(['intro', 'messages', 'reach', 'flows', 'broadcast', 'outro']);
    expect(slides.find((slide) => slide.key === 'reach')?.value).toBe(statsOnlyWrappedData.newContacts);
    expect(slides.find((slide) => slide.key === 'flows')?.value).toBe(statsOnlyWrappedData.flowsStarted);
    expect(slides.find((slide) => slide.key === 'broadcast')?.value).toBe(statsOnlyWrappedData.hsm);
  });

  it('encourages low-volume organizations instead of showing small counts', () => {
    const slides = buildSlides({
      ...statsOnlyWrappedData,
      messages: 300,
      busiestMonth: '2026-03-01',
      busiestDay: '2026-03-02',
      busiestMonthMessages: 90,
      busiestDayMessages: 12,
    });

    expect(slides.map((slide) => slide.key)).toEqual(['intro', 'messages', 'reach', 'month', 'day', 'outro']);
    expect(slides[1].value).toBeUndefined();
    expect(slides[1].headline).toBe('Your chatbot journey has begun!');
    expect(slides[3].caption).toBe('March was your busiest month.');
    expect(slides[4].caption).toBe('Your busiest day of the year.');
  });

  it('shows only the people it knows about in the hall of fame', () => {
    const contactOnly = buildSlides({ ...wrappedData, topStaff: null });
    expect(contactOnly.find((slide) => slide.key === 'people')?.list).toEqual([
      { label: 'Most engaged beneficiary: Asha', value: 412 },
    ]);

    const nameless = buildSlides({ ...wrappedData, topContact: { ...wrappedData.topContact!, name: null } });
    expect(nameless.find((slide) => slide.key === 'people')?.list?.[1].label).toBe(
      'Most engaged beneficiary: 9198765*****'
    );

    const blankStaff = buildSlides({ ...wrappedData, topStaff: { name: '', messages: 3 }, topContact: null });
    expect(blankStaff.find((slide) => slide.key === 'people')).toBeUndefined();

    const noNewContacts = buildSlides({ ...wrappedData, newContacts: 0 });
    expect(noNewContacts.find((slide) => slide.key === 'reach')?.caption).toBeUndefined();
  });

  it('skips slides with nothing to show', () => {
    const slides = buildSlides({
      ...statsOnlyWrappedData,
      newContacts: 0,
      flowsStarted: 0,
      hsm: 0,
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
    expect(screen.getByText(/^Slide 2 of \d+$/)).toHaveAttribute('aria-live', 'polite');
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

  it('drops a card that finishes rendering after the slideshow is gone', async () => {
    const setState = vi.spyOn(console, 'error');
    const { unmount } = render(
      <MockedProvider mocks={[]}>
        <WrappedSlideshow open data={wrappedData} onClose={() => {}} />
      </MockedProvider>
    );
    unmount();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(setState).not.toHaveBeenCalled();
    setState.mockRestore();
  });

  it('closes the slideshow with the close button', async () => {
    renderBanner();

    await waitFor(() => expect(screen.getByTestId('wrapped-banner')).toBeInTheDocument());
    fireEvent.click(screen.getByRole('button', { name: /See your Wrapped/ }));
    await waitFor(() => expect(screen.getByTestId('wrapped-slide')).toBeInTheDocument());

    fireEvent.click(screen.getByLabelText('Close'));
    await waitFor(() => expect(screen.queryByTestId('wrapped-slide')).not.toBeInTheDocument());
  });

  it('stays hidden once dismissed, for that organization only', async () => {
    localStorage.setItem('glific_user', JSON.stringify({ organization: { id: '7', name: 'Sunrise' } }));
    const { unmount } = renderBanner();

    await waitFor(() => expect(screen.getByTestId('wrapped-banner')).toBeInTheDocument());
    fireEvent.click(screen.getByLabelText('Dismiss'));

    expect(screen.queryByTestId('wrapped-banner')).not.toBeInTheDocument();
    expect(localStorage.getItem('glific_wrapped_dismissed_7_2026')).toBe('true');

    unmount();
    renderBanner([]);
    expect(screen.queryByTestId('wrapped-banner')).not.toBeInTheDocument();
    cleanup();

    localStorage.setItem('glific_user', JSON.stringify({ organization: { id: '8', name: 'Other' } }));
    renderBanner();
    await waitFor(() => expect(screen.getByTestId('wrapped-banner')).toBeInTheDocument());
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
      'beneficiaries reached',
      'new beneficiaries',
      'flow runs',
      'broadcasts sent',
    ]);
    const card = shareStats({ ...wrappedData, contactsReached: null, flowsStarted: 0 });
    expect(card.map((stat) => stat.label)).toEqual(['new beneficiaries', 'broadcasts sent', 'biggest month']);
    expect(card[2].value).toBe('July');
    expect(JSON.stringify(shareStats(wrappedData))).not.toMatch(/Asha|Ravi|9198765/);
  });

  it('keeps raw counts off a low-volume card', () => {
    const lowVolume = { ...wrappedData, messages: 300 };
    expect(shareStats(lowVolume).map((stat) => stat.label)).toEqual(['new beneficiaries', 'biggest month']);
    expect(shareText(lowVolume)).toBe('Our 2026 on Glific: our chatbot journey has begun! #GlificWrapped');
  });

  it('formats numbers and months in the app language', () => {
    expect(formatNumber(184230, 'hi')).toBe(new Intl.NumberFormat('hi-IN').format(184230));
    expect(formatNumber(184230)).toBe(new Intl.NumberFormat('en-IN').format(184230));
    const hindi = shareStats({ ...wrappedData, contactsReached: null, flowsStarted: 0 }, 'hi');
    expect(hindi[2].value).toBe(new Intl.DateTimeFormat('hi-IN', { month: 'long' }).format(new Date(2026, 6, 1)));
  });

  it('cuts a long organization name short on the card', async () => {
    const fillText = vi.fn();
    const measureText = (text: string) => ({ width: text.length * 30 });
    mockCanvas(
      new Proxy(
        { fillText, measureText },
        { get: (target: any, key) => target[key] ?? (() => ({ width: 100 })), set: () => true }
      )
    );
    await renderShareCard(wrappedData, 'The Very Long Name Of A Community Health Foundation');
    const owner = fillText.mock.calls.map(([text]) => text).find((text) => text.includes('THE VERY'));
    expect(owner).toMatch(/\u2026$/);
  });

  it('builds prefilled LinkedIn and WhatsApp posts', () => {
    expect(shareText(wrappedData)).toContain('#GlificWrapped');
    expect(linkedInShareUrl('hi there')).toBe('https://www.linkedin.com/feed/?shareActive=true&text=hi%20there');
    expect(whatsAppShareUrl('hi there')).toBe('https://wa.me/?text=hi%20there');
  });

  it('draws a low-volume card without counts', async () => {
    const fillText = vi.fn();
    mockCanvas(
      new Proxy({ fillText }, { get: (target: any, key) => target[key] ?? (() => ({ width: 100 })), set: () => true })
    );
    await renderShareCard({ ...wrappedData, messages: 300 });
    expect(fillText).toHaveBeenCalledWith('Our chatbot journey has begun!', expect.any(Number), expect.any(Number));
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

    await waitFor(() => expect(screen.getByRole('button', { name: 'Share' })).not.toBeDisabled());
    expect(screen.queryByText('Download')).not.toBeInTheDocument();
    fireEvent.click(screen.getByText('Share'));
    expect(screen.queryByText('Download image')).not.toBeInTheDocument();
    fireEvent.click(screen.getByText('LinkedIn'));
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

    fireEvent.click(screen.getByText('Share'));
    fireEvent.click(screen.getByText('LinkedIn'));
    expect(click).toHaveBeenCalledTimes(2);
    expect(open).toHaveBeenCalledWith(expect.stringContaining('linkedin.com'), '_blank', 'noopener,noreferrer');

    fireEvent.click(screen.getByText('Share'));
    fireEvent.click(screen.getByText('WhatsApp'));
    expect(click).toHaveBeenCalledTimes(3);
    expect(open).toHaveBeenCalledWith(expect.stringContaining('wa.me'), '_blank', 'noopener,noreferrer');
    fireEvent.click(screen.getByText('Share'));
    expect(screen.queryByText('More apps')).not.toBeInTheDocument();
    fireEvent.click(screen.getByText('Download image'));
    expect(click).toHaveBeenCalledTimes(4);
    vi.useRealTimers();
  });
});
