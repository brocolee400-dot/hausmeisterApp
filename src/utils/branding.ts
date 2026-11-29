import { CompanyBranding } from '../types/facility';

const BRANDING_STORAGE_KEY = 'hmpro_company_branding_v1';

export const DEFAULT_ACCENT_COLOR = '#F97316';

export const DEFAULT_BRANDING: CompanyBranding = {
  companyName: 'HAUSMEISTER PRO',
  logoUrl: '',
  logoPdfDataUrl: '',
  accentColor: DEFAULT_ACCENT_COLOR,
  street: '',
  postalCode: '',
  city: '',
  email: '',
  phone: '',
  website: '',
  adminPin: '1234',
};

const ORANGE_SHADE_WEIGHTS: Array<{
  shade: string;
  mixTarget: [number, number, number];
  amount: number;
}> = [
  { shade: '50', mixTarget: [255, 255, 255], amount: 0.92 },
  { shade: '100', mixTarget: [255, 255, 255], amount: 0.82 },
  { shade: '200', mixTarget: [255, 255, 255], amount: 0.65 },
  { shade: '300', mixTarget: [255, 255, 255], amount: 0.44 },
  { shade: '400', mixTarget: [255, 255, 255], amount: 0.22 },
  { shade: '500', mixTarget: [0, 0, 0], amount: 0 },
  { shade: '600', mixTarget: [0, 0, 0], amount: 0.14 },
  { shade: '700', mixTarget: [0, 0, 0], amount: 0.28 },
  { shade: '800', mixTarget: [0, 0, 0], amount: 0.44 },
  { shade: '900', mixTarget: [0, 0, 0], amount: 0.58 },
  { shade: '950', mixTarget: [0, 0, 0], amount: 0.74 },
];

export function normalizeHexColor(value: string): string {
  const trimmed = value.trim();
  const withHash = trimmed.startsWith('#') ? trimmed : `#${trimmed}`;
  if (/^#[0-9a-fA-F]{6}$/.test(withHash)) {
    return withHash.toUpperCase();
  }
  if (/^#[0-9a-fA-F]{3}$/.test(withHash)) {
    const r = withHash[1];
    const g = withHash[2];
    const b = withHash[3];
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  return DEFAULT_ACCENT_COLOR;
}

export function hexToRgbTuple(hex: string): [number, number, number] {
  const clean = normalizeHexColor(hex).slice(1);
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return [r, g, b];
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((n) => n.toString(16).padStart(2, '0'))
      .join('')
  );
}

function mixRgb(
  base: [number, number, number],
  target: [number, number, number],
  amount: number
): string {
  return rgbToHex(
    base[0] + (target[0] - base[0]) * amount,
    base[1] + (target[1] - base[1]) * amount,
    base[2] + (target[2] - base[2]) * amount
  );
}

export function sanitizeBranding(input: Partial<CompanyBranding> | null | undefined): CompanyBranding {
  const pin =
    typeof input?.adminPin === 'string' && /^\d{4}$/.test(input.adminPin.trim())
      ? input.adminPin.trim()
      : DEFAULT_BRANDING.adminPin;

  return {
    companyName:
      typeof input?.companyName === 'string' && input.companyName.trim().length > 0
        ? input.companyName.trim()
        : DEFAULT_BRANDING.companyName,
    logoUrl: typeof input?.logoUrl === 'string' ? input.logoUrl.trim() : '',
    logoPdfDataUrl: typeof input?.logoPdfDataUrl === 'string' ? input.logoPdfDataUrl.trim() : '',
    accentColor: normalizeHexColor(input?.accentColor || DEFAULT_ACCENT_COLOR),
    street: typeof input?.street === 'string' ? input.street.trim() : '',
    postalCode: typeof input?.postalCode === 'string' ? input.postalCode.trim() : '',
    city: typeof input?.city === 'string' ? input.city.trim() : '',
    email: typeof input?.email === 'string' ? input.email.trim() : '',
    phone: typeof input?.phone === 'string' ? input.phone.trim() : '',
    website: typeof input?.website === 'string' ? input.website.trim() : '',
    adminPin: pin,
  };
}

export function readCompanyBranding(): CompanyBranding {
  try {
    const raw = localStorage.getItem(BRANDING_STORAGE_KEY);
    if (!raw) return DEFAULT_BRANDING;
    const parsed = JSON.parse(raw) as Partial<CompanyBranding>;
    return sanitizeBranding(parsed);
  } catch {
    return DEFAULT_BRANDING;
  }
}

export function saveCompanyBranding(branding: CompanyBranding): CompanyBranding {
  const clean = sanitizeBranding(branding);
  try {
    localStorage.setItem(BRANDING_STORAGE_KEY, JSON.stringify(clean));
  } catch {
    // ignore storage quota errors
  }
  applyBrandingToDocument(clean);
  return clean;
}

export function applyBrandingToDocument(branding: CompanyBranding): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const normalizedHex = normalizeHexColor(branding.accentColor);

  if (normalizedHex === DEFAULT_ACCENT_COLOR) {
    ORANGE_SHADE_WEIGHTS.forEach(({ shade }) => {
      root.style.removeProperty(`--color-orange-${shade}`);
    });
  } else {
    const baseRgb = hexToRgbTuple(normalizedHex);
    ORANGE_SHADE_WEIGHTS.forEach(({ shade, mixTarget, amount }) => {
      const shadeHex = amount === 0 ? normalizedHex : mixRgb(baseRgb, mixTarget, amount);
      root.style.setProperty(`--color-orange-${shade}`, shadeHex);
    });
  }

  const brandTitle = branding.companyName.trim() || DEFAULT_BRANDING.companyName;
  document.title = `${brandTitle} – Facility & Einsatzmanagement`;
}

export function formatCompanyAddress(branding: CompanyBranding): string {
  const cityLine = [branding.postalCode, branding.city].filter(Boolean).join(' ').trim();
  return [branding.street, cityLine].filter(Boolean).join(', ').trim();
}

export function formatCompanyContactLine(branding: CompanyBranding): string {
  const addr = formatCompanyAddress(branding);
  return [addr, branding.phone, branding.email, branding.website].filter(Boolean).join('  ·  ');
}

export async function rasterizeLogoToPngDataUrl(src: string): Promise<string> {
  if (!src || typeof document === 'undefined') return '';
  if (src.startsWith('data:image/png') || src.startsWith('data:image/jpeg')) {
    return src;
  }
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const maxDim = 256;
        const scale = Math.min(1, maxDim / Math.max(img.width || 128, img.height || 128));
        const w = Math.max(32, Math.round((img.width || 128) * scale));
        const h = Math.max(32, Math.round((img.height || 128) * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve('');
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/png'));
      } catch {
        resolve('');
      }
    };
    img.onerror = () => resolve('');
    img.src = src;
  });
}
