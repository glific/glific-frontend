import { t } from 'i18next';
import GlificLogo from 'assets/images/logo/Logo.svg';
import { loadImage } from './loadImage';
import { formatNumber, isLowVolume, toLocale, WrappedData } from './wrappedSlides';

const WIDTH = 1080;
const HEIGHT = 1350;
const PAPER = '#f3f4ee';
const CARD = '#fbfcf8';
const INK = '#073f24';
const LIGHT_GREEN = '#5fd39a';
const MINT = '#c6ecd6';
const LINE = '#cfd6cd';
const SANS = 'Heebo, Roboto, Helvetica, Arial, sans-serif';
const SERIF = "'Iowan Old Style', 'Palatino Linotype', Palatino, Georgia, serif";
const MARGIN = 80;
const CARD_TOP = 230;
const CARD_BOTTOM = 1130;

interface Stat {
  value: string;
  label: string;
}

// Only org-level totals go on the card: it is posted publicly, so no beneficiary or staff names or numbers.
export const shareStats = (data: WrappedData, language = 'en'): Stat[] => {
  const stats: Stat[] = [];
  const lowVolume = isLowVolume(data);
  if (data.contactsReached && !lowVolume) {
    stats.push({ value: formatNumber(data.contactsReached, language), label: t('beneficiaries reached') });
  }
  if (data.newContacts) stats.push({ value: formatNumber(data.newContacts, language), label: t('new beneficiaries') });
  if (data.flowsStarted && !lowVolume)
    stats.push({ value: formatNumber(data.flowsStarted, language), label: t('flow runs') });
  if (data.hsm && !lowVolume) stats.push({ value: formatNumber(data.hsm, language), label: t('broadcasts sent') });
  if (data.busiestMonth) {
    const [year, month] = data.busiestMonth.split('-').map(Number);
    stats.push({
      value: new Intl.DateTimeFormat(toLocale(language), { month: 'long' }).format(new Date(year, month - 1, 1)),
      label: t('biggest month'),
    });
  }
  return stats.slice(0, 4);
};

export const shareText = (data: WrappedData, language = 'en') =>
  isLowVolume(data)
    ? t('Our {{year}} on Glific: our chatbot journey has begun! #GlificWrapped', { year: data.year })
    : t('Our {{year}} on Glific: {{messages}} messages exchanged with our community. #GlificWrapped', {
        year: data.year,
        messages: formatNumber(data.messages, language),
      });

export const shareFileName = (data: WrappedData) => `glific-wrapped-${data.year}.png`;

const fitText = (
  ctx: CanvasRenderingContext2D,
  text: string,
  font: (size: number) => string,
  size: number,
  maxWidth: number
) => {
  let fontSize = size;
  ctx.font = font(fontSize);
  while (fontSize > 20 && ctx.measureText(text).width > maxWidth) {
    fontSize -= 4;
    ctx.font = font(fontSize);
  }
};

// fitText stops shrinking at 20px, so anything still too wide is cut off with an ellipsis.
const ellipsize = (ctx: CanvasRenderingContext2D, text: string, maxWidth: number) => {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let shortened = text;
  while (shortened.length > 1 && ctx.measureText(`${shortened}\u2026`).width > maxWidth) {
    shortened = shortened.slice(0, -1);
  }
  return `${shortened.trimEnd()}\u2026`;
};

const sans = (weight: number) => (size: number) => `${weight} ${size}px ${SANS}`;
const serif = (size: number) => `400 ${size}px ${SERIF}`;

const dashedLine = (ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number) => {
  ctx.save();
  ctx.strokeStyle = LINE;
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 8]);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.restore();
};

const tag = (ctx: CanvasRenderingContext2D, text: string, x: number, y: number) => {
  ctx.font = sans(600)(28);
  ctx.fillStyle = MINT;
  ctx.fillRect(x, y, ctx.measureText(text).width + 32, 50);
  ctx.fillStyle = INK;
  ctx.fillText(text, x + 16, y + 35);
};

// A ragged strip along the whole bottom edge, matching the slides.
const tornStrip = (ctx: CanvasRenderingContext2D) => {
  const top = HEIGHT - 80;
  ctx.save();
  ctx.fillStyle = LIGHT_GREEN;
  ctx.beginPath();
  ctx.moveTo(0, HEIGHT);
  for (let x = 0, step = 0; x <= WIDTH; x += 60, step += 1) ctx.lineTo(x, top + (step % 2 ? 0 : 22) + (step % 3) * 6);
  ctx.lineTo(WIDTH, HEIGHT);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
};

const drawCard = (
  ctx: CanvasRenderingContext2D,
  data: WrappedData,
  logo: HTMLImageElement | null,
  organizationName?: string,
  language = 'en'
) => {
  const innerLeft = MARGIN + 56;
  const innerWidth = WIDTH - 2 * innerLeft;

  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.fillStyle = CARD;
  ctx.fillRect(MARGIN, CARD_TOP, WIDTH - 2 * MARGIN, CARD_BOTTOM - CARD_TOP);
  dashedLine(ctx, MARGIN, 0, MARGIN, HEIGHT);
  dashedLine(ctx, WIDTH - MARGIN, 0, WIDTH - MARGIN, HEIGHT);
  dashedLine(ctx, 0, CARD_TOP, WIDTH, CARD_TOP);
  dashedLine(ctx, 0, CARD_BOTTOM, WIDTH, CARD_BOTTOM);

  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  ctx.font = sans(900)(40);
  if (logo) {
    const logoHeight = 72;
    ctx.drawImage(logo, innerLeft, 82, (logo.width / logo.height) * logoHeight, logoHeight);
  } else {
    ctx.fillText('GLIFIC', innerLeft, 140);
  }
  const owner = (
    organizationName
      ? t("{{name}}'s {{year}}", { name: organizationName, year: data.year, interpolation: { escapeValue: false } })
      : String(data.year)
  ).toUpperCase();
  ctx.textAlign = 'right';
  fitText(ctx, owner, sans(900), 40, innerWidth - 220);
  ctx.fillText(ellipsize(ctx, owner, innerWidth - 220), WIDTH - innerLeft, 140);
  ctx.textAlign = 'left';

  tag(ctx, t('Glific Wrapped'), innerLeft, CARD_TOP + 56);

  // Low-volume orgs get a headline instead of a raw count.
  const hero = isLowVolume(data) ? t('Our chatbot journey has begun!') : formatNumber(data.messages, language);
  fitText(ctx, hero, serif, 168, innerWidth);
  ctx.fillText(hero, innerLeft - 6, CARD_TOP + 270);
  ctx.font = sans(600)(34);
  ctx.fillText(
    isLowVolume(data) ? t('Every conversation counts.') : t('messages exchanged with our community'),
    innerLeft,
    CARD_TOP + 330
  );

  const stats = shareStats(data, language);
  const columnWidth = innerWidth / 2;
  const rowTop = CARD_TOP + 400;
  dashedLine(ctx, MARGIN, rowTop, WIDTH - MARGIN, rowTop);
  stats.forEach((stat, index) => {
    const x = innerLeft + (index % 2) * columnWidth;
    const y = rowTop + 40 + Math.floor(index / 2) * 170;
    ctx.fillStyle = INK;
    fitText(ctx, stat.value, serif, 80, columnWidth - 40);
    ctx.fillText(stat.value, x, y + 80);
    ctx.globalAlpha = 0.75;
    fitText(ctx, stat.label, sans(500), 30, columnWidth - 40);
    ctx.fillText(stat.label, x, y + 128);
    ctx.globalAlpha = 1;
  });

  if (data.messagesPercentile !== null && data.messagesPercentile >= 50) {
    tag(
      ctx,
      t('Top {{percent}}% of Glific organizations', { percent: Math.max(100 - data.messagesPercentile, 1) }),
      innerLeft,
      CARD_BOTTOM - 100
    );
  }

  tornStrip(ctx);
  ctx.fillStyle = INK;
  ctx.font = sans(600)(30);
  ctx.textAlign = 'right';
  ctx.fillText('glific.org', WIDTH - innerLeft, HEIGHT - 124);
};

export const renderShareCard = async (
  data: WrappedData,
  organizationName?: string,
  language = 'en'
): Promise<Blob | null> => {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  drawCard(ctx, data, await loadImage(GlificLogo), organizationName, language);
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
};

export const downloadBlob = (blob: Blob, fileName: string) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

// Like LinkedIn, WhatsApp links carry text only, so the card is downloaded first.
export const whatsAppShareUrl = (text: string) => `https://wa.me/?text=${encodeURIComponent(text)}`;

// LinkedIn can't take an image through a link, so we save the card and open a prefilled post to attach it to.
export const linkedInShareUrl = (text: string) =>
  `https://www.linkedin.com/feed/?shareActive=true&text=${encodeURIComponent(text)}`;
