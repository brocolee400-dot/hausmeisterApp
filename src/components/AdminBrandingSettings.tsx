import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  Globe,
  Image as ImageIcon,
  KeyRound,
  Mail,
  MapPin,
  Palette,
  Phone,
  RotateCcw,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import { useBranding } from '../i18n/BrandingContext';
import { CompanyBranding } from '../types/facility';
import {
  DEFAULT_ACCENT_COLOR,
  DEFAULT_BRANDING,
  normalizeHexColor,
  rasterizeLogoToPngDataUrl,
} from '../utils/branding';

export const AdminBrandingSettings: React.FC = () => {
  const { branding, updateBranding, resetBranding } = useBranding();
  const [form, setForm] = useState<CompanyBranding>(branding);
  const [hexInput, setHexInput] = useState<string>(branding.accentColor);
  const [showPin, setShowPin] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [savedMsg, setSavedMsg] = useState('');
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setForm(branding);
    setHexInput(branding.accentColor);
  }, [branding]);

  const handleFieldChange = <K extends keyof CompanyBranding>(
    field: K,
    value: CompanyBranding[K]
  ) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrorMsg('');
    setSavedMsg('');
  };

  const handleColorPickerChange = (color: string) => {
    const normalized = normalizeHexColor(color);
    setHexInput(normalized);
    handleFieldChange('accentColor', normalized);
  };

  const handleHexInputChange = (val: string) => {
    setHexInput(val);
    setErrorMsg('');
    setSavedMsg('');
    if (/^#?[0-9a-fA-F]{6}$/.test(val.trim())) {
      const normalized = normalizeHexColor(val);
      setForm((prev) => ({ ...prev, accentColor: normalized }));
    }
  };

  const handleLogoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingLogo(true);
    setErrorMsg('');
    setSavedMsg('');

    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Datei konnte nicht gelesen werden.'));
        reader.readAsDataURL(file);
      });

      const pdfDataUrl = await rasterizeLogoToPngDataUrl(dataUrl);
      setForm((prev) => ({
        ...prev,
        logoUrl: dataUrl,
        logoPdfDataUrl: pdfDataUrl || dataUrl,
      }));
    } catch {
      setErrorMsg('Das Logo konnte nicht geladen werden. Bitte wählen Sie eine gültige Bilddatei.');
    } finally {
      setUploadingLogo(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSavedMsg('');

    const cleanName = form.companyName.trim();
    if (!cleanName) {
      setErrorMsg('Bitte geben Sie einen Firmennamen ein.');
      return;
    }

    if (!/^\d{4}$/.test(form.adminPin.trim())) {
      setErrorMsg('Die Admin-PIN muss aus genau 4 Ziffern bestehen (z. B. 1234).');
      return;
    }

    if (!/^#?[0-9a-fA-F]{3}([0-9a-fA-F]{3})?$/.test(hexInput.trim())) {
      setErrorMsg('Bitte geben Sie eine gültige HEX-Farbe ein (z. B. #F97316).');
      return;
    }

    const normalizedAccent = normalizeHexColor(hexInput);
    let pdfLogo = form.logoPdfDataUrl || '';
    if (form.logoUrl && !pdfLogo) {
      pdfLogo = await rasterizeLogoToPngDataUrl(form.logoUrl);
    }
    if (!form.logoUrl) {
      pdfLogo = '';
    }

    try {
      const saved = await updateBranding({
        ...form,
        companyName: cleanName,
        accentColor: normalizedAccent,
        logoPdfDataUrl: pdfLogo,
        adminPin: form.adminPin.trim(),
      });
      setForm(saved);
      setHexInput(saved.accentColor);
      setSavedMsg(
        'Einstellungen gespeichert. Firmenname, Logo, Markenfarbe und PDF-Berichte wurden sofort aktualisiert.'
      );
    } catch {
      setErrorMsg(
        'Lokal gespeichert, aber Synchronisierung mit PocketBase fehlgeschlagen. Bitte prüfen Sie die Server-Berechtigungen.'
      );
    }
  };

  const handleReset = async () => {
    setErrorMsg('');
    setSavedMsg('');
    try {
      const restored = await resetBranding();
      setForm(restored);
      setHexInput(restored.accentColor);
      setSavedMsg('Standardeinstellungen (HAUSMEISTER PRO / PIN 1234) wiederhergestellt.');
    } catch {
      setErrorMsg(
        'Lokal zurückgesetzt, aber Synchronisierung mit PocketBase fehlgeschlagen.'
      );
    }
  };

  const previewAccent = /^#?[0-9a-fA-F]{6}$/.test(hexInput.trim())
    ? normalizeHexColor(hexInput)
    : form.accentColor || DEFAULT_ACCENT_COLOR;

  return (
    <form onSubmit={handleSave} className="space-y-5">
      {/* Live Header Preview Card */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
            Live-Vorschau (Kopfzeile &amp; PDF-Branding)
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            White-Label Darstellung
          </span>
        </div>

        <div className="rounded-xl bg-slate-950 border border-slate-800 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-800 border border-slate-700 overflow-hidden p-1">
              {form.logoUrl ? (
                <img
                  src={form.logoUrl}
                  alt={form.companyName || 'Firmenlogo'}
                  className="h-full w-full object-contain"
                />
              ) : (
                <svg viewBox="0 0 32 32" className="w-6 h-6" fill="none" aria-hidden="true">
                  <path d="M16 5L5 14V26H10V16L16 11L22 16V26H27V14L16 5Z" fill="#F8FAFC" />
                  <rect x="13" y="17" width="6" height="9" rx="1" fill={previewAccent} />
                  <circle cx="16" cy="13.5" r="1.5" fill={previewAccent} />
                </svg>
              )}
            </div>
            <div className="min-w-0">
              <p className="font-display text-base font-bold tracking-tight text-white truncate">
                {form.companyName.trim() || DEFAULT_BRANDING.companyName}
              </p>
              <p className="text-[11px] text-slate-400 truncate">
                {[
                  [form.street, [form.postalCode, form.city].filter(Boolean).join(' ')]
                    .filter(Boolean)
                    .join(', '),
                  form.phone,
                  form.email,
                ]
                  .filter(Boolean)
                  .join(' · ') || 'Facility & Einsatzmanagement'}
              </p>
            </div>
          </div>

          <span
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-white shrink-0"
            style={{ backgroundColor: previewAccent }}
          >
            Primäre Markenfarbe
          </span>
        </div>
      </div>

      {/* Main White-Label Settings Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Card 1: Firmenname, Logo & Markenfarbe */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
            <Building2 className="w-4 h-4 text-orange-500 shrink-0" />
            <h3 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white">
              Unternehmen &amp; Markenauftritt
            </h3>
          </div>

          <div>
            <label
              htmlFor="branding-company-name"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Firmenname *
            </label>
            <input
              id="branding-company-name"
              type="text"
              required
              value={form.companyName}
              onChange={(e) => handleFieldChange('companyName', e.target.value)}
              placeholder="z. B. Meister Service GmbH"
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-orange-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Firmenlogo (PNG, JPG, SVG oder Bild-URL)
            </label>
            <div className="flex flex-wrap items-center gap-2.5">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/svg+xml"
                onChange={handleLogoFileChange}
                className="hidden"
                id="branding-logo-upload"
              />
              <button
                type="button"
                disabled={uploadingLogo}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 transition-colors cursor-pointer min-h-[40px]"
              >
                <Upload className="w-3.5 h-3.5 text-orange-500" />
                <span>{uploadingLogo ? 'Wird geladen...' : 'Logo hochladen'}</span>
              </button>

              {form.logoUrl && (
                <button
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      logoUrl: '',
                      logoPdfDataUrl: '',
                    }))
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/30 hover:bg-red-100 dark:hover:bg-red-950/50 px-3 py-2 text-xs font-semibold text-red-600 dark:text-red-400 transition-colors cursor-pointer min-h-[40px]"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Logo entfernen</span>
                </button>
              )}
            </div>

            <div className="relative mt-2.5">
              <ImageIcon className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="url"
                value={form.logoUrl.startsWith('data:') ? '' : form.logoUrl}
                onChange={(e) => {
                  const val = e.target.value;
                  setForm((prev) => ({
                    ...prev,
                    logoUrl: val,
                    logoPdfDataUrl: '',
                  }));
                  setErrorMsg('');
                  setSavedMsg('');
                }}
                placeholder={
                  form.logoUrl.startsWith('data:')
                    ? 'Hochgeladenes Logo aktiv (oder hier URL eingeben)'
                    : 'https://ihre-firma.de/logo.png'
                }
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-9 pr-3.5 py-2 text-xs sm:text-sm text-slate-900 dark:text-white focus:border-orange-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="branding-accent-hex"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Akzentfarbe / Markenfarbe
            </label>
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1.5">
                <Palette className="w-4 h-4 text-slate-400 shrink-0" />
                <input
                  type="color"
                  value={previewAccent}
                  onChange={(e) => handleColorPickerChange(e.target.value)}
                  aria-label="Akzentfarbe auswählen"
                  className="h-7 w-9 cursor-pointer rounded border-0 bg-transparent p-0"
                />
              </div>

              <input
                id="branding-accent-hex"
                type="text"
                value={hexInput}
                onChange={(e) => handleHexInputChange(e.target.value)}
                placeholder="#F97316"
                maxLength={7}
                className="w-32 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 font-mono text-xs sm:text-sm text-slate-900 dark:text-white uppercase focus:border-orange-500 focus:outline-none"
              />

              <button
                type="button"
                onClick={() => handleColorPickerChange(DEFAULT_ACCENT_COLOR)}
                className="text-xs font-semibold text-slate-500 hover:text-orange-500 dark:text-slate-400 dark:hover:text-orange-400 cursor-pointer"
              >
                Standard (#F97316)
              </button>
            </div>
          </div>
        </div>

        {/* Card 2: Firmenadresse, Kontakt & Admin-PIN */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
            <MapPin className="w-4 h-4 text-orange-500 shrink-0" />
            <h3 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white">
              Adresse, Kontakt &amp; Admin-PIN
            </h3>
          </div>

          <div>
            <label
              htmlFor="branding-street"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Straße &amp; Hausnummer
            </label>
            <input
              id="branding-street"
              type="text"
              value={form.street}
              onChange={(e) => handleFieldChange('street', e.target.value)}
              placeholder="z. B. Musterstraße 12"
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-sm text-slate-900 dark:text-white focus:border-orange-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-1">
              <label
                htmlFor="branding-zip"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                PLZ
              </label>
              <input
                id="branding-zip"
                type="text"
                value={form.postalCode}
                onChange={(e) => handleFieldChange('postalCode', e.target.value)}
                placeholder="48143"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 font-mono text-sm text-slate-900 dark:text-white focus:border-orange-500 focus:outline-none"
              />
            </div>
            <div className="col-span-2">
              <label
                htmlFor="branding-city"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Ort / Stadt
              </label>
              <input
                id="branding-city"
                type="text"
                value={form.city}
                onChange={(e) => handleFieldChange('city', e.target.value)}
                placeholder="Münster"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-sm text-slate-900 dark:text-white focus:border-orange-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="branding-email"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                E-Mail-Adresse
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="branding-email"
                  type="email"
                  value={form.email}
                  onChange={(e) => handleFieldChange('email', e.target.value)}
                  placeholder="info@firma.de"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-9 pr-3 py-2 text-sm text-slate-900 dark:text-white focus:border-orange-500 focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label
                htmlFor="branding-phone"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Telefonnummer
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="branding-phone"
                  type="tel"
                  value={form.phone}
                  onChange={(e) => handleFieldChange('phone', e.target.value)}
                  placeholder="+49 251 123456"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-9 pr-3 py-2 text-sm text-slate-900 dark:text-white focus:border-orange-500 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div>
            <label
              htmlFor="branding-website"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Webseite
            </label>
            <div className="relative">
              <Globe className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="branding-website"
                type="text"
                value={form.website}
                onChange={(e) => handleFieldChange('website', e.target.value)}
                placeholder="www.meister-service.de"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-9 pr-3.5 py-2 text-sm text-slate-900 dark:text-white focus:border-orange-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
            <label
              htmlFor="branding-admin-pin"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Admin-PIN (4-stellig) *
            </label>
            <div className="relative max-w-xs">
              <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="branding-admin-pin"
                type={showPin ? 'text' : 'password'}
                inputMode="numeric"
                pattern="[0-9]{4}"
                maxLength={4}
                required
                value={form.adminPin}
                onChange={(e) =>
                  handleFieldChange('adminPin', e.target.value.replace(/\D/g, '').slice(0, 4))
                }
                placeholder="1234"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-9 pr-10 py-2 font-mono text-sm tracking-[0.25em] text-slate-900 dark:text-white focus:border-orange-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPin((prev) => !prev)}
                aria-label={showPin ? 'PIN verbergen' : 'PIN anzeigen'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              Schützt den Bereich „Disposition (Admin)“ und diese Firmeneinstellungen.
            </p>
          </div>
        </div>
      </div>

      {/* Feedback & Actions */}
      {errorMsg && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-red-500/40 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-xs sm:text-sm font-medium text-red-700 dark:text-red-300"
        >
          <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {savedMsg && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-3 text-xs sm:text-sm font-medium text-emerald-700 dark:text-emerald-300"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
          <span>{savedMsg}</span>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer min-h-[44px]"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Auf Standard zurücksetzen</span>
        </button>

        <button
          type="submit"
          className="inline-flex items-center gap-2 rounded-xl bg-orange-500 hover:bg-orange-600 px-5 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-sm transition-colors cursor-pointer min-h-[44px]"
        >
          <Save className="w-4 h-4" />
          <span>Einstellungen speichern</span>
        </button>
      </div>
    </form>
  );
};
