export interface ImageEffectOption {
  id: string;
  label: string;
  filterClass: string;
  description: string;
}

export const IMAGE_EFFECTS: ImageEffectOption[] = [
  { id: 'none', label: 'Ảnh gốc', filterClass: '', description: 'Giữ nguyên màu sắc tự nhiên' },
  { id: 'vivid', label: 'Du lịch rực rỡ', filterClass: 'saturate-125 contrast-105 brightness-105', description: 'Tăng độ tươi trời & biển' },
  { id: 'warm', label: 'Nắng ấm (Film)', filterClass: 'sepia-[.18] saturate-125 brightness-105 contrast-95', description: 'Tông vàng nắng ấm kiểu máy film' },
  { id: 'vintage', label: 'Hoài cổ', filterClass: 'sepia-[.35] contrast-95 brightness-95 saturate-90', description: 'Phù hợp phố cổ, di sản' },
  { id: 'cool', label: 'Sương mù', filterClass: 'hue-rotate-[-8deg] saturate-90 brightness-105 contrast-95', description: 'Dịu mắt cho vùng núi & thác' },
  { id: 'bw', label: 'Đen trắng', filterClass: 'grayscale contrast-125', description: 'Nghệ thuật tối giản' },
];

export function getEffectFilterClass(effectId?: string | null): string {
  return IMAGE_EFFECTS.find((e) => e.id === effectId)?.filterClass || '';
}
