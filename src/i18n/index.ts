import { fr, type TranslationSchema } from '@/src/i18n/locales/fr.ts';
import { ar } from '@/src/i18n/locales/ar.ts';
import { en } from '@/src/i18n/locales/en.ts';
import type { SupportedLanguage } from '@/src/config/app.ts';

export const TRANSLATIONS: Record<SupportedLanguage, TranslationSchema> = {
  fr,
  ar,
  en,
};

export function isRtlLanguage(lang: SupportedLanguage): boolean {
  return lang === 'ar';
}

export function formatLocalizedDate(value: unknown, lang: SupportedLanguage): string {
  if (!value) return '—';
  let dateObj: Date | null = null;
  if (value instanceof Date) {
    dateObj = value;
  } else if (typeof value === 'string' || typeof value === 'number') {
    dateObj = new Date(value);
  } else if (typeof value === 'object' && value !== null && 'toDate' in value && typeof (value as { toDate: () => Date }).toDate === 'function') {
    dateObj = (value as { toDate: () => Date }).toDate();
  }
  if (!dateObj || Number.isNaN(dateObj.getTime())) return '—';
  const locale = lang === 'ar' ? 'ar-DZ' : lang === 'en' ? 'en-GB' : 'fr-DZ';
  return new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(dateObj);
}
