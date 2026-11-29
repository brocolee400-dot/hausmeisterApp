import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, KeyRound, Lock, ShieldCheck, X } from 'lucide-react';

interface AdminPinModalProps {
  expectedPin: string;
  onSuccess: () => void;
  onClose: () => void;
}

export const AdminPinModal: React.FC<AdminPinModalProps> = ({
  expectedPin,
  onSuccess,
  onClose,
}) => {
  const [digits, setDigits] = useState<[string, string, string, string]>(['', '', '', '']);
  const [error, setError] = useState<string>('');
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      inputRefs.current[0]?.focus();
    }, 40);
    return () => window.clearTimeout(timer);
  }, []);

  const verifyPin = (nextDigits: [string, string, string, string]) => {
    const entered = nextDigits.join('');
    if (entered.length < 4) return;
    if (entered === expectedPin) {
      setError('');
      onSuccess();
    } else {
      setError('Falsche PIN. Bitte versuchen Sie es erneut.');
      setDigits(['', '', '', '']);
      window.setTimeout(() => {
        inputRefs.current[0]?.focus();
      }, 30);
    }
  };

  const handleDigitChange = (index: number, rawValue: string) => {
    const clean = rawValue.replace(/\D/g, '');
    setError('');

    if (clean.length > 1) {
      const sliced = clean.slice(0, 4).split('');
      const next: [string, string, string, string] = [
        sliced[0] ?? '',
        sliced[1] ?? '',
        sliced[2] ?? '',
        sliced[3] ?? '',
      ];
      setDigits(next);
      if (sliced.length === 4) {
        verifyPin(next);
      } else {
        inputRefs.current[Math.min(3, sliced.length)]?.focus();
      }
      return;
    }

    const next: [string, string, string, string] = [...digits] as [
      string,
      string,
      string,
      string,
    ];
    next[index] = clean;
    setDigits(next);

    if (clean && index < 3) {
      inputRefs.current[index + 1]?.focus();
    } else if (clean && index === 3) {
      verifyPin(next);
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace') {
      if (digits[index]) {
        const next: [string, string, string, string] = [...digits] as [
          string,
          string,
          string,
          string,
        ];
        next[index] = '';
        setDigits(next);
        setError('');
      } else if (index > 0) {
        const next: [string, string, string, string] = [...digits] as [
          string,
          string,
          string,
          string,
        ];
        next[index - 1] = '';
        setDigits(next);
        setError('');
        inputRefs.current[index - 1]?.focus();
      }
    } else if (e.key === 'Escape') {
      onClose();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 4);
    if (!pasted) return;
    e.preventDefault();
    const next: [string, string, string, string] = [
      pasted[0] ?? '',
      pasted[1] ?? '',
      pasted[2] ?? '',
      pasted[3] ?? '',
    ];
    setDigits(next);
    setError('');
    if (pasted.length === 4) {
      verifyPin(next);
    } else {
      inputRefs.current[Math.min(3, pasted.length)]?.focus();
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const entered = digits.join('');
    if (entered.length < 4) {
      setError('Bitte geben Sie alle 4 Ziffern der Admin-PIN ein.');
      return;
    }
    verifyPin(digits);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-pin-title"
    >
      <div className="w-full max-w-sm rounded-2xl border border-slate-800 bg-slate-900 text-white shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-500/15 border border-orange-500/30 text-orange-400">
              <Lock className="w-4 h-4" />
            </div>
            <div>
              <h2 id="admin-pin-title" className="font-display text-base font-bold text-white">
                Disposition (Admin)
              </h2>
              <p className="text-xs text-slate-400">PIN-geschützter Bereich</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Schließen"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-5">
          <div className="text-center space-y-1.5">
            <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-800 border border-slate-700 text-orange-400 mx-auto">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <p className="text-sm font-semibold text-white">
              4-stellige Admin-PIN eingeben
            </p>
            <p className="text-xs text-slate-400">
              Bitte geben Sie den Zugangscode ein, um Disposition &amp; Firmen-Einstellungen zu öffnen.
            </p>
          </div>

          <div className="flex items-center justify-center gap-3">
            {digits.map((digit, idx) => (
              <input
                key={idx}
                ref={(el) => {
                  inputRefs.current[idx] = el;
                }}
                type="password"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={1}
                value={digit}
                onChange={(e) => handleDigitChange(idx, e.target.value)}
                onKeyDown={(e) => handleKeyDown(idx, e)}
                onPaste={handlePaste}
                aria-label={`PIN Ziffer ${idx + 1}`}
                autoComplete="off"
                className={`h-14 w-12 sm:w-14 rounded-xl border bg-slate-950 text-center font-mono text-xl font-bold text-white transition-colors focus:outline-none ${
                  error
                    ? 'border-red-500/70 focus:border-red-500'
                    : digit
                      ? 'border-orange-500 focus:border-orange-500'
                      : 'border-slate-700 focus:border-orange-500'
                }`}
              />
            ))}
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-2.5 text-xs font-medium text-red-300"
            >
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
            <KeyRound className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            <span>Standard-PIN bei Ersteinrichtung: 1234</span>
          </div>

          <div className="flex items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-200 transition-colors cursor-pointer min-h-[44px]"
            >
              Abbrechen
            </button>
            <button
              type="submit"
              className="flex-1 rounded-xl bg-orange-500 hover:bg-orange-600 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white transition-colors cursor-pointer min-h-[44px]"
            >
              Entsperren
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
