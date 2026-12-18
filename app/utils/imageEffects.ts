export interface ImageEffectOption {
  id: string;
  label: string;
  labelEn: string;
  filterClass: string;
  description: string;
  descriptionEn: string;
}

export const IMAGE_EFFECTS: ImageEffectOption[] = [
  { id: 'none', label: 'Ảnh gốc', labelEn: 'Original', filterClass: '', description: 'Giữ nguyên màu sắc tự nhiên', descriptionEn: 'Natural original colors' },
  { id: 'vivid', label: 'Du lịch rực rỡ', labelEn: 'Vivid Travel', filterClass: 'saturate-125 contrast-105 brightness-105', description: 'Tăng độ tươi trời & biển', descriptionEn: 'Boost sky & sea vibrancy' },
  { id: 'warm', label: 'Nắng ấm cổ điển', labelEn: 'Warm Film', filterClass: 'sepia-[.18] saturate-125 brightness-105 contrast-95', description: 'Tông vàng nắng ấm dịu mắt', descriptionEn: 'Golden analog warmth' },
  { id: 'vintage', label: 'Hoài cổ', labelEn: 'Vintage', filterClass: 'sepia-[.35] contrast-95 brightness-95 saturate-90', description: 'Phù hợp phố cổ, di sản', descriptionEn: 'Ideal for heritage & old towns' },
  { id: 'cool', label: 'Sương mù', labelEn: 'Misty Cool', filterClass: 'hue-rotate-[-8deg] saturate-90 brightness-105 contrast-95', description: 'Dịu mắt cho vùng núi & thác', descriptionEn: 'Soft tones for mountains & waterfalls' },
  { id: 'bw', label: 'Đen trắng', labelEn: 'Monochrome', filterClass: 'grayscale contrast-125', description: 'Nghệ thuật tối giản', descriptionEn: 'Minimalist black & white' },
];

export function getEffectFilterClass(effectId?: string | null): string {
  return IMAGE_EFFECTS.find((e) => e.id === effectId)?.filterClass || '';
}
