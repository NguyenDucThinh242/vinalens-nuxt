<!--app/pages/favorites.vue-->
<script setup lang="ts">
import { push } from 'notivue';
import { exportPassportDeskPng } from '~/utils/exportPassportDesk';
import { localizeCategoryLabel, localizeRegionName, localizeSector } from '~/utils/localeFormat';
import { computeJourneyStats, resolvePinProvince, resolveProvinceFromText } from '~/utils/travelMap';

const { removeFromList, toggleWishlist, wishlist, loadWishlist } = useWishlist();
const { name } = useAppConfig().site;
const localePath = useLocalePath();
const { locale, t } = useI18n();

useHead(() => ({
  title: locale.value === 'en' ? `Heritage Passport Desk - ${name}` : `Bàn Hộ Chiếu Di Sản - ${name}`,
  meta: [{ name: 'description', content: t('favorites.page_desc', { name }) }],
}));

// ==================== ĐỒNG HỒ GIỜ VIỆT NAM (GMT+7) ====================
const vnNow = ref(new Date());
let clockTimer: ReturnType<typeof setInterval> | null = null;

const getVnParts = (date: Date) => {
  const fmt = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Ho_Chi_Minh',
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
  const map: Record<string, string> = {};
  for (const part of fmt.formatToParts(date)) {
    map[part.type] = part.value;
  }
  const hour = Number(map.hour || 0);
  const minute = Number(map.minute || 0);
  const second = Number(map.second || 0);
  return {
    hour,
    minute,
    second,
    timeStr: `${map.hour || '00'}:${map.minute || '00'}:${map.second || '00'}`,
    dateStr: `${map.day || '01'}/${map.month || '01'}/${map.year || '2026'}`,
    shortDateStr: `${map.day || '01'}/${map.month || '01'}/${String(map.year || '2026').slice(-2)}`,
    hourDeg: ((hour % 12) + minute / 60) * 30,
    minuteDeg: (minute + second / 60) * 6,
    secondDeg: second * 6,
  };
};

const vnClock = computed(() => getVnParts(vnNow.value));

// ==================== LƯU TRỮ ẢNH KỶ NIỆM CÁ NHÂN (CHECK-IN ĐÓNG DẤU TEM) ====================
interface MemoryRecord {
  imageDataUrl: string;
  archivedDate: string;
  showOriginal?: boolean;
}

const MEMORY_STORAGE_KEY = 'vinalens_passport_memories_v1';
const memoryMap = reactive<Record<string, MemoryRecord>>({});
const justStampedId = ref<string | null>(null);
const uploadTargetId = ref<string | null>(null);
const fileInputRef = ref<HTMLInputElement | null>(null);
const isExporting = ref(false);

const loadMemories = () => {
  if (!import.meta.client) return;
  try {
    const raw = localStorage.getItem(MEMORY_STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    for (const k of Object.keys(parsed || {})) {
      if (parsed[k]?.imageDataUrl) {
        memoryMap[k] = parsed[k];
      }
    }
  } catch {
    // Bỏ qua lỗi đọc localStorage
  }
};

const saveMemories = () => {
  if (!import.meta.client) return;
  try {
    localStorage.setItem(MEMORY_STORAGE_KEY, JSON.stringify(memoryMap));
  } catch {
    push.error(
      locale.value === 'en'
        ? 'Browser storage is full. Please remove an old memory photo.'
        : 'Bộ nhớ trình duyệt đã đầy. Hãy xoá bớt 1 ảnh kỷ niệm cũ rồi thử lại nhé.'
    );
  }
};

const getMemory = (id: number | string) => memoryMap[String(id)] || null;
const isArchivedStamp = (id: number | string) => Boolean(memoryMap[String(id)]?.imageDataUrl);

const getDisplayImage = (product: any) => {
  const mem = getMemory(product.databaseId);
  if (mem?.imageDataUrl && !mem.showOriginal) return mem.imageDataUrl;
  return product.image?.sourceUrl || '';
};

const shouldShowVideo = (product: any) => {
  const mem = getMemory(product.databaseId);
  if (mem?.imageDataUrl && !mem.showOriginal) return false;
  return Boolean(product.videoUrl);
};

const toggleMemorySource = (product: any) => {
  const key = String(product.databaseId);
  if (!memoryMap[key]) return;
  memoryMap[key].showOriginal = !memoryMap[key].showOriginal;
  saveMemories();
};

const removeMemory = (product: any) => {
  const key = String(product.databaseId);
  if (!memoryMap[key]) return;
  delete memoryMap[key];
  saveMemories();
  push.info(
    locale.value === 'en'
      ? 'Memory photo removed. Stamp reverted to pending.'
      : 'Đã gỡ ảnh kỷ niệm. Tem trở về trạng thái chưa đóng dấu.'
  );
};

const compressImageFile = (file: File, maxDim = 920, quality = 0.78): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('read_failed'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('img_failed'));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('canvas_failed'));
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
};

const triggerMemoryUpload = (product: any) => {
  uploadTargetId.value = String(product.databaseId);
  if (fileInputRef.value) {
    fileInputRef.value.value = '';
    fileInputRef.value.click();
  }
};

const onMemoryFileSelected = async (e: Event) => {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  const targetId = uploadTargetId.value;
  if (!file || !targetId) return;

  if (!file.type.startsWith('image/')) {
    push.warning(locale.value === 'en' ? 'Please choose an image file.' : 'Vui lòng chọn file ảnh (JPG, PNG, WEBP).');
    return;
  }

  try {
    const dataUrl = await compressImageFile(file);
    memoryMap[targetId] = {
      imageDataUrl: dataUrl,
      archivedDate: vnClock.value.shortDateStr,
      showOriginal: false,
    };
    saveMemories();

    // Đưa tem vừa đóng dấu lên trên cùng + chạy hiệu ứng đóng mộc
    topZ.value += 1;
    if (stampPositions[targetId]) {
      stampPositions[targetId].z = topZ.value;
      saveDeskPositions();
    }
    justStampedId.value = targetId;
    setTimeout(() => {
      if (justStampedId.value === targetId) justStampedId.value = null;
    }, 900);

    push.success(
      locale.value === 'en'
        ? 'Memory saved! Your passport stamp is officially sealed.'
        : 'Đã lưu ảnh kỷ niệm! Con tem đã chính thức được đóng dấu hộ chiếu.'
    );
  } catch {
    push.error(locale.value === 'en' ? 'Could not read that image.' : 'Không đọc được ảnh này, bạn thử chọn ảnh khác nhé.');
  } finally {
    uploadTargetId.value = null;
  }
};

// ==================== NHÃN DANH MỤC TIẾNG VIỆT ĐẸP ====================
const CATEGORY_VI_MAP: Record<string, string> = {
  'for-you': 'Khám phá',
  'am-thuc': 'Ẩm thực',
  'su-kien': 'Sự kiện',
  'lang-nghe': 'Làng nghề',
  'di-san': 'Di sản',
  'con-nguoi': 'Con người',
  'trai-nghiem': 'Trải nghiệm',
  'le-hoi': 'Lễ hội',
  'luu-tru': 'Lưu trú',
};

const formatStampCategory = (product: any) => {
  const rawSlug = String(product.category || '').toLowerCase().trim();
  const label = product.categoryLabel || CATEGORY_VI_MAP[rawSlug] || localizeCategoryLabel(rawSlug, locale.value);
  if (locale.value === 'en') return localizeCategoryLabel(rawSlug || label, 'en');
  return CATEGORY_VI_MAP[rawSlug] || (label.includes('-') ? label.replace(/-/g, ' ') : label);
};

// ==================== DỮ LIỆU & TRẠNG THÁI ====================
const selectedProvinceSlug = ref<string>('');
const hoveredProvinceSlug = ref<string>('');
const savingSuggestionSlug = ref<string | null>(null);
const viewMode = ref<'desk' | 'album'>('desk');

const { data: bizData } = await useFetch<any>('/api/businesses');
const allBusinesses = computed<any[]>(() => bizData.value?.businesses || []);

const { data: feedData } = await useFetch<any>('/api/products', {
  query: { perPage: 120 },
  server: false,
});
const allFeedPosts = computed<any[]>(() => feedData.value?.products?.nodes || feedData.value?.nodes || []);

const journeyStats = computed(() => computeJourneyStats(wishlist.value));
const stampedCountsBySlug = computed<Record<string, number>>(() => {
  const counts: Record<string, number> = {};
  for (const item of wishlist.value) {
    if (!isArchivedStamp(item.databaseId)) continue;
    const match = resolvePinProvince(item);
    if (match?.province.slug) {
      counts[match.province.slug] = (counts[match.province.slug] || 0) + 1;
    }
  }
  return counts;
});
const archivedCount = computed(() => wishlist.value.filter((i) => isArchivedStamp(i.databaseId)).length);
const passportProgressPct = computed(() => {
  if (!wishlist.value.length) return 0;
  return Math.round((archivedCount.value / wishlist.value.length) * 100);
});

// Nhóm ghim theo Tỉnh (Bắc → Nam)
const groupedClusters = computed(() => {
  const map = new Map<
    string,
    {
      slug: string;
      provinceName: string;
      regionName: string;
      regionSlug: string;
      coordY: number;
      isMatchedProvince: boolean;
      items: any[];
    }
  >();

  for (const item of wishlist.value) {
    const match = resolvePinProvince(item);
    const key = match ? match.province.slug : '__other__';
    if (!map.has(key)) {
      map.set(key, {
        slug: key,
        provinceName: match ? match.province.name : item.location || (locale.value === 'en' ? 'Vietnam' : 'Khác'),
        regionName: match ? match.region.name : item.region || '',
        regionSlug: match ? match.region.slug : '',
        coordY: match ? match.coord.y : 9999,
        isMatchedProvince: Boolean(match),
        items: [],
      });
    }
    map.get(key)!.items.push(item);
  }

  return Array.from(map.values()).sort((a, b) => a.coordY - b.coordY);
});

const visibleClusters = computed(() => {
  if (!selectedProvinceSlug.value) return groupedClusters.value;
  return groupedClusters.value.filter((c) => c.slug === selectedProvinceSlug.value);
});

const visibleStamps = computed(() => {
  if (!selectedProvinceSlug.value) return wishlist.value;
  return wishlist.value.filter((item) => {
    const match = resolvePinProvince(item);
    return (match ? match.province.slug : '__other__') === selectedProvinceSlug.value;
  });
});

// ==================== GỢI Ý SMEs DƯỚI BẢN ĐỒ VIỆT NAM ====================
const getMatchingSmesForProvince = (provinceSlug: string) => {
  if (!provinceSlug || provinceSlug === '__other__') return [];
  return allBusinesses.value.filter((b) => {
    const match = resolveProvinceFromText(b.province, b.address, b.name);
    return match?.province.slug === provinceSlug;
  });
};

const sidebarSuggestedSmes = computed(() => {
  if (selectedProvinceSlug.value) {
    return getMatchingSmesForProvince(selectedProvinceSlug.value);
  }
  const seen = new Set<string | number>();
  const list: Array<any & { matchedProvinceName: string; matchedProvinceSlug: string }> = [];
  for (const cluster of groupedClusters.value) {
    const smes = getMatchingSmesForProvince(cluster.slug);
    for (const biz of smes) {
      if (!seen.has(biz.id)) {
        seen.add(biz.id);
        list.push({
          ...biz,
          matchedProvinceName: cluster.provinceName,
          matchedProvinceSlug: cluster.slug,
        });
      }
    }
  }
  if (!list.length) {
    return allBusinesses.value.slice(0, 4).map((b: any) => {
      const m = resolveProvinceFromText(b.province, b.address, b.name);
      return {
        ...b,
        matchedProvinceName: m?.province.name || b.province || 'Việt Nam',
        matchedProvinceSlug: m?.province.slug || '',
      };
    });
  }
  return list;
});

const sidebarSmesTitle = computed(() => {
  if (selectedProvinceSlug.value && visibleClusters.value[0]) {
    return locale.value === 'en'
      ? `Local partners in ${visibleClusters.value[0].provinceName}`
      : `Gợi ý đối tác tại ${visibleClusters.value[0].provinceName}`;
  }
  return locale.value === 'en' ? 'Suggested local partners' : 'Gợi ý SMEs trên hành trình';
});

const hasNinhBinhPin = computed(() =>
  selectedProvinceSlug.value === 'ninh-binh' ||
  (!selectedProvinceSlug.value && Boolean(journeyStats.value.countsBySlug['ninh-binh']))
);

const handleMapSelectProvince = (slug: string) => {
  if (!journeyStats.value.countsBySlug[slug]) return;
  selectedProvinceSlug.value = selectedProvinceSlug.value === slug ? '' : slug;
};

// ==================== MÃ TEM & LINK ====================
const getStampCode = (item: any) => {
  const match = resolvePinProvince(item);
  if (match?.province.slug) {
    const words = match.province.slug.split('-').filter(Boolean);
    const initials = words.length >= 2 ? words.map((w: string) => w[0]).join('') : words[0].slice(0, 2);
    return `VN-${initials.toUpperCase().slice(0, 3)}`;
  }
  return 'VN-PIN';
};

const getStampProvinceSlug = (item: any) => resolvePinProvince(item)?.province.slug || '';
const getStampProvinceName = (item: any) => resolvePinProvince(item)?.province.name || item.location || 'Việt Nam';
const getPostLink = (product: any) =>
  localePath(`/product/${product.slug}-${(product.sku || `VL${product.databaseId}`).split('-')[0]}`);

// ==================== BÀN KÉO THẢ & XẾP CHỒNG TEM (v2: dàn đều rộng rãi) ====================
interface StampPos {
  x: number;
  y: number;
  rot: number;
  z: number;
}

const STORAGE_KEY = 'vinalens_passport_desk_v2';
const deskRef = ref<HTMLElement | null>(null);
const deskWidth = ref(860);
const stampPositions = reactive<Record<string, StampPos>>({});
const topZ = ref(10);
const activeDragId = ref<string | null>(null);
const dragState = reactive({
  id: '' as string,
  pointerId: -1,
  startX: 0,
  startY: 0,
  origX: 0,
  origY: 0,
  moved: false,
});

const getStampDims = () => {
  if (deskWidth.value < 520) return { w: 185, h: 256 };
  if (deskWidth.value < 700) return { w: 205, h: 274 };
  return { w: 222, h: 292 };
};

const seededNoise = (seed: number) => {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
};

const saveDeskPositions = () => {
  if (!import.meta.client) return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stampPositions));
  } catch {
    // ignore
  }
};

const loadDeskPositions = () => {
  if (!import.meta.client) return;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    let maxZ = 10;
    for (const key of Object.keys(parsed || {})) {
      const p = parsed[key];
      if (p && typeof p.x === 'number' && typeof p.y === 'number') {
        stampPositions[key] = {
          x: p.x,
          y: p.y,
          rot: typeof p.rot === 'number' ? p.rot : 0,
          z: typeof p.z === 'number' ? p.z : 1,
        };
        if (stampPositions[key].z > maxZ) maxZ = stampPositions[key].z;
      }
    }
    topZ.value = maxZ + 1;
  } catch {
    // ignore
  }
};

// Dàn đều tem rộng khắp mặt bàn (không bị dồn cục bên trái!)
const computeSpreadLayout = (items: any[], overwrite = false) => {
  if (!items.length) return;
  const { w, h } = getStampDims();
  const safeW = Math.max(deskWidth.value, 560);
  const padX = 28;
  const availW = safeW - padX * 2;
  const cols = Math.max(1, Math.min(3, Math.floor((availW + 18) / (w + 18))));
  const cellW = availW / cols;
  const rowStep = h + 26;

  items.forEach((item, idx) => {
    const key = String(item.databaseId);
    if (!overwrite && stampPositions[key]) return;
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const n1 = seededNoise(Number(item.databaseId || idx) + idx * 3 + 7);
    const n2 = seededNoise(Number(item.databaseId || idx) + idx * 7 + 19);
    const n3 = seededNoise(Number(item.databaseId || idx) + idx * 11 + 41);

    const baseX = padX + col * cellW + (cellW - w) / 2;
    const baseY = 30 + row * rowStep;
    const jitterX = cols > 1 ? (n1 - 0.5) * 26 : (n1 - 0.5) * 12;
    const jitterY = (n2 - 0.5) * 22;
    const rot = (n3 - 0.5) * 9;

    const maxX = Math.max(16, safeW - w - 16);
    stampPositions[key] = {
      x: Math.round(Math.min(maxX, Math.max(16, baseX + jitterX))),
      y: Math.round(Math.max(20, baseY + jitterY)),
      rot: Number(rot.toFixed(1)),
      z: idx + 1,
    };
  });
  topZ.value = Math.max(topZ.value, items.length + 2);
  if (overwrite) saveDeskPositions();
};

const arrangeNeatGrid = () => {
  const items = visibleStamps.value;
  const { w, h } = getStampDims();
  const gap = 24;
  const safeW = Math.max(deskWidth.value, 560);
  const availW = safeW - 44;
  const cols = Math.max(1, Math.floor((availW + gap) / (w + gap)));
  const totalGridW = cols * w + (cols - 1) * gap;
  const startX = Math.max(18, Math.round((safeW - totalGridW) / 2));

  items.forEach((item, idx) => {
    const key = String(item.databaseId);
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    stampPositions[key] = {
      x: startX + col * (w + gap),
      y: 30 + row * (h + gap),
      rot: idx % 2 === 0 ? -0.9 : 0.9,
      z: idx + 1,
    };
  });
  topZ.value = items.length + 4;
  saveDeskPositions();
};

const scatterNaturally = () => {
  const items = visibleStamps.value;
  const { w, h } = getStampDims();
  const safeW = Math.max(deskWidth.value, 560);
  const padX = 24;
  const availW = safeW - padX * 2;
  const cols = Math.max(1, Math.min(3, Math.floor(availW / (w * 0.92))));
  const cellW = availW / cols;
  const rowStep = cols === 1 ? h * 0.85 : h * 0.78;

  items.forEach((item, idx) => {
    const key = String(item.databaseId);
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const r1 = Math.random();
    const r2 = Math.random();
    const r3 = Math.random();
    const maxX = Math.max(16, safeW - w - 16);
    const baseX = padX + col * cellW + (cellW - w) / 2;
    const baseY = 28 + row * rowStep;

    stampPositions[key] = {
      x: Math.round(Math.min(maxX, Math.max(16, baseX + (r1 - 0.5) * 44))),
      y: Math.round(Math.max(20, baseY + (r2 - 0.5) * 28)),
      rot: Number(((r3 - 0.5) * 14).toFixed(1)),
      z: idx + 1,
    };
  });
  topZ.value = items.length + 5;
  saveDeskPositions();
};

const getStampStyle = (item: any) => {
  const key = String(item.databaseId);
  const pos = stampPositions[key] || { x: 24, y: 24, rot: 0, z: 1 };
  const { w } = getStampDims();
  const isDragging = activeDragId.value === key;
  return {
    width: `${w}px`,
    transform: `translate3d(${pos.x}px, ${pos.y}px, 0) rotate(${isDragging ? pos.rot * 0.35 : pos.rot}deg) scale(${isDragging ? 1.045 : 1})`,
    zIndex: isDragging ? topZ.value + 50 : pos.z,
  };
};

const deskCanvasHeight = computed(() => {
  const { h } = getStampDims();
  let maxBottom = 600;
  for (const item of visibleStamps.value) {
    const p = stampPositions[String(item.databaseId)];
    if (p) maxBottom = Math.max(maxBottom, p.y + h + 64);
  }
  return maxBottom;
});

const onStampPointerDown = (e: PointerEvent, item: any) => {
  const target = e.target as HTMLElement | null;
  if (target?.closest('button, a, input')) return;

  const key = String(item.databaseId);
  if (!stampPositions[key]) {
    computeSpreadLayout([item]);
  }
  const pos = stampPositions[key];
  topZ.value += 1;
  pos.z = topZ.value;

  activeDragId.value = key;
  dragState.id = key;
  dragState.pointerId = e.pointerId;
  dragState.startX = e.clientX;
  dragState.startY = e.clientY;
  dragState.origX = pos.x;
  dragState.origY = pos.y;
  dragState.moved = false;

  (e.currentTarget as HTMLElement)?.setPointerCapture?.(e.pointerId);
};

const onStampPointerMove = (e: PointerEvent) => {
  if (!dragState.id || e.pointerId !== dragState.pointerId) return;
  const dx = e.clientX - dragState.startX;
  const dy = e.clientY - dragState.startY;
  if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
    dragState.moved = true;
  }
  const pos = stampPositions[dragState.id];
  if (!pos) return;
  const { w } = getStampDims();
  const maxX = Math.max(8, deskWidth.value - w - 8);
  pos.x = Math.round(Math.min(maxX, Math.max(8, dragState.origX + dx)));
  pos.y = Math.round(Math.max(14, dragState.origY + dy));
};

const onStampPointerUp = (e: PointerEvent) => {
  if (!dragState.id || e.pointerId !== dragState.pointerId) return;
  activeDragId.value = null;
  dragState.id = '';
  dragState.pointerId = -1;
  if (dragState.moved) saveDeskPositions();
};

const straightenStamp = (item: any) => {
  const key = String(item.databaseId);
  if (!stampPositions[key]) return;
  stampPositions[key].rot = stampPositions[key].rot === 0 ? -2.2 : 0;
  topZ.value += 1;
  stampPositions[key].z = topZ.value;
  saveDeskPositions();
};

// ==================== XUẤT ẢNH BÀN HỘ CHIẾU (PNG) ====================
const handleExportDesk = async () => {
  if (isExporting.value || !visibleStamps.value.length) return;
  isExporting.value = true;
  try {
    const { w } = getStampDims();
    const stampsPayload = visibleStamps.value.map((item) => {
      const p = stampPositions[String(item.databaseId)] || { x: 24, y: 24, rot: 0, z: 1 };
      const mem = getMemory(item.databaseId);
      return {
        id: item.databaseId,
        title: item.name,
        provinceName: getStampProvinceName(item),
        categoryLabel: formatStampCategory(item),
        stampCode: getStampCode(item),
        imageUrl: getDisplayImage(item),
        isArchived: Boolean(mem?.imageDataUrl),
        archivedDate: mem?.archivedDate,
        x: p.x,
        y: p.y,
        rot: p.rot,
        z: p.z,
      };
    });

    await exportPassportDeskPng({
      deskWidth: deskWidth.value,
      deskHeight: deskCanvasHeight.value,
      stampWidth: w,
      timeStr: vnClock.value.timeStr,
      dateStr: vnClock.value.dateStr,
      litProvinces: journeyStats.value.litProvinceCount,
      totalProvinces: journeyStats.value.totalProvinces,
      archivedCount: archivedCount.value,
      totalStamps: wishlist.value.length,
      heading: locale.value === 'en' ? 'Heritage Passport Desk' : 'Bàn Hộ Chiếu Di Sản',
      subheading:
        locale.value === 'en'
          ? `${archivedCount.value}/${wishlist.value.length} memories officially sealed`
          : `${archivedCount.value}/${wishlist.value.length} kỷ niệm đã đóng dấu`,
      locale: locale.value,
      stamps: stampsPayload,
    });

    push.success(
      locale.value === 'en'
        ? 'Passport desk exported as PNG!'
        : 'Đã xuất ảnh Bàn Hộ Chiếu Di Sản thành công (PNG)!'
    );
  } catch {
    push.error(locale.value === 'en' ? 'Export failed. Please try again.' : 'Xuất ảnh chưa thành công, bạn thử lại nhé.');
  } finally {
    isExporting.value = false;
  }
};

const updateDeskWidth = () => {
  if (!deskRef.value) return;
  const w = deskRef.value.clientWidth;
  if (w > 200) deskWidth.value = w;
};

let resizeObserver: ResizeObserver | null = null;

onMounted(() => {
  loadWishlist(true);
  loadMemories();
  loadDeskPositions();
  clockTimer = setInterval(() => {
    vnNow.value = new Date();
  }, 1000);

  nextTick(() => {
    setTimeout(() => {
      updateDeskWidth();
      computeSpreadLayout(wishlist.value);
    }, 60);
    if (deskRef.value && typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => updateDeskWidth());
      resizeObserver.observe(deskRef.value);
    }
  });
});

onBeforeUnmount(() => {
  if (clockTimer) clearInterval(clockTimer);
  if (resizeObserver) resizeObserver.disconnect();
});

watch(
  () => wishlist.value.map((i) => i.databaseId).join(','),
  () => {
    nextTick(() => {
      updateDeskWidth();
      computeSpreadLayout(wishlist.value);
    });
  }
);

watch(
  () => deskRef.value,
  (el) => {
    if (el) {
      updateDeskWidth();
      computeSpreadLayout(wishlist.value);
      if (resizeObserver) resizeObserver.disconnect();
      if (typeof ResizeObserver !== 'undefined') {
        resizeObserver = new ResizeObserver(() => updateDeskWidth());
        resizeObserver.observe(el);
      }
    }
  }
);

const clearSelectedIfMissing = () => {
  if (
    selectedProvinceSlug.value &&
    !groupedClusters.value.some((c) => c.slug === selectedProvinceSlug.value)
  ) {
    selectedProvinceSlug.value = '';
  }
};
watch(() => wishlist.value.length, clearSelectedIfMissing);

// ==================== MÀN HÌNH TRỐNG: GỢI Ý 1 CHẠM ====================
const featuredEmptyDestinations = [
  {
    slug: 'ninh-binh',
    name: 'Ninh Bình',
    region: 'Đồng bằng sông Hồng',
    tagline: 'Tràng An, Tam Cốc & Di sản kép UNESCO',
    image: '/images/atlas/ninh-binh-01.jpg',
  },
  {
    slug: 'ha-noi',
    name: 'Hà Nội',
    region: 'Đồng bằng sông Hồng',
    tagline: '36 phố phường, Hồ Gươm & văn hiến nghìn năm',
    image: '/images/atlas/ha-noi-01.jpg',
  },
  {
    slug: 'hue',
    name: 'Huế',
    region: 'Bắc Trung Bộ',
    tagline: 'Đại Nội Cố đô & nhịp sống bên sông Hương',
    image: '/images/atlas/hue-01.jpg',
  },
  {
    slug: 'da-nang',
    name: 'Đà Nẵng',
    region: 'Nam Trung Bộ & Tây Nguyên',
    tagline: 'Bán đảo Sơn Trà, biển xanh & phố cổ Hội An',
    image: '/images/atlas/da-nang-01.jpg',
  },
  {
    slug: 'quang-ninh',
    name: 'Quảng Ninh',
    region: 'Đồng bằng sông Hồng',
    tagline: 'Vịnh Hạ Long kỳ quan thiên nhiên thế giới',
    image: '/images/atlas/quang-ninh-01.jpg',
  },
  {
    slug: 'tp-ho-chi-minh',
    name: 'TP. Hồ Chí Minh',
    region: 'Đông Nam Bộ',
    tagline: 'Di sản kiến trúc Sài Gòn & nhịp sống sáng tạo',
    image: '/images/atlas/tp-ho-chi-minh-01.jpg',
  },
];

const quickSaveProvince = async (dest: (typeof featuredEmptyDestinations)[number]) => {
  savingSuggestionSlug.value = dest.slug;
  try {
    let posts = allFeedPosts.value;
    if (!posts.length) {
      const res: any = await $fetch('/api/products', { query: { perPage: 120 } });
      posts = res?.products?.nodes || res?.nodes || [];
    }

    const found = posts.find((p: any) => {
      const match = resolveProvinceFromText(p.location, p.title, p.name, p.allPaStyle?.nodes?.[0]?.name);
      return match?.province.slug === dest.slug;
    });

    if (!found) {
      push.info(
        locale.value === 'en'
          ? `Explore ${dest.name} on the homepage to pin your favorite photo.`
          : `Hãy khám phá thêm ảnh ${dest.name} ở trang chủ để lưu ghim nhé.`
      );
      await navigateTo(localePath(`/?q=${encodeURIComponent(dest.name)}`));
      return;
    }

    await toggleWishlist(found);
  } finally {
    savingSuggestionSlug.value = null;
  }
};
</script>

<template>
  <div class="max-w-screen-2xl mx-auto px-3 sm:px-5 lg:px-7 py-4 pb-14">
    <!-- Input ẩn để tải ảnh kỷ niệm từ máy tính / điện thoại -->
    <input
      ref="fileInputRef"
      type="file"
      accept="image/*"
      class="hidden"
      @change="onMemoryFileSelected" />

    <!-- ==================== TRẠNG THÁI ĐÃ CÓ TEM LƯU ==================== -->
    <template v-if="wishlist.length">
      <!-- Header Hộ chiếu Di sản -->
      <div
        class="relative overflow-hidden mb-4 rounded-2xl sm:rounded-3xl bg-gradient-to-br from-[#162412] via-[#1e3118] to-[#101c0e] text-white border border-[#8fb573]/30 px-4 py-3.5 sm:px-6 sm:py-4 pb-6 shadow-[0_14px_38px_-14px_rgba(22,36,18,0.45)]">
        <div class="vl-mist-layer pointer-events-none" aria-hidden="true">
          <span class="vl-rays" />
          <span class="vl-vignette" />
          <svg class="vl-svg-cloud vl-svg-cloud-a" viewBox="0 0 260 90" fill="none">
            <path d="M22 72H238C250 72 256 62 248 53C242 46 232 45 224 47C221 30 205 18 186 20C178 10 163 6 150 11C137 1 116 2 104 14C94 12 83 16 78 26C65 24 52 32 50 45C36 44 22 50 18 61C15 67 17 72 22 72Z" fill="rgba(185, 214, 162, 0.22)" />
          </svg>
          <span class="vl-grain" />
          <span class="vl-glow-dot vl-dot-1" />
          <span class="vl-glow-dot vl-dot-3" />
          <span class="vl-glow-dot vl-dot-5" />
        </div>
        <div class="vl-waves vl-waves-hero pointer-events-none" aria-hidden="true">
          <svg class="vl-wave vl-wave-back" viewBox="0 0 1200 120" preserveAspectRatio="none">
            <path d="M0,64 C150,20 320,104 480,62 C640,20 820,98 1000,56 C1100,32 1160,52 1200,64 L1200,120 L0,120 Z" />
          </svg>
          <svg class="vl-wave vl-wave-front" viewBox="0 0 1200 120" preserveAspectRatio="none">
            <path d="M0,78 C180,34 360,110 540,70 C720,30 900,104 1080,66 C1140,52 1180,64 1200,78 L1200,120 L0,120 Z" />
          </svg>
        </div>

        <div class="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-2 mb-1">
              <div class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#fbe454]/15 border border-[#fbe454]/40 text-[#fbe454] text-[10px] font-extrabold tracking-widest uppercase">
                <UIcon name="i-lucide-stamp" class="w-3 h-3" />
                <span>{{ locale === 'en' ? 'Heritage Memory Archive' : 'Kho Lưu Trữ Hộ Chiếu Di Sản' }}</span>
              </div>
              <span class="text-[11px] font-semibold text-white/75">
                {{
                  locale === 'en'
                    ? `${journeyStats.litProvinceCount}/${journeyStats.totalProvinces} provinces · ${archivedCount}/${wishlist.length} stamps officially sealed`
                    : `${journeyStats.litProvinceCount}/${journeyStats.totalProvinces} tỉnh · ${archivedCount}/${wishlist.length} tem đã đóng dấu kỷ niệm`
                }}
              </span>
            </div>
            <h1 class="text-lg sm:text-xl font-extrabold tracking-tight text-white">
              {{ locale === 'en' ? 'Vietnam Stamp Collection & Memory Desk' : 'Bộ sưu tập tem & lưu trữ kỷ niệm Việt Nam' }}
            </h1>
          </div>

          <div class="flex flex-col sm:flex-row sm:items-center gap-3 lg:min-w-[340px]">
            <div class="flex-1">
              <div class="flex items-center justify-between text-[10px] font-bold text-white/75 mb-1">
                <span>{{ locale === 'en' ? 'Sealed memories' : 'Kỷ niệm đã đóng dấu' }}</span>
                <span class="text-[#fbe454]">{{ archivedCount }}/{{ wishlist.length }} ({{ passportProgressPct }}%)</span>
              </div>
              <div class="h-2 w-full rounded-full bg-white/15 overflow-hidden">
                <div
                  class="h-full rounded-full bg-gradient-to-r from-[#d63d31] via-[#f0a534] to-[#fbe454] transition-all duration-500 ease-out"
                  :style="{ width: `${archivedCount ? Math.max(8, passportProgressPct) : 0}%` }" />
              </div>
            </div>
            <NuxtLink
              :to="localePath('/lens')"
              class="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-[#fbe454] text-[#162412] text-xs font-extrabold hover:brightness-95 transition whitespace-nowrap flex-shrink-0 shadow-md">
              <span>{{ locale === 'en' ? 'Open 34-Province Atlas' : 'Mở Atlas 34 tỉnh' }}</span>
              <span aria-hidden="true">→</span>
            </NuxtLink>
          </div>
        </div>
      </div>

      <!-- BỐ CỤC CHÍNH: BẢN ĐỒ + SMEs BÊN TRÁI  |  BÀN HỘ CHIẾU TEM KÉO THẢ BÊN PHẢI -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <!-- ==================== CỘT TRÁI: BẢN ĐỒ + LỌC TỈNH + GỢI Ý SMEs ==================== -->
        <aside class="lg:col-span-4 xl:col-span-4 space-y-3.5 lg:sticky lg:top-20">
          <!-- Bản đồ Việt Nam -->
          <div class="rounded-3xl overflow-hidden shadow-sm border border-[#2f523d]/45 bg-[#122015]">
            <VietnamMapSvg
              :model-value="selectedProvinceSlug || hoveredProvinceSlug"
              :saved-counts="journeyStats.countsBySlug"
              :stamped-counts="stampedCountsBySlug"
              :show-journey-line="true"
              :hide-ninh-binh-callout="true"
              @update:model-value="handleMapSelectProvince" />
          </div>

          <!-- Chú thích bản đồ & ghim tem -->
          <div class="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-3 py-2 rounded-2xl bg-white dark:bg-[#171a16] border border-[#181916]/8 dark:border-white/10 text-[11px] text-[#5e6057] dark:text-[#a3a69c]">
            <span class="inline-flex items-center gap-1.5">
              <span class="w-2.5 h-2.5 rounded-full bg-[#c93a2f] border border-[#fbe454] shadow-[0_0_6px_rgba(201,58,47,0.8)]" />
              {{ locale === 'en' ? 'Sealed memory' : 'Đã đóng dấu' }}
            </span>
            <span class="inline-flex items-center gap-1.5">
              <span class="w-2.5 h-2.5 rounded-full bg-[#d6b61e] border border-[#13291d]" />
              {{ locale === 'en' ? 'Pending pin' : 'Chưa check-in' }}
            </span>
            <span class="inline-flex items-center gap-1.5">
              <span class="w-4 border-t-2 border-dashed border-[#c9a900] dark:border-[#fbe454]" />
              {{ locale === 'en' ? 'Route' : 'Tuyến đi' }}
            </span>
          </div>

          <!-- Nút lọc nhanh theo Tỉnh đã lưu -->
          <div class="flex flex-wrap gap-1.5">
            <button
              type="button"
              @click="selectedProvinceSlug = ''"
              :class="[
                'px-3 py-1.5 rounded-full text-xs font-bold transition border',
                !selectedProvinceSlug
                  ? 'bg-[#162412] text-[#fbe454] border-[#162412] dark:bg-[#fbe454] dark:text-[#162412] dark:border-[#fbe454]'
                  : 'bg-white dark:bg-[#171a16] text-[#181916] dark:text-white/80 border-[#181916]/12 dark:border-white/12 hover:border-[#4e6b38]',
              ]">
              {{ locale === 'en' ? `All (${wishlist.length})` : `Tất cả (${wishlist.length})` }}
            </button>
            <button
              v-for="cluster in groupedClusters"
              :key="`chip-${cluster.slug}`"
              type="button"
              @click="selectedProvinceSlug = selectedProvinceSlug === cluster.slug ? '' : cluster.slug"
              :class="[
                'px-3 py-1.5 rounded-full text-xs font-bold transition border inline-flex items-center gap-1',
                selectedProvinceSlug === cluster.slug
                  ? 'bg-[#162412] text-[#fbe454] border-[#162412] dark:bg-[#fbe454] dark:text-[#162412] dark:border-[#fbe454]'
                  : 'bg-white dark:bg-[#171a16] text-[#181916] dark:text-white/80 border-[#181916]/12 dark:border-white/12 hover:border-[#4e6b38]',
              ]">
              <span>{{ cluster.provinceName }}</span>
              <span class="opacity-70">· {{ cluster.items.length }}</span>
            </button>
          </div>

          <!-- Gợi ý Đối tác SMEs bản địa NẰM NGAY DƯỚI BẢN ĐỒ VIỆT NAM -->
          <section
            v-if="sidebarSuggestedSmes.length || hasNinhBinhPin"
            class="rounded-3xl bg-white dark:bg-[#151a14] border border-[#181916]/10 dark:border-[#8fb573]/25 p-3.5 shadow-sm">
            <div class="flex items-center justify-between gap-2 mb-2.5">
              <div class="flex items-center gap-2 min-w-0">
                <span class="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-[#4e6b38]/12 dark:bg-[#fbe454]/15 text-[#2c441e] dark:text-[#fbe454] flex-shrink-0">
                  <UIcon name="i-lucide-store" class="w-3.5 h-3.5" />
                </span>
                <h2 class="text-xs font-extrabold text-[#181916] dark:text-white truncate">
                  {{ sidebarSmesTitle }}
                </h2>
              </div>
              <NuxtLink
                v-if="hasNinhBinhPin"
                :to="localePath('/lens?view=ninh-binh-3d')"
                class="text-[10px] font-extrabold text-[#4e6b38] dark:text-[#fbe454] hover:underline whitespace-nowrap flex-shrink-0">
                {{ locale === 'en' ? '3D Map →' : 'Ninh Bình 3D →' }}
              </NuxtLink>
            </div>

            <div class="space-y-2 max-h-[300px] overflow-y-auto pr-0.5 vl-slim-scroll">
              <NuxtLink
                v-for="biz in sidebarSuggestedSmes"
                :key="`side-biz-${biz.id}`"
                :to="localePath(`/business/${biz.slug}`)"
                class="flex items-center gap-2.5 p-2 rounded-2xl bg-[#f7f6f0] dark:bg-white/[0.04] hover:bg-[#efede3] dark:hover:bg-white/[0.09] border border-[#181916]/6 dark:border-white/8 transition group">
                <img
                  v-if="biz.logo_url || biz.cover_url"
                  :src="biz.logo_url || biz.cover_url"
                  :alt="biz.name"
                  class="w-10 h-10 rounded-xl object-cover flex-shrink-0 border border-black/5 dark:border-white/10" />
                <div
                  v-else
                  class="w-10 h-10 rounded-xl bg-[#243d2b] text-[#fbe454] font-extrabold text-xs flex items-center justify-center flex-shrink-0">
                  {{ (biz.name || 'VL').slice(0, 2).toUpperCase() }}
                </div>
                <div class="min-w-0 flex-1">
                  <div class="text-xs font-bold text-[#181916] dark:text-white truncate group-hover:text-[#4e6b38] dark:group-hover:text-[#fbe454] transition">
                    {{ biz.name }}
                  </div>
                  <div class="flex items-center gap-1.5 text-[10px] text-[#5e6057] dark:text-[#a3a69c] truncate">
                    <span>{{ localizeSector(biz.sector || 'Du lịch bản địa', locale) }}</span>
                    <template v-if="biz.matchedProvinceName && !selectedProvinceSlug">
                      <span class="opacity-40">·</span>
                      <span class="text-[#4e6b38] dark:text-[#cbe39b] font-semibold">{{ biz.matchedProvinceName }}</span>
                    </template>
                  </div>
                </div>
                <UIcon name="i-lucide-chevron-right" class="w-4 h-4 text-[#5e6057] dark:text-white/35 flex-shrink-0" />
              </NuxtLink>
            </div>
          </section>
        </aside>

        <!-- ==================== CỘT PHẢI: TABLE PLAN / BÀN HỘ CHIẾU TEM KÉO THẢ ==================== -->
        <div class="lg:col-span-8 xl:col-span-8">
          <div class="vl-desk-shell relative overflow-hidden rounded-[28px] border border-[#2f4d35]/55 shadow-[0_24px_56px_-22px_rgba(0,0,0,0.55)]">
            <!-- Thanh mặt bàn trên cùng: Đồng hồ Việt Nam + Công cụ + XUẤT ẢNH BÀN -->
            <div class="relative z-20 flex flex-wrap items-center justify-between gap-3 px-4 sm:px-5 py-3 border-b border-[#8fb573]/20 bg-[#132014]/90 dark:bg-[#0f1910]/92 backdrop-blur-md">
              <!-- ĐỒNG HỒ GIỜ VIỆT NAM (Analog + Digital GMT+7) -->
              <div class="flex items-center gap-3">
                <div class="vl-brass-clock" :title="locale === 'en' ? `Vietnam · ${vnClock.timeStr}` : `Việt Nam · ${vnClock.timeStr}`">
                  <svg viewBox="0 0 64 64" class="w-11 h-11 block">
                    <defs>
                      <radialGradient id="vlClockFace" cx="50%" cy="40%" r="60%">
                        <stop offset="0%" stop-color="#fbf7e6" />
                        <stop offset="100%" stop-color="#e4dbb8" />
                      </radialGradient>
                    </defs>
                    <circle cx="32" cy="32" r="30" fill="#1b2b1d" stroke="#d9bc4a" stroke-width="2.5" />
                    <circle cx="32" cy="32" r="26" fill="url(#vlClockFace)" stroke="#8b7430" stroke-width="0.9" />
                    <g stroke="#2a3524" stroke-linecap="round">
                      <line v-for="i in 12" :key="i" x1="32" y1="8.5" x2="32" :y2="i % 3 === 0 ? 13 : 11" :stroke-width="i % 3 === 0 ? 1.8 : 1" :transform="`rotate(${i * 30} 32 32)`" />
                    </g>
                    <line x1="32" y1="32" x2="32" y2="19" stroke="#1b2817" stroke-width="2.6" stroke-linecap="round" :transform="`rotate(${vnClock.hourDeg} 32 32)`" />
                    <line x1="32" y1="32" x2="32" y2="13.5" stroke="#1b2817" stroke-width="1.8" stroke-linecap="round" :transform="`rotate(${vnClock.minuteDeg} 32 32)`" />
                    <line x1="32" y1="35.5" x2="32" y2="11" stroke="#b83a2d" stroke-width="1.1" stroke-linecap="round" :transform="`rotate(${vnClock.secondDeg} 32 32)`" />
                    <circle cx="32" cy="32" r="2.2" fill="#b83a2d" stroke="#fbf7e6" stroke-width="0.8" />
                  </svg>
                </div>

                <div class="leading-tight">
                  <div class="flex items-center gap-1.5">
                    <span class="text-[10px] font-extrabold tracking-[0.14em] uppercase text-[#fbe454]">
                      {{ locale === 'en' ? 'VIETNAM · GMT+7' : 'VIỆT NAM · GMT+7' }}
                    </span>
                    <span class="w-1.5 h-1.5 rounded-full bg-[#8fb573] animate-pulse" />
                  </div>
                  <div class="flex items-baseline gap-2 mt-0.5">
                    <span class="font-mono text-base sm:text-lg font-extrabold text-white tracking-wider">
                      {{ vnClock.timeStr }}
                    </span>
                    <span class="text-[11px] font-medium text-white/60 hidden sm:inline">
                      {{ vnClock.dateStr }}
                    </span>
                  </div>
                </div>
              </div>

              <!-- Cụm nút điều khiển & Xuất ảnh bàn -->
              <div class="flex flex-wrap items-center gap-1.5 sm:gap-2">
                <template v-if="viewMode === 'desk'">
                  <button
                    type="button"
                    @click="arrangeNeatGrid"
                    class="inline-flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/18 text-white text-[11px] font-bold border border-white/15 transition">
                    <UIcon name="i-lucide-layout-grid" class="w-3.5 h-3.5 text-[#fbe454]" />
                    <span>{{ locale === 'en' ? 'Tidy' : 'Xếp gọn' }}</span>
                  </button>
                  <button
                    type="button"
                    @click="scatterNaturally"
                    class="inline-flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/18 text-white text-[11px] font-bold border border-white/15 transition">
                    <UIcon name="i-lucide-shuffle" class="w-3.5 h-3.5 text-[#cbe39b]" />
                    <span>{{ locale === 'en' ? 'Scatter' : 'Rải tự nhiên' }}</span>
                  </button>
                </template>

                <button
                  type="button"
                  :disabled="isExporting"
                  @click="handleExportDesk"
                  class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#fbe454] hover:brightness-95 text-[#162412] text-[11px] font-extrabold shadow-sm transition disabled:opacity-60">
                  <UIcon :name="isExporting ? 'i-lucide-loader-2' : 'i-lucide-download'" :class="['w-3.5 h-3.5', isExporting ? 'animate-spin' : '']" />
                  <span>{{ locale === 'en' ? 'Export PNG' : 'Xuất ảnh bàn' }}</span>
                </button>

                <div class="inline-flex items-center p-0.5 rounded-full bg-black/35 border border-white/12">
                  <button
                    type="button"
                    @click="viewMode = 'desk'"
                    :class="[
                      'px-2.5 sm:px-3 py-1 rounded-full text-[11px] font-extrabold transition',
                      viewMode === 'desk' ? 'bg-white/90 text-[#162412] shadow-sm' : 'text-white/75 hover:text-white',
                    ]">
                    {{ locale === 'en' ? 'Desk' : 'Bàn kéo thả' }}
                  </button>
                  <button
                    type="button"
                    @click="viewMode = 'album'"
                    :class="[
                      'px-2.5 sm:px-3 py-1 rounded-full text-[11px] font-extrabold transition',
                      viewMode === 'album' ? 'bg-white/90 text-[#162412] shadow-sm' : 'text-white/75 hover:text-white',
                    ]">
                    {{ locale === 'en' ? 'Album' : 'Album tỉnh' }}
                  </button>
                </div>
              </div>
            </div>

            <!-- ==================== CHẾ ĐỘ 1: BÀN KÉO THẢ & XẾP CHỒNG TEM ==================== -->
            <div
              v-show="viewMode === 'desk'"
              ref="deskRef"
              class="vl-desk-surface relative w-full select-none overflow-hidden"
              :style="{ minHeight: `${deskCanvasHeight}px` }">
              <!-- Artwork chìm trên mặt bàn hộ chiếu -->
              <div class="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
                <svg class="absolute -bottom-16 -right-14 w-64 h-64 opacity-[0.07] text-[#fbe454]" viewBox="0 0 200 200" fill="none" stroke="currentColor">
                  <circle cx="100" cy="100" r="90" stroke-width="1.5" stroke-dasharray="6 4" />
                  <circle cx="100" cy="100" r="72" stroke-width="1" />
                  <circle cx="100" cy="100" r="24" stroke-width="1" />
                  <path d="M100 10 L112 88 L190 100 L112 112 L100 190 L88 112 L10 100 L88 88 Z" fill="currentColor" fill-opacity="0.35" stroke-width="1" />
                </svg>

                <div class="absolute top-6 right-8 rotate-[-12deg] opacity-[0.12] border-2 border-dashed border-[#fbe454] rounded-full w-28 h-28 flex flex-col items-center justify-center text-[#fbe454] text-center">
                  <span class="text-[8px] font-black tracking-[0.22em] uppercase">VINALENS</span>
                  <span class="text-sm font-black tracking-widest my-0.5">VN · 34</span>
                  <span class="text-[7px] font-bold tracking-[0.16em] uppercase">ARCHIVE</span>
                </div>

                <div class="absolute bottom-5 left-5 flex items-center gap-2 opacity-[0.24] text-[#cbe39b] text-[10px] font-extrabold tracking-[0.2em] uppercase">
                  <UIcon name="i-lucide-compass" class="w-3.5 h-3.5" />
                  <span>{{ locale === 'en' ? 'North — South Heritage Memory Archive' : 'Bàn Lưu Trữ Kỷ Niệm Di Sản Xuyên Việt' }}</span>
                </div>
              </div>

              <!-- Các tấm tem bưu chính kéo thả tự do -->
              <div
                v-for="product in visibleStamps"
                :key="`desk-stamp-${product.databaseId}`"
                class="vl-draggable-stamp group"
                :class="{
                  'is-dragging': activeDragId === String(product.databaseId),
                  'is-sealed': isArchivedStamp(product.databaseId),
                }"
                :style="getStampStyle(product)"
                @pointerdown="onStampPointerDown($event, product)"
                @pointermove="onStampPointerMove"
                @pointerup="onStampPointerUp"
                @pointercancel="onStampPointerUp"
                @mouseenter="hoveredProvinceSlug = getStampProvinceSlug(product)"
                @mouseleave="hoveredProvinceSlug = ''"
                @dblclick="straightenStamp(product)">
                <!-- GHIM ĐINH TÁN GẮN TRÊN ĐẦU TEM (giống ghim trên bản đồ!) -->
                <div
                  class="vl-pushpin pointer-events-none"
                  :class="isArchivedStamp(product.databaseId) ? 'vl-pushpin-sealed' : 'vl-pushpin-pending'"
                  aria-hidden="true">
                  <span v-if="isArchivedStamp(product.databaseId)" class="vl-pin-pulse" />
                  <span class="vl-pin-head" />
                </div>

                <!-- Vỏ bóng răng cưa thật (drop-shadow bám theo từng răng tem) -->
                <div class="vl-stamp-shadow">
                  <div class="vl-stamp-paper">
                    <div class="vl-stamp-inner">
                      <!-- Khung ảnh / video / ảnh kỷ niệm cá nhân -->
                      <div class="relative overflow-hidden aspect-[4/3.6] bg-[#1f261c]">
                        <video
                          v-if="shouldShowVideo(product)"
                          :src="product.videoUrl"
                          :poster="product.image?.sourceUrl"
                          muted
                          loop
                          playsinline
                          autoplay
                          class="w-full h-full object-cover pointer-events-none" />
                        <img
                          v-else
                          :src="getDisplayImage(product)"
                          :alt="product.name"
                          draggable="false"
                          class="w-full h-full object-cover pointer-events-none"
                          loading="eager" />

                        <div class="absolute inset-0 bg-gradient-to-t from-black/78 via-transparent to-black/22 pointer-events-none" />

                        <!-- Nhãn góc trên trái: Video hoặc Đã gắn ảnh kỷ niệm -->
                        <div class="absolute top-2 left-2 z-10 flex items-center gap-1">
                          <span
                            v-if="shouldShowVideo(product)"
                            class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-black/65 text-[#fbe454] text-[9px] font-extrabold tracking-wider uppercase backdrop-blur-sm">
                            <UIcon name="i-lucide-play" class="w-2.5 h-2.5 fill-current" />
                            <span>Video</span>
                          </span>
                          <button
                            v-if="isArchivedStamp(product.databaseId)"
                            type="button"
                            class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#9b1d18]/90 hover:bg-[#b5231d] text-[#fbe454] text-[8.5px] font-extrabold tracking-wide uppercase backdrop-blur-sm transition"
                            :title="locale === 'en' ? 'Switch between your memory & original' : 'Đổi xem ảnh kỷ niệm / ảnh gốc'"
                            @click.stop="toggleMemorySource(product)">
                            <UIcon name="i-lucide-repeat" class="w-2.5 h-2.5" />
                            <span>{{ getMemory(product.databaseId)?.showOriginal ? (locale === 'en' ? 'Orig' : 'Gốc') : (locale === 'en' ? 'Mine' : 'Kỷ niệm') }}</span>
                          </button>
                        </div>

                        <!-- Nút bỏ lưu (chỉ nổi rõ khi hover) -->
                        <button
                          type="button"
                          class="absolute top-1.5 right-1.5 z-10 w-6 h-6 rounded-full flex items-center justify-center bg-black/60 hover:bg-red-600 text-white opacity-0 group-hover:opacity-100 focus:opacity-100 transition shadow"
                          :title="$t('favorites.unsave_title')"
                          @click.stop="removeFromList(product.databaseId)">
                          <UIcon name="i-lucide-x" class="w-3.5 h-3.5" />
                        </button>

                        <!-- Nhãn danh mục + tên địa điểm -->
                        <div class="absolute inset-x-0 bottom-0 p-2 text-white pointer-events-none">
                          <div class="text-[9px] font-extrabold uppercase tracking-[0.12em] text-[#fbe454]">
                            {{ formatStampCategory(product) }}
                          </div>
                          <div class="text-xs font-extrabold leading-tight line-clamp-2 drop-shadow">
                            {{ product.name }}
                          </div>
                        </div>

                        <!-- DẤU MỘC BƯU ĐIỆN: Đỏ rực chính thức khi ĐÃ thêm ảnh kỷ niệm, mờ nét đứt khi CHƯA đóng dấu -->
                        <div
                          class="vl-postmark pointer-events-none"
                          :class="{
                            'vl-postmark-sealed': isArchivedStamp(product.databaseId),
                            'vl-postmark-pending': !isArchivedStamp(product.databaseId),
                            'vl-stamp-pop': justStampedId === String(product.databaseId),
                          }"
                          aria-hidden="true">
                          <span class="text-[5.8px] font-black tracking-[0.1em] uppercase">
                            {{ isArchivedStamp(product.databaseId) ? (locale === 'en' ? 'SEALED' : 'ĐÃ LƯU') : (locale === 'en' ? 'PENDING' : 'CHƯA ĐÓNG') }}
                          </span>
                          <span class="text-[8.5px] font-black leading-none my-0.5">{{ getStampCode(product) }}</span>
                          <span class="text-[5.5px] font-bold tracking-wider uppercase">
                            {{ getMemory(product.databaseId)?.archivedDate || (locale === 'en' ? 'NO PHOTO' : 'CHƯA ẢNH') }}
                          </span>
                        </div>
                      </div>

                      <!-- Dải chân tem: Tên tỉnh + nút Xem -->
                      <div class="flex items-center justify-between gap-1.5 pt-1.5 px-0.5 text-[#222a1e]">
                        <span class="text-[10.5px] font-extrabold tracking-tight truncate">
                          {{ getStampProvinceName(product) }}
                        </span>
                        <NuxtLink
                          :to="getPostLink(product)"
                          class="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#162412] hover:bg-[#314c24] text-[#fbe454] text-[9px] font-extrabold transition flex-shrink-0"
                          @click.stop>
                          <span>{{ locale === 'en' ? 'View' : 'Xem' }}</span>
                          <span aria-hidden="true">→</span>
                        </NuxtLink>
                      </div>

                      <!-- NÚT TẢI ẢNH KỶ NIỆM ĐỂ CHÍNH THỨC ĐÓNG DẤU TEM -->
                      <div class="mt-1.5 pt-1.5 border-t border-dashed border-[#4e6b38]/25">
                        <button
                          v-if="!isArchivedStamp(product.databaseId)"
                          type="button"
                          class="w-full inline-flex items-center justify-center gap-1 py-1 px-2 rounded bg-[#4e6b38]/10 hover:bg-[#4e6b38] text-[#2c441e] hover:text-white border border-dashed border-[#4e6b38]/45 text-[9.5px] font-extrabold transition"
                          @click.stop="triggerMemoryUpload(product)">
                          <UIcon name="i-lucide-camera" class="w-3 h-3" />
                          <span>{{ locale === 'en' ? 'Add your memory' : '+ Ảnh kỷ niệm đóng dấu' }}</span>
                        </button>
                        <div v-else class="flex items-center justify-between gap-1">
                          <span class="inline-flex items-center gap-1 text-[9px] font-extrabold text-[#9b1d18] truncate">
                            <UIcon name="i-lucide-badge-check" class="w-3 h-3 flex-shrink-0" />
                            <span>{{ locale === 'en' ? 'Archived' : 'Đã lưu trữ' }}</span>
                          </span>
                          <div class="flex items-center gap-1 flex-shrink-0">
                            <button
                              type="button"
                              class="px-1.5 py-0.5 rounded bg-[#4e6b38]/12 hover:bg-[#4e6b38]/25 text-[#2c441e] text-[8.5px] font-bold transition"
                              :title="locale === 'en' ? 'Change photo' : 'Đổi ảnh kỷ niệm'"
                              @click.stop="triggerMemoryUpload(product)">
                              {{ locale === 'en' ? 'Edit' : 'Đổi' }}
                            </button>
                            <button
                              type="button"
                              class="p-0.5 rounded hover:bg-red-100 text-[#9b1d18]/75 hover:text-red-700 transition"
                              :title="locale === 'en' ? 'Remove memory photo' : 'Gỡ ảnh kỷ niệm'"
                              @click.stop="removeMemory(product)">
                              <UIcon name="i-lucide-trash-2" class="w-2.5 h-2.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- Thanh gợi ý thao tác ở mép dưới bàn -->
            <div
              v-show="viewMode === 'desk'"
              class="relative z-20 flex flex-wrap items-center justify-between gap-2 px-4 sm:px-5 py-2.5 border-t border-[#8fb573]/18 bg-[#121e13]/92 text-[11px] text-[#cbe39b]/85">
              <div class="flex items-center gap-2">
                <UIcon name="i-lucide-move" class="w-3.5 h-3.5 text-[#fbe454]" />
                <span>
                  {{
                    locale === 'en'
                      ? 'Drag & stack stamps · Add your photo to seal each stamp · Export PNG anytime'
                      : 'Kéo thả & xếp chồng tem · Tải ảnh kỷ niệm để đóng dấu chính thức · Bấm "Xuất ảnh bàn" để lưu giữ'
                  }}
                </span>
              </div>
              <span v-if="selectedProvinceSlug && visibleClusters[0]" class="inline-flex items-center gap-2">
                <span class="text-[#fbe454] font-bold">{{ visibleClusters[0].provinceName }}</span>
                <button
                  type="button"
                  class="underline hover:text-white"
                  @click="selectedProvinceSlug = ''">
                  {{ locale === 'en' ? 'Show all' : 'Xem tất cả' }}
                </button>
              </span>
            </div>

            <!-- ==================== CHẾ ĐỘ 2: ALBUM TRANG HỘ CHIẾU THEO TỈNH ==================== -->
            <div v-show="viewMode === 'album'" class="vl-desk-surface p-4 sm:p-5 space-y-6">
              <section
                v-for="cluster in visibleClusters"
                :key="`album-${cluster.slug}`"
                class="rounded-2xl bg-black/22 border border-[#8fb573]/22 p-4">
                <div class="flex flex-wrap items-center justify-between gap-2 mb-4 pb-2.5 border-b border-white/10">
                  <div>
                    <div v-if="cluster.regionName" class="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#a8cb8c]">
                      {{ localizeRegionName(cluster.regionName, locale) }}
                    </div>
                    <div class="flex items-center gap-2 mt-0.5">
                      <h2 class="text-lg font-extrabold text-white">{{ cluster.provinceName }}</h2>
                      <span class="px-2 py-0.5 rounded-full bg-white/10 text-[11px] font-bold text-[#fbe454]">
                        {{ cluster.items.length }} {{ locale === 'en' ? 'stamps' : 'tem' }}
                      </span>
                    </div>
                  </div>
                  <div class="flex items-center gap-2">
                    <NuxtLink
                      v-if="cluster.slug === 'ninh-binh'"
                      :to="localePath('/lens?view=ninh-binh-3d')"
                      class="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#fbe454] text-[#162412] text-[11px] font-extrabold hover:brightness-95 transition">
                      <UIcon name="i-lucide-box" class="w-3.5 h-3.5" />
                      <span>{{ locale === 'en' ? 'Ninh Binh 3D →' : 'Ninh Bình 3D →' }}</span>
                    </NuxtLink>
                    <NuxtLink
                      v-if="cluster.isMatchedProvince"
                      :to="localePath(`/provinces/${cluster.slug}`)"
                      class="text-xs font-bold text-[#fbe454] hover:underline">
                      {{ locale === 'en' ? 'Explore →' : 'Khám phá tỉnh →' }}
                    </NuxtLink>
                  </div>
                </div>

                <div class="grid grid-cols-2 xl:grid-cols-3 gap-2.5 sm:gap-5">
                  <div
                    v-for="(product, idx) in cluster.items"
                    :key="`album-stamp-${product.databaseId}`"
                    class="relative group transition-transform duration-300 hover:scale-[1.03] hover:rotate-0"
                    :class="idx % 2 === 0 ? '-rotate-[1.2deg]' : 'rotate-[1.2deg]'">
                    <div
                      class="vl-pushpin pointer-events-none"
                      :class="isArchivedStamp(product.databaseId) ? 'vl-pushpin-sealed' : 'vl-pushpin-pending'"
                      aria-hidden="true">
                      <span v-if="isArchivedStamp(product.databaseId)" class="vl-pin-pulse" />
                      <span class="vl-pin-head" />
                    </div>
                    <div class="vl-stamp-shadow">
                      <div class="vl-stamp-paper">
                        <div class="vl-stamp-inner">
                          <div class="relative overflow-hidden aspect-[4/3.6] bg-[#1f261c]">
                            <video
                              v-if="shouldShowVideo(product)"
                              :src="product.videoUrl"
                              :poster="product.image?.sourceUrl"
                              muted
                              loop
                              playsinline
                              autoplay
                              class="w-full h-full object-cover" />
                            <img
                              v-else
                              :src="getDisplayImage(product)"
                              :alt="product.name"
                              class="w-full h-full object-cover" />
                            <div class="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/15" />
                            <button
                              type="button"
                              class="absolute top-1.5 right-1.5 w-6 h-6 rounded-full flex items-center justify-center bg-black/60 hover:bg-red-600 text-white transition"
                              :title="$t('favorites.unsave_title')"
                              @click="removeFromList(product.databaseId)">
                              <UIcon name="i-lucide-x" class="w-3.5 h-3.5" />
                            </button>
                            <div class="absolute inset-x-0 bottom-0 p-2 text-white">
                              <div class="text-[9px] font-extrabold uppercase tracking-[0.12em] text-[#fbe454]">
                                {{ formatStampCategory(product) }}
                              </div>
                              <div class="text-xs font-extrabold leading-tight line-clamp-2">{{ product.name }}</div>
                            </div>
                            <div
                              class="vl-postmark pointer-events-none"
                              :class="isArchivedStamp(product.databaseId) ? 'vl-postmark-sealed' : 'vl-postmark-pending'"
                              aria-hidden="true">
                              <span class="text-[5.8px] font-black tracking-[0.1em] uppercase">
                                {{ isArchivedStamp(product.databaseId) ? (locale === 'en' ? 'SEALED' : 'ĐÃ LƯU') : (locale === 'en' ? 'PENDING' : 'CHƯA ĐÓNG') }}
                              </span>
                              <span class="text-[8.5px] font-black leading-none my-0.5">{{ getStampCode(product) }}</span>
                              <span class="text-[5.5px] font-bold tracking-wider uppercase">
                                {{ getMemory(product.databaseId)?.archivedDate || (locale === 'en' ? 'NO PHOTO' : 'CHƯA ẢNH') }}
                              </span>
                            </div>
                          </div>
                          <div class="flex items-center justify-between gap-1.5 pt-1.5 px-0.5 text-[#222a1e]">
                            <span class="text-[10px] font-extrabold truncate">{{ cluster.provinceName }}</span>
                            <NuxtLink
                              :to="getPostLink(product)"
                              class="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#162412] text-[#fbe454] text-[9px] font-extrabold">
                              <span>{{ locale === 'en' ? 'View' : 'Xem' }}</span>
                              <span aria-hidden="true">→</span>
                            </NuxtLink>
                          </div>
                          <div class="mt-1.5 pt-1.5 border-t border-dashed border-[#4e6b38]/25">
                            <button
                              type="button"
                              class="w-full inline-flex items-center justify-center gap-1 py-1 px-2 rounded bg-[#4e6b38]/10 hover:bg-[#4e6b38] text-[#2c441e] hover:text-white border border-dashed border-[#4e6b38]/45 text-[9.5px] font-extrabold transition"
                              @click="triggerMemoryUpload(product)">
                              <UIcon :name="isArchivedStamp(product.databaseId) ? 'i-lucide-badge-check' : 'i-lucide-camera'" class="w-3 h-3" />
                              <span>{{ isArchivedStamp(product.databaseId) ? (locale === 'en' ? 'Sealed · Change photo' : 'Đã lưu · Đổi ảnh') : (locale === 'en' ? 'Add memory to seal' : '+ Ảnh kỷ niệm đóng dấu') }}</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            </div>
          </div>
        </div>
      </div>
    </template>

    <!-- ==================== MÀN HÌNH TRỐNG SANG TRỌNG ==================== -->
    <div
      v-else
      class="relative overflow-hidden rounded-3xl bg-white dark:bg-[#141a13] border border-[#181916]/10 dark:border-[#8fb573]/20 p-4 sm:p-6 lg:p-8 pb-12 sm:pb-16 shadow-sm">
      <div class="vl-mist-layer pointer-events-none" aria-hidden="true">
        <span class="vl-rays" />
        <span class="vl-vignette" />
        <span class="vl-cloud vl-cloud-1" />
        <span class="vl-cloud vl-cloud-2" />
        <span class="vl-cloud vl-cloud-3" />
        <span class="vl-grain" />
        <span class="vl-glow-dot vl-dot-1" />
        <span class="vl-glow-dot vl-dot-2" />
        <span class="vl-glow-dot vl-dot-3" />
        <span class="vl-glow-dot vl-dot-4" />
        <span class="vl-glow-dot vl-dot-5" />
      </div>

      <div class="vl-waves pointer-events-none" aria-hidden="true">
        <svg class="vl-wave vl-wave-back" viewBox="0 0 1200 120" preserveAspectRatio="none">
          <path d="M0,64 C150,20 320,104 480,62 C640,20 820,98 1000,56 C1100,32 1160,52 1200,64 L1200,120 L0,120 Z" />
        </svg>
        <svg class="vl-wave vl-wave-front" viewBox="0 0 1200 120" preserveAspectRatio="none">
          <path d="M0,78 C180,34 360,110 540,70 C720,30 900,104 1080,66 C1140,52 1180,64 1200,78 L1200,120 L0,120 Z" />
        </svg>
      </div>

      <div class="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
        <div class="lg:col-span-5">
          <div class="relative rounded-3xl overflow-hidden border border-[#2f523d]/40">
            <VietnamMapSvg
              model-value=""
              :dimmed="true"
              :hide-ninh-binh-callout="true" />
            <div class="pointer-events-none absolute top-4 left-4 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/55 border border-[#fbe454]/40 text-[#fbe454] text-[11px] font-extrabold backdrop-blur-md">
              <UIcon name="i-lucide-sparkles" class="w-3.5 h-3.5" />
              <span>{{ locale === 'en' ? '0 / 34 provinces · 0 / 6 regions' : '0 / 34 tỉnh · 0 / 6 vùng miền' }}</span>
            </div>
          </div>
        </div>

        <div class="lg:col-span-7">
          <div class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#4e6b38]/12 dark:bg-[#fbe454]/15 text-[#2c441e] dark:text-[#fbe454] text-[11px] font-extrabold uppercase tracking-wider mb-3">
            <UIcon name="i-lucide-stamp" class="w-3.5 h-3.5" />
            <span>{{ locale === 'en' ? 'Heritage Passport' : 'Hộ chiếu Di sản Việt Nam' }}</span>
          </div>
          <h1 class="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#181916] dark:text-white leading-tight">
            {{
              locale === 'en'
                ? 'Save your first stamp to archive your Vietnam memories'
                : 'Lưu tấm tem đầu tiên để bắt đầu lưu trữ kỷ niệm Việt Nam'
            }}
          </h1>
          <p class="text-sm text-[#5e6057] dark:text-[#a3a69c] mt-2.5 max-w-2xl">
            {{
              locale === 'en'
                ? 'Pin destinations on your desk, upload your own photos to officially seal each stamp, and export your passport board as PNG.'
                : 'Ghim địa điểm lên bàn hộ chiếu, tải ảnh kỷ niệm cá nhân để chính thức đóng dấu từng con tem và xuất ảnh PNG lưu giữ.'
            }}
          </p>

          <div class="mt-5 sm:mt-6 grid grid-cols-2 md:grid-cols-3 gap-2.5 sm:gap-4">
            <div
              v-for="(dest, idx) in featuredEmptyDestinations"
              :key="dest.slug"
              class="vl-stamp-shadow transition-transform duration-300 hover:scale-[1.03] hover:rotate-0"
              :class="idx % 3 === 0 ? '-rotate-[1.2deg]' : idx % 3 === 1 ? 'rotate-[1deg]' : '-rotate-[0.7deg]'">
              <div class="vl-stamp-paper">
                <div class="vl-stamp-inner flex flex-col">
                  <div class="relative h-28 overflow-hidden bg-[#1f261c]">
                    <img
                      :src="dest.image"
                      :alt="dest.name"
                      class="w-full h-full object-cover"
                      loading="lazy" />
                    <div class="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent flex items-end p-2.5">
                      <div class="text-white">
                        <div class="text-xs font-extrabold leading-tight">{{ dest.name }}</div>
                        <div class="text-[10px] text-[#fbe454]/90 truncate">{{ localizeRegionName(dest.region, locale) }}</div>
                      </div>
                    </div>
                  </div>
                  <div class="p-2 flex-1 flex flex-col justify-between gap-2 text-[#222a1e]">
                    <p class="text-[11px] text-[#4c5145] line-clamp-2">{{ dest.tagline }}</p>
                    <button
                      type="button"
                      :disabled="savingSuggestionSlug === dest.slug"
                      @click="quickSaveProvince(dest)"
                      class="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded bg-[#4e6b38] hover:bg-[#3f582c] text-white text-[11px] font-bold transition disabled:opacity-60">
                      <UIcon
                        :name="savingSuggestionSlug === dest.slug ? 'i-lucide-loader-2' : 'i-lucide-heart'"
                        :class="['w-3.5 h-3.5', savingSuggestionSlug === dest.slug ? 'animate-spin' : '']" />
                      <span>{{ locale === 'en' ? 'Quick save' : 'Lưu thử 1 chạm' }}</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div class="mt-6 flex flex-wrap items-center gap-3">
            <NuxtLink
              :to="localePath('/')"
              class="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#162412] dark:bg-[#fbe454] text-white dark:text-[#162412] text-xs font-extrabold hover:opacity-95 transition">
              <span>{{ locale === 'en' ? 'Explore FOR YOU feed' : 'Khám phá trang chủ FOR YOU' }}</span>
              <span aria-hidden="true">→</span>
            </NuxtLink>
            <NuxtLink
              :to="localePath('/lens?view=ninh-binh-3d')"
              class="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full border border-[#181916]/15 dark:border-white/15 text-[#181916] dark:text-white text-xs font-bold hover:bg-black/5 dark:hover:bg-white/5 transition">
              <UIcon name="i-lucide-box" class="w-3.5 h-3.5 text-[#4e6b38] dark:text-[#fbe454]" />
              <span>{{ locale === 'en' ? 'Try Ninh Binh 3D' : 'Trải nghiệm Ninh Bình 3D' }}</span>
            </NuxtLink>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style lang="postcss">
/* ==================== BÀN HỘ CHIẾU (PASSPORT TRAVEL DESK) ==================== */
.vl-desk-shell {
  background: #172719;
}

.vl-desk-surface {
  background-color: #162618;
  background-image:
    radial-gradient(ellipse 80% 60% at 22% 18%, rgba(143, 181, 115, 0.16), transparent 60%),
    radial-gradient(ellipse 65% 55% at 82% 82%, rgba(251, 228, 84, 0.09), transparent 62%),
    linear-gradient(rgba(185, 214, 162, 0.055) 1px, transparent 1px),
    linear-gradient(90deg, rgba(185, 214, 162, 0.055) 1px, transparent 1px);
  background-size: 100% 100%, 100% 100%, 34px 34px, 34px 34px;
}

/* ==================== GHIM ĐINH TÁN TRÊN TEM (GIỐNG GHIM BẢN ĐỒ) ==================== */
.vl-pushpin {
  position: absolute;
  top: -2px;
  left: 50%;
  transform: translateX(-50%);
  width: 20px;
  height: 20px;
  z-index: 20;
  display: flex;
  align-items: center;
  justify-content: center;
}

.vl-pin-head {
  position: relative;
  width: 15px;
  height: 15px;
  border-radius: 9999px;
  border: 1.5px solid rgba(255, 255, 255, 0.72);
  box-shadow: 0 4px 7px rgba(0, 0, 0, 0.48), inset 0 -2px 3px rgba(0, 0, 0, 0.3);
}

.vl-pin-head::after {
  content: '';
  position: absolute;
  top: 2px;
  left: 3px;
  width: 4.5px;
  height: 4.5px;
  border-radius: 9999px;
  background: rgba(255, 255, 255, 0.85);
}

.vl-pushpin-pending .vl-pin-head {
  background: radial-gradient(circle at 35% 30%, #fff1a1, #d6b61e 58%, #7a6307 100%);
}

.vl-pushpin-sealed .vl-pin-head {
  background: radial-gradient(circle at 35% 30%, #ff8b82, #c93a2f 58%, #6d140e 100%);
}

.vl-pin-pulse {
  position: absolute;
  inset: -4px;
  border-radius: 9999px;
  border: 1.5px solid rgba(251, 228, 84, 0.75);
  animation: vlPinPulse 2.4s ease-out infinite;
}

@keyframes vlPinPulse {
  0%   { transform: scale(0.75); opacity: 0.9; }
  75%  { transform: scale(1.75); opacity: 0; }
  100% { transform: scale(1.75); opacity: 0; }
}

/* ==================== TEM BƯU CHÍNH RĂNG CƯA (PERFORATED STAMP) ==================== */
.vl-stamp-shadow {
  filter: drop-shadow(0 12px 18px rgba(0, 0, 0, 0.42)) drop-shadow(0 2px 5px rgba(0, 0, 0, 0.28));
}

.vl-stamp-paper {
  position: relative;
  padding: 7px;
  background-image: radial-gradient(circle, transparent 4.2px, #fbfaf4 4.6px);
  background-size: 14px 14px;
  background-position: -7px -7px;
}

.vl-stamp-inner {
  position: relative;
  z-index: 1;
  background: #fbfaf4;
  padding: 4px;
  border: 1px solid rgba(78, 107, 56, 0.16);
}

/* ==================== DẤU MỘC BƯU ĐIỆN (ĐÃ LƯU vs CHƯA ĐÓNG DẤU) ==================== */
.vl-postmark {
  position: absolute;
  top: 7px;
  right: 7px;
  width: 50px;
  height: 50px;
  border-radius: 9999px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  transform: rotate(14deg);
  text-align: center;
  line-height: 1.05;
}

.vl-postmark-pending {
  border: 1.5px dashed rgba(255, 255, 255, 0.58);
  background: rgba(16, 28, 14, 0.36);
  color: rgba(255, 255, 255, 0.72);
  backdrop-filter: blur(1px);
}

.vl-postmark-sealed {
  border: 2px solid #fbe454;
  outline: 1.5px dashed #fbe454;
  outline-offset: -5px;
  background: rgba(155, 29, 24, 0.8);
  color: #fbe454;
  box-shadow: 0 3px 12px rgba(155, 29, 24, 0.55);
}

.vl-stamp-pop {
  animation: vlStampSlam 0.65s cubic-bezier(0.22, 1.4, 0.36, 1) both;
}

@keyframes vlStampSlam {
  0%   { transform: rotate(28deg) scale(2.1); opacity: 0; }
  60%  { transform: rotate(12deg) scale(0.92); opacity: 1; }
  100% { transform: rotate(14deg) scale(1); opacity: 1; }
}

/* ==================== CƠ CHẾ KÉO THẢ TEM ==================== */
.vl-draggable-stamp {
  position: absolute;
  top: 0;
  left: 0;
  cursor: grab;
  touch-action: none;
  user-select: none;
  will-change: transform;
  transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1), filter 0.2s ease;
}

.vl-draggable-stamp.is-dragging {
  cursor: grabbing;
  transition: none;
}

.vl-draggable-stamp.is-dragging .vl-stamp-shadow {
  filter: drop-shadow(0 22px 28px rgba(0, 0, 0, 0.56)) drop-shadow(0 6px 10px rgba(0, 0, 0, 0.32));
}

.vl-brass-clock {
  filter: drop-shadow(0 4px 10px rgba(0, 0, 0, 0.45));
}

.vl-slim-scroll::-webkit-scrollbar {
  width: 5px;
}
.vl-slim-scroll::-webkit-scrollbar-thumb {
  background: rgba(143, 181, 115, 0.35);
  border-radius: 999px;
}

/* ==================== HIỆU ỨNG NỀN EMERALD MIST ==================== */
.vl-mist-layer {
  position: absolute;
  inset: 0;
  overflow: hidden;
  border-radius: inherit;
  z-index: 0;
}

.vl-rays {
  position: absolute;
  left: 50%;
  top: -40%;
  width: 140%;
  height: 180%;
  transform: translateX(-50%);
  background: repeating-conic-gradient(
    from 195deg at 50% 62%,
    rgba(251, 228, 84, 0.08) 0deg 4deg,
    transparent 4deg 16deg
  );
  -webkit-mask-image: radial-gradient(closest-side, #000 10%, transparent 92%);
  mask-image: radial-gradient(closest-side, #000 10%, transparent 92%);
  opacity: 0.72;
  animation: vlRaysPulse 14s ease-in-out infinite alternate;
}

.vl-vignette {
  position: absolute;
  inset: 0;
  background: radial-gradient(80% 72% at 50% 44%, transparent 32%, rgba(16, 26, 15, 0.28) 78%, rgba(10, 18, 10, 0.55) 100%);
}

.vl-grain {
  position: absolute;
  inset: 0;
  opacity: 0.14;
  mix-blend-mode: soft-light;
  background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 180 180' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
}

.vl-waves {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 76px;
  overflow: hidden;
  z-index: 1;
}

.vl-waves-hero {
  height: 36px;
}

.vl-svg-cloud {
  position: absolute;
  width: 240px;
  height: auto;
  pointer-events: none;
  will-change: transform;
  opacity: 0.88;
}

.vl-svg-cloud-a {
  top: 6px;
  left: -260px;
  animation: vlSvgCloudFly 30s linear infinite;
}

@keyframes vlSvgCloudFly {
  from { transform: translateX(0); }
  to   { transform: translateX(calc(100vw + 320px)); }
}

.vl-wave {
  position: absolute;
  bottom: 0;
  left: 0;
  width: 200%;
  height: 100%;
  will-change: transform;
}

.vl-wave-back {
  fill: rgba(78, 107, 56, 0.16);
  animation: vlWaveSlide 22s linear infinite;
}

.vl-wave-front {
  fill: rgba(143, 181, 115, 0.14);
  animation: vlWaveSlide 15s linear infinite reverse;
}

@keyframes vlRaysPulse {
  0%   { opacity: 0.55; transform: translateX(-50%) scale(1); }
  100% { opacity: 0.9; transform: translateX(-50%) scale(1.06); }
}

@keyframes vlWaveSlide {
  from { transform: translateX(0); }
  to   { transform: translateX(-50%); }
}

.vl-cloud {
  position: absolute;
  border-radius: 9999px;
  filter: blur(62px);
  opacity: 0.34;
  will-change: transform, opacity;
}

.vl-cloud-1 {
  width: 420px;
  height: 280px;
  top: -110px;
  left: -80px;
  background: radial-gradient(circle, rgba(78, 107, 56, 0.72) 0%, rgba(143, 181, 115, 0.25) 55%, transparent 75%);
  animation: vlCloudDriftA 18s ease-in-out infinite alternate;
}

.vl-cloud-2 {
  width: 460px;
  height: 300px;
  bottom: -120px;
  right: -70px;
  background: radial-gradient(circle, rgba(143, 181, 115, 0.58) 0%, rgba(78, 107, 56, 0.24) 55%, transparent 75%);
  animation: vlCloudDriftB 22s ease-in-out infinite alternate;
}

.vl-cloud-3 {
  width: 320px;
  height: 220px;
  top: 22%;
  right: 18%;
  background: radial-gradient(circle, rgba(251, 228, 84, 0.28) 0%, rgba(143, 181, 115, 0.14) 52%, transparent 75%);
  animation: vlCloudDriftC 16s ease-in-out infinite alternate;
}

.vl-glow-dot {
  position: absolute;
  border-radius: 9999px;
  background: #fbe454;
  box-shadow: 0 0 10px 2px rgba(251, 228, 84, 0.55), 0 0 18px 4px rgba(143, 181, 115, 0.35);
  opacity: 0;
  will-change: transform, opacity;
}

.vl-dot-1 { width: 4px; height: 4px; top: 22%; left: 36%; animation: vlDotFloat 7s ease-in-out infinite; }
.vl-dot-2 { width: 3px; height: 3px; top: 68%; left: 28%; animation: vlDotFloat 9s ease-in-out 1.4s infinite; }
.vl-dot-3 { width: 5px; height: 5px; top: 18%; right: 14%; animation: vlDotFloat 8.2s ease-in-out 2.1s infinite; }
.vl-dot-4 { width: 3.5px; height: 3.5px; bottom: 20%; right: 32%; animation: vlDotFloat 10s ease-in-out 0.8s infinite; }
.vl-dot-5 { width: 4px; height: 4px; top: 48%; left: 52%; animation: vlDotFloat 7.8s ease-in-out 3s infinite; }

@keyframes vlCloudDriftA {
  0%   { transform: translate3d(0, 0, 0) scale(1); }
  50%  { transform: translate3d(55px, 32px, 0) scale(1.12); }
  100% { transform: translate3d(18px, 60px, 0) scale(1.04); }
}

@keyframes vlCloudDriftB {
  0%   { transform: translate3d(0, 0, 0) scale(1.05); }
  50%  { transform: translate3d(-60px, -28px, 0) scale(1.16); }
  100% { transform: translate3d(-24px, -54px, 0) scale(1); }
}

@keyframes vlCloudDriftC {
  0%   { transform: translate3d(0, 0, 0) scale(0.95); opacity: 0.2; }
  50%  { transform: translate3d(-40px, 24px, 0) scale(1.1); opacity: 0.36; }
  100% { transform: translate3d(30px, -18px, 0) scale(1); opacity: 0.22; }
}

@keyframes vlDotFloat {
  0%, 100% { opacity: 0; transform: translate3d(0, 8px, 0) scale(0.7); }
  30%      { opacity: 0.85; }
  65%      { opacity: 0.5; transform: translate3d(12px, -18px, 0) scale(1.15); }
}

@media (prefers-reduced-motion: reduce) {
  .vl-cloud,
  .vl-glow-dot,
  .vl-rays,
  .vl-wave,
  .vl-svg-cloud,
  .vl-pin-pulse,
  .vl-stamp-pop {
    animation: none !important;
  }
}
</style>
