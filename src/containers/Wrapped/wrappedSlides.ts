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
  busiestHour: number | null;
  contactsReached: number | null;
  contactsResponded: number | null;
  topFlows: { id: string; name: string; contacts: number; messages: number }[] | null;
  topTemplates: { label: string | null; sends: number }[] | null;
  topContact: { name: string | null; phone: string; messages: number } | null;
  topStaff: { name: string; messages: number } | null;
}

export type SlideArt = 'confetti' | 'bubbles' | 'people' | 'path' | 'megaphone' | 'clock' | 'trophy' | 'podium';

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
  hour?: number;
}

// Wrapped is shown in December for the current year and in January for the year just ended.
export const getWrappedYear = (now: Date = new Date()): number | null => {
  const month = now.getMonth();
  if (month === 11) return now.getFullYear();
  if (month === 0) return now.getFullYear() - 1;
  return null;
};

export const formatNumber = (value: number) => new Intl.NumberFormat().format(value);

export const hourPersona = (hour: number) => {
  if (hour >= 5 && hour < 11) return { title: t('Early birds'), emoji: '\u{1F426}' };
  if (hour >= 11 && hour < 17) return { title: t('Daytime dynamos'), emoji: '\u2600\uFE0F' };
  if (hour >= 17 && hour < 22) return { title: t('Evening hustlers'), emoji: '\u{1F306}' };
  return { title: t('Night owls'), emoji: '\u{1F989}' };
};

// Day.js has no Hindi locale loaded, so dates use Intl in the app's language.
const toLocale = (language: string) => (language.startsWith('hi') ? 'hi-IN' : 'en-IN');

const formatHour = (hour: number, language: string) =>
  new Intl.DateTimeFormat(toLocale(language), { hour: 'numeric', hour12: true }).format(new Date(2000, 0, 1, hour));

const formatDate = (date: string, language: string, options: Intl.DateTimeFormatOptions) => {
  const [year, month, day] = date.split('-').map(Number);
  return new Intl.DateTimeFormat(toLocale(language), options).format(new Date(year, month - 1, day));
};

export const buildSlides = (data: WrappedData, language = 'en'): Slide[] => {
  const slides: Slide[] = [
    {
      key: 'intro',
      art: 'confetti',
      eyebrow: t('Glific Wrapped'),
      headline: t('Your {{year}}, wrapped', { year: data.year }),
      caption: t("A year of conversations that mattered. Let's look back."),
    },
    {
      key: 'messages',
      art: 'bubbles',
      eyebrow: t('Messages'),
      value: data.messages,
      headline: t('messages exchanged with your community'),
      caption: t('{{inbound}} came in and {{outbound}} went out.', {
        inbound: formatNumber(data.inbound),
        outbound: formatNumber(data.outbound),
      }),
    },
  ];

  if (data.contactsReached) {
    slides.push({
      key: 'reach',
      art: 'people',
      eyebrow: t('Reach'),
      value: data.contactsReached,
      headline: t('people heard from you this year'),
      caption: data.contactsResponded
        ? t('{{total}} of them wrote back.', { total: formatNumber(data.contactsResponded) })
        : undefined,
    });
  } else if (data.newContacts) {
    slides.push({
      key: 'reach',
      art: 'people',
      eyebrow: t('New faces'),
      value: data.newContacts,
      headline: t('new contacts joined you this year'),
    });
  }

  const topFlow = data.topFlows?.[0];
  if (topFlow) {
    slides.push({
      key: 'flows',
      art: 'path',
      eyebrow: t('Top flow'),
      headline: topFlow.name,
      caption: t('reached {{total}} contacts', { total: formatNumber(topFlow.contacts) }),
      list: data.topFlows!.map((flow) => ({ label: flow.name, value: flow.contacts })),
    });
  } else if (data.flowsStarted) {
    slides.push({
      key: 'flows',
      art: 'path',
      eyebrow: t('Flows'),
      value: data.flowsStarted,
      headline: t('flow runs kicked off'),
      caption: t('{{total}} made it all the way to the end.', { total: formatNumber(data.flowsCompleted) }),
    });
  }

  const topTemplate = data.topTemplates?.find((template) => template.label);
  if (topTemplate) {
    slides.push({
      key: 'template',
      art: 'megaphone',
      eyebrow: t('Most sent template'),
      headline: topTemplate.label!,
      caption: t('sent {{total}} times', { total: formatNumber(topTemplate.sends) }),
    });
  } else if (data.hsm) {
    slides.push({
      key: 'template',
      art: 'megaphone',
      eyebrow: t('Templates'),
      value: data.hsm,
      headline: t('template messages sent'),
    });
  }

  if (data.busiestHour !== null && data.busiestHour !== undefined) {
    const persona = hourPersona(data.busiestHour);
    const month = data.busiestMonth ? formatDate(data.busiestMonth, language, { month: 'long' }) : null;
    slides.push({
      key: 'rhythm',
      art: 'clock',
      eyebrow: t('Your rhythm'),
      headline: `${persona.title} ${persona.emoji}`,
      caption: month
        ? t('Busiest around {{hour}}, and {{month}} was your biggest month.', {
            hour: formatHour(data.busiestHour, language),
            month,
          })
        : t('Busiest around {{hour}}.', { hour: formatHour(data.busiestHour, language) }),
      hour: data.busiestHour,
    });
  }

  if (data.busiestDay && data.busiestDayMessages) {
    slides.push({
      key: 'day',
      art: 'confetti',
      eyebrow: t('Biggest day'),
      value: data.busiestDayMessages,
      headline: t('messages on {{day}}', {
        day: formatDate(data.busiestDay, language, { day: 'numeric', month: 'long' }),
      }),
      caption: t('Your busiest day of the year.'),
    });
  }

  const famousName = data.topStaff?.name || data.topContact?.name || data.topContact?.phone;
  if (famousName) {
    slides.push({
      key: 'people',
      art: 'trophy',
      eyebrow: t('Hall of fame'),
      headline: famousName,
      caption: data.topStaff
        ? t('Your team MVP, with {{total}} replies sent by hand.', { total: formatNumber(data.topStaff.messages) })
        : t('Your most engaged contact, with {{total}} messages.', { total: formatNumber(data.topContact!.messages) }),
      list:
        data.topStaff && data.topContact
          ? [
              { label: t('Team MVP: {{name}}', { name: data.topStaff.name }), value: data.topStaff.messages },
              {
                label: t('Most engaged: {{name}}', { name: data.topContact.name || data.topContact.phone }),
                value: data.topContact.messages,
              },
            ]
          : undefined,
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
      headline: t('by messages sent this year'),
      caption: t('You were busier than most of the Glific community.'),
    });
  }

  slides.push({
    key: 'outro',
    art: 'confetti',
    eyebrow: t('Thank you'),
    headline: t('Here\u2019s to an even bigger {{year}}!', { year: data.year + 1 }),
    caption: t('Every message was a chance to make a difference. Thank you for the work you do.'),
  });

  return slides;
};
