import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '@/src/integrations/supabase/client.ts';
import {
  mapDbProfileToUserAccount,
  mapDbProToDomain,
  mapDbSpecialtyToDomain,
  type DbProfessionalRow,
  type DbProfileRow,
  type DbSpecialtyRow,
} from '@/src/integrations/supabase/mappers.ts';
import {
  BOOTSTRAP_ADMIN_EMAIL,
  DEFAULT_FEATURE_FLAGS,
  DEFAULT_LANGUAGE,
  normalizeLanguage,
  type SupportedLanguage,
} from '@/src/config/app.ts';
import { isRtlLanguage, TRANSLATIONS } from '@/src/i18n/index.ts';
import type { TranslationSchema } from '@/src/i18n/locales/fr.ts';
import { INITIAL_SPECIALTIES } from '@/src/data/algeria-wilayas.ts';
import type {
  FeatureFlag,
  ProfessionalProfile,
  SpecialtyItem,
  UserAccount,
  UserPrivateInfo,
} from '@/src/types/domain.ts';

export interface ToastItem {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

interface AppContextValue {
  lang: SupportedLanguage;
  setLang: (lang: SupportedLanguage) => void;
  isRtl: boolean;
  t: TranslationSchema;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  authReady: boolean;
  sessionUser: User | null;
  userProfile: UserAccount | null;
  privateInfo: UserPrivateInfo | null;
  professionalProfile: ProfessionalProfile | null;
  isAdmin: boolean;
  featureFlags: Record<string, FeatureFlag>;
  specialties: SpecialtyItem[];
  toasts: ToastItem[];
  addToast: (type: ToastItem['type'], message: string) => void;
  dismissToast: (id: string) => void;
  refreshProfile: () => Promise<void>;
  refreshPlatformConfig: () => Promise<void>;
  logout: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

function buildDefaultFlagsMap(): Record<string, FeatureFlag> {
  const map: Record<string, FeatureFlag> = {};
  for (const item of DEFAULT_FEATURE_FLAGS) {
    map[item.key] = { id: item.key, ...item };
  }
  return map;
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<SupportedLanguage>(() => {
    try {
      const saved = typeof window !== 'undefined' ? localStorage.getItem('app_lang') : null;
      return saved ? normalizeLanguage(saved) : DEFAULT_LANGUAGE;
    } catch {
      return DEFAULT_LANGUAGE;
    }
  });

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = typeof window !== 'undefined' ? localStorage.getItem('app_theme') : null;
      return saved === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  const [authReady, setAuthReady] = useState(false);
  const [sessionUser, setSessionUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserAccount | null>(null);
  const [privateInfo, setPrivateInfo] = useState<UserPrivateInfo | null>(null);
  const [professionalProfile, setProfessionalProfile] = useState<ProfessionalProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [featureFlags, setFeatureFlags] = useState<Record<string, FeatureFlag>>(buildDefaultFlagsMap);
  const [specialties, setSpecialties] = useState<SpecialtyItem[]>(INITIAL_SPECIALTIES);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const setLang = useCallback((next: SupportedLanguage) => {
    const safeLang = normalizeLanguage(next);
    setLangState(safeLang);
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem('app_lang', safeLang);
      }
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === 'light' ? 'dark' : 'light';
      try {
        if (typeof window !== 'undefined') {
          localStorage.setItem('app_theme', next);
        }
      } catch {
        // Ignore storage access errors
      }
      return next;
    });
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = isRtlLanguage(lang) ? 'rtl' : 'ltr';
  }, [lang]);

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  const addToast = useCallback((type: ToastItem['type'], message: string) => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const refreshPlatformConfig = useCallback(async () => {
    if (!isSupabaseConfigured) return;

    try {
      const { data: flagRows } = await supabase.from('feature_flags').select('*').limit(30);
      if (flagRows && flagRows.length > 0) {
        const nextFlags = buildDefaultFlagsMap();
        for (const row of flagRows) {
          nextFlags[row.key] = {
            id: row.key,
            key: row.key,
            enabled: Boolean(row.enabled),
            requiresLegalReview: Boolean(row.requires_legal_review),
            legalReviewApproved: Boolean(row.legal_review_approved),
            description: row.description || '',
          };
        }
        setFeatureFlags(nextFlags);
      }
    } catch {
      // Keep default flags
    }

    try {
      const { data: spRows } = await supabase.from('specialties').select('*').limit(80);
      if (spRows && spRows.length > 0) {
        setSpecialties((spRows as DbSpecialtyRow[]).map(mapDbSpecialtyToDomain));
      }
    } catch {
      // Keep fallback taxonomy
    }
  }, []);

  const loadUserContext = useCallback(async (user: User | null) => {
    if (!user || !isSupabaseConfigured) {
      setUserProfile(null);
      setPrivateInfo(null);
      setProfessionalProfile(null);
      setIsAdmin(false);
      return;
    }

    const bootstrapAdmin = Boolean(
      user.email && user.email.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase()
    );

    try {
      const { data: profileRow } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .maybeSingle();

      if (profileRow) {
        const row = profileRow as DbProfileRow;
        const mapped = mapDbProfileToUserAccount(row);
        setUserProfile(mapped);
        setIsAdmin(bootstrapAdmin || row.role === 'admin');
        setPrivateInfo({
          uid: row.id,
          email: row.email || user.email || '',
          phone: row.phone || '',
          wilayaCode: row.wilaya_code || '16',
          city: row.city || '',
          notifyEmail: row.notify_email ?? true,
          notifyInApp: true,
          updatedAt: row.updated_at,
        });

        if (row.role === 'professional') {
          const { data: proRow } = await supabase
            .from('professionals')
            .select('*')
            .eq('user_id', user.id)
            .maybeSingle();

          setProfessionalProfile(proRow ? mapDbProToDomain(proRow as DbProfessionalRow) : null);
        } else {
          setProfessionalProfile(null);
        }
      } else {
        setUserProfile(null);
        setPrivateInfo(null);
        setProfessionalProfile(null);
        setIsAdmin(bootstrapAdmin);
      }
    } catch {
      setUserProfile(null);
      setPrivateInfo(null);
      setProfessionalProfile(null);
      setIsAdmin(bootstrapAdmin);
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    if (sessionUser) {
      await loadUserContext(sessionUser);
    }
  }, [sessionUser, loadUserContext]);

  useEffect(() => {
    refreshPlatformConfig();

    if (!isSupabaseConfigured) {
      setAuthReady(true);
      return;
    }

    let mounted = true;
    supabase.auth.getSession().then(async ({ data }) => {
      if (!mounted) return;
      const user = data.session?.user ?? null;
      setSessionUser(user);
      await loadUserContext(user);
      if (mounted) setAuthReady(true);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      const user = session?.user ?? null;
      setSessionUser(user);
      void loadUserContext(user).finally(() => {
        if (mounted) setAuthReady(true);
      });
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, [loadUserContext, refreshPlatformConfig]);

  const logout = useCallback(async () => {
    if (isSupabaseConfigured) {
      await supabase.auth.signOut();
    }
    setSessionUser(null);
    setUserProfile(null);
    setPrivateInfo(null);
    setProfessionalProfile(null);
    setIsAdmin(false);
  }, []);

  return (
    <AppContext.Provider
      value={{
        lang,
        setLang,
        isRtl: isRtlLanguage(lang),
        t: TRANSLATIONS[lang] ?? TRANSLATIONS.fr,
        theme,
        toggleTheme,
        authReady,
        sessionUser,
        userProfile,
        privateInfo,
        professionalProfile,
        isAdmin,
        featureFlags,
        specialties,
        toasts,
        addToast,
        dismissToast,
        refreshProfile,
        refreshPlatformConfig,
        logout,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
