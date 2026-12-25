<!--app/components/AdminInlineTranslator.vue-->
<script setup lang="ts">
import { push } from 'notivue';
import { normalizeTranslationKey, useSiteTranslations } from '~/composables/useSiteTranslations';

const { locale } = useI18n();
const route = useRoute();
const { isAdmin } = useAccountRole();
const {
  dict,
  editMode,
  version,
  reverseIndex,
  loadTranslations,
  saveTranslation,
  resetTranslation,
} = useSiteTranslations();

const modalOpen = ref(false);
const activeSourceKey = ref('');
const viDraft = ref('');
const enDraft = ref('');
const saving = ref(false);
const hoveredEl = ref<HTMLElement | null>(null);

// Map lưu chuỗi gốc ban đầu của từng Text Node và Attribute để đổi qua lại VI <-> EN chính xác
const textOriginMap = new WeakMap<Text, { key: string; leading: string; trailing: string }>();
const attrOriginMap = new WeakMap<Element, Record<string, string>>();
const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'SVG', 'PATH', 'CODE', 'PRE', 'TEXTAREA']);

const isInsideEditorUi = (node: Node | null): boolean => {
  let cur: Node | null = node;
  while (cur) {
    if (cur instanceof HTMLElement && cur.hasAttribute('data-vl-admin-editor')) {
      return true;
    }
    cur = cur.parentNode;
  }
  return false;
};

const getTargetTextForKey = (key: string): string | null => {
  const entry = dict.value[key];
  if (!entry) return null;
  return locale.value === 'en' ? entry.en_text : entry.vi_text;
};

let applyingDom = false;

const applyTranslationsToSubtree = (root: ParentNode) => {
  if (!import.meta.client || applyingDom) return;
  applyingDom = true;
  try {
    // 1. Quét toàn bộ Text Node hiển thị trên trang
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        const parent = node.parentElement;
        if (!parent) return NodeFilter.FILTER_REJECT;
        if (SKIP_TAGS.has(parent.tagName)) return NodeFilter.FILTER_REJECT;
        if (isInsideEditorUi(parent)) return NodeFilter.FILTER_REJECT;
        if (!(node.nodeValue || '').trim()) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      },
    });

    let current: Node | null = walker.nextNode();
    while (current) {
      const textNode = current as Text;
      const rawVal = textNode.nodeValue || '';
      const trimmed = normalizeTranslationKey(rawVal);

      if (trimmed.length >= 1) {
        let meta = textOriginMap.get(textNode);
        if (!meta) {
          const leadMatch = rawVal.match(/^\s*/);
          const trailMatch = rawVal.match(/\s*$/);
          const resolvedKey = reverseIndex.value[trimmed] || trimmed;
          meta = {
            key: resolvedKey,
            leading: leadMatch ? leadMatch[0] : '',
            trailing: trailMatch ? trailMatch[0] : '',
          };
          textOriginMap.set(textNode, meta);
        } else {
          // Nếu Vue vừa cập nhật nội dung mới khác hẳn cả key lẫn bản dịch cũ -> cập nhật lại key gốc
          const prevEntry = dict.value[meta.key];
          const matchesKnown =
            trimmed === meta.key ||
            (prevEntry &&
              (trimmed === normalizeTranslationKey(prevEntry.vi_text) ||
                trimmed === normalizeTranslationKey(prevEntry.en_text)));
          if (!matchesKnown) {
            const leadMatch = rawVal.match(/^\s*/);
            const trailMatch = rawVal.match(/\s*$/);
            meta = {
              key: reverseIndex.value[trimmed] || trimmed,
              leading: leadMatch ? leadMatch[0] : '',
              trailing: trailMatch ? trailMatch[0] : '',
            };
            textOriginMap.set(textNode, meta);
          }
        }

        const translated = getTargetTextForKey(meta.key);
        if (translated !== null) {
          const desired = `${meta.leading}${translated}${meta.trailing}`;
          if (textNode.nodeValue !== desired) {
            textNode.nodeValue = desired;
          }
        }
      }
      current = walker.nextNode();
    }

    // 2. Quét placeholder & title của input/button/link
    if (root instanceof HTMLElement || root instanceof Document) {
      const attrEls = root.querySelectorAll('[placeholder], [title]');
      attrEls.forEach((el) => {
        if (isInsideEditorUi(el)) return;
        let savedAttrs = attrOriginMap.get(el);
        if (!savedAttrs) {
          savedAttrs = {};
          attrOriginMap.set(el, savedAttrs);
        }
        for (const attrName of ['placeholder', 'title'] as const) {
          const val = el.getAttribute(attrName);
          if (!val || !val.trim()) continue;
          const norm = normalizeTranslationKey(val);
          if (!savedAttrs[attrName]) {
            savedAttrs[attrName] = reverseIndex.value[norm] || norm;
          }
          const key = savedAttrs[attrName]!;
          const translated = getTargetTextForKey(key);
          if (translated !== null && val !== translated) {
            el.setAttribute(attrName, translated);
          }
        }
      });
    }
  } finally {
    applyingDom = false;
  }
};

let rafId: number | null = null;
const scheduleApplyAll = () => {
  if (!import.meta.client) return;
  if (rafId !== null) cancelAnimationFrame(rafId);
  rafId = requestAnimationFrame(() => {
    rafId = null;
    if (document?.body) {
      applyTranslationsToSubtree(document.body);
    }
  });
};

// Tìm phần tử chứa chữ gần nhất tại vị trí chuột bấm / rê
const extractEditableInfo = (target: EventTarget | null): { el: HTMLElement; key: string; currentText: string } | null => {
  if (!(target instanceof HTMLElement)) return null;
  if (isInsideEditorUi(target)) return null;

  // Nếu là ô input/textarea có placeholder
  if ((target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) && target.placeholder) {
    const saved = attrOriginMap.get(target)?.placeholder;
    const norm = saved || reverseIndex.value[normalizeTranslationKey(target.placeholder)] || normalizeTranslationKey(target.placeholder);
    if (norm) {
      return { el: target, key: norm, currentText: target.placeholder };
    }
  }

  // Ưu tiên lấy Text Node trực tiếp của phần tử được bấm, nếu không có mới lấy innerText gọn
  let candidateEl: HTMLElement | null = target;
  while (candidateEl && candidateEl !== document.body) {
    if (isInsideEditorUi(candidateEl)) return null;

    // Kiểm tra các text node con trực tiếp
    const directTexts: Text[] = [];
    candidateEl.childNodes.forEach((n) => {
      if (n.nodeType === Node.TEXT_NODE && (n.nodeValue || '').trim()) {
        directTexts.push(n as Text);
      }
    });

    if (directTexts.length === 1) {
      const tNode = directTexts[0]!;
      const meta = textOriginMap.get(tNode);
      const raw = (tNode.nodeValue || '').trim();
      const key = meta?.key || reverseIndex.value[normalizeTranslationKey(raw)] || normalizeTranslationKey(raw);
      if (key) {
        return { el: candidateEl, key, currentText: raw };
      }
    }

    // Nếu phần tử lá (button, span, a, p, h1..h6, li, div nhỏ) có chuỗi chữ gọn
    const fullText = (candidateEl.innerText || '').trim();
    if (fullText && fullText.length <= 600 && candidateEl.children.length <= 2) {
      const norm = normalizeTranslationKey(fullText);
      const key = reverseIndex.value[norm] || norm;
      return { el: candidateEl, key, currentText: fullText };
    }

    candidateEl = candidateEl.parentElement;
  }

  return null;
};

const openEditorFor = (key: string, fallbackText: string) => {
  const existing = dict.value[key];
  activeSourceKey.value = key;
  viDraft.value = existing ? existing.vi_text : fallbackText;
  enDraft.value = existing ? existing.en_text : fallbackText;
  modalOpen.value = true;
};

const onDocumentMouseMove = (e: MouseEvent) => {
  if (!isAdmin.value || !editMode.value || modalOpen.value) {
    if (hoveredEl.value) {
      hoveredEl.value.removeAttribute('data-vl-edit-hover');
      hoveredEl.value = null;
    }
    return;
  }
  const info = extractEditableInfo(e.target);
  if (hoveredEl.value && hoveredEl.value !== info?.el) {
    hoveredEl.value.removeAttribute('data-vl-edit-hover');
  }
  if (info?.el) {
    info.el.setAttribute('data-vl-edit-hover', '1');
    hoveredEl.value = info.el;
  } else {
    hoveredEl.value = null;
  }
};

const onDocumentClickCapture = (e: MouseEvent) => {
  if (!isAdmin.value || !editMode.value || modalOpen.value) return;
  if (isInsideEditorUi(e.target as Node)) return;

  const info = extractEditableInfo(e.target);
  if (!info) return;

  e.preventDefault();
  e.stopPropagation();
  e.stopImmediatePropagation();

  if (hoveredEl.value) {
    hoveredEl.value.removeAttribute('data-vl-edit-hover');
    hoveredEl.value = null;
  }
  openEditorFor(info.key, info.currentText);
};

const handleSave = async () => {
  if (!activeSourceKey.value || saving.value) return;
  const key = activeSourceKey.value;
  const vi = viDraft.value;
  const en = enDraft.value;

  // Đóng hộp thoại ngay để chữ đổi tức thì trên trang
  modalOpen.value = false;
  saving.value = true;
  try {
    const savePromise = saveTranslation(key, vi, en);
    scheduleApplyAll();
    await savePromise;
    push.success('Đã lưu nội dung Tiếng Việt & Tiếng Anh!');
  } catch (err: any) {
    scheduleApplyAll();
    push.error(err?.message || 'Không thể lưu bản dịch lên Supabase.');
  } finally {
    saving.value = false;
  }
};

const handleReset = async () => {
  if (!activeSourceKey.value) return;
  saving.value = true;
  try {
    await resetTranslation(activeSourceKey.value);
    modalOpen.value = false;
    push.info('Đã khôi phục về chữ gốc mặc định (tải lại trang để áp dụng hoàn toàn).');
  } catch (err: any) {
    push.error(err?.message || 'Không thể khôi phục chữ gốc.');
  } finally {
    saving.value = false;
  }
};

const toggleEditMode = () => {
  editMode.value = !editMode.value;
  if (!editMode.value && hoveredEl.value) {
    hoveredEl.value.removeAttribute('data-vl-edit-hover');
    hoveredEl.value = null;
  }
};

let observer: MutationObserver | null = null;

onMounted(async () => {
  await loadTranslations();
  scheduleApplyAll();

  observer = new MutationObserver((mutations) => {
    if (applyingDom) return;
    for (const m of mutations) {
      if (m.addedNodes.length > 0 || m.type === 'characterData') {
        scheduleApplyAll();
        break;
      }
    }
  });
  observer.observe(document.body, {
    childList: true,
    subtree: true,
    characterData: true,
  });

  document.addEventListener('mousemove', onDocumentMouseMove, true);
  document.addEventListener('click', onDocumentClickCapture, true);
});

onBeforeUnmount(() => {
  if (observer) observer.disconnect();
  document.removeEventListener('mousemove', onDocumentMouseMove, true);
  document.removeEventListener('click', onDocumentClickCapture, true);
  if (hoveredEl.value) hoveredEl.value.removeAttribute('data-vl-edit-hover');
});

watch([locale, version, () => route.fullPath], () => {
  nextTick(() => {
    scheduleApplyAll();
  });
  // Chờ hiệu ứng chuyển trang (<Transition mode="out-in">) gắn xong DOM mới rồi áp lại bản dịch từ Supabase
  if (import.meta.client) {
    setTimeout(() => scheduleApplyAll(), 280);
  }
});

watch(isAdmin, (val) => {
  if (!val) {
    editMode.value = false;
    modalOpen.value = false;
  }
});
</script>

<template>
  <!-- Toàn bộ giao diện sửa chữ chỉ xuất hiện khi tài khoản là ADMIN -->
  <div v-if="isAdmin" data-vl-admin-editor="1">
    <!-- Thanh công cụ nổi dành riêng cho Admin: Sửa chữ VI/EN + Nút Trao quyền & Quản trị toàn quyền -->
    <div class="fixed left-3 right-16 md:right-auto md:left-[84px] bottom-[74px] md:bottom-5 z-50 flex flex-wrap items-center gap-1.5 sm:gap-2 max-w-[calc(100vw-80px)] md:max-w-none">
      <div
        class="flex items-center gap-1.5 sm:gap-2 rounded-full px-3 sm:px-3.5 py-2 shadow-2xl border transition-all"
        :class="
          editMode
            ? 'bg-[#fbe454] text-[#1c2b12] border-[#1c2b12]/20 ring-4 ring-[#fbe454]/35'
            : 'bg-[#1c2b12]/95 text-white border-white/15 hover:bg-[#263b18]'
        ">
        <button
          type="button"
          @click="toggleEditMode"
          class="flex items-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs font-extrabold tracking-wide whitespace-nowrap">
          <span
            class="w-2.5 h-2.5 rounded-full flex-shrink-0"
            :class="editMode ? 'bg-red-600 animate-ping' : 'bg-[#fbe454]'"></span>
          <span class="sm:hidden">
            {{ editMode ? 'Đang sửa' : '✎ Sửa chữ' }}
          </span>
          <span class="hidden sm:inline">
            {{ editMode ? 'ĐANG BẬT SỬA CHỮ (Bấm vào chữ bất kỳ)' : '✎ Admin: Sửa chữ VI / EN' }}
          </span>
        </button>

        <span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-black/15">
          {{ locale === 'vi' ? 'VI' : 'EN' }}
        </span>

        <button
          v-if="editMode"
          type="button"
          @click="toggleEditMode"
          class="ml-1 px-2 py-0.5 rounded-full bg-[#1c2b12] text-[#fbe454] text-[10px] font-extrabold hover:opacity-90">
          Tắt
        </button>
      </div>

      <AdminPowerConsole />
    </div>

    <!-- Hộp thoại 2 ô: Nhãn Tiếng Việt & Nhãn Tiếng Anh -->
    <Transition name="dropdown">
      <div
        v-if="modalOpen"
        class="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
        @click.self="modalOpen = false">
        <div
          class="w-full max-w-xl rounded-[28px] bg-white dark:bg-[#181a17] border border-black/10 dark:border-white/15 shadow-2xl overflow-hidden">
          <div class="bg-[#54713d] text-white px-5 py-4 flex items-center justify-between gap-3">
            <div>
              <div class="text-[11px] font-extrabold uppercase tracking-wider text-[#fbe454]">
                Chế độ Admin · Chỉnh sửa song ngữ trực tiếp
              </div>
              <h3 class="text-base font-black">Sửa nội dung Tiếng Việt &amp; Tiếng Anh</h3>
            </div>
            <button
              type="button"
              @click="modalOpen = false"
              class="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center font-bold text-sm">
              ✕
            </button>
          </div>

          <div class="p-5 space-y-4">
            <div class="rounded-2xl bg-neutral-100 dark:bg-neutral-800/80 px-3.5 py-2.5 text-xs">
              <span class="font-bold text-neutral-500 dark:text-neutral-400">Mã chuỗi gốc:</span>
              <span class="ml-1.5 text-neutral-800 dark:text-neutral-200 line-clamp-2 break-words">{{ activeSourceKey }}</span>
            </div>

            <!-- Ô 1: Nhãn Tiếng Việt -->
            <div class="space-y-1.5">
              <label class="flex items-center justify-between text-xs font-extrabold text-neutral-800 dark:text-neutral-100">
                <span class="inline-flex items-center gap-1.5">
                  <span class="px-2 py-0.5 rounded-md bg-[#54713d] text-white text-[10px] font-black">VI</span>
                  <span>Nội dung Tiếng Việt</span>
                </span>
              </label>
              <textarea
                v-model="viDraft"
                rows="3"
                placeholder="Nhập nội dung hiển thị khi ở chế độ Tiếng Việt..."
                class="w-full rounded-2xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3.5 py-2.5 text-sm text-neutral-900 dark:text-white outline-none focus:ring-2 focus:ring-[#54713d] resize-y"></textarea>
            </div>

            <!-- Ô 2: Nhãn Tiếng Anh -->
            <div class="space-y-1.5">
              <label class="flex items-center justify-between text-xs font-extrabold text-neutral-800 dark:text-neutral-100">
                <span class="inline-flex items-center gap-1.5">
                  <span class="px-2 py-0.5 rounded-md bg-[#1c2b12] text-[#fbe454] text-[10px] font-black">EN</span>
                  <span>Nội dung Tiếng Anh (English)</span>
                </span>
                <button
                  type="button"
                  @click="enDraft = viDraft"
                  class="text-[11px] font-bold text-[#54713d] dark:text-[#fbe454] hover:underline">
                  Sao chép từ ô Việt
                </button>
              </label>
              <textarea
                v-model="enDraft"
                rows="3"
                placeholder="Nhập nội dung hiển thị khi chuyển sang Tiếng Anh (EN)..."
                class="w-full rounded-2xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3.5 py-2.5 text-sm text-neutral-900 dark:text-white outline-none focus:ring-2 focus:ring-[#54713d] resize-y"></textarea>
            </div>

            <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-neutral-200 dark:border-neutral-800">
              <button
                v-if="dict[activeSourceKey]"
                type="button"
                :disabled="saving"
                @click="handleReset"
                class="px-3.5 py-2 rounded-full text-xs font-bold text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition">
                Khôi phục mặc định
              </button>
              <span v-else></span>

              <div class="flex items-center gap-2">
                <button
                  type="button"
                  :disabled="saving"
                  @click="modalOpen = false"
                  class="px-4 py-2 rounded-full bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-xs font-bold transition">
                  Huỷ
                </button>
                <button
                  type="button"
                  :disabled="saving"
                  @click="handleSave"
                  class="px-5 py-2 rounded-full bg-[#54713d] hover:bg-[#435c30] disabled:opacity-60 text-white text-xs font-extrabold shadow-md transition">
                  {{ saving ? 'Đang lưu...' : 'Lưu cả VI & EN' }}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </div>
</template>

<style>
[data-vl-edit-hover='1'] {
  outline: 2px dashed #54713d !important;
  outline-offset: 3px !important;
  background-color: rgba(251, 228, 84, 0.22) !important;
  cursor: pointer !important;
  border-radius: 6px;
}
.dark [data-vl-edit-hover='1'] {
  outline-color: #fbe454 !important;
  background-color: rgba(251, 228, 84, 0.16) !important;
}
</style>
