// app/utils/exportPassportDesk.ts
// Xuất toàn bộ "Bàn Sưu Tầm Hộ Chiếu Di Sản" ra ảnh PNG độ nét cao bằng Canvas 2D thuần (không cần thư viện ngoài).

export interface ExportStampItem {
  id: number;
  title: string;
  provinceName: string;
  categoryLabel: string;
  stampCode: string;
  imageUrl: string;
  isArchived: boolean;
  archivedDate?: string;
  x: number;
  y: number;
  rot: number;
  z: number;
}

export interface ExportDeskOptions {
  deskWidth: number;
  deskHeight: number;
  stampWidth: number;
  timeStr: string;
  dateStr: string;
  litProvinces: number;
  totalProvinces: number;
  archivedCount: number;
  totalStamps: number;
  heading: string;
  subheading: string;
  locale?: string;
  stamps: ExportStampItem[];
}

const loadImageSafe = (src: string): Promise<HTMLImageElement | null> => {
  return new Promise((resolve) => {
    if (!src) return resolve(null);
    const img = new Image();
    if (!src.startsWith('data:') && !src.startsWith('/')) {
      img.crossOrigin = 'anonymous';
    }
    const timer = setTimeout(() => resolve(null), 6000);
    img.onload = () => {
      clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      clearTimeout(timer);
      resolve(null);
    };
    img.src = src;
  });
};

const drawImageCover = (
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number
) => {
  const ir = img.width / img.height;
  const br = w / h;
  let sx = 0;
  let sy = 0;
  let sw = img.width;
  let sh = img.height;
  if (ir > br) {
    sw = img.height * br;
    sx = (img.width - sw) / 2;
  } else {
    sh = img.width / br;
    sy = (img.height - sh) / 2;
  }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
};

const truncateText = (ctx: CanvasRenderingContext2D, text: string, maxW: number): string => {
  if (ctx.measureText(text).width <= maxW) return text;
  let s = text;
  while (s.length > 3 && ctx.measureText(`${s}…`).width > maxW) {
    s = s.slice(0, -1);
  }
  return `${s}…`;
};

const wrapTwoLines = (ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] => {
  const words = (text || '').split(/\s+/).filter(Boolean);
  if (!words.length) return [''];
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width <= maxW) {
      line = test;
    } else {
      if (line) lines.push(line);
      line = word;
      if (lines.length === 1) break;
    }
  }
  if (line && lines.length < 2) lines.push(truncateText(ctx, line, maxW));
  if (lines.length === 2 && words.join(' ') !== lines.join(' ')) {
    lines[1] = truncateText(ctx, lines[1], maxW);
  }
  return lines;
};

// Vẽ viền tem răng cưa thật bằng các cung tròn khoét đều 4 cạnh
const tracePerforatedRect = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  holeR = 4.2,
  step = 14
) => {
  ctx.beginPath();
  ctx.moveTo(x, y);

  // Cạnh trên
  const nx = Math.max(2, Math.round(w / step));
  const stepX = w / nx;
  for (let i = 0; i < nx; i++) {
    const cx = x + (i + 0.5) * stepX;
    ctx.lineTo(cx - holeR, y);
    ctx.arc(cx, y, holeR, Math.PI, 0, true);
  }
  ctx.lineTo(x + w, y);

  // Cạnh phải
  const ny = Math.max(2, Math.round(h / step));
  const stepY = h / ny;
  for (let i = 0; i < ny; i++) {
    const cy = y + (i + 0.5) * stepY;
    ctx.lineTo(x + w, cy - holeR);
    ctx.arc(x + w, cy, holeR, -Math.PI / 2, Math.PI / 2, true);
  }
  ctx.lineTo(x + w, y + h);

  // Cạnh dưới
  for (let i = nx - 1; i >= 0; i--) {
    const cx = x + (i + 0.5) * stepX;
    ctx.lineTo(cx + holeR, y + h);
    ctx.arc(cx, y + h, holeR, 0, Math.PI, true);
  }
  ctx.lineTo(x, y + h);

  // Cạnh trái
  for (let i = ny - 1; i >= 0; i--) {
    const cy = y + (i + 0.5) * stepY;
    ctx.lineTo(x, cy + holeR);
    ctx.arc(x, cy, holeR, Math.PI / 2, -Math.PI / 2, true);
  }
  ctx.closePath();
};

const drawAnalogClock = (ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, timeStr: string) => {
  const parts = timeStr.split(':').map((n) => Number(n) || 0);
  const hour = parts[0] || 0;
  const minute = parts[1] || 0;
  const second = parts[2] || 0;

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = '#1b2b1d';
  ctx.fill();
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = '#d9bc4a';
  ctx.stroke();

  const grad = ctx.createRadialGradient(cx, cy - r * 0.25, 2, cx, cy, r * 0.85);
  grad.addColorStop(0, '#fbf7e6');
  grad.addColorStop(1, '#e4dbb8');
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.84, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.strokeStyle = '#8b7430';
  ctx.stroke();

  for (let i = 0; i < 12; i++) {
    const ang = (i * Math.PI) / 6;
    const inner = i % 3 === 0 ? r * 0.56 : r * 0.65;
    const outer = r * 0.76;
    ctx.beginPath();
    ctx.moveTo(cx + Math.sin(ang) * inner, cy - Math.cos(ang) * inner);
    ctx.lineTo(cx + Math.sin(ang) * outer, cy - Math.cos(ang) * outer);
    ctx.lineWidth = i % 3 === 0 ? 1.8 : 1;
    ctx.strokeStyle = '#2a3524';
    ctx.stroke();
  }

  const drawHand = (deg: number, len: number, width: number, color: string) => {
    const rad = (deg * Math.PI) / 180;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.sin(rad) * len, cy - Math.cos(rad) * len);
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.strokeStyle = color;
    ctx.stroke();
  };

  drawHand(((hour % 12) + minute / 60) * 30, r * 0.42, 2.5, '#1b2817');
  drawHand((minute + second / 60) * 6, r * 0.6, 1.8, '#1b2817');
  drawHand(second * 6, r * 0.66, 1, '#b83a2d');

  ctx.beginPath();
  ctx.arc(cx, cy, 2.3, 0, Math.PI * 2);
  ctx.fillStyle = '#b83a2d';
  ctx.fill();
  ctx.restore();
};

const drawCompassRose = (ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) => {
  ctx.save();
  ctx.globalAlpha = 0.08;
  ctx.strokeStyle = '#fbe454';
  ctx.fillStyle = '#fbe454';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([6, 4]);
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.78, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(cx, cy - r * 0.92);
  ctx.lineTo(cx + r * 0.14, cy - r * 0.14);
  ctx.lineTo(cx + r * 0.92, cy);
  ctx.lineTo(cx + r * 0.14, cy + r * 0.14);
  ctx.lineTo(cx, cy + r * 0.92);
  ctx.lineTo(cx - r * 0.14, cy + r * 0.14);
  ctx.lineTo(cx - r * 0.92, cy);
  ctx.lineTo(cx - r * 0.14, cy - r * 0.14);
  ctx.closePath();
  ctx.globalAlpha = 0.06;
  ctx.fill();
  ctx.globalAlpha = 0.12;
  ctx.stroke();
  ctx.restore();
};

const drawPushPin = (ctx: CanvasRenderingContext2D, x: number, y: number, isArchived: boolean) => {
  ctx.save();
  // Bóng ghim đổ xuống tem
  ctx.beginPath();
  ctx.ellipse(x + 2, y + 6, 7, 4, 0.25, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  ctx.fill();

  // Đầu ghim
  const colorMain = isArchived ? '#c93a2f' : '#d6b61e';
  const colorLight = isArchived ? '#f47b70' : '#fff08a';
  const colorDark = isArchived ? '#7a1912' : '#7a6307';

  const g = ctx.createRadialGradient(x - 2.5, y - 3, 1, x, y, 8.5);
  g.addColorStop(0, colorLight);
  g.addColorStop(0.55, colorMain);
  g.addColorStop(1, colorDark);

  ctx.beginPath();
  ctx.arc(x, y, 8, 0, Math.PI * 2);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.stroke();

  // Điểm sáng bóng
  ctx.beginPath();
  ctx.arc(x - 2.5, y - 2.8, 2.2, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fill();
  ctx.restore();
};

export async function exportPassportDeskPng(options: ExportDeskOptions): Promise<boolean> {
  if (typeof document === 'undefined') return false;

  const scale = 2; // Retina crisp output
  const headerH = 74;
  const footerH = 44;
  const W = Math.max(780, Math.round(options.deskWidth));
  const H = headerH + Math.max(540, Math.round(options.deskHeight)) + footerH;

  const canvas = document.createElement('canvas');
  canvas.width = W * scale;
  canvas.height = H * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;
  ctx.scale(scale, scale);

  // Nền mặt bàn xanh rừng rêu
  ctx.fillStyle = '#162618';
  ctx.fillRect(0, 0, W, H);

  const glow1 = ctx.createRadialGradient(W * 0.22, headerH + 120, 20, W * 0.22, headerH + 120, W * 0.65);
  glow1.addColorStop(0, 'rgba(143, 181, 115, 0.2)');
  glow1.addColorStop(1, 'transparent');
  ctx.fillStyle = glow1;
  ctx.fillRect(0, headerH, W, H - headerH);

  const glow2 = ctx.createRadialGradient(W * 0.84, H * 0.82, 20, W * 0.84, H * 0.82, W * 0.55);
  glow2.addColorStop(0, 'rgba(251, 228, 84, 0.11)');
  glow2.addColorStop(1, 'transparent');
  ctx.fillStyle = glow2;
  ctx.fillRect(0, headerH, W, H - headerH);

  // Lưới toạ độ mảnh
  ctx.strokeStyle = 'rgba(185, 214, 162, 0.06)';
  ctx.lineWidth = 1;
  for (let gx = 0; gx < W; gx += 34) {
    ctx.beginPath();
    ctx.moveTo(gx, headerH);
    ctx.lineTo(gx, H - footerH);
    ctx.stroke();
  }
  for (let gy = headerH; gy < H - footerH; gy += 34) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(W, gy);
    ctx.stroke();
  }

  // La bàn cổ chìm & dấu mộc hộ chiếu nền
  drawCompassRose(ctx, W - 75, H - footerH - 70, 110);
  ctx.save();
  ctx.translate(W - 92, headerH + 74);
  ctx.rotate((-12 * Math.PI) / 180);
  ctx.globalAlpha = 0.14;
  ctx.strokeStyle = '#fbe454';
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.arc(0, 0, 52, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#fbe454';
  ctx.textAlign = 'center';
  ctx.font = '800 8px system-ui, sans-serif';
  ctx.fillText('VINALENS', 0, -14);
  ctx.font = '900 14px system-ui, sans-serif';
  ctx.fillText('VN · 34', 0, 5);
  ctx.font = '700 7px system-ui, sans-serif';
  ctx.fillText('PASSPORT', 0, 20);
  ctx.restore();

  // Header bar với đồng hồ Việt Nam
  ctx.fillStyle = '#111d13';
  ctx.fillRect(0, 0, W, headerH);
  ctx.strokeStyle = 'rgba(143, 181, 115, 0.28)';
  ctx.beginPath();
  ctx.moveTo(0, headerH);
  ctx.lineTo(W, headerH);
  ctx.stroke();

  drawAnalogClock(ctx, 40, headerH / 2, 22, options.timeStr);

  const isEn = options.locale === 'en';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fbe454';
  ctx.font = '800 10px system-ui, sans-serif';
  ctx.fillText(isEn ? 'VIETNAM · GMT+7' : 'VIỆT NAM · GMT+7', 74, 27);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 18px ui-monospace, SFMono-Regular, monospace';
  ctx.fillText(options.timeStr, 74, 49);
  ctx.fillStyle = 'rgba(255,255,255,0.62)';
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.fillText(options.dateStr, 174, 48);

  // Tiêu đề phải của header
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 14px system-ui, sans-serif';
  ctx.fillText(options.heading, W - 24, 32);
  ctx.fillStyle = '#cbe39b';
  ctx.font = '700 11px system-ui, sans-serif';
  ctx.fillText(options.subheading, W - 24, 51);

  // Sắp xếp tem theo z-index từ thấp lên cao
  const sorted = [...options.stamps].sort((a, b) => a.z - b.z);
  const loadedImgs = await Promise.all(sorted.map((s) => loadImageSafe(s.imageUrl)));

  const sw = options.stampWidth;
  const imgH = Math.round((sw - 22) * 0.9);
  const sh = imgH + 54;

  for (let i = 0; i < sorted.length; i++) {
    const stamp = sorted[i];
    const img = loadedImgs[i];

    ctx.save();
    const cx = stamp.x + sw / 2;
    const cy = headerH + stamp.y + sh / 2;
    ctx.translate(cx, cy);
    ctx.rotate((stamp.rot * Math.PI) / 180);

    // Đổ bóng bám sát viền tem
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.48)';
    ctx.shadowBlur = 20;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 10;
    tracePerforatedRect(ctx, -sw / 2, -sh / 2, sw, sh, 4.2, 14);
    ctx.fillStyle = '#fbfaf4';
    ctx.fill();
    ctx.restore();

    // Lõi trắng trong tem
    const ix = -sw / 2 + 11;
    const iy = -sh / 2 + 11;
    const iw = sw - 22;
    ctx.strokeStyle = 'rgba(78, 107, 56, 0.16)';
    ctx.lineWidth = 1;
    ctx.strokeRect(ix - 3, iy - 3, iw + 6, sh - 16);

    // Ảnh bên trong tem
    ctx.fillStyle = '#1f261c';
    ctx.fillRect(ix, iy, iw, imgH);
    if (img) {
      drawImageCover(ctx, img, ix, iy, iw, imgH);
    }

    // Gradient chữ dưới ảnh
    const gBot = ctx.createLinearGradient(0, iy + imgH * 0.45, 0, iy + imgH);
    gBot.addColorStop(0, 'rgba(0,0,0,0)');
    gBot.addColorStop(1, 'rgba(0,0,0,0.78)');
    ctx.fillStyle = gBot;
    ctx.fillRect(ix, iy + imgH * 0.45, iw, imgH * 0.55);

    // Category + Title trên ảnh
    ctx.textAlign = 'left';
    ctx.fillStyle = '#fbe454';
    ctx.font = '800 9px system-ui, sans-serif';
    ctx.fillText((stamp.categoryLabel || 'KHÁM PHÁ').toUpperCase(), ix + 8, iy + imgH - 34);

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 11.5px system-ui, sans-serif';
    const lines = wrapTwoLines(ctx, stamp.title, iw - 16);
    lines.forEach((ln, li) => {
      ctx.fillText(ln, ix + 8, iy + imgH - (lines.length === 2 ? 19 - li * 13 : 10));
    });

    // Dấu mộc bưu điện (đỏ vàng rực rỡ khi ĐÃ lưu trữ kỷ niệm, mờ nét đứt khi chưa đóng dấu)
    ctx.save();
    ctx.translate(ix + iw - 30, iy + 30);
    ctx.rotate((14 * Math.PI) / 180);
    ctx.beginPath();
    ctx.arc(0, 0, 23, 0, Math.PI * 2);
    if (stamp.isArchived) {
      ctx.fillStyle = 'rgba(155, 29, 24, 0.72)';
      ctx.fill();
      ctx.strokeStyle = '#fbe454';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.setLineDash([3, 2]);
      ctx.beginPath();
      ctx.arc(0, 0, 19, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#fbe454';
    } else {
      ctx.fillStyle = 'rgba(16, 28, 14, 0.32)';
      ctx.fill();
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(255,255,255,0.68)';
    }
    ctx.textAlign = 'center';
    ctx.font = '900 6px system-ui, sans-serif';
    ctx.fillText(
      stamp.isArchived ? (isEn ? 'SEALED' : 'ĐÃ LƯU') : isEn ? 'PENDING' : 'CHƯA ĐÓNG',
      0,
      -6
    );
    ctx.font = '900 8.5px system-ui, sans-serif';
    ctx.fillText(stamp.stampCode, 0, 4);
    ctx.font = '700 5.5px system-ui, sans-serif';
    ctx.fillText(stamp.archivedDate || (stamp.isArchived ? 'ARCHIVED' : isEn ? 'NO PHOTO' : 'PENDING'), 0, 12);
    ctx.restore();

    // Chân tem: Tên tỉnh + trạng thái
    ctx.textAlign = 'left';
    ctx.fillStyle = '#1f281b';
    ctx.font = '800 10.5px system-ui, sans-serif';
    ctx.fillText(stamp.provinceName, ix + 2, iy + imgH + 19);

    ctx.textAlign = 'right';
    ctx.fillStyle = stamp.isArchived ? '#9b1d18' : '#5e6057';
    ctx.font = '800 9px system-ui, sans-serif';
    ctx.fillText(
      stamp.isArchived ? (isEn ? '✓ ARCHIVED' : '✓ ĐÃ LƯU TRỮ') : isEn ? 'PENDING CHECK-IN' : 'CHƯA CHECK-IN',
      ix + iw - 2,
      iy + imgH + 19
    );

    // Ghim đinh tán gắn tem trên mặt bàn
    drawPushPin(ctx, 0, -sh / 2 + 12, stamp.isArchived);

    ctx.restore();
  }

  // Footer bản quyền lưu trữ
  ctx.fillStyle = '#111d13';
  ctx.fillRect(0, H - footerH, W, footerH);
  ctx.strokeStyle = 'rgba(143, 181, 115, 0.22)';
  ctx.beginPath();
  ctx.moveTo(0, H - footerH);
  ctx.lineTo(W, H - footerH);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#cbe39b';
  ctx.font = '700 10.5px system-ui, sans-serif';
  ctx.fillText(
    isEn
      ? `VINALENS · Heritage Passport (${options.litProvinces}/${options.totalProvinces} provinces · ${options.archivedCount}/${options.totalStamps} memories sealed)`
      : `VINALENS · Hộ Chiếu Di Sản (${options.litProvinces}/${options.totalProvinces} tỉnh · ${options.archivedCount}/${options.totalStamps} kỷ niệm đã đóng dấu)`,
    22,
    H - 17
  );
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.font = '600 10px system-ui, sans-serif';
  ctx.fillText('vinalens.pages.dev', W - 22, H - 17);

  // Tải file PNG
  const dataUrl = canvas.toDataURL('image/png');
  const link = document.createElement('a');
  const stampDate = options.dateStr.replace(/\//g, '-');
  link.download = `vinalens-ho-chieu-${stampDate}.png`;
  link.href = dataUrl;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  return true;
}
