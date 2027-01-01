import type { CurrentRound, Faction, StandingRow } from '../types';
import { findSharedFighters, toRomanNumeral } from './tournament';

interface ExportPosterParams {
  roundInfo: CurrentRound;
  totalMatches: number;
  factionA: Faction;
  factionB: Faction;
  standingA?: StandingRow;
  standingB?: StandingRow;
  isPreview?: boolean;
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = candidate;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawRoundedPortrait(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  size: number,
  accent: string,
): void {
  const radius = 10;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, size, size, radius);
  ctx.clip();

  // Consistent archival paper mat for both opaque & transparent portraits
  const mat = ctx.createLinearGradient(x, y, x + size, y + size);
  mat.addColorStop(0, '#f2efe9');
  mat.addColorStop(1, '#e1ddd3');
  ctx.fillStyle = mat;
  ctx.fillRect(x, y, size, size);

  const scale = Math.max(size / img.naturalWidth, size / img.naturalHeight);
  const drawW = img.naturalWidth * scale;
  const drawH = img.naturalHeight * scale;
  ctx.drawImage(img, x + (size - drawW) / 2, y, drawW, drawH);
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(x, y, size, size, radius);
  ctx.stroke();
  ctx.restore();
}

export async function downloadVsPosterPng(params: ExportPosterParams): Promise<void> {
  const {
    roundInfo,
    totalMatches,
    factionA,
    factionB,
    standingA,
    standingB,
    isPreview = false,
  } = params;

  const width = 1200;
  const height = 675;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Base twilight canvas
  ctx.fillStyle = '#10131c';
  ctx.fillRect(0, 0, width, height);

  // Left faction wing gradient
  const gradLeft = ctx.createLinearGradient(0, 0, 560, height);
  gradLeft.addColorStop(0, factionA.accentSoft);
  gradLeft.addColorStop(0.75, 'rgba(22, 27, 40, 0.35)');
  gradLeft.addColorStop(1, 'rgba(16, 19, 28, 0.9)');
  ctx.fillStyle = gradLeft;
  ctx.fillRect(0, 64, 550, height - 124);

  // Right faction wing gradient
  const gradRight = ctx.createLinearGradient(width, 0, 640, height);
  gradRight.addColorStop(0, factionB.accentSoft);
  gradRight.addColorStop(0.75, 'rgba(22, 27, 40, 0.35)');
  gradRight.addColorStop(1, 'rgba(16, 19, 28, 0.9)');
  ctx.fillStyle = gradRight;
  ctx.fillRect(650, 64, 550, height - 124);

  // Center VS strip
  ctx.fillStyle = '#10131c';
  ctx.fillRect(550, 64, 100, height - 124);
  ctx.strokeStyle = '#273047';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(550, 64);
  ctx.lineTo(550, height - 60);
  ctx.moveTo(650, 64);
  ctx.lineTo(650, height - 60);
  ctx.stroke();

  // Outer header / footer bars
  ctx.fillStyle = 'rgba(16, 19, 28, 0.9)';
  ctx.fillRect(0, 0, width, 64);
  ctx.fillRect(0, height - 60, width, 60);
  ctx.beginPath();
  ctx.moveTo(0, 64);
  ctx.lineTo(width, 64);
  ctx.moveTo(0, height - 60);
  ctx.lineTo(width, height - 60);
  ctx.stroke();

  // Subtle accent bars at wing tops
  ctx.fillStyle = factionA.accent;
  ctx.fillRect(0, 64, 550, 4);
  ctx.fillStyle = factionB.accent;
  ctx.fillRect(650, 64, 550, 4);

  // Header text
  ctx.fillStyle = '#edeae2';
  ctx.font = '600 22px "Cormorant Garamond", Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const roundLabel = isPreview
    ? `Preview Draw — Round ${toRomanNumeral(roundInfo.round)}`
    : `Round ${toRomanNumeral(roundInfo.round)} (${roundInfo.round} of ${totalMatches})`;
  ctx.fillText(roundLabel, 42, 32);

  ctx.fillStyle = '#a8abb6';
  ctx.font = '500 16px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('Re:Zero IF Round-Robin Tournament', width - 42, 32);

  // VS emblem
  ctx.fillStyle = '#edeae2';
  ctx.font = 'italic 700 42px "Cormorant Garamond", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('vs', width / 2, height / 2);

  const [imgA, imgB] = await Promise.all([
    factionA.bannerUrl ? loadImage(factionA.bannerUrl) : Promise.resolve(null),
    factionB.bannerUrl ? loadImage(factionB.bannerUrl) : Promise.resolve(null),
  ]);

  if (imgA) {
    drawRoundedPortrait(ctx, imgA, 384, 128, 124, factionA.accent);
  }
  if (imgB) {
    drawRoundedPortrait(ctx, imgB, 692, 128, 124, factionB.accent);
  }

  // Left faction content
  ctx.textAlign = 'left';
  ctx.fillStyle = factionA.accent;
  ctx.font = 'italic 500 26px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(factionA.routeTitle, 52, 165);

  ctx.fillStyle = '#edeae2';
  ctx.font = '700 76px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(factionA.name, 52, 232, imgA ? 316 : 460);

  ctx.fillStyle = '#c5c7cf';
  ctx.font = '400 20px "Plus Jakarta Sans", system-ui, sans-serif';
  const leftLines = wrapText(
    ctx,
    factionA.members.map((m) => m.name).join(', '),
    440,
  );
  leftLines.forEach((line, idx) => {
    ctx.fillText(line, 52, 315 + idx * 32);
  });

  ctx.strokeStyle = 'rgba(255,255,255,0.1)';
  ctx.beginPath();
  ctx.moveTo(52, 505);
  ctx.lineTo(498, 505);
  ctx.stroke();

  ctx.fillStyle = '#edeae2';
  ctx.font = '600 21px "Plus Jakarta Sans", system-ui, sans-serif';
  const recA = standingA
    ? `${standingA.wins}W–${standingA.losses}L  |  ${standingA.points} pts`
    : '0W–0L  |  0 pts';
  ctx.fillText(recA, 52, 540);

  // Right faction content
  ctx.textAlign = 'right';
  ctx.fillStyle = factionB.accent;
  ctx.font = 'italic 500 26px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(factionB.routeTitle, width - 52, 165);

  ctx.fillStyle = '#edeae2';
  ctx.font = '700 76px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(factionB.name, width - 52, 232, imgB ? 316 : 460);

  ctx.fillStyle = '#c5c7cf';
  ctx.font = '400 20px "Plus Jakarta Sans", system-ui, sans-serif';
  const rightLines = wrapText(
    ctx,
    factionB.members.map((m) => m.name).join(', '),
    440,
  );
  rightLines.forEach((line, idx) => {
    ctx.fillText(line, width - 52, 315 + idx * 32);
  });

  ctx.beginPath();
  ctx.moveTo(702, 505);
  ctx.lineTo(width - 52, 505);
  ctx.stroke();

  ctx.fillStyle = '#edeae2';
  ctx.font = '600 21px "Plus Jakarta Sans", system-ui, sans-serif';
  const recB = standingB
    ? `${standingB.wins}W–${standingB.losses}L  |  ${standingB.points} pts`
    : '0W–0L  |  0 pts';
  ctx.fillText(recB, width - 52, 540);

  // Footer: fighter counts & mirror fighter callout
  const shared = findSharedFighters(factionA, factionB);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#a8abb6';
  ctx.font = '400 16px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(
    `${factionA.members.length} fighters vs ${factionB.members.length} fighters`,
    42,
    height - 30,
  );

  if (shared.sharedAllies.length > 0) {
    ctx.textAlign = 'right';
    ctx.fillStyle = '#d4af5a';
    ctx.fillText(
      `Mirror fighters: ${shared.sharedAllies.join(', ')}`,
      width - 42,
      height - 30,
    );
  }

  // Subtle frame border
  ctx.strokeStyle = '#394563';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, width - 2, height - 2);

  const filename = `rezero-round-${roundInfo.round}-${factionA.id}-vs-${factionB.id}.png`;
  const link = document.createElement('a');
  link.download = filename;
  link.href = canvas.toDataURL('image/png');
  link.click();
}
