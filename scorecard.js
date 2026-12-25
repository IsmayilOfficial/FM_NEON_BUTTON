function roundedRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

export function renderScoreCardDataUrl(summary) {
  const w = 1200;
  const h = 630;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  const neon = summary.neon || '#14ff62';
  const rgb = summary.rgb || '20, 255, 98';
  const bg = summary.bg || '#1a111a';

  // Background base
  ctx.fillStyle = '#0a0c13';
  ctx.fillRect(0, 0, w, h);

  const grad = ctx.createRadialGradient(w * 0.5, h * 0.36, 40, w * 0.5, h * 0.45, 760);
  grad.addColorStop(0, `rgba(${rgb}, 0.24)`);
  grad.addColorStop(0.5, bg);
  grad.addColorStop(1, '#090b10');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Horizon equalizer + retro floor grid
  const horizonY = 435;
  ctx.save();
  const bars = 36;
  const eqW = 980;
  const startX = (w - eqW) / 2;
  const gap = 5;
  const bw = (eqW - gap * (bars - 1)) / bars;
  for (let i = 0; i < bars; i++) {
    const wave = 0.25 + 0.65 * Math.abs(Math.sin(i * 0.42 + 0.6) * Math.cos(i * 0.17));
    const bh = 12 + wave * 68;
    ctx.fillStyle = `rgba(${rgb}, ${0.14 + wave * 0.26})`;
    ctx.fillRect(startX + i * (bw + gap), horizonY - bh, bw, bh);
  }

  ctx.strokeStyle = `rgba(${rgb}, 0.38)`;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, horizonY);
  ctx.lineTo(w, horizonY);
  ctx.stroke();

  for (let i = -12; i <= 12; i++) {
    ctx.strokeStyle = `rgba(${rgb}, 0.14)`;
    ctx.beginPath();
    ctx.moveTo(w / 2 + i * 26, horizonY);
    ctx.lineTo(w / 2 + i * 112, h);
    ctx.stroke();
  }
  for (let r = 1; r <= 6; r++) {
    const y = horizonY + Math.pow(r / 6, 1.9) * (h - horizonY);
    ctx.strokeStyle = `rgba(${rgb}, ${0.08 + (r / 6) * 0.16})`;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  ctx.restore();

  // Main card frame
  ctx.save();
  roundedRect(ctx, 56, 48, w - 112, h - 96, 26);
  ctx.fillStyle = 'rgba(13, 15, 23, 0.78)';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = neon;
  ctx.shadowColor = `rgba(${rgb}, 0.55)`;
  ctx.shadowBlur = 24;
  ctx.stroke();
  ctx.restore();

  // Top header line
  ctx.save();
  ctx.fillStyle = neon;
  ctx.font = '700 22px "JetBrains Mono", monospace';
  ctx.fillText('NEON PULSE', 102, 114);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(summary.modeLabel, w - 102, 114);
  ctx.restore();

  // Player & status line
  ctx.save();
  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 18px "JetBrains Mono", monospace';
  ctx.fillText(`PLAYER ${summary.initials || 'ACE'}`, 102, 158);
  if (summary.kicker) {
    ctx.fillStyle = '#ffd43b';
    ctx.textAlign = 'right';
    ctx.fillText(summary.kicker.toUpperCase(), w - 102, 158);
  }
  ctx.restore();

  // Center neon score readout
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 16px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('FINAL SCORE', w / 2, 214);

  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = `rgba(${rgb}, 0.8)`;
  ctx.shadowBlur = 28;
  ctx.font = '700 96px "JetBrains Mono", monospace';
  ctx.fillText(Number(summary.score || 0).toLocaleString(), w / 2, 304);
  ctx.restore();

  // 4-column metric bar
  const metrics = [
    { label: 'MAX COMBO', val: `${summary.maxCombo || 0}x` },
    { label: 'PERFECT RATE', val: `${summary.accuracy || 0}%` },
    { label: summary.fourthLabel || 'PHASE', val: String(summary.fourthVal || '1') },
    { label: 'TOTAL HITS', val: String(summary.hits || 0) }
  ];

  const boxY = 356;
  const boxW = 224;
  const boxGap = 24;
  const startBoxX = (w - (boxW * 4 + boxGap * 3)) / 2;

  metrics.forEach((m, i) => {
    const bx = startBoxX + i * (boxW + boxGap);
    ctx.save();
    roundedRect(ctx, bx, boxY, boxW, 102, 14);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 13px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(m.label, bx + boxW / 2, boxY + 36);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 28px "JetBrains Mono", monospace';
    ctx.fillText(m.val, bx + boxW / 2, boxY + 76);
    ctx.restore();
  });

  // Bottom signature row
  ctx.save();
  ctx.fillStyle = '#94a3b8';
  ctx.font = '500 15px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(`Skin: ${summary.skinName}  ·  Arena: ${summary.themeName}`, 102, 536);

  ctx.textAlign = 'right';
  ctx.fillStyle = neon;
  ctx.font = '600 15px "JetBrains Mono", monospace';
  ctx.fillText(summary.footerNote || 'LOCAL ARCADE RECORD', w - 102, 536);
  ctx.restore();

  return canvas.toDataURL('image/png');
}

export async function shareOrDownloadScoreCard(dataUrl, filename) {
  try {
    if (navigator.share && navigator.canShare) {
      const resp = await fetch(dataUrl);
      const blob = await resp.blob();
      const file = new File([blob], filename, { type: 'image/png' });
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: 'Neon Pulse Score Card',
          text: 'Check out my Neon Pulse score!',
          files: [file]
        });
        return 'shared';
      }
    }
  } catch {
    // User canceled native share or share unsupported — fall through to download
  }

  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  return 'downloaded';
}
