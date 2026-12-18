export type PostCategoryKey =
  | 'for-you'
  | 'lang-nghe'
  | 'am-thuc'
  | 'di-san'
  | 'con-nguoi'
  | 'trai-nghiem'
  | 'le-hoi'
  | 'su-kien';

export interface PostCategoryOption {
  key: PostCategoryKey;
  label: string;
  labelEn: string;
}

export const POST_CATEGORIES: PostCategoryOption[] = [
  { key: 'for-you', label: 'Dành cho bạn (Khám phá)', labelEn: 'For You (Discover)' },
  { key: 'lang-nghe', label: 'Làng nghề', labelEn: 'Craft Villages' },
  { key: 'am-thuc', label: 'Ẩm thực', labelEn: 'Cuisine' },
  { key: 'di-san', label: 'Di sản', labelEn: 'Heritage' },
  { key: 'con-nguoi', label: 'Con người', labelEn: 'People' },
  { key: 'trai-nghiem', label: 'Trải nghiệm', labelEn: 'Experiences' },
  { key: 'le-hoi', label: 'Lễ hội', labelEn: 'Festivals' },
  { key: 'su-kien', label: 'Sự kiện nổi bật', labelEn: 'Featured Events' },
];
