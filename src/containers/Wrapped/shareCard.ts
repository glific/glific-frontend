import { t } from 'i18next';
import { formatNumber, hourPersona, WrappedData } from './wrappedSlides';

const WIDTH = 1080;
const HEIGHT = 1350;
const FOREST = '#073f24';
const LIGHT_GREEN = '#5fd39a';
const WHITE = '#ffffff';
const FONT = 'Heebo, Roboto, Helvetica, Arial, sans-serif';

interface Stat {
  value: string;
  label: string;
}

// Only org-level totals go on the card: it is posted publicly, so no contact or staff names.
export const shareStats = (data: WrappedData): Stat[] => {
  const stats: Stat[] = [];
  if (data.contactsReached) {
    stats.push({ value: formatNumber(data.contactsReached), label: t('people reached') });
  } else if (data.newContacts) {
    stats.push({ value: formatNumber(data.newContacts), label: t('new contacts') });
  }
  if (data.flowsStarted) stats.push({ value: formatNumber(data.flowsStarted), label: t('flow runs') });
  if (data.hsm) stats.push({ value: formatNumber(data.hsm), label: t('templates sent') });
  if (data.busiestHour !== null && data.busiestHour !== undefined) {
    const persona = hourPersona(data.busiestHour);
    stats.push({ value: persona.emoji, label: persona.title });
  }
  return stats.slice(0, 4);
};

export const shareText = (data: WrappedData) =>
  t('Our {{year}} on Glific: {{messages}} messages exchanged with our community. #GlificWrapped', {
    year: data.year,
    messages: formatNumber(data.messages),
  });

export const shareFileName = (data: WrappedData) => `glific-wrapped-${data.year}.png`;

const fitText = (ctx: CanvasRenderingContext2D, text: string, weight: number, size: number, maxWidth: number) => {
  let fontSize = size;
  ctx.font = `${weight} ${fontSize}px ${FONT}`;
  while (fontSize > 20 && ctx.measureText(text).width > maxWidth) {
    fontSize -= 4;
    ctx.font = `${weight} ${fontSize}px ${FONT}`;
  }
};

const roundedRect = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
};

const drawCard = (ctx: CanvasRenderingContext2D, data: WrappedData) => {
  ctx.fillStyle = FOREST;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Decorative shapes, matching the slideshow's intro art.
  ctx.fillStyle = LIGHT_GREEN;
  ctx.beginPath();
  ctx.arc(930, 170, 230, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.translate(720, 330);
  ctx.rotate(0.25);
  ctx.strokeStyle = WHITE;
  ctx.lineWidth = 14;
  roundedRect(ctx, -70, -70, 140, 140, 24);
  ctx.stroke();
  ctx.restore();

  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';

  ctx.strokeStyle = WHITE;
  ctx.lineWidth = 3;
  ctx.font = `700 28px ${FONT}`;
  const pill = t('Glific Wrapped').toUpperCase();
  const pillWidth = ctx.measureText(pill).width + 48;
  roundedRect(ctx, 80, 90, pillWidth, 60, 30);
  ctx.stroke();
  ctx.fillStyle = WHITE;
  ctx.fillText(pill, 104, 130);

  ctx.font = `800 220px ${FONT}`;
  ctx.fillText(String(data.year), 72, 420);

  ctx.fillStyle = LIGHT_GREEN;
  fitText(ctx, formatNumber(data.messages), 800, 150, WIDTH - 160);
  ctx.fillText(formatNumber(data.messages), 76, 620);
  ctx.fillStyle = WHITE;
  ctx.font = `500 40px ${FONT}`;
  ctx.fillText(t('messages exchanged with our community'), 80, 680);

  const stats = shareStats(data);
  const tileWidth = (WIDTH - 160 - 24) / 2;
  const tileHeight = 190;
  stats.forEach((stat, index) => {
    const x = 80 + (index % 2) * (tileWidth + 24);
    const y = 750 + Math.floor(index / 2) * (tileHeight + 24);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    roundedRect(ctx, x, y, tileWidth, tileHeight, 28);
    ctx.fill();
    ctx.fillStyle = WHITE;
    fitText(ctx, stat.value, 800, 72, tileWidth - 64);
    ctx.fillText(stat.value, x + 32, y + 100);
    ctx.globalAlpha = 0.75;
    fitText(ctx, stat.label, 500, 30, tileWidth - 64);
    ctx.fillText(stat.label, x + 32, y + 150);
    ctx.globalAlpha = 1;
  });

  if (data.messagesPercentile !== null && data.messagesPercentile >= 50) {
    const badge = t('Top {{percent}}% of Glific organizations', {
      percent: Math.max(100 - data.messagesPercentile, 1),
    });
    ctx.font = `700 30px ${FONT}`;
    const badgeWidth = ctx.measureText(badge).width + 56;
    ctx.fillStyle = LIGHT_GREEN;
    roundedRect(ctx, 80, 1200, badgeWidth, 64, 32);
    ctx.fill();
    ctx.fillStyle = FOREST;
    ctx.fillText(badge, 108, 1243);
  }

  ctx.fillStyle = WHITE;
  ctx.globalAlpha = 0.75;
  ctx.font = `500 28px ${FONT}`;
  ctx.textAlign = 'right';
  ctx.fillText('glific.org', WIDTH - 80, 1243);
  ctx.globalAlpha = 1;
};

export const renderShareCard = (data: WrappedData): Promise<Blob | null> => {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) return Promise.resolve(null);

  drawCard(ctx, data);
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

// LinkedIn can't take an image through a link, so we save the card and open a prefilled post to attach it to.
export const linkedInShareUrl = (text: string) =>
  `https://www.linkedin.com/feed/?shareActive=true&text=${encodeURIComponent(text)}`;
