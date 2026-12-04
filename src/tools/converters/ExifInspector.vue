<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import {
  AlertTriangle,
  Aperture,
  Camera,
  CheckCircle2,
  Compass,
  FileCode2,
  FileDown,
  FileImage,
  Layers,
  MapPin,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-vue-next';
import ToolContainer from '../../components/common/ToolContainer.vue';
import CopyButton from '../../components/common/CopyButton.vue';
import { downloadFile } from '../../utils/download';
import {
  createSampleExifJpeg,
  exportMetadataAsCsv,
  formatBytes,
  injectSampleMetadataIntoJpeg,
  parseImageMetadata,
  stripImageMetadataLossless,
  type IfdGroup,
  type ParsedImageMetadata,
  type StripMetadataResult,
} from './exifMetadataUtils';

const { t } = useI18n();

type ActiveTab = 'overview' | 'gps' | 'tags' | 'xmp' | 'container';

const fileInputRef = ref<HTMLInputElement | null>(null);
const isDragging = ref(false);
const errorMessage = ref('');
const rawBytes = ref<Uint8Array | null>(null);
const metadata = ref<ParsedImageMetadata | null>(null);
const imagePreviewUrl = ref('');
const thumbnailPreviewUrl = ref('');

const activeTab = ref<ActiveTab>('overview');
const tagSearch = ref('');
const selectedIfd = ref<'ALL' | IfdGroup>('ALL');
const keepIccOnStrip = ref(true);
const lastStripResult = ref<StripMetadataResult | null>(null);

function revokeUrls() {
  if (imagePreviewUrl.value) {
    URL.revokeObjectURL(imagePreviewUrl.value);
    imagePreviewUrl.value = '';
  }
  if (thumbnailPreviewUrl.value) {
    URL.revokeObjectURL(thumbnailPreviewUrl.value);
    thumbnailPreviewUrl.value = '';
  }
}

function loadBytes(bytes: Uint8Array, fileName: string) {
  errorMessage.value = '';
  lastStripResult.value = null;
  revokeUrls();

  try {
    const parsed = parseImageMetadata(bytes, fileName);
    rawBytes.value = bytes;
    metadata.value = parsed;

    const mainBlob = new Blob([new Uint8Array(bytes)], { type: parsed.mimeType });
    imagePreviewUrl.value = URL.createObjectURL(mainBlob);

    if (parsed.thumbnailBytes) {
      const thumbBlob = new Blob([new Uint8Array(parsed.thumbnailBytes)], {
        type: parsed.thumbnailMime || 'image/jpeg',
      });
      thumbnailPreviewUrl.value = URL.createObjectURL(thumbBlob);
    }

    activeTab.value = 'overview';
    selectedIfd.value = 'ALL';
    tagSearch.value = '';
  } catch (err) {
    errorMessage.value = err instanceof Error ? err.message : String(err);
  }
}

async function handleFile(file: File) {
  const buf = await file.arrayBuffer();
  loadBytes(new Uint8Array(buf), file.name);
}

function handleFileInputChange(e: Event) {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  if (file) void handleFile(file);
  input.value = '';
}

function handleDrop(e: DragEvent) {
  isDragging.value = false;
  const file = e.dataTransfer?.files?.[0];
  if (file) void handleFile(file);
}

function handlePaste(e: ClipboardEvent) {
  const items = e.clipboardData?.items;
  if (!items) return;
  for (const item of Array.from(items)) {
    if (item.type.startsWith('image/')) {
      const file = item.getAsFile();
      if (file) {
        e.preventDefault();
        void handleFile(file);
        return;
      }
    }
  }
}

async function renderCanvasJpeg(w: number, h: number): Promise<Uint8Array | null> {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.72);
  sky.addColorStop(0, '#0f172a');
  sky.addColorStop(0.55, '#1e3a8a');
  sky.addColorStop(1, '#f97316');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Horizon silhouette
  ctx.fillStyle = '#090d16';
  ctx.beginPath();
  ctx.moveTo(0, h * 0.72);
  ctx.lineTo(w * 0.22, h * 0.6);
  ctx.lineTo(w * 0.42, h * 0.69);
  ctx.lineTo(w * 0.68, h * 0.54);
  ctx.lineTo(w * 0.88, h * 0.66);
  ctx.lineTo(w, h * 0.62);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  // Camera viewfinder crosshairs
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = Math.max(1, w / 400);
  ctx.strokeRect(w * 0.08, h * 0.08, w * 0.84, h * 0.84);
  ctx.beginPath();
  ctx.arc(w * 0.5, h * 0.5, w * 0.07, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = 'rgba(255,255,255,0.86)';
  ctx.font = `600 ${Math.max(11, Math.round(w * 0.03))}px ui-monospace, monospace`;
  ctx.fillText('FUJIFILM X-T5 · XF35mmF1.4 R · ISO 160', w * 0.1, h * 0.88);

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.9),
  );
  if (!blob) return null;
  return new Uint8Array(await blob.arrayBuffer());
}

async function loadSamplePhoto() {
  try {
    const [mainJpeg, thumbJpeg] = await Promise.all([
      renderCanvasJpeg(640, 420),
      renderCanvasJpeg(160, 105),
    ]);
    const sampleBytes = mainJpeg
      ? injectSampleMetadataIntoJpeg(mainJpeg, thumbJpeg ?? undefined)
      : createSampleExifJpeg();
    loadBytes(sampleBytes, 'fujifilm_xt5_sample.jpg');
  } catch {
    loadBytes(createSampleExifJpeg(), 'fujifilm_xt5_sample.jpg');
  }
}

function clearAll() {
  revokeUrls();
  rawBytes.value = null;
  metadata.value = null;
  lastStripResult.value = null;
  errorMessage.value = '';
}

function handleStripAndDownload() {
  if (!rawBytes.value || !metadata.value) return;
  const result = stripImageMetadataLossless(rawBytes.value, {
    keepIccProfile: keepIccOnStrip.value,
  });
  lastStripResult.value = result;

  const dotIdx = metadata.value.fileName.lastIndexOf('.');
  const cleanName =
    dotIdx > 0
      ? `${metadata.value.fileName.slice(0, dotIdx)}.clean${metadata.value.fileName.slice(dotIdx)}`
      : `${metadata.value.fileName}.clean`;

  downloadFile(
    new Blob([new Uint8Array(result.bytes)], { type: result.mimeType }),
    cleanName,
    result.mimeType,
  );
}

function inspectStrippedInPlace() {
  if (!lastStripResult.value || !metadata.value) return;
  const dotIdx = metadata.value.fileName.lastIndexOf('.');
  const cleanName =
    dotIdx > 0
      ? `${metadata.value.fileName.slice(0, dotIdx)}.clean${metadata.value.fileName.slice(dotIdx)}`
      : `${metadata.value.fileName}.clean`;
  loadBytes(lastStripResult.value.bytes, cleanName);
}

function handleExportJson() {
  if (!metadata.value) return;
  const exportObj = {
    ...metadata.value,
    thumbnailBytes: metadata.value.thumbnailBytes
      ? `[Uint8Array ${metadata.value.thumbnailBytes.length} bytes]`
      : null,
  };
  downloadFile(
    JSON.stringify(exportObj, null, 2),
    `${metadata.value.fileName}.metadata.json`,
    'application/json;charset=utf-8',
  );
}

function handleExportCsv() {
  if (!metadata.value) return;
  const csv = exportMetadataAsCsv(metadata.value);
  downloadFile(csv, `${metadata.value.fileName}.metadata.csv`, 'text/csv;charset=utf-8');
}

const availableIfdGroups = computed(() => {
  if (!metadata.value) return [] as { id: 'ALL' | IfdGroup; count: number }[];
  const counts = new Map<IfdGroup, number>();
  for (const tag of metadata.value.tags) {
    counts.set(tag.ifd, (counts.get(tag.ifd) ?? 0) + 1);
  }
  const order: IfdGroup[] = ['IFD0', 'ExifIFD', 'GPSInfo', 'InteropIFD', 'SubIFD', 'IFD1'];
  const list: { id: 'ALL' | IfdGroup; count: number }[] = [
    { id: 'ALL', count: metadata.value.tags.length },
  ];
  for (const grp of order) {
    const c = counts.get(grp) ?? 0;
    if (c > 0) list.push({ id: grp, count: c });
  }
  return list;
});

const filteredTags = computed(() => {
  if (!metadata.value) return [];
  const q = tagSearch.value.trim().toLowerCase();
  return metadata.value.tags.filter((tag) => {
    if (selectedIfd.value !== 'ALL' && tag.ifd !== selectedIfd.value) return false;
    if (!q) return true;
    return (
      tag.name.toLowerCase().includes(q) ||
      tag.tagHex.toLowerCase().includes(q) ||
      tag.displayValue.toLowerCase().includes(q) ||
      tag.ifd.toLowerCase().includes(q)
    );
  });
});

const megapixels = computed(() => {
  if (!metadata.value || !metadata.value.width || !metadata.value.height) return '';
  return ((metadata.value.width * metadata.value.height) / 1_000_000).toFixed(2);
});

const aspectRatioText = computed(() => {
  if (!metadata.value || !metadata.value.width || !metadata.value.height) return '';
  const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
  const w = metadata.value.width;
  const h = metadata.value.height;
  const g = gcd(w, h);
  return `${w / g}:${h / g}`;
});

const gpsPlotPoint = computed(() => {
  const gps = metadata.value?.gps;
  if (!gps || gps.latitude === null || gps.longitude === null) return null;
  const x = ((gps.longitude + 180) / 360) * 360;
  const y = ((90 - gps.latitude) / 180) * 180;
  return { x, y };
});

const privacyBadgeStyle = computed(() => {
  const score = metadata.value?.privacyScore ?? 'clean';
  if (score === 'high') {
    return 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30';
  }
  if (score === 'medium') {
    return 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30';
  }
  if (score === 'low') {
    return 'bg-sky-500/15 text-sky-600 dark:text-sky-400 border-sky-500/30';
  }
  return 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30';
});

const totalContainerLength = computed(() => {
  if (!metadata.value) return 1;
  return Math.max(1, metadata.value.fileSize);
});

const tabs = computed<{ id: ActiveTab; label: string; badge?: number | string }[]>(() => {
  const m = metadata.value;
  return [
    { id: 'overview', label: t('tools.exifViewer.tabs.overview') },
    {
      id: 'gps',
      label: t('tools.exifViewer.tabs.gps'),
      badge: m?.gps && m.gps.latitude !== null ? '1' : undefined,
    },
    { id: 'tags', label: t('tools.exifViewer.tabs.tags'), badge: m?.tags.length || undefined },
    {
      id: 'xmp',
      label: t('tools.exifViewer.tabs.xmp'),
      badge:
        (m?.xmpProperties.length ?? 0) +
          (m?.iptcRecords.length ?? 0) +
          (m?.iccProfile ? 1 : 0) +
          (m?.aiGeneration.length ?? 0) || undefined,
    },
    {
      id: 'container',
      label: t('tools.exifViewer.tabs.container'),
      badge: m?.segments.length || undefined,
    },
  ];
});

onMounted(() => {
  window.addEventListener('paste', handlePaste);
});

onUnmounted(() => {
  window.removeEventListener('paste', handlePaste);
  revokeUrls();
});
</script>

<template>
  <ToolContainer
    toolId="exif-viewer"
    nameKey="tools.exifViewer.name"
    descKey="tools.exifViewer.desc"
    :icon="Camera"
    :wide="true"
    :fullHeight="false"
  >
    <div
      class="space-y-4"
      @dragover.prevent="isDragging = true"
      @dragleave.prevent="isDragging = false"
      @drop.prevent="handleDrop"
    >
      <input
        ref="fileInputRef"
        type="file"
        accept=".jpg,.jpeg,.png,.webp,.tif,.tiff,.dng,.heic,.heif,.avif,.gif,.bmp,image/*"
        class="hidden"
        @change="handleFileInputChange"
      />

      <!-- Upload / Action Header -->
      <div
        class="rounded-xl border-2 border-dashed transition-all p-4"
        :class="
          isDragging
            ? 'border-blue-500 bg-blue-500/5'
            : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50'
        "
      >
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="flex items-center gap-3">
            <button
              type="button"
              class="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium shadow-sm transition-colors cursor-pointer"
              @click="fileInputRef?.click()"
            >
              <Upload class="w-4 h-4" />
              {{ t('tools.exifViewer.selectImage') }}
            </button>
            <button
              type="button"
              class="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-zinc-200/70 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-200 text-xs font-medium transition-colors cursor-pointer"
              @click="loadSamplePhoto"
            >
              <Sparkles class="w-3.5 h-3.5 text-amber-500" />
              {{ t('tools.exifViewer.loadSample') }}
            </button>
            <span class="text-xs text-zinc-500 dark:text-zinc-400">
              {{ t('tools.exifViewer.dropHint') }}
            </span>
          </div>

          <div v-if="metadata" class="flex flex-wrap items-center gap-2">
            <button
              type="button"
              class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-700 text-xs text-zinc-700 dark:text-zinc-200 cursor-pointer"
              @click="handleExportJson"
            >
              <FileCode2 class="w-3.5 h-3.5" />
              JSON
            </button>
            <button
              type="button"
              class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-700 text-xs text-zinc-700 dark:text-zinc-200 cursor-pointer"
              @click="handleExportCsv"
            >
              <FileDown class="w-3.5 h-3.5" />
              CSV
            </button>
            <button
              type="button"
              class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 hover:bg-rose-50 dark:hover:bg-rose-950/30 text-xs text-zinc-500 hover:text-rose-600 cursor-pointer"
              @click="clearAll"
            >
              <Trash2 class="w-3.5 h-3.5" />
              {{ t('common.clear') }}
            </button>
          </div>
        </div>

        <p v-if="errorMessage" class="mt-2 text-xs text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
          <AlertTriangle class="w-3.5 h-3.5" />
          {{ errorMessage }}
        </p>
      </div>

      <!-- Empty State -->
      <div
        v-if="!metadata"
        class="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/40 p-10 text-center space-y-3"
      >
        <div
          class="w-12 h-12 rounded-2xl mx-auto bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center"
        >
          <FileImage class="w-6 h-6" />
        </div>
        <h3 class="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
          {{ t('tools.exifViewer.emptyTitle') }}
        </h3>
        <p class="text-xs text-zinc-500 dark:text-zinc-400 max-w-xl mx-auto leading-relaxed">
          {{ t('tools.exifViewer.emptyDesc') }}
        </p>
        <div class="pt-1 flex flex-wrap justify-center gap-2 text-[11px] text-zinc-500 dark:text-zinc-400">
          <span class="px-2 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800">JPEG (APP1/APP2/APP13)</span>
          <span class="px-2 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800">PNG (eXIf/iTXt/AI/iCCP)</span>
          <span class="px-2 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800">WebP (RIFF EXIF/XMP/ICC)</span>
          <span class="px-2 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800">HEIC / AVIF (ISOBMFF)</span>
          <span class="px-2 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800">TIFF / DNG</span>
        </div>
      </div>

      <!-- Main Workspace -->
      <template v-else>
        <!-- Summary Badges + Lossless Privacy Scrubber Bar -->
        <div
          class="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 p-3.5 flex flex-wrap items-center justify-between gap-3"
        >
          <div class="flex flex-wrap items-center gap-2 text-xs">
            <span class="font-semibold text-zinc-900 dark:text-zinc-100 truncate max-w-60">
              {{ metadata.fileName }}
            </span>
            <span class="px-2 py-0.5 rounded-md bg-blue-500/10 text-blue-600 dark:text-blue-400 font-mono font-medium">
              {{ metadata.formatLabel }}
            </span>
            <span v-if="metadata.width && metadata.height" class="px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-zinc-800 font-mono text-zinc-700 dark:text-zinc-300">
              {{ metadata.width }} × {{ metadata.height }}
              <template v-if="megapixels">({{ megapixels }} MP · {{ aspectRatioText }})</template>
            </span>
            <span class="px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-zinc-800 font-mono text-zinc-600 dark:text-zinc-400">
              {{ formatBytes(metadata.fileSize) }}
            </span>
            <span v-if="metadata.endianness" class="px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-zinc-800 font-mono text-zinc-600 dark:text-zinc-400">
              {{ metadata.endianness === 'little' ? 'Little-Endian (II)' : 'Big-Endian (MM)' }}
            </span>
            <span class="px-2 py-0.5 rounded-md border font-medium inline-flex items-center gap-1" :class="privacyBadgeStyle">
              <ShieldAlert v-if="metadata.privacyScore === 'high' || metadata.privacyScore === 'medium'" class="w-3.5 h-3.5" />
              <ShieldCheck v-else class="w-3.5 h-3.5" />
              {{ t(`tools.exifViewer.privacyScore.${metadata.privacyScore}`) }}
            </span>
          </div>

          <div v-if="metadata.losslessStripSupported" class="flex flex-wrap items-center gap-3">
            <label class="inline-flex items-center gap-1.5 text-xs text-zinc-600 dark:text-zinc-300 cursor-pointer select-none">
              <input
                v-model="keepIccOnStrip"
                type="checkbox"
                class="rounded border-zinc-300 dark:border-zinc-700 text-blue-600"
              />
              {{ t('tools.exifViewer.keepIcc') }}
            </label>
            <button
              type="button"
              class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium shadow-sm transition-colors cursor-pointer"
              @click="handleStripAndDownload"
            >
              <ShieldCheck class="w-3.5 h-3.5" />
              {{ t('tools.exifViewer.stripLossless') }}
            </button>
          </div>
        </div>

        <!-- Post-Strip Banner -->
        <div
          v-if="lastStripResult"
          class="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-700 dark:text-emerald-300"
        >
          <div class="flex items-center gap-2">
            <CheckCircle2 class="w-4 h-4 shrink-0" />
            <span>
              {{
                t('tools.exifViewer.stripSuccess', {
                  saved: formatBytes(lastStripResult.originalSize - lastStripResult.strippedSize),
                  segments: lastStripResult.removedSegments.join(', ') || t('tools.exifViewer.none'),
                })
              }}
            </span>
          </div>
          <button
            type="button"
            class="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-medium cursor-pointer"
            @click="inspectStrippedInPlace"
          >
            {{ t('tools.exifViewer.verifyStripped') }}
          </button>
        </div>

        <!-- 2-Column Inspector Body -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <!-- Left Sidebar: Preview + Exposure Triangle + Privacy Findings -->
          <div class="lg:col-span-4 space-y-4">
            <!-- Image & IFD1 Thumbnail Preview -->
            <div class="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 p-3 space-y-3">
              <div class="relative rounded-lg overflow-hidden bg-zinc-950/90 flex items-center justify-center min-h-44 max-h-64 border border-zinc-800">
                <img
                  v-if="imagePreviewUrl"
                  :src="imagePreviewUrl"
                  :alt="metadata.fileName"
                  class="max-h-60 w-auto object-contain"
                />
                <span v-else class="text-xs text-zinc-400">{{ t('tools.exifViewer.noPreview') }}</span>
                <span
                  v-if="metadata.summary.orientationCode && metadata.summary.orientationCode !== 1"
                  class="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-black/75 text-white text-[11px] font-mono"
                >
                  {{ metadata.summary.orientationLabel }}
                </span>
              </div>

              <!-- Embedded Thumbnail Leak Card -->
              <div
                v-if="metadata.hasThumbnail && thumbnailPreviewUrl"
                class="rounded-lg border border-amber-500/30 bg-amber-500/5 p-2.5 flex items-center gap-3"
              >
                <img
                  :src="thumbnailPreviewUrl"
                  alt="EXIF IFD1 Thumbnail"
                  class="w-16 h-12 object-cover rounded border border-zinc-700 bg-zinc-900 shrink-0"
                />
                <div class="min-w-0 text-[11px]">
                  <div class="font-semibold text-amber-700 dark:text-amber-300">
                    {{ t('tools.exifViewer.embeddedThumbTitle') }}
                  </div>
                  <div class="text-zinc-500 dark:text-zinc-400">
                    {{ formatBytes(metadata.thumbnailBytes?.length ?? 0) }} · {{ t('tools.exifViewer.embeddedThumbHint') }}
                  </div>
                </div>
              </div>

              <!-- Exposure Triangle Bar -->
              <div class="grid grid-cols-4 gap-1.5 text-center">
                <div class="rounded-lg bg-zinc-100 dark:bg-zinc-800/80 p-2">
                  <div class="text-[10px] text-zinc-500 uppercase">{{ t('tools.exifViewer.focal') }}</div>
                  <div class="text-xs font-mono font-semibold text-zinc-900 dark:text-zinc-100 truncate mt-0.5">
                    {{ metadata.summary.focalLength || '—' }}
                  </div>
                </div>
                <div class="rounded-lg bg-zinc-100 dark:bg-zinc-800/80 p-2">
                  <div class="text-[10px] text-zinc-500 uppercase">{{ t('tools.exifViewer.aperture') }}</div>
                  <div class="text-xs font-mono font-semibold text-zinc-900 dark:text-zinc-100 truncate mt-0.5">
                    {{ metadata.summary.fNumber || '—' }}
                  </div>
                </div>
                <div class="rounded-lg bg-zinc-100 dark:bg-zinc-800/80 p-2">
                  <div class="text-[10px] text-zinc-500 uppercase">{{ t('tools.exifViewer.shutter') }}</div>
                  <div class="text-xs font-mono font-semibold text-zinc-900 dark:text-zinc-100 truncate mt-0.5">
                    {{ metadata.summary.exposureTime || '—' }}
                  </div>
                </div>
                <div class="rounded-lg bg-zinc-100 dark:bg-zinc-800/80 p-2">
                  <div class="text-[10px] text-zinc-500 uppercase">ISO</div>
                  <div class="text-xs font-mono font-semibold text-zinc-900 dark:text-zinc-100 truncate mt-0.5">
                    {{ metadata.summary.iso || '—' }}
                  </div>
                </div>
              </div>
            </div>

            <!-- Privacy Risk Checklist -->
            <div class="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 p-3 space-y-2.5">
              <div class="flex items-center justify-between">
                <span class="text-xs font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
                  <ShieldAlert class="w-4 h-4 text-amber-500" />
                  {{ t('tools.exifViewer.privacyAudit') }}
                </span>
                <span class="text-[11px] text-zinc-500">
                  {{ metadata.privacyFindings.length }} {{ t('tools.exifViewer.items') }}
                </span>
              </div>

              <div v-if="metadata.privacyFindings.length === 0" class="text-xs text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5 py-1">
                <ShieldCheck class="w-4 h-4" />
                {{ t('tools.exifViewer.privacyCleanHint') }}
              </div>

              <div v-else class="space-y-1.5 max-h-60 overflow-y-auto pr-0.5">
                <div
                  v-for="item in metadata.privacyFindings"
                  :key="item.id"
                  class="rounded-lg border border-zinc-200 dark:border-zinc-800 px-2.5 py-1.5 text-xs flex items-start justify-between gap-2"
                >
                  <div class="min-w-0">
                    <div class="font-medium text-zinc-800 dark:text-zinc-200">{{ item.field }}</div>
                    <div class="text-[11px] font-mono text-zinc-500 truncate">{{ item.valuePreview }}</div>
                  </div>
                  <span
                    class="px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase shrink-0"
                    :class="
                      item.severity === 'high'
                        ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                        : item.severity === 'medium'
                          ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                          : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400'
                    "
                  >
                    {{ t(`tools.exifViewer.severity.${item.severity}`) }}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <!-- Right Panel: Tabbed Deep Inspector -->
          <div class="lg:col-span-8 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 overflow-hidden">
            <!-- Tabs -->
            <div class="flex flex-wrap border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/80 px-2 pt-2 gap-1">
              <button
                v-for="tab in tabs"
                :key="tab.id"
                type="button"
                class="px-3 py-2 text-xs font-medium rounded-t-lg border-b-2 transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                :class="
                  activeTab === tab.id
                    ? 'border-blue-500 text-blue-600 dark:text-blue-400 bg-white dark:bg-zinc-900'
                    : 'border-transparent text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                "
                @click="activeTab = tab.id"
              >
                <span>{{ tab.label }}</span>
                <span
                  v-if="tab.badge"
                  class="px-1.5 py-0.2 rounded-full text-[10px] font-mono bg-zinc-200/80 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300"
                >
                  {{ tab.badge }}
                </span>
              </button>
            </div>

            <div class="p-4">
              <!-- TAB 1: OVERVIEW -->
              <div v-if="activeTab === 'overview'" class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <!-- Camera & Lens -->
                <div class="rounded-lg border border-zinc-200 dark:border-zinc-800 p-3.5 space-y-2">
                  <div class="text-xs font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5 pb-1 border-b border-zinc-100 dark:border-zinc-800">
                    <Camera class="w-3.5 h-3.5 text-blue-500" />
                    {{ t('tools.exifViewer.sections.cameraLens') }}
                  </div>
                  <dl class="space-y-1.5 text-xs">
                    <div class="flex justify-between gap-2">
                      <dt class="text-zinc-500">{{ t('tools.exifViewer.fields.make') }}</dt>
                      <dd class="font-mono text-zinc-900 dark:text-zinc-100 text-right">{{ metadata.summary.make || '—' }}</dd>
                    </div>
                    <div class="flex justify-between gap-2">
                      <dt class="text-zinc-500">{{ t('tools.exifViewer.fields.model') }}</dt>
                      <dd class="font-mono text-zinc-900 dark:text-zinc-100 text-right">{{ metadata.summary.model || '—' }}</dd>
                    </div>
                    <div class="flex justify-between gap-2">
                      <dt class="text-zinc-500">{{ t('tools.exifViewer.fields.lensModel') }}</dt>
                      <dd class="font-mono text-zinc-900 dark:text-zinc-100 text-right">{{ metadata.summary.lensModel || '—' }}</dd>
                    </div>
                    <div class="flex justify-between gap-2">
                      <dt class="text-zinc-500">{{ t('tools.exifViewer.fields.bodySerial') }}</dt>
                      <dd class="font-mono text-zinc-900 dark:text-zinc-100 text-right">{{ metadata.summary.bodySerial || '—' }}</dd>
                    </div>
                    <div class="flex justify-between gap-2">
                      <dt class="text-zinc-500">{{ t('tools.exifViewer.fields.lensSerial') }}</dt>
                      <dd class="font-mono text-zinc-900 dark:text-zinc-100 text-right">{{ metadata.summary.lensSerial || '—' }}</dd>
                    </div>
                    <div class="flex justify-between gap-2">
                      <dt class="text-zinc-500">{{ t('tools.exifViewer.fields.software') }}</dt>
                      <dd class="font-mono text-zinc-900 dark:text-zinc-100 text-right truncate max-w-52">{{ metadata.summary.software || '—' }}</dd>
                    </div>
                  </dl>
                </div>

                <!-- Exposure & Optics -->
                <div class="rounded-lg border border-zinc-200 dark:border-zinc-800 p-3.5 space-y-2">
                  <div class="text-xs font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5 pb-1 border-b border-zinc-100 dark:border-zinc-800">
                    <Aperture class="w-3.5 h-3.5 text-emerald-500" />
                    {{ t('tools.exifViewer.sections.exposureOptics') }}
                  </div>
                  <dl class="space-y-1.5 text-xs">
                    <div class="flex justify-between gap-2">
                      <dt class="text-zinc-500">{{ t('tools.exifViewer.fields.focal35') }}</dt>
                      <dd class="font-mono text-zinc-900 dark:text-zinc-100 text-right">
                        {{ metadata.summary.focalLength || '—' }}
                        <span v-if="metadata.summary.focalLength35mm" class="text-zinc-500">({{ metadata.summary.focalLength35mm }})</span>
                      </dd>
                    </div>
                    <div class="flex justify-between gap-2">
                      <dt class="text-zinc-500">{{ t('tools.exifViewer.fields.exposureProgram') }}</dt>
                      <dd class="font-mono text-zinc-900 dark:text-zinc-100 text-right">{{ metadata.summary.exposureProgram || '—' }}</dd>
                    </div>
                    <div class="flex justify-between gap-2">
                      <dt class="text-zinc-500">{{ t('tools.exifViewer.fields.exposureBias') }}</dt>
                      <dd class="font-mono text-zinc-900 dark:text-zinc-100 text-right">{{ metadata.summary.exposureBias || '—' }}</dd>
                    </div>
                    <div class="flex justify-between gap-2">
                      <dt class="text-zinc-500">{{ t('tools.exifViewer.fields.meteringMode') }}</dt>
                      <dd class="font-mono text-zinc-900 dark:text-zinc-100 text-right">{{ metadata.summary.meteringMode || '—' }}</dd>
                    </div>
                    <div class="flex justify-between gap-2">
                      <dt class="text-zinc-500">{{ t('tools.exifViewer.fields.whiteBalance') }}</dt>
                      <dd class="font-mono text-zinc-900 dark:text-zinc-100 text-right">{{ metadata.summary.whiteBalance || '—' }}</dd>
                    </div>
                    <div class="flex justify-between gap-2">
                      <dt class="text-zinc-500">{{ t('tools.exifViewer.fields.flash') }}</dt>
                      <dd class="font-mono text-zinc-900 dark:text-zinc-100 text-right truncate max-w-52">{{ metadata.summary.flash || '—' }}</dd>
                    </div>
                  </dl>
                </div>

                <!-- Time & Rights -->
                <div class="rounded-lg border border-zinc-200 dark:border-zinc-800 p-3.5 space-y-2">
                  <div class="text-xs font-semibold text-zinc-900 dark:text-zinc-100 pb-1 border-b border-zinc-100 dark:border-zinc-800">
                    {{ t('tools.exifViewer.sections.timeRights') }}
                  </div>
                  <dl class="space-y-1.5 text-xs">
                    <div class="flex justify-between gap-2">
                      <dt class="text-zinc-500">{{ t('tools.exifViewer.fields.dateTimeOriginal') }}</dt>
                      <dd class="font-mono text-zinc-900 dark:text-zinc-100 text-right">
                        {{ metadata.summary.dateTimeOriginal || '—' }}
                        <span v-if="metadata.summary.offsetTimeOriginal" class="text-zinc-500">{{ metadata.summary.offsetTimeOriginal }}</span>
                      </dd>
                    </div>
                    <div class="flex justify-between gap-2">
                      <dt class="text-zinc-500">{{ t('tools.exifViewer.fields.modifyDate') }}</dt>
                      <dd class="font-mono text-zinc-900 dark:text-zinc-100 text-right">{{ metadata.summary.modifyDate || '—' }}</dd>
                    </div>
                    <div class="flex justify-between gap-2">
                      <dt class="text-zinc-500">{{ t('tools.exifViewer.fields.artist') }}</dt>
                      <dd class="font-mono text-zinc-900 dark:text-zinc-100 text-right">{{ metadata.summary.artist || '—' }}</dd>
                    </div>
                    <div class="flex justify-between gap-2">
                      <dt class="text-zinc-500">{{ t('tools.exifViewer.fields.copyright') }}</dt>
                      <dd class="font-mono text-zinc-900 dark:text-zinc-100 text-right truncate max-w-52">{{ metadata.summary.copyright || '—' }}</dd>
                    </div>
                  </dl>
                </div>

                <!-- Color & Format -->
                <div class="rounded-lg border border-zinc-200 dark:border-zinc-800 p-3.5 space-y-2">
                  <div class="text-xs font-semibold text-zinc-900 dark:text-zinc-100 pb-1 border-b border-zinc-100 dark:border-zinc-800">
                    {{ t('tools.exifViewer.sections.colorContainer') }}
                  </div>
                  <dl class="space-y-1.5 text-xs">
                    <div class="flex justify-between gap-2">
                      <dt class="text-zinc-500">{{ t('tools.exifViewer.fields.colorSpace') }}</dt>
                      <dd class="font-mono text-zinc-900 dark:text-zinc-100 text-right">{{ metadata.summary.colorSpace || '—' }}</dd>
                    </div>
                    <div class="flex justify-between gap-2">
                      <dt class="text-zinc-500">{{ t('tools.exifViewer.fields.iccProfile') }}</dt>
                      <dd class="font-mono text-zinc-900 dark:text-zinc-100 text-right truncate max-w-52">
                        {{ metadata.iccProfile ? metadata.iccProfile.description : '—' }}
                      </dd>
                    </div>
                    <div class="flex justify-between gap-2">
                      <dt class="text-zinc-500">{{ t('tools.exifViewer.fields.colorComponents') }}</dt>
                      <dd class="font-mono text-zinc-900 dark:text-zinc-100 text-right">{{ metadata.colorComponents || '—' }}</dd>
                    </div>
                    <div class="flex justify-between gap-2">
                      <dt class="text-zinc-500">{{ t('tools.exifViewer.fields.orientation') }}</dt>
                      <dd class="font-mono text-zinc-900 dark:text-zinc-100 text-right">{{ metadata.summary.orientationLabel || '—' }}</dd>
                    </div>
                  </dl>
                </div>
              </div>

              <!-- TAB 2: GPS -->
              <div v-else-if="activeTab === 'gps'" class="space-y-4">
                <div
                  v-if="!metadata.gps || metadata.gps.latitude === null || metadata.gps.longitude === null"
                  class="py-10 text-center text-xs text-zinc-500 space-y-2"
                >
                  <MapPin class="w-8 h-8 mx-auto text-zinc-400" />
                  <div>{{ t('tools.exifViewer.noGps') }}</div>
                </div>
                <template v-else>
                  <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div class="rounded-lg border border-zinc-200 dark:border-zinc-800 p-3.5 space-y-2.5">
                      <div class="flex items-center justify-between">
                        <span class="text-xs font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
                          <Compass class="w-4 h-4 text-rose-500" />
                          {{ t('tools.exifViewer.gpsTelemetry') }}
                        </span>
                        <CopyButton :text="`${metadata.gps.latitude.toFixed(6)}, ${metadata.gps.longitude.toFixed(6)}`" />
                      </div>
                      <dl class="space-y-1.5 text-xs">
                        <div class="flex justify-between gap-2">
                          <dt class="text-zinc-500">{{ t('tools.exifViewer.fields.decimalCoords') }}</dt>
                          <dd class="font-mono font-semibold text-zinc-900 dark:text-zinc-100">
                            {{ metadata.gps.latitude.toFixed(6) }}, {{ metadata.gps.longitude.toFixed(6) }}
                          </dd>
                        </div>
                        <div class="flex justify-between gap-2">
                          <dt class="text-zinc-500">{{ t('tools.exifViewer.fields.latitudeDms') }}</dt>
                          <dd class="font-mono text-zinc-900 dark:text-zinc-100">{{ metadata.gps.latitudeDms }}</dd>
                        </div>
                        <div class="flex justify-between gap-2">
                          <dt class="text-zinc-500">{{ t('tools.exifViewer.fields.longitudeDms') }}</dt>
                          <dd class="font-mono text-zinc-900 dark:text-zinc-100">{{ metadata.gps.longitudeDms }}</dd>
                        </div>
                        <div class="flex justify-between gap-2">
                          <dt class="text-zinc-500">{{ t('tools.exifViewer.fields.altitude') }}</dt>
                          <dd class="font-mono text-zinc-900 dark:text-zinc-100">
                            {{ metadata.gps.altitude !== null ? `${metadata.gps.altitude.toFixed(1)} m (${metadata.gps.altitudeRef})` : '—' }}
                          </dd>
                        </div>
                        <div class="flex justify-between gap-2">
                          <dt class="text-zinc-500">{{ t('tools.exifViewer.fields.direction') }}</dt>
                          <dd class="font-mono text-zinc-900 dark:text-zinc-100">
                            {{ metadata.gps.direction !== null ? `${metadata.gps.direction.toFixed(1)}° (${metadata.gps.directionRef})` : '—' }}
                          </dd>
                        </div>
                        <div class="flex justify-between gap-2">
                          <dt class="text-zinc-500">{{ t('tools.exifViewer.fields.gpsTime') }}</dt>
                          <dd class="font-mono text-zinc-900 dark:text-zinc-100">{{ metadata.gps.timestamp }}</dd>
                        </div>
                      </dl>
                      <div class="pt-2 flex flex-wrap gap-2">
                        <a
                          :href="metadata.gps.osmUrl"
                          target="_blank"
                          rel="noopener noreferrer"
                          class="px-2.5 py-1 rounded bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium"
                        >
                          OpenStreetMap
                        </a>
                        <a
                          :href="metadata.gps.googleMapsUrl"
                          target="_blank"
                          rel="noopener noreferrer"
                          class="px-2.5 py-1 rounded bg-zinc-200 dark:bg-zinc-800 hover:bg-zinc-300 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 text-xs font-medium"
                        >
                          Google Maps
                        </a>
                        <CopyButton :text="metadata.gps.geoUri" label="geo: URI" />
                      </div>
                    </div>

                    <!-- Equirectangular Vector Coordinate Grid -->
                    <div class="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-950 p-3 flex flex-col justify-between">
                      <div class="text-[11px] font-mono text-zinc-400 flex justify-between">
                        <span>WGS84 Coordinate Grid</span>
                        <span>{{ metadata.gps.latitude.toFixed(2) }}°, {{ metadata.gps.longitude.toFixed(2) }}°</span>
                      </div>
                      <svg viewBox="0 0 360 180" class="w-full h-40 my-2 rounded border border-zinc-800 bg-slate-950">
                        <!-- Longitude / Latitude graticule -->
                        <g stroke="#1e293b" stroke-width="0.6">
                          <line v-for="lon in [-120, -60, 0, 60, 120]" :key="'lon' + lon" :x1="lon + 180" y1="0" :x2="lon + 180" y2="180" />
                          <line v-for="lat in [-60, -30, 0, 30, 60]" :key="'lat' + lat" x1="0" :y1="90 - lat" x2="360" :y2="90 - lat" />
                        </g>
                        <!-- Equator & Prime Meridian -->
                        <line x1="0" y1="90" x2="360" y2="90" stroke="#334155" stroke-width="1" stroke-dasharray="3 3" />
                        <line x1="180" y1="0" x2="180" y2="180" stroke="#334155" stroke-width="1" stroke-dasharray="3 3" />
                        <!-- Crosshair & Marker -->
                        <template v-if="gpsPlotPoint">
                          <line :x1="gpsPlotPoint.x" y1="0" :x2="gpsPlotPoint.x" y2="180" stroke="#f43f5e" stroke-width="0.7" stroke-opacity="0.45" />
                          <line x1="0" :y1="gpsPlotPoint.y" x2="360" :y2="gpsPlotPoint.y" stroke="#f43f5e" stroke-width="0.7" stroke-opacity="0.45" />
                          <circle :cx="gpsPlotPoint.x" :cy="gpsPlotPoint.y" r="9" fill="#f43f5e" fill-opacity="0.22" />
                          <circle :cx="gpsPlotPoint.x" :cy="gpsPlotPoint.y" r="3.5" fill="#f43f5e" stroke="#ffffff" stroke-width="1.2" />
                        </template>
                      </svg>
                      <div class="text-[10px] font-mono text-zinc-500 flex justify-between">
                        <span>180°W</span>
                        <span>0° Equator / Prime</span>
                        <span>180°E</span>
                      </div>
                    </div>
                  </div>
                </template>
              </div>

              <!-- TAB 3: ALL IFD TAGS -->
              <div v-else-if="activeTab === 'tags'" class="space-y-3">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <div class="flex flex-wrap gap-1.5">
                    <button
                      v-for="grp in availableIfdGroups"
                      :key="grp.id"
                      type="button"
                      class="px-2.5 py-1 rounded-md text-xs font-mono transition-colors cursor-pointer"
                      :class="
                        selectedIfd === grp.id
                          ? 'bg-blue-600 text-white'
                          : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700'
                      "
                      @click="selectedIfd = grp.id"
                    >
                      {{ grp.id }} ({{ grp.count }})
                    </button>
                  </div>
                  <div class="relative w-full sm:w-64">
                    <Search class="w-3.5 h-3.5 text-zinc-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      v-model="tagSearch"
                      type="text"
                      :placeholder="t('tools.exifViewer.searchTags')"
                      class="w-full pl-8 pr-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                    />
                  </div>
                </div>

                <div v-if="filteredTags.length === 0" class="py-8 text-center text-xs text-zinc-500">
                  {{ t('tools.exifViewer.noTagsMatch') }}
                </div>

                <div v-else class="overflow-x-auto max-h-[480px] overflow-y-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
                  <table class="w-full text-left border-collapse text-xs">
                    <thead class="sticky top-0 bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 font-medium">
                      <tr>
                        <th class="px-2.5 py-2">IFD</th>
                        <th class="px-2.5 py-2">Tag ID</th>
                        <th class="px-2.5 py-2">{{ t('tools.exifViewer.table.name') }}</th>
                        <th class="px-2.5 py-2">{{ t('tools.exifViewer.table.typeOffset') }}</th>
                        <th class="px-2.5 py-2">{{ t('tools.exifViewer.table.value') }}</th>
                        <th class="px-2 py-2 w-10"></th>
                      </tr>
                    </thead>
                    <tbody class="divide-y divide-zinc-100 dark:divide-zinc-800/80">
                      <tr
                        v-for="(tag, idx) in filteredTags"
                        :key="`${tag.ifd}-${tag.tagId}-${idx}`"
                        class="hover:bg-zinc-50 dark:hover:bg-zinc-800/40"
                      >
                        <td class="px-2.5 py-1.5 font-mono text-[11px] text-zinc-500">{{ tag.ifd }}</td>
                        <td class="px-2.5 py-1.5 font-mono text-[11px] text-blue-600 dark:text-blue-400">{{ tag.tagHex }}</td>
                        <td class="px-2.5 py-1.5 font-medium text-zinc-900 dark:text-zinc-100">{{ tag.name }}</td>
                        <td class="px-2.5 py-1.5 font-mono text-[11px] text-zinc-500 whitespace-nowrap">
                          {{ tag.typeName }}[{{ tag.count }}] @ 0x{{ tag.valueOffset.toString(16).toUpperCase().padStart(4, '0') }}
                        </td>
                        <td class="px-2.5 py-1.5 font-mono text-zinc-800 dark:text-zinc-200 break-all max-w-xs">
                          {{ tag.displayValue }}
                        </td>
                        <td class="px-2 py-1.5 text-right">
                          <CopyButton :text="tag.displayValue" variant="icon" />
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              <!-- TAB 4: XMP / IPTC / ICC / AI -->
              <div v-else-if="activeTab === 'xmp'" class="space-y-4">
                <div
                  v-if="
                    metadata.xmpProperties.length === 0 &&
                    metadata.iptcRecords.length === 0 &&
                    !metadata.iccProfile &&
                    metadata.aiGeneration.length === 0
                  "
                  class="py-10 text-center text-xs text-zinc-500"
                >
                  {{ t('tools.exifViewer.noExtendedMeta') }}
                </div>

                <!-- AI Generation Parameters -->
                <div
                  v-for="(ai, idx) in metadata.aiGeneration"
                  :key="'ai' + idx"
                  class="rounded-lg border border-purple-500/30 bg-purple-500/5 p-3.5 space-y-2"
                >
                  <div class="flex items-center justify-between">
                    <span class="text-xs font-semibold text-purple-700 dark:text-purple-300 flex items-center gap-1.5">
                      <Sparkles class="w-3.5 h-3.5" />
                      {{ ai.source }}
                    </span>
                    <CopyButton :text="ai.prettyJson || ai.rawText" />
                  </div>
                  <div v-if="ai.positivePrompt" class="text-xs space-y-1">
                    <div class="font-semibold text-zinc-700 dark:text-zinc-300">Prompt</div>
                    <p class="font-mono bg-white/80 dark:bg-zinc-900/80 p-2 rounded border border-zinc-200 dark:border-zinc-800 whitespace-pre-wrap break-all">
                      {{ ai.positivePrompt }}
                    </p>
                  </div>
                  <div v-if="ai.negativePrompt" class="text-xs space-y-1">
                    <div class="font-semibold text-zinc-700 dark:text-zinc-300">Negative Prompt</div>
                    <p class="font-mono bg-white/80 dark:bg-zinc-900/80 p-2 rounded border border-zinc-200 dark:border-zinc-800 whitespace-pre-wrap break-all">
                      {{ ai.negativePrompt }}
                    </p>
                  </div>
                  <div v-if="ai.params && Object.keys(ai.params).length" class="flex flex-wrap gap-1.5">
                    <span
                      v-for="(val, key) in ai.params"
                      :key="key"
                      class="px-2 py-0.5 rounded bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-[11px] font-mono"
                    >
                      <span class="text-zinc-500">{{ key }}:</span> {{ val }}
                    </span>
                  </div>
                  <pre
                    v-else
                    class="text-[11px] font-mono bg-white/80 dark:bg-zinc-900/80 p-2.5 rounded border border-zinc-200 dark:border-zinc-800 max-h-56 overflow-auto"
                  >{{ ai.prettyJson || ai.rawText }}</pre>
                </div>

                <!-- ICC Color Profile -->
                <div v-if="metadata.iccProfile" class="rounded-lg border border-zinc-200 dark:border-zinc-800 p-3.5 space-y-2">
                  <div class="text-xs font-semibold text-zinc-900 dark:text-zinc-100 pb-1 border-b border-zinc-100 dark:border-zinc-800">
                    ICC Color Profile
                  </div>
                  <dl class="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                    <div><dt class="text-zinc-500 text-[11px]">Description</dt><dd class="font-mono">{{ metadata.iccProfile.description }}</dd></div>
                    <div><dt class="text-zinc-500 text-[11px]">Version / Size</dt><dd class="font-mono">v{{ metadata.iccProfile.version }} ({{ formatBytes(metadata.iccProfile.size) }})</dd></div>
                    <div><dt class="text-zinc-500 text-[11px]">Color Space / PCS</dt><dd class="font-mono">{{ metadata.iccProfile.colorSpace }} → {{ metadata.iccProfile.pcs }}</dd></div>
                    <div><dt class="text-zinc-500 text-[11px]">Device Class</dt><dd class="font-mono">{{ metadata.iccProfile.deviceClass }}</dd></div>
                    <div><dt class="text-zinc-500 text-[11px]">CMM / Platform</dt><dd class="font-mono">{{ metadata.iccProfile.cmmType }} / {{ metadata.iccProfile.platform }}</dd></div>
                    <div><dt class="text-zinc-500 text-[11px]">Rendering Intent</dt><dd class="font-mono">{{ metadata.iccProfile.renderingIntent }}</dd></div>
                  </dl>
                </div>

                <!-- IPTC-IIM -->
                <div v-if="metadata.iptcRecords.length > 0" class="rounded-lg border border-zinc-200 dark:border-zinc-800 overflow-hidden">
                  <div class="px-3 py-2 bg-zinc-50 dark:bg-zinc-800/60 text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                    IPTC-IIM Records ({{ metadata.iptcRecords.length }})
                  </div>
                  <div class="divide-y divide-zinc-100 dark:divide-zinc-800 text-xs">
                    <div
                      v-for="(rec, idx) in metadata.iptcRecords"
                      :key="'iptc' + idx"
                      class="px-3 py-1.5 flex items-center justify-between gap-3"
                    >
                      <div class="flex items-center gap-2 min-w-0">
                        <span class="font-mono text-[11px] text-blue-600 dark:text-blue-400 shrink-0">{{ rec.code }}</span>
                        <span class="text-zinc-600 dark:text-zinc-400 shrink-0">{{ rec.name }}</span>
                      </div>
                      <span class="font-mono text-zinc-900 dark:text-zinc-100 text-right break-all">{{ rec.value }}</span>
                    </div>
                  </div>
                </div>

                <!-- XMP Properties + Raw XML -->
                <div v-if="metadata.xmpProperties.length > 0 || metadata.xmpRawXml" class="space-y-3">
                  <div v-if="metadata.xmpProperties.length > 0" class="rounded-lg border border-zinc-200 dark:border-zinc-800 overflow-hidden">
                    <div class="px-3 py-2 bg-zinc-50 dark:bg-zinc-800/60 text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                      XMP Properties ({{ metadata.xmpProperties.length }})
                    </div>
                    <div class="divide-y divide-zinc-100 dark:divide-zinc-800 max-h-60 overflow-y-auto text-xs">
                      <div
                        v-for="(prop, idx) in metadata.xmpProperties"
                        :key="'xmp' + idx"
                        class="px-3 py-1.5 flex items-center justify-between gap-3"
                      >
                        <span class="font-mono text-blue-600 dark:text-blue-400 shrink-0">{{ prop.qualifiedName }}</span>
                        <span class="font-mono text-zinc-900 dark:text-zinc-100 text-right break-all">{{ prop.value }}</span>
                      </div>
                    </div>
                  </div>
                  <div v-if="metadata.xmpRawXml" class="rounded-lg border border-zinc-200 dark:border-zinc-800 p-3 space-y-2">
                    <div class="flex items-center justify-between">
                      <span class="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Raw XMP Packet (RDF/XML)</span>
                      <CopyButton :text="metadata.xmpRawXml" />
                    </div>
                    <pre class="text-[11px] font-mono bg-zinc-50 dark:bg-zinc-950 p-2.5 rounded border border-zinc-200 dark:border-zinc-800 max-h-56 overflow-auto whitespace-pre-wrap">{{ metadata.xmpRawXml }}</pre>
                  </div>
                </div>
              </div>

              <!-- TAB 5: CONTAINER STRUCTURE -->
              <div v-else-if="activeTab === 'container'" class="space-y-3">
                <div class="text-xs font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
                  <Layers class="w-4 h-4 text-blue-500" />
                  {{ t('tools.exifViewer.containerLayout') }}
                </div>

                <!-- Visual byte proportion bar -->
                <div class="h-3.5 w-full rounded-full overflow-hidden flex bg-zinc-200 dark:bg-zinc-800">
                  <div
                    v-for="seg in metadata.segments"
                    :key="'bar' + seg.index"
                    :title="`${seg.label}: ${formatBytes(seg.length)}`"
                    :style="{ width: `${Math.max(1.2, (seg.length / totalContainerLength) * 100)}%` }"
                    :class="
                      seg.hasMetadata
                        ? 'bg-amber-500 border-r border-zinc-950/30'
                        : 'bg-blue-500/75 border-r border-zinc-950/30'
                    "
                  ></div>
                </div>
                <div class="flex items-center gap-4 text-[11px] text-zinc-500">
                  <span class="inline-flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-sm bg-amber-500 inline-block"></span>{{ t('tools.exifViewer.metadataSegment') }}</span>
                  <span class="inline-flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-sm bg-blue-500/75 inline-block"></span>{{ t('tools.exifViewer.imageSegment') }}</span>
                </div>

                <div class="overflow-x-auto max-h-96 overflow-y-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
                  <table class="w-full text-left border-collapse text-xs">
                    <thead class="sticky top-0 bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 font-medium">
                      <tr>
                        <th class="px-2.5 py-2">#</th>
                        <th class="px-2.5 py-2">Marker / Chunk</th>
                        <th class="px-2.5 py-2">Offset</th>
                        <th class="px-2.5 py-2">Length</th>
                        <th class="px-2.5 py-2">Detail</th>
                      </tr>
                    </thead>
                    <tbody class="divide-y divide-zinc-100 dark:divide-zinc-800/80">
                      <tr v-for="seg in metadata.segments" :key="seg.index" class="hover:bg-zinc-50 dark:hover:bg-zinc-800/40">
                        <td class="px-2.5 py-1.5 font-mono text-zinc-500">{{ seg.index }}</td>
                        <td class="px-2.5 py-1.5 font-mono font-medium" :class="seg.hasMetadata ? 'text-amber-600 dark:text-amber-400' : 'text-zinc-900 dark:text-zinc-100'">
                          {{ seg.label }}
                        </td>
                        <td class="px-2.5 py-1.5 font-mono text-zinc-500">0x{{ seg.offset.toString(16).toUpperCase().padStart(6, '0') }}</td>
                        <td class="px-2.5 py-1.5 font-mono text-zinc-700 dark:text-zinc-300">{{ formatBytes(seg.length) }}</td>
                        <td class="px-2.5 py-1.5 font-mono text-zinc-600 dark:text-zinc-400 break-all">{{ seg.detail }}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>
      </template>
    </div>
  </ToolContainer>
</template>
