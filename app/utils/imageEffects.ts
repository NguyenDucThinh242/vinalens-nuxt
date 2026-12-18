export interface ImageEffectOption {
  id: string;
  label: string;
  labelEn: string;
  filterClass: string;
  description: string;
  descriptionEn: string;
}

export type PostFrameRatio = 'auto' | '3:4' | '4:5' | '1:1' | '16:9' | '9:16';
export type PostFrameFit = 'cover' | 'contain';

export interface PostFrameConfig {
  effectId: string;
  ratio: PostFrameRatio;
  fit: PostFrameFit;
  x: number;
  y: number;
  zoom: number;
}

export const FRAME_RATIO_OPTIONS: Array<{
  id: PostFrameRatio;
  label: string;
  labelEn: string;
  aspectClass: string;
}> = [
  { id: 'auto', label: 'Tự động (Tỉ lệ gốc)', labelEn: 'Auto (Original)', aspectClass: '' },
  { id: '3:4', label: 'Dọc 3:4', labelEn: '3:4 Portrait', aspectClass: 'aspect-[3/4]' },
  { id: '4:5', label: 'Chuẩn 4:5', labelEn: '4:5 Social', aspectClass: 'aspect-[4/5]' },
  { id: '1:1', label: 'Vuông 1:1', labelEn: '1:1 Square', aspectClass: 'aspect-square' },
  { id: '16:9', label: 'Ngang 16:9', labelEn: '16:9 Wide', aspectClass: 'aspect-video' },
  { id: '9:16', label: 'Video dọc 9:16', labelEn: '9:16 Reels', aspectClass: 'aspect-[9/16]' },
];

export const IMAGE_EFFECTS: ImageEffectOption[] = [
  { id: 'none', label: 'Ảnh gốc', labelEn: 'Original', filterClass: '', description: 'Giữ nguyên màu sắc tự nhiên', descriptionEn: 'Natural original colors' },
  { id: 'vivid', label: 'Du lịch rực rỡ', labelEn: 'Vivid Travel', filterClass: 'saturate-125 contrast-105 brightness-105', description: 'Tăng độ tươi trời & biển', descriptionEn: 'Boost sky & sea vibrancy' },
  { id: 'warm', label: 'Nắng ấm cổ điển', labelEn: 'Warm Film', filterClass: 'sepia-[.18] saturate-125 brightness-105 contrast-95', description: 'Tông vàng nắng ấm dịu mắt', descriptionEn: 'Golden analog warmth' },
  { id: 'vintage', label: 'Hoài cổ', labelEn: 'Vintage', filterClass: 'sepia-[.35] contrast-95 brightness-95 saturate-90', description: 'Phù hợp phố cổ, di sản', descriptionEn: 'Ideal for heritage & old towns' },
  { id: 'cool', label: 'Sương mù', labelEn: 'Misty Cool', filterClass: 'hue-rotate-[-8deg] saturate-90 brightness-105 contrast-95', description: 'Dịu mắt cho vùng núi & thác', descriptionEn: 'Soft tones for mountains & waterfalls' },
  { id: 'bw', label: 'Đen trắng', labelEn: 'Monochrome', filterClass: 'grayscale contrast-125', description: 'Nghệ thuật tối giản', descriptionEn: 'Minimalist black & white' },
];

const VALID_RATIOS = new Set<PostFrameRatio>(['auto', '3:4', '4:5', '1:1', '16:9', '9:16']);

export function parsePostFrameConfig(raw?: string | null): PostFrameConfig {
  const str = (raw || 'none').trim();
  const parts = str.split('|');
  const effectId = IMAGE_EFFECTS.some((e) => e.id === parts[0]) ? parts[0]! : 'none';

  let ratio: PostFrameRatio = 'auto';
  let fit: PostFrameFit = 'cover';
  let x = 50;
  let y = 50;
  let zoom = 100;

  for (let i = 1; i < parts.length; i++) {
    const [k, v] = parts[i]!.split('=');
    if (!k || v === undefined) continue;
    if (k === 'r' && VALID_RATIOS.has(v as PostFrameRatio)) ratio = v as PostFrameRatio;
    else if (k === 'f' && (v === 'cover' || v === 'contain')) fit = v;
    else if (k === 'x') x = Math.min(100, Math.max(0, Number(v) || 50));
    else if (k === 'y') y = Math.min(100, Math.max(0, Number(v) || 50));
    else if (k === 'z') zoom = Math.min(200, Math.max(100, Number(v) || 100));
  }

  return { effectId, ratio, fit, x, y, zoom };
}

export function serializePostFrameConfig(cfg: Partial<PostFrameConfig>): string {
  const effectId = cfg.effectId || 'none';
  const ratio = cfg.ratio || 'auto';
  const fit = cfg.fit || 'cover';
  const x = Math.round(cfg.x ?? 50);
  const y = Math.round(cfg.y ?? 50);
  const zoom = Math.round(cfg.zoom ?? 100);

  if (ratio === 'auto' && fit === 'cover' && x === 50 && y === 50 && zoom === 100) {
    return effectId;
  }
  return `${effectId}|r=${ratio}|f=${fit}|x=${x}|y=${y}|z=${zoom}`;
}

export function getEffectFilterClass(rawEffect?: string | null): string {
  const { effectId } = parsePostFrameConfig(rawEffect);
  return IMAGE_EFFECTS.find((e) => e.id === effectId)?.filterClass || '';
}

export function getFrameAspectClass(rawEffect?: string | null): string {
  const { ratio } = parsePostFrameConfig(rawEffect);
  return FRAME_RATIO_OPTIONS.find((r) => r.id === ratio)?.aspectClass || '';
}

export function getFrameMediaStyle(rawEffect?: string | null): Record<string, string> {
  const { ratio, fit, x, y, zoom } = parsePostFrameConfig(rawEffect);
  const style: Record<string, string> = {};
  if (ratio !== 'auto' && fit === 'cover') {
    style.objectPosition = `${x}% ${y}%`;
  }
  if (zoom > 100) {
    style.transform = `scale(${(zoom / 100).toFixed(2)})`;
    style.transformOrigin = `${x}% ${y}%`;
  }
  return style;
}
