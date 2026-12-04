import { unzlibSync } from 'fflate';

export type ImageContainerFormat =
  | 'jpeg'
  | 'png'
  | 'webp'
  | 'tiff'
  | 'heic'
  | 'avif'
  | 'gif'
  | 'bmp'
  | 'unknown';

export type Endianness = 'little' | 'big';

export type IfdGroup =
  | 'IFD0'
  | 'ExifIFD'
  | 'GPSInfo'
  | 'InteropIFD'
  | 'IFD1'
  | 'SubIFD';

export interface ExifTagEntry {
  ifd: IfdGroup;
  tagId: number;
  tagHex: string;
  name: string;
  typeId: number;
  typeName: string;
  count: number;
  valueOffset: number;
  isInline: boolean;
  rawValue: string;
  displayValue: string;
  numericValue?: number | number[];
}

export interface ContainerSegment {
  index: number;
  kind: string;
  label: string;
  offset: number;
  length: number;
  detail: string;
  hasMetadata?: boolean;
}

export interface GpsTelemetry {
  latitude: number | null;
  longitude: number | null;
  latitudeDms: string;
  longitudeDms: string;
  latitudeRef: string;
  longitudeRef: string;
  altitude: number | null;
  altitudeRef: string;
  speed: number | null;
  speedUnit: string;
  direction: number | null;
  directionRef: string;
  timestamp: string;
  satellites: string;
  mapDatum: string;
  dop: string;
  googleMapsUrl: string;
  osmUrl: string;
  geoUri: string;
}

export interface IccProfileInfo {
  size: number;
  cmmType: string;
  version: string;
  deviceClass: string;
  colorSpace: string;
  pcs: string;
  createdAt: string;
  platform: string;
  creator: string;
  renderingIntent: string;
  description: string;
  copyright: string;
}

export interface XmpProperty {
  prefix: string;
  name: string;
  qualifiedName: string;
  value: string;
}

export interface IptcRecord {
  record: number;
  dataset: number;
  code: string;
  name: string;
  value: string;
}

export interface AiGenerationInfo {
  source: string;
  rawText: string;
  positivePrompt?: string;
  negativePrompt?: string;
  params?: Record<string, string>;
  prettyJson?: string;
}

export interface PrivacyFinding {
  id: string;
  severity: 'high' | 'medium' | 'low';
  category: 'gps' | 'serial' | 'author' | 'time' | 'device' | 'thumbnail' | 'xmp';
  field: string;
  valuePreview: string;
}

export interface CameraSummary {
  make: string;
  model: string;
  lensMake: string;
  lensModel: string;
  bodySerial: string;
  lensSerial: string;
  software: string;
  artist: string;
  copyright: string;
  description: string;
  dateTimeOriginal: string;
  offsetTimeOriginal: string;
  createDate: string;
  modifyDate: string;
  exposureTime: string;
  fNumber: string;
  iso: string;
  exposureBias: string;
  focalLength: string;
  focalLength35mm: string;
  exposureProgram: string;
  meteringMode: string;
  whiteBalance: string;
  flash: string;
  exposureMode: string;
  sceneCaptureType: string;
  colorSpace: string;
  orientationCode: number | null;
  orientationLabel: string;
}

export interface ParsedImageMetadata {
  fileName: string;
  fileSize: number;
  mimeType: string;
  format: ImageContainerFormat;
  formatLabel: string;
  width: number;
  height: number;
  bitDepth: number | null;
  colorComponents: string;
  endianness: Endianness | null;
  hasExif: boolean;
  hasXmp: boolean;
  hasIptc: boolean;
  hasIcc: boolean;
  hasThumbnail: boolean;
  thumbnailBytes: Uint8Array | null;
  thumbnailMime: string;
  summary: CameraSummary;
  gps: GpsTelemetry | null;
  tags: ExifTagEntry[];
  xmpProperties: XmpProperty[];
  xmpRawXml: string;
  iptcRecords: IptcRecord[];
  iccProfile: IccProfileInfo | null;
  aiGeneration: AiGenerationInfo[];
  segments: ContainerSegment[];
  privacyFindings: PrivacyFinding[];
  privacyScore: 'high' | 'medium' | 'low' | 'clean';
  losslessStripSupported: boolean;
  parseWarnings: string[];
}

export interface StripMetadataOptions {
  keepIccProfile?: boolean;
}

export interface StripMetadataResult {
  bytes: Uint8Array;
  mimeType: string;
  originalSize: number;
  strippedSize: number;
  removedSegments: string[];
  keptSegments: string[];
}

const TIFF_TYPES: Record<number, { name: string; size: number }> = {
  1: { name: 'BYTE', size: 1 },
  2: { name: 'ASCII', size: 1 },
  3: { name: 'SHORT', size: 2 },
  4: { name: 'LONG', size: 4 },
  5: { name: 'RATIONAL', size: 8 },
  6: { name: 'SBYTE', size: 1 },
  7: { name: 'UNDEFINED', size: 1 },
  8: { name: 'SSHORT', size: 2 },
  9: { name: 'SLONG', size: 4 },
  10: { name: 'SRATIONAL', size: 8 },
  11: { name: 'FLOAT', size: 4 },
  12: { name: 'DOUBLE', size: 8 },
};

const IFD_TAG_NAMES: Record<number, string> = {
  0x00fe: 'NewSubfileType',
  0x00ff: 'SubfileType',
  0x0100: 'ImageWidth',
  0x0101: 'ImageLength',
  0x0102: 'BitsPerSample',
  0x0103: 'Compression',
  0x0106: 'PhotometricInterpretation',
  0x010a: 'FillOrder',
  0x010d: 'DocumentName',
  0x010e: 'ImageDescription',
  0x010f: 'Make',
  0x0110: 'Model',
  0x0111: 'StripOffsets',
  0x0112: 'Orientation',
  0x0115: 'SamplesPerPixel',
  0x0116: 'RowsPerStrip',
  0x0117: 'StripByteCounts',
  0x011a: 'XResolution',
  0x011b: 'YResolution',
  0x011c: 'PlanarConfiguration',
  0x011d: 'PageName',
  0x0128: 'ResolutionUnit',
  0x012d: 'TransferFunction',
  0x0131: 'Software',
  0x0132: 'ModifyDate',
  0x013b: 'Artist',
  0x013c: 'HostComputer',
  0x013d: 'Predictor',
  0x013e: 'WhitePoint',
  0x013f: 'PrimaryChromaticities',
  0x014a: 'SubIFDs',
  0x0201: 'ThumbnailOffset',
  0x0202: 'ThumbnailLength',
  0x0211: 'YCbCrCoefficients',
  0x0212: 'YCbCrSubSampling',
  0x0213: 'YCbCrPositioning',
  0x0214: 'ReferenceBlackWhite',
  0x02bc: 'ApplicationNotes (XMP)',
  0x4746: 'Rating',
  0x4749: 'RatingPercent',
  0x8298: 'Copyright',
  0x829a: 'ExposureTime',
  0x829d: 'FNumber',
  0x83bb: 'IPTC-NAA',
  0x8769: 'ExifIFDPointer',
  0x8773: 'ICCProfile',
  0x8822: 'ExposureProgram',
  0x8824: 'SpectralSensitivity',
  0x8825: 'GPSInfoIFDPointer',
  0x8827: 'ISO',
  0x8828: 'OECF',
  0x8830: 'SensitivityType',
  0x8831: 'StandardOutputSensitivity',
  0x8832: 'RecommendedExposureIndex',
  0x8833: 'ISOSpeed',
  0x9000: 'ExifVersion',
  0x9003: 'DateTimeOriginal',
  0x9004: 'CreateDate',
  0x9010: 'OffsetTime',
  0x9011: 'OffsetTimeOriginal',
  0x9012: 'OffsetTimeDigitized',
  0x9101: 'ComponentsConfiguration',
  0x9102: 'CompressedBitsPerPixel',
  0x9201: 'ShutterSpeedValue',
  0x9202: 'ApertureValue',
  0x9203: 'BrightnessValue',
  0x9204: 'ExposureBiasValue',
  0x9205: 'MaxApertureValue',
  0x9206: 'SubjectDistance',
  0x9207: 'MeteringMode',
  0x9208: 'LightSource',
  0x9209: 'Flash',
  0x920a: 'FocalLength',
  0x9214: 'SubjectArea',
  0x927c: 'MakerNote',
  0x9286: 'UserComment',
  0x9290: 'SubSecTime',
  0x9291: 'SubSecTimeOriginal',
  0x9292: 'SubSecTimeDigitized',
  0x9c9b: 'XPTitle',
  0x9c9c: 'XPComment',
  0x9c9d: 'XPAuthor',
  0x9c9e: 'XPKeywords',
  0x9c9f: 'XPSubject',
  0xa000: 'FlashpixVersion',
  0xa001: 'ColorSpace',
  0xa002: 'PixelXDimension',
  0xa003: 'PixelYDimension',
  0xa004: 'RelatedSoundFile',
  0xa005: 'InteropIFDPointer',
  0xa20b: 'FlashEnergy',
  0xa20e: 'FocalPlaneXResolution',
  0xa20f: 'FocalPlaneYResolution',
  0xa210: 'FocalPlaneResolutionUnit',
  0xa214: 'SubjectLocation',
  0xa215: 'ExposureIndex',
  0xa217: 'SensingMethod',
  0xa300: 'FileSource',
  0xa301: 'SceneType',
  0xa302: 'CFAPattern',
  0xa401: 'CustomRendered',
  0xa402: 'ExposureMode',
  0xa403: 'WhiteBalance',
  0xa404: 'DigitalZoomRatio',
  0xa405: 'FocalLengthIn35mmFormat',
  0xa406: 'SceneCaptureType',
  0xa407: 'GainControl',
  0xa408: 'Contrast',
  0xa409: 'Saturation',
  0xa40a: 'Sharpness',
  0xa40c: 'SubjectDistanceRange',
  0xa420: 'ImageUniqueID',
  0xa430: 'CameraOwnerName',
  0xa431: 'BodySerialNumber',
  0xa432: 'LensInfo',
  0xa433: 'LensMake',
  0xa434: 'LensModel',
  0xa435: 'LensSerialNumber',
  0xa460: 'CompositeImage',
  0xa461: 'CompositeImageCount',
  0xa500: 'Gamma',
  0xc614: 'UniqueCameraModel',
  0xc62f: 'CameraSerialNumber',
};

const GPS_TAG_NAMES: Record<number, string> = {
  0x0000: 'GPSVersionID',
  0x0001: 'GPSLatitudeRef',
  0x0002: 'GPSLatitude',
  0x0003: 'GPSLongitudeRef',
  0x0004: 'GPSLongitude',
  0x0005: 'GPSAltitudeRef',
  0x0006: 'GPSAltitude',
  0x0007: 'GPSTimeStamp',
  0x0008: 'GPSSatellites',
  0x0009: 'GPSStatus',
  0x000a: 'GPSMeasureMode',
  0x000b: 'GPSDOP',
  0x000c: 'GPSSpeedRef',
  0x000d: 'GPSSpeed',
  0x000e: 'GPSTrackRef',
  0x000f: 'GPSTrack',
  0x0010: 'GPSImgDirectionRef',
  0x0011: 'GPSImgDirection',
  0x0012: 'GPSMapDatum',
  0x0013: 'GPSDestLatitudeRef',
  0x0014: 'GPSDestLatitude',
  0x0015: 'GPSDestLongitudeRef',
  0x0016: 'GPSDestLongitude',
  0x0017: 'GPSDestBearingRef',
  0x0018: 'GPSDestBearing',
  0x0019: 'GPSDestDistanceRef',
  0x001a: 'GPSDestDistance',
  0x001b: 'GPSProcessingMethod',
  0x001c: 'GPSAreaInformation',
  0x001d: 'GPSDateStamp',
  0x001e: 'GPSDifferential',
  0x001f: 'GPSHPositioningError',
};

const INTEROP_TAG_NAMES: Record<number, string> = {
  0x0001: 'InteropIndex',
  0x0002: 'InteropVersion',
  0x1000: 'RelatedImageFileFormat',
  0x1001: 'RelatedImageWidth',
  0x1002: 'RelatedImageHeight',
};

const IPTC_DATASET_NAMES: Record<number, string> = {
  5: 'ObjectName (Title)',
  7: 'EditStatus',
  10: 'Urgency',
  15: 'Category',
  20: 'SupplementalCategories',
  22: 'FixtureIdentifier',
  25: 'Keywords',
  30: 'ReleaseDate',
  35: 'ReleaseTime',
  40: 'SpecialInstructions',
  55: 'DateCreated',
  60: 'TimeCreated',
  65: 'OriginatingProgram',
  70: 'ProgramVersion',
  80: 'By-line (Author)',
  85: 'By-lineTitle',
  90: 'City',
  92: 'Sub-location',
  95: 'Province-State',
  100: 'Country-PrimaryLocationCode',
  101: 'Country-PrimaryLocationName',
  103: 'OriginalTransmissionReference',
  105: 'Headline',
  110: 'Credit',
  115: 'Source',
  116: 'CopyrightNotice',
  118: 'Contact',
  120: 'Caption-Abstract',
  122: 'Writer-Editor',
};

const ORIENTATION_LABELS: Record<number, string> = {
  1: '1 (Normal / 0°)',
  2: '2 (Mirror Horizontal)',
  3: '3 (Rotate 180°)',
  4: '4 (Mirror Vertical)',
  5: '5 (Mirror Horizontal & Rotate 270° CW)',
  6: '6 (Rotate 90° CW)',
  7: '7 (Mirror Horizontal & Rotate 90° CW)',
  8: '8 (Rotate 270° CW)',
};

const EXPOSURE_PROGRAMS: Record<number, string> = {
  0: 'Not Defined',
  1: 'Manual (M)',
  2: 'Program AE (P)',
  3: 'Aperture-Priority AE (A/Av)',
  4: 'Shutter-Priority AE (S/Tv)',
  5: 'Creative (Slow Speed)',
  6: 'Action (High Speed)',
  7: 'Portrait',
  8: 'Landscape',
};

const METERING_MODES: Record<number, string> = {
  0: 'Unknown',
  1: 'Average',
  2: 'Center-Weighted Average',
  3: 'Spot',
  4: 'Multi-Spot',
  5: 'Multi-Segment / Pattern',
  6: 'Partial',
  255: 'Other',
};

const LIGHT_SOURCES: Record<number, string> = {
  0: 'Unknown',
  1: 'Daylight',
  2: 'Fluorescent',
  3: 'Tungsten',
  4: 'Flash',
  9: 'Fine Weather',
  10: 'Cloudy',
  11: 'Shade',
  17: 'Standard Light A',
  18: 'Standard Light B',
  19: 'Standard Light C',
  20: 'D55',
  21: 'D65',
  22: 'D75',
  23: 'D50',
  24: 'ISO Studio Tungsten',
  255: 'Other',
};

const SENSING_METHODS: Record<number, string> = {
  1: 'Not defined',
  2: 'One-chip color area sensor',
  3: 'Two-chip color area sensor',
  4: 'Three-chip color area sensor',
  5: 'Color sequential area sensor',
  7: 'Trilinear sensor',
  8: 'Color sequential linear sensor',
};

const RESOLUTION_UNITS: Record<number, string> = {
  1: 'None',
  2: 'inches (DPI)',
  3: 'cm (DPCM)',
};

const COMPRESSION_NAMES: Record<number, string> = {
  1: 'Uncompressed',
  5: 'LZW',
  6: 'JPEG (old-style)',
  7: 'JPEG',
  8: 'Adobe Deflate',
  32773: 'PackBits',
};

const COLOR_SPACES: Record<number, string> = {
  1: 'sRGB',
  2: 'Adobe RGB',
  65535: 'Uncalibrated (Display P3 / Wide Gamut)',
};

const JPEG_MARKER_NAMES: Record<number, string> = {
  0xd8: 'SOI (Start of Image)',
  0xd9: 'EOI (End of Image)',
  0xda: 'SOS (Start of Scan)',
  0xdb: 'DQT (Quantization Table)',
  0xc0: 'SOF0 (Baseline DCT)',
  0xc1: 'SOF1 (Extended Sequential DCT)',
  0xc2: 'SOF2 (Progressive DCT)',
  0xc3: 'SOF3 (Lossless)',
  0xc4: 'DHT (Huffman Table)',
  0xdd: 'DRI (Restart Interval)',
  0xe0: 'APP0',
  0xe1: 'APP1',
  0xe2: 'APP2',
  0xed: 'APP13',
  0xee: 'APP14 (Adobe)',
  0xfe: 'COM (Comment)',
};

const utf8Decoder = new TextDecoder('utf-8', { fatal: false });
const latin1Decoder = new TextDecoder('iso-8859-1', { fatal: false });
const utf16LeDecoder = new TextDecoder('utf-16le', { fatal: false });
const utf16BeDecoder = new TextDecoder('utf-16be', { fatal: false });

function readAscii(bytes: Uint8Array, offset: number, length: number): string {
  const end = Math.min(bytes.length, offset + length);
  if (offset < 0 || offset >= end) return '';
  let str = '';
  for (let i = offset; i < end; i++) {
    const c = bytes[i];
    if (c === 0) break;
    str += String.fromCharCode(c);
  }
  return str;
}

function readFourCC(bytes: Uint8Array, offset: number): string {
  if (offset + 4 > bytes.length) return '';
  return String.fromCharCode(bytes[offset], bytes[offset + 1], bytes[offset + 2], bytes[offset + 3]);
}

function startsWithAscii(bytes: Uint8Array, offset: number, expected: string): boolean {
  if (offset < 0 || offset + expected.length > bytes.length) return false;
  for (let i = 0; i < expected.length; i++) {
    if (bytes[offset + i] !== expected.charCodeAt(i)) return false;
  }
  return true;
}

function toHex(num: number, width = 4): string {
  return '0x' + (num >>> 0).toString(16).toUpperCase().padStart(width, '0');
}

function bytesToHexPreview(bytes: Uint8Array, maxBytes = 16): string {
  const slice = bytes.subarray(0, maxBytes);
  const hex = Array.from(slice, (b) => b.toString(16).toUpperCase().padStart(2, '0')).join(' ');
  return bytes.length > maxBytes ? `${hex} … (${bytes.length} B)` : hex;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function detectImageContainer(bytes: Uint8Array): {
  format: ImageContainerFormat;
  formatLabel: string;
  mimeType: string;
} {
  if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xd8) {
    return { format: 'jpeg', formatLabel: 'JPEG', mimeType: 'image/jpeg' };
  }
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return { format: 'png', formatLabel: 'PNG', mimeType: 'image/png' };
  }
  if (bytes.length >= 12 && startsWithAscii(bytes, 0, 'RIFF') && startsWithAscii(bytes, 8, 'WEBP')) {
    return { format: 'webp', formatLabel: 'WebP (RIFF)', mimeType: 'image/webp' };
  }
  if (
    bytes.length >= 4 &&
    ((bytes[0] === 0x49 && bytes[1] === 0x49 && bytes[2] === 0x2a && bytes[3] === 0x00) ||
      (bytes[0] === 0x4d && bytes[1] === 0x4d && bytes[2] === 0x00 && bytes[3] === 0x2a))
  ) {
    return { format: 'tiff', formatLabel: 'TIFF / DNG', mimeType: 'image/tiff' };
  }
  if (bytes.length >= 12 && startsWithAscii(bytes, 4, 'ftyp')) {
    const brand = readFourCC(bytes, 8).toLowerCase();
    if (brand === 'avif' || brand === 'avis') {
      return { format: 'avif', formatLabel: `AVIF (${brand})`, mimeType: 'image/avif' };
    }
    if (['heic', 'heix', 'hevc', 'hevx', 'mif1', 'msf1', 'heif'].includes(brand)) {
      return { format: 'heic', formatLabel: `HEIC/HEIF (${brand})`, mimeType: 'image/heic' };
    }
  }
  if (bytes.length >= 6 && (startsWithAscii(bytes, 0, 'GIF87a') || startsWithAscii(bytes, 0, 'GIF89a'))) {
    return { format: 'gif', formatLabel: 'GIF', mimeType: 'image/gif' };
  }
  if (bytes.length >= 2 && startsWithAscii(bytes, 0, 'BM')) {
    return { format: 'bmp', formatLabel: 'BMP', mimeType: 'image/bmp' };
  }
  return { format: 'unknown', formatLabel: 'Unknown', mimeType: 'application/octet-stream' };
}

function formatFlashBitmask(val: number): string {
  const fired = (val & 0x01) !== 0;
  const returnBits = (val >> 1) & 0x03;
  const modeBits = (val >> 3) & 0x03;
  const noFunction = (val & 0x20) !== 0;
  const redEye = (val & 0x40) !== 0;

  const parts: string[] = [fired ? 'Fired' : 'Did not fire'];
  if (modeBits === 1) parts.push('Compulsory flash');
  else if (modeBits === 2) parts.push('Compulsory suppression');
  else if (modeBits === 3) parts.push('Auto mode');

  if (returnBits === 2) parts.push('Strobe return not detected');
  else if (returnBits === 3) parts.push('Strobe return detected');

  if (noFunction) parts.push('No flash function');
  if (redEye) parts.push('Red-eye reduction');
  return `${parts.join(', ')} (${toHex(val, 2)})`;
}

function formatShutterValue(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return `${seconds}`;
  if (seconds >= 0.5) {
    return `${Number(seconds.toFixed(3))} s`;
  }
  const denom = Math.round(1 / seconds);
  return denom > 0 ? `1/${denom} s` : `${seconds.toFixed(6)} s`;
}

function formatApexShutter(apex: number): string {
  const sec = Math.pow(2, -apex);
  return `${formatShutterValue(sec)} (APEX ${apex.toFixed(2)})`;
}

function formatApexAperture(apex: number): string {
  const f = Math.pow(Math.SQRT2, apex);
  return `f/${f.toFixed(1)} (APEX ${apex.toFixed(2)})`;
}

function decodeUserComment(slice: Uint8Array): string {
  if (slice.length <= 8) {
    return utf8Decoder.decode(slice).replace(/\0+$/, '').trim();
  }
  const prefix = readAscii(slice, 0, 8);
  const body = slice.subarray(8);
  if (prefix.startsWith('ASCII')) {
    return latin1Decoder.decode(body).replace(/\0+$/, '').trim();
  }
  if (prefix.startsWith('UNICODE')) {
    // Check BOM or null-byte pattern to distinguish UTF-16LE vs UTF-16BE
    if (body.length >= 2 && body[0] === 0xff && body[1] === 0xfe) {
      return utf16LeDecoder.decode(body.subarray(2)).replace(/\0+$/, '').trim();
    }
    if (body.length >= 2 && body[0] === 0xfe && body[1] === 0xff) {
      return utf16BeDecoder.decode(body.subarray(2)).replace(/\0+$/, '').trim();
    }
    // Heuristic: if odd bytes are mostly 0 and even non-zero, UTF-16LE
    let oddZeros = 0;
    let evenZeros = 0;
    for (let i = 0; i < Math.min(body.length, 32); i++) {
      if (body[i] === 0) {
        if (i % 2 === 1) oddZeros++;
        else evenZeros++;
      }
    }
    const decoded = oddZeros >= evenZeros ? utf16LeDecoder.decode(body) : utf16BeDecoder.decode(body);
    return decoded.replace(/\0+$/, '').trim();
  }
  return utf8Decoder.decode(slice).replace(/\0+$/, '').trim();
}

function formatTagValue(
  ifd: IfdGroup,
  tagId: number,
  typeId: number,
  rawSlice: Uint8Array,
  numeric: number | number[] | undefined,
  textVal: string | undefined,
): string {
  if (ifd === 'GPSInfo') {
    if ((tagId === 0x0002 || tagId === 0x0004) && Array.isArray(numeric) && numeric.length >= 3) {
      return `${numeric[0]}° ${numeric[1]}' ${numeric[2].toFixed(4)}"`;
    }
    if (tagId === 0x0007 && Array.isArray(numeric) && numeric.length >= 3) {
      const pad = (n: number) => String(Math.floor(n)).padStart(2, '0');
      const sec = numeric[2].toFixed(numeric[2] % 1 === 0 ? 0 : 2).padStart(2, '0');
      return `${pad(numeric[0])}:${pad(numeric[1])}:${sec} UTC`;
    }
    if (tagId === 0x0000 && rawSlice.length >= 4) {
      return `${rawSlice[0]}.${rawSlice[1]}.${rawSlice[2]}.${rawSlice[3]}`;
    }
    if (tagId === 0x0005 && typeof numeric === 'number') {
      return numeric === 1 ? 'Below Sea Level (1)' : 'Above Sea Level (0)';
    }
    if (tagId === 0x0006 && typeof numeric === 'number') {
      return `${numeric.toFixed(2)} m`;
    }
    if (tagId === 0x0011 && typeof numeric === 'number') {
      return `${numeric.toFixed(2)}°`;
    }
  }

  if (textVal !== undefined) return textVal;

  const first = Array.isArray(numeric) ? numeric[0] : numeric;

  switch (tagId) {
    case 0x0112:
      return typeof first === 'number' ? (ORIENTATION_LABELS[first] ?? `${first}`) : '';
    case 0x0103:
      return typeof first === 'number' ? (COMPRESSION_NAMES[first] ?? `${first}`) : '';
    case 0x0128:
    case 0xa210:
      return typeof first === 'number' ? (RESOLUTION_UNITS[first] ?? `${first}`) : '';
    case 0x0213:
      return first === 1 ? 'Centered (1)' : first === 2 ? 'Co-sited (2)' : `${first ?? ''}`;
    case 0x829a:
      return typeof first === 'number' ? formatShutterValue(first) : '';
    case 0x829d:
      return typeof first === 'number' ? `f/${Number(first.toFixed(2))}` : '';
    case 0x9201:
      return typeof first === 'number' ? formatApexShutter(first) : '';
    case 0x9202:
    case 0x9205:
      return typeof first === 'number' ? formatApexAperture(first) : '';
    case 0x9204:
      return typeof first === 'number'
        ? `${first > 0 ? '+' : ''}${Number(first.toFixed(2))} EV`
        : '';
    case 0x920a:
      return typeof first === 'number' ? `${Number(first.toFixed(2))} mm` : '';
    case 0xa405:
      return typeof first === 'number' ? `${first} mm (35mm eq.)` : '';
    case 0x8822:
      return typeof first === 'number' ? (EXPOSURE_PROGRAMS[first] ?? `${first}`) : '';
    case 0x9207:
      return typeof first === 'number' ? (METERING_MODES[first] ?? `${first}`) : '';
    case 0x9208:
      return typeof first === 'number' ? (LIGHT_SOURCES[first] ?? `${first}`) : '';
    case 0x9209:
      return typeof first === 'number' ? formatFlashBitmask(first) : '';
    case 0xa217:
      return typeof first === 'number' ? (SENSING_METHODS[first] ?? `${first}`) : '';
    case 0xa001:
      return typeof first === 'number' ? (COLOR_SPACES[first] ?? `${first}`) : '';
    case 0xa402:
      return first === 0 ? 'Auto (0)' : first === 1 ? 'Manual (1)' : first === 2 ? 'Auto bracket (2)' : `${first ?? ''}`;
    case 0xa403:
      return first === 0 ? 'Auto (0)' : first === 1 ? 'Manual (1)' : `${first ?? ''}`;
    case 0xa406:
      return (
        ['Standard', 'Landscape', 'Portrait', 'Night scene'][Number(first)] ?? `${first ?? ''}`
      );
    case 0xa408:
    case 0xa409:
    case 0xa40a:
      return first === 0 ? 'Normal (0)' : first === 1 ? 'Soft / Low (1)' : first === 2 ? 'Hard / High (2)' : `${first ?? ''}`;
    case 0xa432:
      if (Array.isArray(numeric) && numeric.length >= 4) {
        const focal =
          numeric[0] === numeric[1] ? `${numeric[0]} mm` : `${numeric[0]}–${numeric[1]} mm`;
        const ap =
          numeric[2] === numeric[3]
            ? `f/${numeric[2]}`
            : `f/${numeric[2]}–${numeric[3]}`;
        return `${focal} ${ap}`;
      }
      break;
    case 0x9000:
    case 0xa000:
      if (typeId === 7 && rawSlice.length === 4) {
        const ver = readAscii(rawSlice, 0, 4);
        if (/^\d{4}$/.test(ver)) return `${Number(ver.slice(0, 2))}.${ver.slice(2)}`;
        return ver;
      }
      break;
    case 0x9101:
      if (rawSlice.length >= 4) {
        const map: Record<number, string> = { 0: '-', 1: 'Y', 2: 'Cb', 3: 'Cr', 4: 'R', 5: 'G', 6: 'B' };
        return Array.from(rawSlice.subarray(0, 4))
          .map((c) => map[c] ?? String(c))
          .join('');
      }
      break;
    case 0x9286:
      return decodeUserComment(rawSlice);
    case 0x9c9b:
    case 0x9c9c:
    case 0x9c9d:
    case 0x9c9e:
    case 0x9c9f:
      return utf16LeDecoder.decode(rawSlice).replace(/\0+$/, '').trim();
    default:
      break;
  }

  if (Array.isArray(numeric)) {
    return numeric
      .slice(0, 12)
      .map((n) => (Number.isInteger(n) ? String(n) : Number(n.toFixed(4)).toString()))
      .join(', ') + (numeric.length > 12 ? ` … (${numeric.length})` : '');
  }
  if (typeof numeric === 'number') {
    return Number.isInteger(numeric) ? String(numeric) : Number(numeric.toFixed(6)).toString();
  }
  return bytesToHexPreview(rawSlice);
}

interface TiffParseOutput {
  endianness: Endianness;
  tags: ExifTagEntry[];
  thumbnailBytes: Uint8Array | null;
  embeddedXmpXml: string;
  embeddedIptcBytes: Uint8Array | null;
  embeddedIccBytes: Uint8Array | null;
  warnings: string[];
}

function parseTiffBlock(
  tiffBytes: Uint8Array,
  baseFileOffset: number,
): TiffParseOutput | null {
  if (tiffBytes.length < 8) return null;

  let littleEndian: boolean;
  if (tiffBytes[0] === 0x49 && tiffBytes[1] === 0x49 && tiffBytes[2] === 0x2a && tiffBytes[3] === 0x00) {
    littleEndian = true;
  } else if (tiffBytes[0] === 0x4d && tiffBytes[1] === 0x4d && tiffBytes[2] === 0x00 && tiffBytes[3] === 0x2a) {
    littleEndian = false;
  } else {
    return null;
  }

  const view = new DataView(tiffBytes.buffer, tiffBytes.byteOffset, tiffBytes.byteLength);
  const firstIfdOffset = view.getUint32(4, littleEndian);
  const tags: ExifTagEntry[] = [];
  const warnings: string[] = [];
  const visitedIfds = new Set<number>();

  let thumbnailOffset: number | null = null;
  let thumbnailLength: number | null = null;
  let embeddedXmpXml = '';
  let embeddedIptcBytes: Uint8Array | null = null;
  let embeddedIccBytes: Uint8Array | null = null;

  const readIfd = (ifdOffset: number, group: IfdGroup, depth = 0): number => {
    if (depth > 8 || ifdOffset <= 0 || ifdOffset + 2 > tiffBytes.length) return 0;
    if (visitedIfds.has(ifdOffset)) return 0;
    visitedIfds.add(ifdOffset);

    const entryCount = view.getUint16(ifdOffset, littleEndian);
    const tableEnd = ifdOffset + 2 + entryCount * 12;
    if (entryCount > 4096 || tableEnd > tiffBytes.length) {
      warnings.push(`${group} IFD truncated at offset ${toHex(baseFileOffset + ifdOffset)}`);
      return 0;
    }

    let exifPointer: number | null = null;
    let gpsPointer: number | null = null;
    let interopPointer: number | null = null;
    const subIfdPointers: number[] = [];

    const nameLookup =
      group === 'GPSInfo'
        ? GPS_TAG_NAMES
        : group === 'InteropIFD'
          ? INTEROP_TAG_NAMES
          : IFD_TAG_NAMES;

    for (let i = 0; i < entryCount; i++) {
      const entryOffset = ifdOffset + 2 + i * 12;
      const tagId = view.getUint16(entryOffset, littleEndian);
      const typeId = view.getUint16(entryOffset + 2, littleEndian);
      const count = view.getUint32(entryOffset + 4, littleEndian);
      const typeMeta = TIFF_TYPES[typeId];
      const tagName = nameLookup[tagId] ?? `Tag_${toHex(tagId)}`;

      if (!typeMeta) {
        tags.push({
          ifd: group,
          tagId,
          tagHex: toHex(tagId),
          name: tagName,
          typeId,
          typeName: `TYPE_${typeId}`,
          count,
          valueOffset: baseFileOffset + entryOffset + 8,
          isInline: true,
          rawValue: bytesToHexPreview(tiffBytes.subarray(entryOffset + 8, entryOffset + 12)),
          displayValue: bytesToHexPreview(tiffBytes.subarray(entryOffset + 8, entryOffset + 12)),
        });
        continue;
      }

      const byteLen = count * typeMeta.size;
      const isInline = byteLen <= 4;
      const dataRelOffset = isInline
        ? entryOffset + 8
        : view.getUint32(entryOffset + 8, littleEndian);

      if (dataRelOffset + byteLen > tiffBytes.length || dataRelOffset < 0) {
        warnings.push(
          `${group}:${tagName} (${toHex(tagId)}) out-of-bounds (${byteLen} bytes at ${toHex(dataRelOffset)})`,
        );
        continue;
      }

      const slice = tiffBytes.subarray(dataRelOffset, dataRelOffset + byteLen);
      let numeric: number | number[] | undefined;
      let textVal: string | undefined;

      if (typeId === 2) {
        textVal = utf8Decoder.decode(slice).replace(/\0+$/, '').trim();
      } else if (typeId === 1 || typeId === 3 || typeId === 4 || typeId === 6 || typeId === 8 || typeId === 9) {
        const vals: number[] = [];
        const maxRead = Math.min(count, 64);
        for (let k = 0; k < maxRead; k++) {
          const p = dataRelOffset + k * typeMeta.size;
          if (typeId === 1) vals.push(view.getUint8(p));
          else if (typeId === 6) vals.push(view.getInt8(p));
          else if (typeId === 3) vals.push(view.getUint16(p, littleEndian));
          else if (typeId === 8) vals.push(view.getInt16(p, littleEndian));
          else if (typeId === 4) vals.push(view.getUint32(p, littleEndian));
          else vals.push(view.getInt32(p, littleEndian));
        }
        numeric = count === 1 ? vals[0] : vals;
      } else if (typeId === 5 || typeId === 10) {
        const vals: number[] = [];
        const maxRead = Math.min(count, 32);
        for (let k = 0; k < maxRead; k++) {
          const p = dataRelOffset + k * 8;
          const num = typeId === 5 ? view.getUint32(p, littleEndian) : view.getInt32(p, littleEndian);
          const den = typeId === 5 ? view.getUint32(p + 4, littleEndian) : view.getInt32(p + 4, littleEndian);
          vals.push(den === 0 ? 0 : num / den);
        }
        numeric = count === 1 ? vals[0] : vals;
      } else if (typeId === 11 || typeId === 12) {
        const vals: number[] = [];
        const maxRead = Math.min(count, 32);
        for (let k = 0; k < maxRead; k++) {
          const p = dataRelOffset + k * typeMeta.size;
          vals.push(typeId === 11 ? view.getFloat32(p, littleEndian) : view.getFloat64(p, littleEndian));
        }
        numeric = count === 1 ? vals[0] : vals;
      }

      if (tagId === 0x02bc && !embeddedXmpXml) {
        embeddedXmpXml = utf8Decoder.decode(slice).replace(/\0+$/, '').trim();
      } else if (tagId === 0x83bb && !embeddedIptcBytes) {
        embeddedIptcBytes = slice;
      } else if (tagId === 0x8773 && !embeddedIccBytes) {
        embeddedIccBytes = slice;
      } else if (group === 'IFD1' && tagId === 0x0201 && typeof numeric === 'number') {
        thumbnailOffset = numeric;
      } else if (group === 'IFD1' && tagId === 0x0202 && typeof numeric === 'number') {
        thumbnailLength = numeric;
      } else if (tagId === 0x8769 && typeof numeric === 'number') {
        exifPointer = numeric;
      } else if (tagId === 0x8825 && typeof numeric === 'number') {
        gpsPointer = numeric;
      } else if (tagId === 0xa005 && typeof numeric === 'number') {
        interopPointer = numeric;
      } else if (tagId === 0x014a) {
        if (typeof numeric === 'number') subIfdPointers.push(numeric);
        else if (Array.isArray(numeric)) subIfdPointers.push(...numeric);
      }

      const rawValue =
        textVal !== undefined
          ? textVal
          : numeric !== undefined
            ? Array.isArray(numeric)
              ? numeric.join(', ')
              : String(numeric)
            : bytesToHexPreview(slice);

      const displayValue = formatTagValue(group, tagId, typeId, slice, numeric, textVal);

      tags.push({
        ifd: group,
        tagId,
        tagHex: toHex(tagId),
        name: tagName,
        typeId,
        typeName: typeMeta.name,
        count,
        valueOffset: baseFileOffset + dataRelOffset,
        isInline,
        rawValue,
        displayValue,
        numericValue: numeric,
      });
    }

    if (exifPointer) readIfd(exifPointer, 'ExifIFD', depth + 1);
    if (gpsPointer) readIfd(gpsPointer, 'GPSInfo', depth + 1);
    if (interopPointer) readIfd(interopPointer, 'InteropIFD', depth + 1);
    for (const subOffset of subIfdPointers) {
      readIfd(subOffset, 'SubIFD', depth + 1);
    }

    if (tableEnd + 4 <= tiffBytes.length) {
      return view.getUint32(tableEnd, littleEndian);
    }
    return 0;
  };

  const nextIfd = readIfd(firstIfdOffset, 'IFD0', 0);
  if (nextIfd > 0) {
    readIfd(nextIfd, 'IFD1', 0);
  }

  let thumbnailBytes: Uint8Array | null = null;
  if (
    thumbnailOffset !== null &&
    thumbnailLength !== null &&
    thumbnailOffset >= 0 &&
    thumbnailLength > 4 &&
    thumbnailOffset + thumbnailLength <= tiffBytes.length
  ) {
    const candidate = tiffBytes.slice(thumbnailOffset, thumbnailOffset + thumbnailLength);
    if (candidate[0] === 0xff && candidate[1] === 0xd8) {
      thumbnailBytes = candidate;
    }
  }

  return {
    endianness: littleEndian ? 'little' : 'big',
    tags,
    thumbnailBytes,
    embeddedXmpXml,
    embeddedIptcBytes,
    embeddedIccBytes,
    warnings,
  };
}

export function parseXmpXml(xmlText: string): XmpProperty[] {
  const cleaned = xmlText.trim();
  if (!cleaned) return [];
  const props: XmpProperty[] = [];
  const seen = new Set<string>();

  const pushProp = (qualifiedName: string, value: string) => {
    const trimmed = value.replace(/\s+/g, ' ').trim();
    if (!trimmed) return;
    const colon = qualifiedName.indexOf(':');
    const prefix = colon > 0 ? qualifiedName.slice(0, colon) : 'xmp';
    const name = colon > 0 ? qualifiedName.slice(colon + 1) : qualifiedName;
    const dedupeKey = `${qualifiedName}=${trimmed}`;
    if (seen.has(dedupeKey)) return;
    seen.add(dedupeKey);
    props.push({ prefix, name, qualifiedName, value: trimmed });
  };

  if (typeof DOMParser !== 'undefined') {
    try {
      const doc = new DOMParser().parseFromString(cleaned, 'application/xml');
      if (!doc.querySelector('parsererror')) {
        const descriptions = Array.from(doc.getElementsByTagNameNS('*', 'Description'));
        for (const desc of descriptions) {
          for (const attr of Array.from(desc.attributes)) {
            if (attr.name.startsWith('xmlns') || attr.name === 'rdf:about') continue;
            pushProp(attr.name, attr.value);
          }
          for (const child of Array.from(desc.children)) {
            const listItems = Array.from(child.getElementsByTagNameNS('*', 'li'));
            if (listItems.length > 0) {
              const joined = listItems
                .map((li) => li.textContent?.trim() ?? '')
                .filter(Boolean)
                .join(', ');
              pushProp(child.tagName, joined);
            } else if (child.children.length === 0 && child.textContent?.trim()) {
              pushProp(child.tagName, child.textContent);
            } else {
              for (const attr of Array.from(child.attributes)) {
                if (!attr.name.startsWith('xmlns')) {
                  pushProp(`${child.tagName}@${attr.name}`, attr.value);
                }
              }
            }
          }
        }
        if (props.length > 0) return props;
      }
    } catch {
      // Fallback to lightweight regex parser below
    }
  }

  // Fallback for Node/SSR or partial XML packets
  const attrRegex = /([a-zA-Z0-9_-]+:[a-zA-Z0-9_.-]+)="([^"]*)"/g;
  let match: RegExpExecArray | null;
  while ((match = attrRegex.exec(cleaned)) !== null) {
    if (!match[1].startsWith('xmlns:')) {
      pushProp(match[1], match[2]);
    }
  }
  const elemRegex = /<([a-zA-Z0-9_-]+:[a-zA-Z0-9_.-]+)(?:\s[^>]*)?>([^<]+)<\/\1>/g;
  while ((match = elemRegex.exec(cleaned)) !== null) {
    if (match[1] !== 'rdf:li') {
      pushProp(match[1], match[2]);
    }
  }

  return props;
}

export function parseIptcIimBlock(iptcBytes: Uint8Array): IptcRecord[] {
  const records: IptcRecord[] = [];
  let i = 0;
  while (i + 5 <= iptcBytes.length) {
    if (iptcBytes[i] !== 0x1c) {
      i++;
      continue;
    }
    const record = iptcBytes[i + 1];
    const dataset = iptcBytes[i + 2];
    let size = (iptcBytes[i + 3] << 8) | iptcBytes[i + 4];
    let headerLen = 5;
    if ((size & 0x8000) !== 0) {
      const extLen = size & 0x7fff;
      if (extLen === 4 && i + 9 <= iptcBytes.length) {
        size =
          (iptcBytes[i + 5] << 24) |
          (iptcBytes[i + 6] << 16) |
          (iptcBytes[i + 7] << 8) |
          iptcBytes[i + 8];
        headerLen = 9;
      } else {
        break;
      }
    }
    if (i + headerLen + size > iptcBytes.length) break;
    const payload = iptcBytes.subarray(i + headerLen, i + headerLen + size);
    const val = utf8Decoder.decode(payload).replace(/\0+$/, '').trim();
    if (val) {
      records.push({
        record,
        dataset,
        code: `${record}:${String(dataset).padStart(2, '0')}`,
        name:
          record === 2
            ? IPTC_DATASET_NAMES[dataset] ?? `IPTC Dataset ${dataset}`
            : `Record ${record}:${dataset}`,
        value: val,
      });
    }
    i += headerLen + size;
  }
  return records;
}

function parsePhotoshopIrb(irbBytes: Uint8Array): IptcRecord[] {
  let offset = 0;
  while (offset + 12 <= irbBytes.length) {
    if (!startsWithAscii(irbBytes, offset, '8BIM')) break;
    const resId = (irbBytes[offset + 4] << 8) | irbBytes[offset + 5];
    const nameLen = irbBytes[offset + 6];
    const paddedNameLen = 1 + nameLen + ((1 + nameLen) % 2);
    const sizePos = offset + 6 + paddedNameLen;
    if (sizePos + 4 > irbBytes.length) break;
    const dataSize =
      ((irbBytes[sizePos] << 24) |
        (irbBytes[sizePos + 1] << 16) |
        (irbBytes[sizePos + 2] << 8) |
        irbBytes[sizePos + 3]) >>>
      0;
    const dataStart = sizePos + 4;
    if (dataStart + dataSize > irbBytes.length) break;
    if (resId === 0x0404) {
      return parseIptcIimBlock(irbBytes.subarray(dataStart, dataStart + dataSize));
    }
    offset = dataStart + dataSize + (dataSize % 2);
  }
  return [];
}

function parseIccMlucText(bytes: Uint8Array): string {
  if (bytes.length < 16) return '';
  const tag = readFourCC(bytes, 0);
  if (tag === 'desc') {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const len = view.getUint32(8, false);
    if (len > 0 && 12 + len <= bytes.length) {
      return readAscii(bytes, 12, len).trim();
    }
  }
  if (tag === 'text') {
    return latin1Decoder.decode(bytes.subarray(8)).replace(/\0+$/, '').trim();
  }
  if (tag === 'mluc') {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const count = view.getUint32(8, false);
    if (count > 0 && bytes.length >= 28) {
      const strLen = view.getUint32(20, false);
      const strOff = view.getUint32(24, false);
      if (strOff + strLen <= bytes.length) {
        return utf16BeDecoder.decode(bytes.subarray(strOff, strOff + strLen)).replace(/\0+$/, '').trim();
      }
    }
  }
  return '';
}

export function parseIccProfile(iccBytes: Uint8Array): IccProfileInfo | null {
  if (iccBytes.length < 132) return null;
  const view = new DataView(iccBytes.buffer, iccBytes.byteOffset, iccBytes.byteLength);
  const size = view.getUint32(0, false);
  const cmmType = readFourCC(iccBytes, 4).trim() || '—';
  const verMajor = iccBytes[8];
  const verMinor = (iccBytes[9] >> 4) & 0x0f;
  const verBug = iccBytes[9] & 0x0f;
  const deviceClassCode = readFourCC(iccBytes, 12).trim();
  const colorSpace = readFourCC(iccBytes, 16).trim();
  const pcs = readFourCC(iccBytes, 20).trim();
  const yr = view.getUint16(24, false);
  const mo = view.getUint16(26, false);
  const da = view.getUint16(28, false);
  const hr = view.getUint16(30, false);
  const mi = view.getUint16(32, false);
  const sc = view.getUint16(34, false);
  const platform = readFourCC(iccBytes, 40).trim() || '—';
  const intentCode = view.getUint32(64, false);
  const creator = readFourCC(iccBytes, 80).trim() || '—';

  const classMap: Record<string, string> = {
    scnr: 'Input Device (scnr)',
    mntr: 'Display Device (mntr)',
    prtr: 'Output Device (prtr)',
    link: 'DeviceLink (link)',
    spac: 'ColorSpace (spac)',
    abst: 'Abstract (abst)',
    nmcl: 'NamedColor (nmcl)',
  };
  const intentMap: Record<number, string> = {
    0: 'Perceptual',
    1: 'Media-Relative Colorimetric',
    2: 'Saturation',
    3: 'ICC-Absolute Colorimetric',
  };

  let description = '';
  let copyright = '';
  const tagCount = view.getUint32(128, false);
  if (tagCount <= 512 && 132 + tagCount * 12 <= iccBytes.length) {
    for (let i = 0; i < tagCount; i++) {
      const p = 132 + i * 12;
      const sig = readFourCC(iccBytes, p);
      const off = view.getUint32(p + 4, false);
      const len = view.getUint32(p + 8, false);
      if (off + len <= iccBytes.length) {
        if (sig === 'desc' && !description) {
          description = parseIccMlucText(iccBytes.subarray(off, off + len));
        } else if (sig === 'cprt' && !copyright) {
          copyright = parseIccMlucText(iccBytes.subarray(off, off + len));
        }
      }
    }
  }

  const pad = (n: number) => String(n).padStart(2, '0');
  return {
    size,
    cmmType,
    version: `${verMajor}.${verMinor}.${verBug}`,
    deviceClass: classMap[deviceClassCode] ?? deviceClassCode,
    colorSpace,
    pcs,
    createdAt:
      yr > 1900 && mo >= 1 && mo <= 12
        ? `${yr}-${pad(mo)}-${pad(da)} ${pad(hr)}:${pad(mi)}:${pad(sc)}`
        : '—',
    platform,
    creator,
    renderingIntent: intentMap[intentCode] ?? String(intentCode),
    description: description || '—',
    copyright: copyright || '—',
  };
}

function parseStableDiffusionParameters(raw: string): AiGenerationInfo {
  const lines = raw.split(/\r?\n/);
  let negIdx = lines.findIndex((l) => l.startsWith('Negative prompt:'));
  let stepsIdx = lines.findIndex((l) => /^Steps:\s*\d+/i.test(l));

  const endPromptIdx = negIdx >= 0 ? negIdx : stepsIdx >= 0 ? stepsIdx : lines.length;
  const positivePrompt = lines.slice(0, endPromptIdx).join('\n').trim();
  const negativePrompt =
    negIdx >= 0
      ? lines
          .slice(negIdx, stepsIdx >= 0 ? stepsIdx : lines.length)
          .join('\n')
          .replace(/^Negative prompt:\s*/i, '')
          .trim()
      : '';

  const params: Record<string, string> = {};
  if (stepsIdx >= 0) {
    const paramLine = lines.slice(stepsIdx).join(' ');
    for (const pair of paramLine.split(/,\s*(?=[A-Za-z0-9 _-]+:\s)/)) {
      const idx = pair.indexOf(':');
      if (idx > 0) {
        params[pair.slice(0, idx).trim()] = pair.slice(idx + 1).trim();
      }
    }
  }

  return {
    source: 'Stable Diffusion / A1111 Parameters',
    rawText: raw,
    positivePrompt,
    negativePrompt,
    params,
  };
}

function detectAiTextChunk(keyword: string, text: string): AiGenerationInfo | null {
  const trimmed = text.trim();
  if (!trimmed) return null;
  if (keyword === 'parameters') {
    return parseStableDiffusionParameters(trimmed);
  }
  if (keyword === 'prompt' || keyword === 'workflow') {
    try {
      const parsed = JSON.parse(trimmed);
      return {
        source: `ComfyUI (${keyword})`,
        rawText: trimmed,
        prettyJson: JSON.stringify(parsed, null, 2),
      };
    } catch {
      return { source: `AI Metadata (${keyword})`, rawText: trimmed };
    }
  }
  if (keyword === 'Comment' && trimmed.startsWith('{') && trimmed.includes('"steps"')) {
    try {
      const parsed = JSON.parse(trimmed);
      return {
        source: 'NovelAI / JSON Generation Comment',
        rawText: trimmed,
        prettyJson: JSON.stringify(parsed, null, 2),
      };
    } catch {
      return null;
    }
  }
  return null;
}

function dmsArrayToDecimal(dms: number[], ref: string): number | null {
  if (dms.length < 3 || !dms.every((n) => Number.isFinite(n))) return null;
  const abs = dms[0] + dms[1] / 60 + dms[2] / 3600;
  const upperRef = ref.trim().toUpperCase();
  return upperRef === 'S' || upperRef === 'W' ? -abs : abs;
}

function buildGpsTelemetry(tags: ExifTagEntry[]): GpsTelemetry | null {
  const gpsTags = tags.filter((t) => t.ifd === 'GPSInfo');
  if (gpsTags.length === 0) return null;

  const byId = new Map<number, ExifTagEntry>();
  for (const t of gpsTags) byId.set(t.tagId, t);

  const latTag = byId.get(0x0002);
  const latRef = byId.get(0x0001)?.displayValue ?? 'N';
  const lonTag = byId.get(0x0004);
  const lonRef = byId.get(0x0003)?.displayValue ?? 'E';

  const lat =
    latTag && Array.isArray(latTag.numericValue)
      ? dmsArrayToDecimal(latTag.numericValue, latRef)
      : null;
  const lon =
    lonTag && Array.isArray(lonTag.numericValue)
      ? dmsArrayToDecimal(lonTag.numericValue, lonRef)
      : null;

  const altTag = byId.get(0x0006);
  const altRefVal = byId.get(0x0005)?.numericValue;
  let altitude: number | null = null;
  if (altTag && typeof altTag.numericValue === 'number') {
    altitude = altRefVal === 1 ? -altTag.numericValue : altTag.numericValue;
  }

  const speedTag = byId.get(0x000d);
  const speedRefCode = byId.get(0x000c)?.displayValue?.toUpperCase() ?? 'K';
  const speedUnitMap: Record<string, string> = { K: 'km/h', M: 'mph', N: 'knots' };

  const dirTag = byId.get(0x0011);
  const dirRefCode = byId.get(0x0010)?.displayValue?.toUpperCase() ?? 'T';
  const dateStamp = byId.get(0x001d)?.displayValue ?? '';
  const timeStamp = byId.get(0x0007)?.displayValue ?? '';

  const latStr = lat !== null ? lat.toFixed(6) : '';
  const lonStr = lon !== null ? lon.toFixed(6) : '';
  const hasCoords = lat !== null && lon !== null;

  return {
    latitude: lat,
    longitude: lon,
    latitudeDms: latTag ? `${latTag.displayValue} ${latRef}`.trim() : '—',
    longitudeDms: lonTag ? `${lonTag.displayValue} ${lonRef}`.trim() : '—',
    latitudeRef: latRef,
    longitudeRef: lonRef,
    altitude,
    altitudeRef: altRefVal === 1 ? 'Below Sea Level' : 'Above Sea Level',
    speed: speedTag && typeof speedTag.numericValue === 'number' ? speedTag.numericValue : null,
    speedUnit: speedUnitMap[speedRefCode] ?? speedRefCode,
    direction: dirTag && typeof dirTag.numericValue === 'number' ? dirTag.numericValue : null,
    directionRef: dirRefCode === 'M' ? 'Magnetic North' : 'True North',
    timestamp: [dateStamp, timeStamp].filter(Boolean).join(' ') || '—',
    satellites: byId.get(0x0008)?.displayValue ?? '—',
    mapDatum: byId.get(0x0012)?.displayValue ?? '—',
    dop: byId.get(0x000b)?.displayValue ?? '—',
    googleMapsUrl: hasCoords ? `https://maps.google.com/?q=${latStr},${lonStr}` : '',
    osmUrl: hasCoords
      ? `https://www.openstreetmap.org/?mlat=${latStr}&mlon=${lonStr}#map=16/${latStr}/${lonStr}`
      : '',
    geoUri: hasCoords ? `geo:${latStr},${lonStr}` : '',
  };
}

function buildSummary(tags: ExifTagEntry[], xmp: XmpProperty[], iptc: IptcRecord[]): CameraSummary {
  const firstTag = (...ids: number[]): ExifTagEntry | undefined => {
    for (const id of ids) {
      const found = tags.find((t) => t.tagId === id);
      if (found && found.displayValue) return found;
    }
    return undefined;
  };
  const xmpVal = (...names: string[]): string => {
    for (const n of names) {
      const found = xmp.find((p) => p.qualifiedName === n || p.name === n);
      if (found?.value) return found.value;
    }
    return '';
  };
  const iptcVal = (code: string): string => iptc.find((r) => r.code === code)?.value ?? '';

  const orientTag = firstTag(0x0112);
  const orientationCode =
    orientTag && typeof orientTag.numericValue === 'number' ? orientTag.numericValue : null;

  return {
    make: firstTag(0x010f)?.displayValue ?? xmpVal('tiff:Make') ?? '',
    model: firstTag(0x0110, 0xc614)?.displayValue ?? xmpVal('tiff:Model') ?? '',
    lensMake: firstTag(0xa433)?.displayValue ?? xmpVal('exifEX:LensMake') ?? '',
    lensModel: firstTag(0xa434)?.displayValue ?? xmpVal('aux:Lens', 'exifEX:LensModel') ?? '',
    bodySerial: firstTag(0xa431, 0xc62f)?.displayValue ?? xmpVal('aux:SerialNumber') ?? '',
    lensSerial: firstTag(0xa435)?.displayValue ?? xmpVal('aux:LensSerialNumber') ?? '',
    software: firstTag(0x0131)?.displayValue ?? xmpVal('xmp:CreatorTool', 'tiff:Software') ?? '',
    artist: firstTag(0x013b, 0xa430, 0x9c9d)?.displayValue ?? iptcVal('2:80') ?? xmpVal('dc:creator') ?? '',
    copyright: firstTag(0x8298)?.displayValue ?? iptcVal('2:116') ?? xmpVal('dc:rights') ?? '',
    description:
      firstTag(0x010e, 0x9c9c)?.displayValue ?? iptcVal('2:120') ?? xmpVal('dc:description') ?? '',
    dateTimeOriginal:
      firstTag(0x9003)?.displayValue ?? xmpVal('exif:DateTimeOriginal', 'photoshop:DateCreated') ?? '',
    offsetTimeOriginal: firstTag(0x9011, 0x9010)?.displayValue ?? '',
    createDate: firstTag(0x9004)?.displayValue ?? xmpVal('xmp:CreateDate') ?? '',
    modifyDate: firstTag(0x0132)?.displayValue ?? xmpVal('xmp:ModifyDate') ?? '',
    exposureTime: firstTag(0x829a, 0x9201)?.displayValue ?? '',
    fNumber: firstTag(0x829d, 0x9202)?.displayValue ?? '',
    iso: firstTag(0x8827, 0x8832, 0x8833)?.displayValue ?? '',
    exposureBias: firstTag(0x9204)?.displayValue ?? '',
    focalLength: firstTag(0x920a)?.displayValue ?? '',
    focalLength35mm: firstTag(0xa405)?.displayValue ?? '',
    exposureProgram: firstTag(0x8822)?.displayValue ?? '',
    meteringMode: firstTag(0x9207)?.displayValue ?? '',
    whiteBalance: firstTag(0xa403)?.displayValue ?? '',
    flash: firstTag(0x9209)?.displayValue ?? '',
    exposureMode: firstTag(0xa402)?.displayValue ?? '',
    sceneCaptureType: firstTag(0xa406)?.displayValue ?? '',
    colorSpace: firstTag(0xa001)?.displayValue ?? '',
    orientationCode,
    orientationLabel: orientTag?.displayValue ?? '',
  };
}

function evaluatePrivacyFindings(
  summary: CameraSummary,
  gps: GpsTelemetry | null,
  hasThumbnail: boolean,
  hasXmp: boolean,
): { findings: PrivacyFinding[]; score: 'high' | 'medium' | 'low' | 'clean' } {
  const findings: PrivacyFinding[] = [];

  if (gps && gps.latitude !== null && gps.longitude !== null) {
    findings.push({
      id: 'gps-coords',
      severity: 'high',
      category: 'gps',
      field: 'GPS Coordinates',
      valuePreview: `${gps.latitude.toFixed(5)}, ${gps.longitude.toFixed(5)}`,
    });
  }
  if (summary.bodySerial) {
    findings.push({
      id: 'body-serial',
      severity: 'high',
      category: 'serial',
      field: 'BodySerialNumber',
      valuePreview: summary.bodySerial,
    });
  }
  if (summary.lensSerial) {
    findings.push({
      id: 'lens-serial',
      severity: 'high',
      category: 'serial',
      field: 'LensSerialNumber',
      valuePreview: summary.lensSerial,
    });
  }
  if (summary.artist) {
    findings.push({
      id: 'artist',
      severity: 'high',
      category: 'author',
      field: 'Artist / Author',
      valuePreview: summary.artist,
    });
  }
  if (hasThumbnail) {
    findings.push({
      id: 'thumbnail',
      severity: 'medium',
      category: 'thumbnail',
      field: 'IFD1 Embedded Thumbnail',
      valuePreview: 'JPEG Thumbnail present',
    });
  }
  if (summary.dateTimeOriginal) {
    findings.push({
      id: 'capture-time',
      severity: 'medium',
      category: 'time',
      field: 'DateTimeOriginal',
      valuePreview: [summary.dateTimeOriginal, summary.offsetTimeOriginal].filter(Boolean).join(' '),
    });
  }
  if (summary.make || summary.model) {
    findings.push({
      id: 'device-model',
      severity: 'low',
      category: 'device',
      field: 'Camera Model',
      valuePreview: [summary.make, summary.model].filter(Boolean).join(' '),
    });
  }
  if (summary.software) {
    findings.push({
      id: 'software',
      severity: 'low',
      category: 'device',
      field: 'Software',
      valuePreview: summary.software,
    });
  }
  if (hasXmp) {
    findings.push({
      id: 'xmp-packet',
      severity: 'low',
      category: 'xmp',
      field: 'XMP Packet',
      valuePreview: 'Embedded RDF/XML metadata',
    });
  }

  let score: 'high' | 'medium' | 'low' | 'clean' = 'clean';
  if (findings.some((f) => f.severity === 'high')) score = 'high';
  else if (findings.some((f) => f.severity === 'medium')) score = 'medium';
  else if (findings.length > 0) score = 'low';

  return { findings, score };
}

function parseJpegContainer(bytes: Uint8Array) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const segments: ContainerSegment[] = [];
  const warnings: string[] = [];

  let width = 0;
  let height = 0;
  let bitDepth: number | null = null;
  let colorComponents = '';
  let tiffResult: TiffParseOutput | null = null;
  let xmpXml = '';
  const iptcRecords: IptcRecord[] = [];
  const iccChunks: { seq: number; total: number; data: Uint8Array }[] = [];
  const aiGeneration: AiGenerationInfo[] = [];

  segments.push({
    index: 0,
    kind: 'SOI',
    label: 'SOI (Start of Image)',
    offset: 0,
    length: 2,
    detail: 'FF D8',
  });

  let offset = 2;
  let segIdx = 1;
  while (offset + 1 < bytes.length) {
    if (bytes[offset] !== 0xff) {
      offset++;
      continue;
    }
    while (offset < bytes.length && bytes[offset] === 0xff) offset++;
    if (offset >= bytes.length) break;

    const marker = bytes[offset];
    const markerStart = offset - 1;
    offset++;

    if (marker === 0x00 || (marker >= 0xd0 && marker <= 0xd7)) continue;
    if (marker === 0xd9) {
      segments.push({
        index: segIdx++,
        kind: 'EOI',
        label: 'EOI (End of Image)',
        offset: markerStart,
        length: 2,
        detail: 'FF D9',
      });
      break;
    }
    if (marker === 0xda) {
      segments.push({
        index: segIdx++,
        kind: 'SOS',
        label: 'SOS + Entropy-Coded Image Stream',
        offset: markerStart,
        length: bytes.length - markerStart,
        detail: 'Image scan data until EOI',
      });
      break;
    }
    if (offset + 2 > bytes.length) break;

    const segLen = view.getUint16(offset, false);
    const totalLen = 2 + segLen;
    const payloadStart = offset + 2;
    const payloadEnd = Math.min(bytes.length, offset + segLen);
    const payload = bytes.subarray(payloadStart, payloadEnd);
    const baseName = JPEG_MARKER_NAMES[marker] ?? `APP/Marker 0x${marker.toString(16).toUpperCase()}`;
    let detail = `${segLen} bytes`;
    let hasMetadata = false;

    if (marker === 0xe0 && startsWithAscii(payload, 0, 'JFIF\0') && payload.length >= 14) {
      const maj = payload[5];
      const min = payload[6];
      const unit = payload[7] === 1 ? 'DPI' : payload[7] === 2 ? 'DPCM' : 'Ratio';
      const xDen = (payload[8] << 8) | payload[9];
      const yDen = (payload[10] << 8) | payload[11];
      detail = `JFIF ${maj}.${String(min).padStart(2, '0')} · ${xDen}×${yDen} ${unit}`;
    } else if (marker === 0xe1 && startsWithAscii(payload, 0, 'Exif\0\0')) {
      hasMetadata = true;
      detail = `Exif TIFF payload (${payload.length - 6} B)`;
      const parsed = parseTiffBlock(payload.subarray(6), payloadStart + 6);
      if (parsed) {
        tiffResult = parsed;
        warnings.push(...parsed.warnings);
        if (parsed.embeddedXmpXml && !xmpXml) xmpXml = parsed.embeddedXmpXml;
        if (parsed.embeddedIptcBytes) iptcRecords.push(...parseIptcIimBlock(parsed.embeddedIptcBytes));
      }
    } else if (marker === 0xe1 && startsWithAscii(payload, 0, 'http://ns.adobe.com/xap/1.0/\0')) {
      hasMetadata = true;
      xmpXml = utf8Decoder.decode(payload.subarray(29)).replace(/\0+$/, '').trim();
      detail = `Adobe XMP RDF/XML (${payload.length - 29} B)`;
    } else if (marker === 0xe2 && startsWithAscii(payload, 0, 'ICC_PROFILE\0') && payload.length >= 14) {
      hasMetadata = true;
      const seq = payload[12];
      const total = payload[13];
      iccChunks.push({ seq, total, data: payload.subarray(14) });
      detail = `ICC Color Profile chunk ${seq}/${total}`;
    } else if (marker === 0xed && startsWithAscii(payload, 0, 'Photoshop 3.0\0')) {
      hasMetadata = true;
      const recs = parsePhotoshopIrb(payload.subarray(14));
      iptcRecords.push(...recs);
      detail = `Photoshop IRB (${recs.length} IPTC records)`;
    } else if (marker === 0xfe) {
      hasMetadata = true;
      const com = utf8Decoder.decode(payload).replace(/\0+$/, '').trim();
      detail = com.slice(0, 80) + (com.length > 80 ? '…' : '');
      const ai = detectAiTextChunk('Comment', com);
      if (ai) aiGeneration.push(ai);
    } else if (
      marker >= 0xc0 &&
      marker <= 0xcf &&
      marker !== 0xc4 &&
      marker !== 0xc8 &&
      marker !== 0xcc &&
      payload.length >= 6
    ) {
      bitDepth = payload[0];
      height = (payload[1] << 8) | payload[2];
      width = (payload[3] << 8) | payload[4];
      const comps = payload[5];
      colorComponents =
        comps === 3 ? `YCbCr / 3 channels (${bitDepth}-bit)` : comps === 1 ? `Grayscale (${bitDepth}-bit)` : `${comps} channels`;
      detail = `${width}×${height}, ${colorComponents}`;
    }

    segments.push({
      index: segIdx++,
      kind: `0xFF${marker.toString(16).toUpperCase().padStart(2, '0')}`,
      label: baseName,
      offset: markerStart,
      length: totalLen,
      detail,
      hasMetadata,
    });

    offset += segLen;
  }

  let iccProfile: IccProfileInfo | null = null;
  if (iccChunks.length > 0) {
    iccChunks.sort((a, b) => a.seq - b.seq);
    const totalLen = iccChunks.reduce((acc, c) => acc + c.data.length, 0);
    const combined = new Uint8Array(totalLen);
    let pos = 0;
    for (const c of iccChunks) {
      combined.set(c.data, pos);
      pos += c.data.length;
    }
    iccProfile = parseIccProfile(combined);
  }

  return {
    width,
    height,
    bitDepth,
    colorComponents,
    tiffResult,
    xmpXml,
    iptcRecords,
    iccProfile,
    aiGeneration,
    segments,
    warnings,
  };
}

function parsePngContainer(bytes: Uint8Array) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const segments: ContainerSegment[] = [];
  const warnings: string[] = [];

  let width = 0;
  let height = 0;
  let bitDepth: number | null = null;
  let colorComponents = '';
  let tiffResult: TiffParseOutput | null = null;
  let xmpXml = '';
  let iccProfile: IccProfileInfo | null = null;
  const aiGeneration: AiGenerationInfo[] = [];

  segments.push({
    index: 0,
    kind: 'SIG',
    label: 'PNG Signature',
    offset: 0,
    length: 8,
    detail: '89 50 4E 47 0D 0A 1A 0A',
  });

  let offset = 8;
  let segIdx = 1;
  while (offset + 12 <= bytes.length) {
    const chunkLen = view.getUint32(offset, false);
    const type = readFourCC(bytes, offset + 4);
    const dataStart = offset + 8;
    const dataEnd = Math.min(bytes.length, dataStart + chunkLen);
    const payload = bytes.subarray(dataStart, dataEnd);
    let detail = `${chunkLen} bytes`;
    let hasMetadata = false;

    if (type === 'IHDR' && payload.length >= 13) {
      width = view.getUint32(dataStart, false);
      height = view.getUint32(dataStart + 4, false);
      bitDepth = payload[8];
      const colorType = payload[9];
      const colorNames: Record<number, string> = {
        0: 'Grayscale',
        2: 'RGB',
        3: 'Indexed Palette',
        4: 'Grayscale + Alpha',
        6: 'RGBA',
      };
      colorComponents = `${colorNames[colorType] ?? `Type ${colorType}`} (${bitDepth}-bit)`;
      detail = `${width}×${height}, ${colorComponents}`;
    } else if (type === 'eXIf') {
      hasMetadata = true;
      const exifPayload = startsWithAscii(payload, 0, 'Exif\0\0') ? payload.subarray(6) : payload;
      const parsed = parseTiffBlock(exifPayload, dataStart + (exifPayload !== payload ? 6 : 0));
      if (parsed) {
        tiffResult = parsed;
        warnings.push(...parsed.warnings);
      }
      detail = `EXIF TIFF block (${chunkLen} B)`;
    } else if (type === 'iCCP') {
      hasMetadata = true;
      const zeroIdx = payload.indexOf(0);
      if (zeroIdx >= 0 && zeroIdx + 2 <= payload.length) {
        const profileName = latin1Decoder.decode(payload.subarray(0, zeroIdx));
        const compressed = payload.subarray(zeroIdx + 2);
        try {
          const decompressed = unzlibSync(compressed);
          iccProfile = parseIccProfile(decompressed);
          detail = `ICC "${profileName}" (${decompressed.length} B uncompressed)`;
        } catch {
          detail = `ICC "${profileName}" (zlib decompress error)`;
        }
      }
    } else if (type === 'tEXt') {
      hasMetadata = true;
      const zeroIdx = payload.indexOf(0);
      if (zeroIdx > 0) {
        const keyword = latin1Decoder.decode(payload.subarray(0, zeroIdx));
        const text = latin1Decoder.decode(payload.subarray(zeroIdx + 1));
        detail = `${keyword}: ${text.slice(0, 60)}${text.length > 60 ? '…' : ''}`;
        if (keyword === 'XML:com.adobe.xmp' && !xmpXml) xmpXml = text;
        const ai = detectAiTextChunk(keyword, text);
        if (ai) aiGeneration.push(ai);
      }
    } else if (type === 'zTXt') {
      hasMetadata = true;
      const zeroIdx = payload.indexOf(0);
      if (zeroIdx > 0 && zeroIdx + 2 <= payload.length) {
        const keyword = latin1Decoder.decode(payload.subarray(0, zeroIdx));
        try {
          const text = utf8Decoder.decode(unzlibSync(payload.subarray(zeroIdx + 2)));
          detail = `${keyword} (zlib): ${text.slice(0, 60)}`;
          if (keyword === 'XML:com.adobe.xmp' && !xmpXml) xmpXml = text;
          const ai = detectAiTextChunk(keyword, text);
          if (ai) aiGeneration.push(ai);
        } catch {
          detail = `${keyword} (zlib decompress failed)`;
        }
      }
    } else if (type === 'iTXt') {
      hasMetadata = true;
      const kEnd = payload.indexOf(0);
      if (kEnd > 0 && kEnd + 3 <= payload.length) {
        const keyword = utf8Decoder.decode(payload.subarray(0, kEnd));
        const compFlag = payload[kEnd + 1];
        let p = kEnd + 3;
        const langEnd = payload.indexOf(0, p);
        p = langEnd >= 0 ? langEnd + 1 : p;
        const transEnd = payload.indexOf(0, p);
        p = transEnd >= 0 ? transEnd + 1 : p;
        const rawText = payload.subarray(p);
        try {
          const decoded = compFlag === 1 ? utf8Decoder.decode(unzlibSync(rawText)) : utf8Decoder.decode(rawText);
          detail = `${keyword}: ${decoded.slice(0, 60)}${decoded.length > 60 ? '…' : ''}`;
          if (keyword === 'XML:com.adobe.xmp' && !xmpXml) xmpXml = decoded;
          const ai = detectAiTextChunk(keyword, decoded);
          if (ai) aiGeneration.push(ai);
        } catch {
          detail = `${keyword} (compressed decode failed)`;
        }
      }
    } else if (type === 'pHYs' && payload.length >= 9) {
      const xPpu = view.getUint32(dataStart, false);
      const yPpu = view.getUint32(dataStart + 4, false);
      const unit = payload[8] === 1 ? 'px/m' : 'ratio';
      detail =
        payload[8] === 1
          ? `${Math.round(xPpu * 0.0254)}×${Math.round(yPpu * 0.0254)} DPI (${xPpu}×${yPpu} ${unit})`
          : `${xPpu}×${yPpu} (${unit})`;
    } else if (type === 'tIME' && payload.length >= 7) {
      hasMetadata = true;
      const yr = view.getUint16(dataStart, false);
      detail = `${yr}-${String(payload[2]).padStart(2, '0')}-${String(payload[3]).padStart(2, '0')} ${String(payload[4]).padStart(2, '0')}:${String(payload[5]).padStart(2, '0')}:${String(payload[6]).padStart(2, '0')} UTC`;
    }

    segments.push({
      index: segIdx++,
      kind: type,
      label: `PNG ${type}`,
      offset,
      length: chunkLen + 12,
      detail,
      hasMetadata,
    });

    offset += 12 + chunkLen;
    if (type === 'IEND') break;
  }

  return {
    width,
    height,
    bitDepth,
    colorComponents,
    tiffResult,
    xmpXml,
    iptcRecords: [] as IptcRecord[],
    iccProfile,
    aiGeneration,
    segments,
    warnings,
  };
}

function parseWebpContainer(bytes: Uint8Array) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const segments: ContainerSegment[] = [];
  const warnings: string[] = [];

  let width = 0;
  let height = 0;
  let bitDepth: number | null = 8;
  let colorComponents = 'WebP';
  let tiffResult: TiffParseOutput | null = null;
  let xmpXml = '';
  let iccProfile: IccProfileInfo | null = null;

  segments.push({
    index: 0,
    kind: 'RIFF',
    label: 'RIFF WEBP Header',
    offset: 0,
    length: 12,
    detail: `Total declared size ${view.getUint32(4, true) + 8} B`,
  });

  let offset = 12;
  let segIdx = 1;
  while (offset + 8 <= bytes.length) {
    const fourcc = readFourCC(bytes, offset);
    const chunkSize = view.getUint32(offset + 4, true);
    const dataStart = offset + 8;
    const dataEnd = Math.min(bytes.length, dataStart + chunkSize);
    const payload = bytes.subarray(dataStart, dataEnd);
    let detail = `${chunkSize} bytes`;
    let hasMetadata = false;

    if (fourcc === 'VP8X' && payload.length >= 10) {
      const flags = payload[0];
      width = 1 + (payload[4] | (payload[5] << 8) | (payload[6] << 16));
      height = 1 + (payload[7] | (payload[8] << 8) | (payload[9] << 16));
      const features: string[] = [];
      if (flags & 0x20) features.push('ICC');
      if (flags & 0x10) features.push('Alpha');
      if (flags & 0x08) features.push('EXIF');
      if (flags & 0x04) features.push('XMP');
      if (flags & 0x02) features.push('Animation');
      colorComponents = `VP8X (${features.join(', ') || 'Basic'})`;
      detail = `${width}×${height} · Flags [${features.join(', ') || 'none'}]`;
    } else if (fourcc === 'VP8 ' && payload.length >= 10 && width === 0) {
      if (payload[3] === 0x9d && payload[4] === 0x01 && payload[5] === 0x2a) {
        width = (payload[6] | (payload[7] << 8)) & 0x3fff;
        height = (payload[8] | (payload[9] << 8)) & 0x3fff;
        colorComponents = 'Lossy VP8 (YUV 4:2:0)';
        detail = `${width}×${height} lossy keyframe`;
      }
    } else if (fourcc === 'VP8L' && payload.length >= 5 && width === 0 && payload[0] === 0x2f) {
      const bits = view.getUint32(dataStart + 1, true);
      width = (bits & 0x3fff) + 1;
      height = ((bits >> 14) & 0x3fff) + 1;
      const hasAlpha = ((bits >> 28) & 1) === 1;
      colorComponents = hasAlpha ? 'Lossless VP8L (RGBA)' : 'Lossless VP8L (RGB)';
      detail = `${width}×${height} lossless`;
    } else if (fourcc === 'EXIF') {
      hasMetadata = true;
      const exifSlice = startsWithAscii(payload, 0, 'Exif\0\0') ? payload.subarray(6) : payload;
      const parsed = parseTiffBlock(exifSlice, dataStart + (exifSlice !== payload ? 6 : 0));
      if (parsed) {
        tiffResult = parsed;
        warnings.push(...parsed.warnings);
      }
      detail = `EXIF block (${chunkSize} B)`;
    } else if (fourcc === 'XMP ') {
      hasMetadata = true;
      xmpXml = utf8Decoder.decode(payload).replace(/\0+$/, '').trim();
      detail = `XMP RDF/XML (${chunkSize} B)`;
    } else if (fourcc === 'ICCP') {
      hasMetadata = true;
      iccProfile = parseIccProfile(payload);
      detail = `ICC Color Profile (${chunkSize} B)`;
    }

    segments.push({
      index: segIdx++,
      kind: fourcc.trim(),
      label: `RIFF '${fourcc}'`,
      offset,
      length: 8 + chunkSize + (chunkSize % 2),
      detail,
      hasMetadata,
    });

    offset += 8 + chunkSize + (chunkSize % 2);
  }

  return {
    width,
    height,
    bitDepth,
    colorComponents,
    tiffResult,
    xmpXml,
    iptcRecords: [] as IptcRecord[],
    iccProfile,
    aiGeneration: [] as AiGenerationInfo[],
    segments,
    warnings,
  };
}

function readUint64Be(view: DataView, offset: number): number {
  const hi = view.getUint32(offset, false);
  const lo = view.getUint32(offset + 4, false);
  return hi * 0x100000000 + lo;
}

function parseIsoBmffContainer(bytes: Uint8Array) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const segments: ContainerSegment[] = [];
  const warnings: string[] = [];

  let width = 0;
  let height = 0;
  let bitDepth: number | null = 8;
  let colorComponents = 'HEVC / AV1';
  let tiffResult: TiffParseOutput | null = null;
  let xmpXml = '';
  let iccProfile: IccProfileInfo | null = null;

  const itemTypes = new Map<number, { type: string; contentType: string; name: string }>();
  const itemLocations = new Map<number, { offset: number; length: number }>();

  const readBoxes = (start: number, end: number, depth = 0) => {
    let pos = start;
    while (pos + 8 <= end) {
      let size = view.getUint32(pos, false);
      const type = readFourCC(bytes, pos + 4);
      let headerSize = 8;
      if (size === 1) {
        if (pos + 16 > end) break;
        size = readUint64Be(view, pos + 8);
        headerSize = 16;
      } else if (size === 0) {
        size = end - pos;
      }
      if (size < headerSize || pos + size > end) break;

      const bodyStart = pos + headerSize;
      const bodyEnd = pos + size;

      if (depth === 0) {
        segments.push({
          index: segments.length,
          kind: type,
          label: `ISO Box '${type}'`,
          offset: pos,
          length: size,
          detail:
            type === 'ftyp' && bodyStart + 4 <= bodyEnd
              ? `Major brand: ${readFourCC(bytes, bodyStart)}`
              : `${size} bytes`,
          hasMetadata: type === 'meta',
        });
      }

      if (type === 'meta') {
        readBoxes(bodyStart + 4, bodyEnd, depth + 1);
      } else if (type === 'iprp' || type === 'ipco') {
        readBoxes(bodyStart, bodyEnd, depth + 1);
      } else if (type === 'ispe' && bodyStart + 12 <= bodyEnd) {
        const w = view.getUint32(bodyStart + 4, false);
        const h = view.getUint32(bodyStart + 8, false);
        if (w * h > width * height) {
          width = w;
          height = h;
        }
      } else if (type === 'colr' && bodyStart + 4 <= bodyEnd) {
        const colorType = readFourCC(bytes, bodyStart);
        if ((colorType === 'prof' || colorType === 'rICC') && !iccProfile) {
          iccProfile = parseIccProfile(bytes.subarray(bodyStart + 4, bodyEnd));
        }
      } else if (type === 'iinf' && bodyStart + 6 <= bodyEnd) {
        const version = bytes[bodyStart];
        const count =
          version === 0 ? view.getUint16(bodyStart + 4, false) : view.getUint32(bodyStart + 4, false);
        let p = bodyStart + (version === 0 ? 6 : 8);
        for (let k = 0; k < count && p + 8 <= bodyEnd; k++) {
          const infeSize = view.getUint32(p, false);
          const infeType = readFourCC(bytes, p + 4);
          if (infeSize < 12 || p + infeSize > bodyEnd) break;
          if (infeType === 'infe') {
            const iv = bytes[p + 8];
            const itemId =
              iv >= 3 ? view.getUint32(p + 12, false) : view.getUint16(p + 12, false);
            const itemTypeOffset = iv >= 3 ? p + 18 : p + 16;
            const itemType =
              iv >= 2 && itemTypeOffset + 4 <= p + infeSize
                ? readFourCC(bytes, itemTypeOffset)
                : '';
            const rest = readAscii(bytes, itemTypeOffset + 4, p + infeSize - (itemTypeOffset + 4));
            itemTypes.set(itemId, { type: itemType, contentType: rest, name: rest });
          }
          p += infeSize;
        }
      } else if (type === 'iloc' && bodyStart + 8 <= bodyEnd) {
        const version = bytes[bodyStart];
        const sizeByte1 = bytes[bodyStart + 4];
        const sizeByte2 = bytes[bodyStart + 5];
        const offsetSize = (sizeByte1 >> 4) & 0x0f;
        const lengthSize = sizeByte1 & 0x0f;
        const baseOffsetSize = (sizeByte2 >> 4) & 0x0f;
        const indexSize = version === 1 || version === 2 ? sizeByte2 & 0x0f : 0;

        let p = bodyStart + 6;
        const itemCount =
          version < 2 ? view.getUint16(p, false) : view.getUint32(p, false);
        p += version < 2 ? 2 : 4;

        const readSized = (sz: number): number => {
          if (sz === 0) return 0;
          if (p + sz > bodyEnd) return 0;
          let v = 0;
          for (let b = 0; b < sz; b++) v = v * 256 + bytes[p + b];
          p += sz;
          return v;
        };

        for (let i = 0; i < itemCount && p + 6 <= bodyEnd; i++) {
          const itemId = version < 2 ? view.getUint16(p, false) : view.getUint32(p, false);
          p += version < 2 ? 2 : 4;
          if (version === 1 || version === 2) p += 2; // construction_method
          p += 2; // data_reference_index
          const baseOffset = readSized(baseOffsetSize);
          if (p + 2 > bodyEnd) break;
          const extentCount = view.getUint16(p, false);
          p += 2;
          for (let e = 0; e < extentCount; e++) {
            if (indexSize > 0) readSized(indexSize);
            const extOffset = readSized(offsetSize);
            const extLen = readSized(lengthSize);
            if (e === 0 && extLen > 0) {
              itemLocations.set(itemId, { offset: baseOffset + extOffset, length: extLen });
            }
          }
        }
      }

      pos += size;
    }
  };

  readBoxes(0, bytes.length, 0);

  for (const [id, info] of itemTypes.entries()) {
    const loc = itemLocations.get(id);
    if (!loc || loc.offset + loc.length > bytes.length) continue;
    const itemBytes = bytes.subarray(loc.offset, loc.offset + loc.length);

    if (info.type === 'Exif' && !tiffResult && itemBytes.length > 8) {
      const tiffHeaderShift = view.getUint32(loc.offset, false);
      const startPos = 4 + tiffHeaderShift;
      const exifSlice =
        startPos < itemBytes.length
          ? itemBytes.subarray(startPos)
          : startsWithAscii(itemBytes, 4, 'Exif\0\0')
            ? itemBytes.subarray(10)
            : itemBytes;
      const parsed = parseTiffBlock(exifSlice, loc.offset + startPos);
      if (parsed) {
        tiffResult = parsed;
        warnings.push(...parsed.warnings);
      }
    } else if (info.type === 'mime' && !xmpXml) {
      const txt = utf8Decoder.decode(itemBytes).trim();
      if (txt.includes('xmpmeta') || txt.includes('rdf:RDF')) {
        xmpXml = txt;
      }
    }
  }

  return {
    width,
    height,
    bitDepth,
    colorComponents,
    tiffResult,
    xmpXml,
    iptcRecords: [] as IptcRecord[],
    iccProfile,
    aiGeneration: [] as AiGenerationInfo[],
    segments,
    warnings,
  };
}

export function parseImageMetadata(bytes: Uint8Array, fileName = 'image'): ParsedImageMetadata {
  const { format, formatLabel, mimeType } = detectImageContainer(bytes);

  let width = 0;
  let height = 0;
  let bitDepth: number | null = null;
  let colorComponents = '';
  let tiffResult: TiffParseOutput | null = null;
  let xmpXml = '';
  let iptcRecords: IptcRecord[] = [];
  let iccProfile: IccProfileInfo | null = null;
  let aiGeneration: AiGenerationInfo[] = [];
  let segments: ContainerSegment[] = [];
  let warnings: string[] = [];

  if (format === 'jpeg') {
    ({
      width,
      height,
      bitDepth,
      colorComponents,
      tiffResult,
      xmpXml,
      iptcRecords,
      iccProfile,
      aiGeneration,
      segments,
      warnings,
    } = parseJpegContainer(bytes));
  } else if (format === 'png') {
    ({
      width,
      height,
      bitDepth,
      colorComponents,
      tiffResult,
      xmpXml,
      iptcRecords,
      iccProfile,
      aiGeneration,
      segments,
      warnings,
    } = parsePngContainer(bytes));
  } else if (format === 'webp') {
    ({
      width,
      height,
      bitDepth,
      colorComponents,
      tiffResult,
      xmpXml,
      iptcRecords,
      iccProfile,
      aiGeneration,
      segments,
      warnings,
    } = parseWebpContainer(bytes));
  } else if (format === 'tiff') {
    tiffResult = parseTiffBlock(bytes, 0);
    if (tiffResult) {
      warnings.push(...tiffResult.warnings);
      xmpXml = tiffResult.embeddedXmpXml;
      if (tiffResult.embeddedIptcBytes) {
        iptcRecords = parseIptcIimBlock(tiffResult.embeddedIptcBytes);
      }
      if (tiffResult.embeddedIccBytes) {
        iccProfile = parseIccProfile(tiffResult.embeddedIccBytes);
      }
    }
    segments.push({
      index: 0,
      kind: 'TIFF',
      label: 'Direct TIFF / DNG Container',
      offset: 0,
      length: bytes.length,
      detail: `${tiffResult?.tags.length ?? 0} IFD entries`,
      hasMetadata: true,
    });
  } else if (format === 'heic' || format === 'avif') {
    ({
      width,
      height,
      bitDepth,
      colorComponents,
      tiffResult,
      xmpXml,
      iptcRecords,
      iccProfile,
      aiGeneration,
      segments,
      warnings,
    } = parseIsoBmffContainer(bytes));
  } else if (format === 'gif' && bytes.length >= 10) {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    width = view.getUint16(6, true);
    height = view.getUint16(8, true);
    colorComponents = 'Indexed Palette';
    segments.push({
      index: 0,
      kind: 'GIF',
      label: readAscii(bytes, 0, 6),
      offset: 0,
      length: bytes.length,
      detail: `${width}×${height}`,
    });
  } else if (format === 'bmp' && bytes.length >= 26) {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    width = Math.abs(view.getInt32(18, true));
    height = Math.abs(view.getInt32(22, true));
    bitDepth = view.getUint16(28, true);
    segments.push({
      index: 0,
      kind: 'BMP',
      label: 'Windows Bitmap Header',
      offset: 0,
      length: bytes.length,
      detail: `${width}×${height}, ${bitDepth}-bit`,
    });
  }

  const tags = tiffResult?.tags ?? [];
  if (width === 0) {
    const wTag = tags.find((t) => t.tagId === 0xa002 || t.tagId === 0x0100);
    if (wTag && typeof wTag.numericValue === 'number') width = wTag.numericValue;
  }
  if (height === 0) {
    const hTag = tags.find((t) => t.tagId === 0xa003 || t.tagId === 0x0101);
    if (hTag && typeof hTag.numericValue === 'number') height = hTag.numericValue;
  }

  const xmpProperties = parseXmpXml(xmpXml);
  const gps = buildGpsTelemetry(tags);
  const summary = buildSummary(tags, xmpProperties, iptcRecords);
  const hasThumbnail = Boolean(tiffResult?.thumbnailBytes);
  const hasXmp = xmpProperties.length > 0 || xmpXml.length > 0;

  const { findings: privacyFindings, score: privacyScore } = evaluatePrivacyFindings(
    summary,
    gps,
    hasThumbnail,
    hasXmp,
  );

  return {
    fileName,
    fileSize: bytes.length,
    mimeType,
    format,
    formatLabel,
    width,
    height,
    bitDepth,
    colorComponents,
    endianness: tiffResult?.endianness ?? null,
    hasExif: tags.length > 0,
    hasXmp,
    hasIptc: iptcRecords.length > 0,
    hasIcc: iccProfile !== null,
    hasThumbnail,
    thumbnailBytes: tiffResult?.thumbnailBytes ?? null,
    thumbnailMime: tiffResult?.thumbnailBytes ? 'image/jpeg' : '',
    summary,
    gps,
    tags,
    xmpProperties,
    xmpRawXml: xmpXml,
    iptcRecords,
    iccProfile,
    aiGeneration,
    segments,
    privacyFindings,
    privacyScore,
    losslessStripSupported: format === 'jpeg' || format === 'png' || format === 'webp',
    parseWarnings: warnings,
  };
}

export function stripImageMetadataLossless(
  bytes: Uint8Array,
  options: StripMetadataOptions = {},
): StripMetadataResult {
  const keepIcc = options.keepIccProfile ?? true;
  const { format, mimeType } = detectImageContainer(bytes);
  const removedSegments: string[] = [];
  const keptSegments: string[] = [];

  if (format === 'jpeg') {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const out: Uint8Array[] = [bytes.subarray(0, 2)];
    let offset = 2;
    while (offset + 1 < bytes.length) {
      if (bytes[offset] !== 0xff) {
        offset++;
        continue;
      }
      const markerStart = offset;
      while (offset < bytes.length && bytes[offset] === 0xff) offset++;
      if (offset >= bytes.length) break;
      const marker = bytes[offset++];

      if (marker === 0xda) {
        out.push(bytes.subarray(markerStart));
        keptSegments.push('SOS + Image Scan');
        break;
      }
      if (marker === 0xd9) {
        out.push(bytes.subarray(markerStart, markerStart + 2));
        break;
      }
      if (offset + 2 > bytes.length) break;
      const segLen = view.getUint16(offset, false);
      const segEnd = Math.min(bytes.length, offset + segLen);
      const payload = bytes.subarray(offset + 2, segEnd);

      const isApp1Meta =
        marker === 0xe1 &&
        (startsWithAscii(payload, 0, 'Exif\0\0') ||
          startsWithAscii(payload, 0, 'http://ns.adobe.com/xap/1.0/\0') ||
          startsWithAscii(payload, 0, 'http://ns.adobe.com/xmp/extension/\0'));
      const isApp13Iptc = marker === 0xed && startsWithAscii(payload, 0, 'Photoshop 3.0\0');
      const isIcc = marker === 0xe2 && startsWithAscii(payload, 0, 'ICC_PROFILE\0');
      const isCom = marker === 0xfe;

      if (isApp1Meta || isApp13Iptc || isCom || (isIcc && !keepIcc)) {
        removedSegments.push(JPEG_MARKER_NAMES[marker] ?? `0xFF${marker.toString(16).toUpperCase()}`);
      } else {
        out.push(bytes.subarray(markerStart, segEnd));
        keptSegments.push(JPEG_MARKER_NAMES[marker] ?? `0xFF${marker.toString(16).toUpperCase()}`);
      }
      offset = segEnd;
    }

    const total = out.reduce((acc, part) => acc + part.length, 0);
    const merged = new Uint8Array(total);
    let pos = 0;
    for (const part of out) {
      merged.set(part, pos);
      pos += part.length;
    }
    return {
      bytes: merged,
      mimeType,
      originalSize: bytes.length,
      strippedSize: merged.length,
      removedSegments,
      keptSegments,
    };
  }

  if (format === 'png') {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const out: Uint8Array[] = [bytes.subarray(0, 8)];
    let offset = 8;
    const stripTypes = new Set(['eXIf', 'tEXt', 'zTXt', 'iTXt', 'tIME']);
    if (!keepIcc) stripTypes.add('iCCP');

    while (offset + 12 <= bytes.length) {
      const len = view.getUint32(offset, false);
      const type = readFourCC(bytes, offset + 4);
      const end = Math.min(bytes.length, offset + 12 + len);
      if (stripTypes.has(type)) {
        removedSegments.push(type);
      } else {
        out.push(bytes.subarray(offset, end));
        keptSegments.push(type);
      }
      offset = end;
      if (type === 'IEND') break;
    }

    const total = out.reduce((acc, p) => acc + p.length, 0);
    const merged = new Uint8Array(total);
    let pos = 0;
    for (const part of out) {
      merged.set(part, pos);
      pos += part.length;
    }
    return {
      bytes: merged,
      mimeType,
      originalSize: bytes.length,
      strippedSize: merged.length,
      removedSegments,
      keptSegments,
    };
  }

  if (format === 'webp') {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const chunks: Uint8Array[] = [];
    let offset = 12;
    const stripTypes = new Set(['EXIF', 'XMP ']);
    if (!keepIcc) stripTypes.add('ICCP');

    while (offset + 8 <= bytes.length) {
      const fourcc = readFourCC(bytes, offset);
      const chunkSize = view.getUint32(offset + 4, true);
      const paddedEnd = Math.min(bytes.length, offset + 8 + chunkSize + (chunkSize % 2));
      if (stripTypes.has(fourcc)) {
        removedSegments.push(fourcc.trim());
      } else {
        const chunkCopy = bytes.slice(offset, paddedEnd);
        if (fourcc === 'VP8X' && chunkCopy.length >= 9) {
          let flags = chunkCopy[8];
          flags &= ~0x0c; // clear EXIF (0x08) & XMP (0x04)
          if (!keepIcc) flags &= ~0x20;
          chunkCopy[8] = flags;
        }
        chunks.push(chunkCopy);
        keptSegments.push(fourcc.trim());
      }
      offset = paddedEnd;
    }

    const bodyLen = chunks.reduce((acc, c) => acc + c.length, 0);
    const merged = new Uint8Array(12 + bodyLen);
    merged.set(bytes.subarray(0, 12), 0);
    const outView = new DataView(merged.buffer);
    outView.setUint32(4, 4 + bodyLen, true);
    let pos = 12;
    for (const c of chunks) {
      merged.set(c, pos);
      pos += c.length;
    }
    return {
      bytes: merged,
      mimeType,
      originalSize: bytes.length,
      strippedSize: merged.length,
      removedSegments,
      keptSegments,
    };
  }

  return {
    bytes,
    mimeType,
    originalSize: bytes.length,
    strippedSize: bytes.length,
    removedSegments: [],
    keptSegments: [],
  };
}

// ==================== 构造测试用真实多段 JPEG 示例 ====================

class BinaryWriter {
  private buf: number[] = [];
  constructor(public littleEndian = false) {}

  get length() {
    return this.buf.length;
  }

  u8(v: number) {
    this.buf.push(v & 0xff);
  }

  u16(v: number) {
    if (this.littleEndian) {
      this.buf.push(v & 0xff, (v >> 8) & 0xff);
    } else {
      this.buf.push((v >> 8) & 0xff, v & 0xff);
    }
  }

  u32(v: number) {
    if (this.littleEndian) {
      this.buf.push(v & 0xff, (v >> 8) & 0xff, (v >> 16) & 0xff, (v >> 24) & 0xff);
    } else {
      this.buf.push((v >>> 24) & 0xff, (v >>> 16) & 0xff, (v >>> 8) & 0xff, v & 0xff);
    }
  }

  ascii(text: string) {
    for (let i = 0; i < text.length; i++) this.u8(text.charCodeAt(i));
  }

  bytes(arr: Uint8Array | number[]) {
    for (let i = 0; i < arr.length; i++) this.u8(arr[i]);
  }

  patchU32(offset: number, v: number) {
    if (this.littleEndian) {
      this.buf[offset] = v & 0xff;
      this.buf[offset + 1] = (v >> 8) & 0xff;
      this.buf[offset + 2] = (v >> 16) & 0xff;
      this.buf[offset + 3] = (v >> 24) & 0xff;
    } else {
      this.buf[offset] = (v >>> 24) & 0xff;
      this.buf[offset + 1] = (v >>> 16) & 0xff;
      this.buf[offset + 2] = (v >>> 8) & 0xff;
      this.buf[offset + 3] = v & 0xff;
    }
  }

  toUint8Array(): Uint8Array {
    return new Uint8Array(this.buf);
  }
}

// 极简有效 8x8 蓝天渐变灰度/彩色 JPEG 核心片段（用于嵌入示例与 IFD1 缩略图）
function createMinimalJpegImageBody(): Uint8Array {
  // 1x1 valid baseline JPEG (SOI..EOI)
  return new Uint8Array([
    0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x01, 0x00, 0x48,
    0x00, 0x48, 0x00, 0x00, 0xff, 0xdb, 0x00, 0x43, 0x00, 0x03, 0x02, 0x02, 0x03, 0x02, 0x02, 0x03,
    0x03, 0x03, 0x03, 0x04, 0x03, 0x03, 0x04, 0x05, 0x08, 0x05, 0x05, 0x04, 0x04, 0x05, 0x0a, 0x07,
    0x07, 0x06, 0x08, 0x0c, 0x0a, 0x0c, 0x0c, 0x0b, 0x0a, 0x0b, 0x0b, 0x0d, 0x0e, 0x12, 0x10, 0x0d,
    0x0e, 0x11, 0x0e, 0x0b, 0x0b, 0x10, 0x16, 0x10, 0x11, 0x13, 0x14, 0x15, 0x15, 0x15, 0x0c, 0x0f,
    0x17, 0x18, 0x16, 0x14, 0x18, 0x12, 0x14, 0x15, 0x14, 0xff, 0xc0, 0x00, 0x0b, 0x08, 0x00, 0x01,
    0x00, 0x01, 0x01, 0x01, 0x11, 0x00, 0xff, 0xc4, 0x00, 0x14, 0x00, 0x01, 0x00, 0x00, 0x00, 0x00,
    0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x03, 0xff, 0xc4, 0x00, 0x14,
    0x10, 0x01, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
    0x00, 0x00, 0xff, 0xda, 0x00, 0x08, 0x01, 0x01, 0x00, 0x00, 0x3f, 0x00, 0x37, 0xff, 0xd9,
  ]);
}

function buildSampleTiffPayload(thumbBytes: Uint8Array): Uint8Array {
  const w = new BinaryWriter(true);
  w.ascii('II');
  w.u16(42);
  w.u32(8); // IFD0 offset

  type TagSpec = { tag: number; type: number; count: number; data: Uint8Array; patchTarget?: { kind: 'exif' | 'gps' | 'thumb' } };

  const ascii = (s: string) => {
    const enc = new TextEncoder().encode(s + '\0');
    return enc;
  };
  const u16 = (...vals: number[]) => {
    const bw = new BinaryWriter(true);
    vals.forEach((v) => bw.u16(v));
    return bw.toUint8Array();
  };
  const u32 = (...vals: number[]) => {
    const bw = new BinaryWriter(true);
    vals.forEach((v) => bw.u32(v));
    return bw.toUint8Array();
  };
  const rat = (...pairs: [number, number][]) => {
    const bw = new BinaryWriter(true);
    pairs.forEach(([n, d]) => {
      bw.u32(n);
      bw.u32(d);
    });
    return bw.toUint8Array();
  };
  const srat = (n: number, d: number) => {
    const buf = new ArrayBuffer(8);
    const dv = new DataView(buf);
    dv.setInt32(0, n, true);
    dv.setInt32(4, d, true);
    return new Uint8Array(buf);
  };

  const writeIfdBlock = (entries: TagSpec[], hasNext = false) => {
    const start = w.length;
    w.u16(entries.length);
    const patchRefs: { offsetPos: number; data: Uint8Array; kind?: 'exif' | 'gps' | 'thumb' }[] = [];
    for (const e of entries) {
      w.u16(e.tag);
      w.u16(e.type);
      w.u32(e.count);
      if (e.data.length <= 4 && !e.patchTarget) {
        w.bytes(e.data);
        for (let p = e.data.length; p < 4; p++) w.u8(0);
      } else {
        const pos = w.length;
        w.u32(0);
        patchRefs.push({ offsetPos: pos, data: e.data, kind: e.patchTarget?.kind });
      }
    }
    const nextIfdPos = w.length;
    if (hasNext) w.u32(0);
    else w.u32(0);

    const outOffsets: Record<string, number> = {};
    for (const ref of patchRefs) {
      if (ref.kind) {
        outOffsets[ref.kind] = ref.offsetPos;
      } else {
        const dataPos = w.length;
        w.bytes(ref.data);
        if (w.length % 2 === 1) w.u8(0);
        w.patchU32(ref.offsetPos, dataPos);
      }
    }
    return { start, nextIfdPos, outOffsets };
  };

  const ifd0 = writeIfdBlock(
    [
      { tag: 0x010f, type: 2, count: 9, data: ascii('FUJIFILM') },
      { tag: 0x0110, type: 2, count: 6, data: ascii('X-T5') },
      { tag: 0x0112, type: 3, count: 1, data: u16(1) },
      { tag: 0x011a, type: 5, count: 1, data: rat([300, 1]) },
      { tag: 0x011b, type: 5, count: 1, data: rat([300, 1]) },
      { tag: 0x0128, type: 3, count: 1, data: u16(2) },
      { tag: 0x0131, type: 2, count: 25, data: ascii('Capture One 16.4 (macOS)') },
      { tag: 0x0132, type: 2, count: 20, data: ascii('2026:11:18 17:42:08') },
      { tag: 0x013b, type: 2, count: 15, data: ascii('LongYin Studio') },
      { tag: 0x8298, type: 2, count: 26, data: ascii('© 2026 LongYin Studio Lab') },
      { tag: 0x8769, type: 4, count: 1, data: u32(0), patchTarget: { kind: 'exif' as const } },
      { tag: 0x8825, type: 4, count: 1, data: u32(0), patchTarget: { kind: 'gps' as const } },
    ].map((e) => ({ ...e, count: e.type === 2 ? e.data.length : e.count })),
    true,
  );

  const exifBlock = writeIfdBlock(
    [
      { tag: 0x829a, type: 5, count: 1, data: rat([1, 250]) },
      { tag: 0x829d, type: 5, count: 1, data: rat([18, 10]) },
      { tag: 0x8822, type: 3, count: 1, data: u16(3) },
      { tag: 0x8827, type: 3, count: 1, data: u16(160) },
      { tag: 0x9000, type: 7, count: 4, data: new TextEncoder().encode('0232') },
      { tag: 0x9003, type: 2, count: 20, data: ascii('2026:11:18 17:20:41') },
      { tag: 0x9004, type: 2, count: 20, data: ascii('2026:11:18 17:20:41') },
      { tag: 0x9011, type: 2, count: 7, data: ascii('+08:00') },
      { tag: 0x9204, type: 10, count: 1, data: srat(-1, 3) },
      { tag: 0x9207, type: 3, count: 1, data: u16(5) },
      { tag: 0x9209, type: 3, count: 1, data: u16(16) },
      { tag: 0x920a, type: 5, count: 1, data: rat([35, 1]) },
      { tag: 0xa001, type: 3, count: 1, data: u16(1) },
      { tag: 0xa002, type: 4, count: 1, data: u32(4000) },
      { tag: 0xa003, type: 4, count: 1, data: u32(3000) },
      { tag: 0xa403, type: 3, count: 1, data: u16(0) },
      { tag: 0xa405, type: 3, count: 1, data: u16(53) },
      { tag: 0xa431, type: 2, count: 1, data: ascii('XT5-30918472') },
      { tag: 0xa433, type: 2, count: 1, data: ascii('FUJIFILM') },
      { tag: 0xa434, type: 2, count: 1, data: ascii('XF35mmF1.4 R') },
      { tag: 0xa435, type: 2, count: 1, data: ascii('XF35-994021') },
    ].map((e) => ({ ...e, count: e.type === 2 ? e.data.length : e.count })),
  );
  w.patchU32(ifd0.outOffsets.exif, exifBlock.start);

  const gpsBlock = writeIfdBlock(
    [
      { tag: 0x0000, type: 1, count: 4, data: new Uint8Array([2, 3, 0, 0]) },
      { tag: 0x0001, type: 2, count: 2, data: ascii('N') },
      { tag: 0x0002, type: 5, count: 3, data: rat([39, 1], [54, 1], [2642, 100]) },
      { tag: 0x0003, type: 2, count: 2, data: ascii('E') },
      { tag: 0x0004, type: 5, count: 3, data: rat([116, 1], [23, 1], [5015, 100]) },
      { tag: 0x0005, type: 1, count: 1, data: new Uint8Array([0]) },
      { tag: 0x0006, type: 5, count: 1, data: rat([486, 10]) },
      { tag: 0x0007, type: 5, count: 3, data: rat([9, 1], [20, 1], [41, 1]) },
      { tag: 0x0011, type: 5, count: 1, data: rat([1425, 10]) },
      { tag: 0x001d, type: 2, count: 11, data: ascii('2026:11:18') },
    ],
  );
  w.patchU32(ifd0.outOffsets.gps, gpsBlock.start);

  const ifd1 = writeIfdBlock(
    [
      { tag: 0x0103, type: 3, count: 1, data: u16(6) },
      { tag: 0x0201, type: 4, count: 1, data: u32(0), patchTarget: { kind: 'thumb' } },
      { tag: 0x0202, type: 4, count: 1, data: u32(thumbBytes.length) },
    ],
  );
  w.patchU32(ifd0.nextIfdPos, ifd1.start);
  const thumbStart = w.length;
  w.bytes(thumbBytes);
  w.patchU32(ifd1.outOffsets.thumb, thumbStart);

  return w.toUint8Array();
}

function buildSampleIptcSegment(): Uint8Array {
  const irb = new BinaryWriter(false);
  irb.ascii('Photoshop 3.0\0');
  irb.ascii('8BIM');
  irb.u16(0x0404);
  irb.u16(0x0000);

  const iptc = new BinaryWriter(false);
  const addDataset = (ds: number, val: string) => {
    const enc = new TextEncoder().encode(val);
    iptc.u8(0x1c);
    iptc.u8(2);
    iptc.u8(ds);
    iptc.u16(enc.length);
    iptc.bytes(enc);
  };
  addDataset(5, 'Beijing Dusk Architecture');
  addDataset(25, 'street');
  addDataset(25, 'architecture');
  addDataset(80, 'LongYin Studio');
  addDataset(90, 'Beijing');
  addDataset(101, 'China');
  addDataset(116, 'CC BY-NC 4.0');

  const iptcBytes = iptc.toUint8Array();
  irb.u32(iptcBytes.length);
  irb.bytes(iptcBytes);
  if (iptcBytes.length % 2 === 1) irb.u8(0);
  return irb.toUint8Array();
}

export function injectSampleMetadataIntoJpeg(
  baseJpeg: Uint8Array,
  thumbJpeg?: Uint8Array,
): Uint8Array {
  const thumb = thumbJpeg && thumbJpeg.length > 2 ? thumbJpeg : createMinimalJpegImageBody();
  const tiffPayload = buildSampleTiffPayload(thumb);
  const xmpXml = `<?xpacket begin="" id="W5M0MpCehiHzreSzNTczkc9d"?>
<x:xmpmeta xmlns:x="adobe:ns:meta/">
 <rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">
  <rdf:Description rdf:about=""
    xmlns:xmp="http://ns.adobe.com/xap/1.0/"
    xmlns:dc="http://purl.org/dc/elements/1.1/"
    xmlns:crs="http://ns.adobe.com/camera-raw-settings/1.0/"
    xmp:CreatorTool="Capture One 16.4"
    xmp:Rating="5"
    crs:Temperature="5400"
    crs:Tint="+4"
    crs:Exposure2012="+0.35"
    crs:Contrast2012="+12">
   <dc:subject><rdf:Bag><rdf:li>street</rdf:li><rdf:li>fujifilm</rdf:li><rdf:li>sample</rdf:li></rdf:Bag></dc:subject>
  </rdf:Description>
 </rdf:RDF>
</x:xmpmeta>`;

  const xmpHeader = new TextEncoder().encode('http://ns.adobe.com/xap/1.0/\0' + xmpXml);
  const exifHeader = new Uint8Array(6 + tiffPayload.length);
  exifHeader.set(new TextEncoder().encode('Exif\0\0'), 0);
  exifHeader.set(tiffPayload, 6);
  const iptcPayload = buildSampleIptcSegment();

  const out = new BinaryWriter(false);
  out.bytes(baseJpeg.subarray(0, 2)); // SOI

  const writeSeg = (marker: number, payload: Uint8Array) => {
    out.u8(0xff);
    out.u8(marker);
    out.u16(payload.length + 2);
    out.bytes(payload);
  };

  writeSeg(0xe1, exifHeader);
  writeSeg(0xe1, xmpHeader);
  writeSeg(0xed, iptcPayload);
  out.bytes(baseJpeg.subarray(2));

  return out.toUint8Array();
}

export function createSampleExifJpeg(): Uint8Array {
  return injectSampleMetadataIntoJpeg(createMinimalJpegImageBody());
}

export function exportMetadataAsCsv(meta: ParsedImageMetadata): string {
  const esc = (v: string | number) => {
    const s = String(v ?? '');
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const rows = [['Group', 'Tag/Code', 'Name', 'Type', 'Offset', 'Value']];
  for (const t of meta.tags) {
    rows.push([t.ifd, t.tagHex, t.name, `${t.typeName}[${t.count}]`, toHex(t.valueOffset, 6), t.displayValue]);
  }
  for (const x of meta.xmpProperties) {
    rows.push(['XMP', x.qualifiedName, x.name, 'RDF', '-', x.value]);
  }
  for (const r of meta.iptcRecords) {
    rows.push(['IPTC', r.code, r.name, 'IIM', '-', r.value]);
  }
  return rows.map((r) => r.map(esc).join(',')).join('\n');
}
