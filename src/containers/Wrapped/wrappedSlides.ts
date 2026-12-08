import { t } from 'i18next';

export interface WrappedData {
  year: number;
  messages: number;
  inbound: number;
  outbound: number;
  hsm: number;
  newContacts: number;
  flowsStarted: number;
  flowsCompleted: number;
  messagesPercentile: number | null;
  busiestMonth: string | null;
  busiestMonthMessages: number | null;
  busiestDay: string | null;
  busiestDayMessages: number | null;
  contactsReached: number | null;
  topFlows: { name: string; contacts: number }[] | null;
  topTemplates: { label: string | null; sends: number }[] | null;
  topContact: { name: string | null; phone: string; messages: number } | null;
  topStaff: { name: string; messages: number } | null;
}

export type SlideArt = 'confetti' | 'bubbles' | 'people' | 'path' | 'megaphone' | 'calendar' | 'trophy' | 'podium';

export interface Slide {
  key: string;
  art: SlideArt;
  eyebrow: string;
  value?: number;
  prefix?: string;
  suffix?: string;
  headline: string;
  caption?: string;
  list?: { label: string; value: number }[];
}

// A year covers 1 January to 30 November and is final from 2 December, so Wrapped is shown from
// then until the end of January.
export const getWrappedYear = (now: Date = new Date()): number | null => {
  const month = now.getMonth();
  if (month === 11) return now.getDate() >= 2 ? now.getFullYear() : null;
  if (month === 0) return now.getFullYear() - 1;
  return null;
};

// Numbers and dates both follow the app's language, not the browser's.
export const toLocale = (language = 'en') => (language.startsWith('hi') ? 'hi-IN' : 'en-IN');

export const formatNumber = (value: number, language = 'en') => new Intl.NumberFormat(toLocale(language)).format(value);

// Below this, raw counts can feel small, so the slides celebrate the start instead of showing numbers.
const LOW_VOLUME_MESSAGES = 1000;

export const isLowVolume = (data: WrappedData) => data.messages < LOW_VOLUME_MESSAGES;

const formatDate = (date: string, language: string, options: Intl.DateTimeFormatOptions) => {
  const [year, month, day] = date.split('-').map(Number);
  return new Intl.DateTimeFormat(toLocale(language), options).format(new Date(year, month - 1, day));
};

export const buildSlides = (data: WrappedData, language = 'en'): Slide[] => {
  const lowVolume = isLowVolume(data);
  const slides: Slide[] = [
    {
      key: 'intro',
      art: 'confetti',
      eyebrow: t('Glific Wrapped'),
      headline: t('Your {{year}}, wrapped', { year: data.year }),
      caption: t("A year of conversations that mattered. Let's look back."),
    },
  ];

  if (lowVolume) {
    slides.push({
      key: 'messages',
      art: 'bubbles',
      eyebrow: t('Messages'),
      headline: t('Your chatbot journey has begun!'),
      caption: t('Every conversation counts, and this is only the start. We believe in you!'),
    });
  } else {
    slides.push({
      key: 'messages',
      art: 'bubbles',
      eyebrow: t('Messages'),
      value: data.messages,
      headline: t('messages exchanged with your community'),
      list: [
        { label: t('Incoming'), value: data.inbound },
        { label: t('Outgoing'), value: data.outbound },
      ],
    });
  }

  const newBeneficiaries = data.newContacts
    ? t('{{total}} new beneficiaries joined you this year.', { total: formatNumber(data.newContacts, language) })
    : undefined;
  if (data.contactsReached) {
    slides.push({
      key: 'reach',
      art: 'people',
      eyebrow: t('Reach'),
      value: data.contactsReached,
      headline: t('beneficiaries heard from you this year'),
      caption: newBeneficiaries,
    });
  } else if (data.newContacts) {
    slides.push({
      key: 'reach',
      art: 'people',
      eyebrow: t('Growth'),
      value: data.newContacts,
      headline: t('new beneficiaries joined you this year'),
    });
  }

  const topFlow = data.topFlows?.[0];
  if (topFlow) {
    slides.push({
      key: 'flows',
      art: 'path',
      eyebrow: t('Top flow'),
      headline: topFlow.name,
      caption: t('reached {{total}} beneficiaries', { total: formatNumber(topFlow.contacts, language) }),
      list: data.topFlows!.map((flow) => ({ label: flow.name, value: flow.contacts })),
    });
  } else if (data.flowsStarted && !lowVolume) {
    slides.push({
      key: 'flows',
      art: 'path',
      eyebrow: t('Flows'),
      value: data.flowsStarted,
      headline: t('flow runs kicked off'),
      caption: t('{{total}} made it all the way to the end.', { total: formatNumber(data.flowsCompleted, language) }),
    });
  }

  const topTemplate = data.topTemplates?.find((template) => template.label);
  if (topTemplate) {
    slides.push({
      key: 'broadcast',
      art: 'megaphone',
      eyebrow: t('Most sent broadcast'),
      headline: topTemplate.label!,
      caption: t('sent {{total}} times', { total: formatNumber(topTemplate.sends, language) }),
    });
  } else if (data.hsm && !lowVolume) {
    slides.push({
      key: 'broadcast',
      art: 'megaphone',
      eyebrow: t('Broadcasts'),
      value: data.hsm,
      headline: t('broadcasts sent'),
    });
  }

  if (data.busiestMonth) {
    const month = formatDate(data.busiestMonth, language, { month: 'long' });
    slides.push({
      key: 'month',
      art: 'calendar',
      eyebrow: t('Biggest month'),
      headline: month,
      caption:
        data.busiestMonthMessages && !lowVolume
          ? t('{{total}} messages in your busiest month.', { total: formatNumber(data.busiestMonthMessages, language) })
          : t('{{month}} was your busiest month.', { month }),
    });
  }

  if (data.busiestDay) {
    const day = formatDate(data.busiestDay, language, { day: 'numeric', month: 'long' });
    slides.push({
      key: 'day',
      art: 'confetti',
      eyebrow: t('Biggest day'),
      headline: day,
      caption:
        data.busiestDayMessages && !lowVolume
          ? t('{{total}} messages on your busiest day of the year.', {
              total: formatNumber(data.busiestDayMessages, language),
            })
          : t('Your busiest day of the year.'),
    });
  }

  // Shown only inside Glific: these names never go on the shared card or post.
  const beneficiaryName = data.topContact?.name || data.topContact?.phone;
  const champions = [
    data.topStaff?.name && {
      label: t('Most active staff member: {{name}}', {
        name: data.topStaff.name,
        interpolation: { escapeValue: false },
      }),
      value: data.topStaff.messages,
    },
    beneficiaryName && {
      label: t('Most engaged beneficiary: {{name}}', { name: beneficiaryName, interpolation: { escapeValue: false } }),
      value: data.topContact!.messages,
    },
  ].filter(Boolean) as { label: string; value: number }[];
  if (champions.length) {
    slides.push({
      key: 'people',
      art: 'trophy',
      eyebrow: t('Hall of fame'),
      headline: t('Your champions'),
      list: champions,
    });
  }

  if (data.messagesPercentile !== null && data.messagesPercentile >= 50) {
    slides.push({
      key: 'percentile',
      art: 'podium',
      eyebrow: t('Among Glific organizations'),
      value: Math.max(100 - data.messagesPercentile, 1),
      prefix: t('Top'),
      suffix: '%',
      headline: t('by messages this year'),
      caption: t('You were busier than most of the Glific community.'),
    });
  }

  slides.push({
    key: 'outro',
    art: 'confetti',
    eyebrow: t('Thank you'),
    headline: t('Here’s to an even bigger {{year}}!', { year: data.year + 1 }),
    caption: t('Every message was a chance to make a difference. Thank you for the work you do.'),
  });

  return slides;
};
