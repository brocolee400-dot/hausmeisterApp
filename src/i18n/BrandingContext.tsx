import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { pocketbaseService } from '../services/pocketbaseService';
import { CompanyBranding } from '../types/facility';
import {
  DEFAULT_BRANDING,
  applyBrandingToDocument,
  rasterizeLogoToPngDataUrl,
  readCompanyBranding,
  saveCompanyBranding,
} from '../utils/branding';

interface BrandingContextValue {
  branding: CompanyBranding;
  updateBranding: (next: CompanyBranding) => Promise<CompanyBranding>;
  resetBranding: () => Promise<CompanyBranding>;
}

const BrandingContext = createContext<BrandingContextValue>({
  branding: DEFAULT_BRANDING,
  updateBranding: async () => DEFAULT_BRANDING,
  resetBranding: async () => DEFAULT_BRANDING,
});

export const BrandingProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [branding, setBranding] = useState<CompanyBranding>(() => {
    const initial = readCompanyBranding();
    applyBrandingToDocument(initial);
    return initial;
  });

  useEffect(() => {
    applyBrandingToDocument(branding);
  }, [branding]);

  useEffect(() => {
    let active = true;
    void pocketbaseService.getCompanyBranding().then(async (remoteBranding) => {
      if (!active) return;
      let resolved = remoteBranding;
      if (resolved.logoUrl && !resolved.logoPdfDataUrl) {
        const pngData = await rasterizeLogoToPngDataUrl(resolved.logoUrl);
        if (!active) return;
        if (pngData) {
          resolved = saveCompanyBranding({ ...resolved, logoPdfDataUrl: pngData });
        }
      }
      setBranding(resolved);
    });
    return () => {
      active = false;
    };
  }, []);

  const updateBranding = useCallback(async (next: CompanyBranding) => {
    const saved = saveCompanyBranding(next);
    setBranding(saved);
    try {
      await pocketbaseService.saveCompanyBrandingRemote(saved);
    } catch (err) {
      console.error('PocketBase branding sync failed:', err);
      throw err;
    }
    return saved;
  }, []);

  const resetBranding = useCallback(async () => {
    const saved = saveCompanyBranding(DEFAULT_BRANDING);
    setBranding(saved);
    try {
      await pocketbaseService.saveCompanyBrandingRemote(saved);
    } catch (err) {
      console.error('PocketBase branding reset failed:', err);
      throw err;
    }
    return saved;
  }, []);

  return (
    <BrandingContext.Provider value={{ branding, updateBranding, resetBranding }}>
      {children}
    </BrandingContext.Provider>
  );
};

export function useBranding(): BrandingContextValue {
  return useContext(BrandingContext);
}
