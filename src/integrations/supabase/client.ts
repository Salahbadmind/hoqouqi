import { createClient } from '@supabase/supabase-js';

function cleanEnvValue(value: string | undefined): string {
  return (value || '').trim().replace(/^['"]+|['"]+$/g, '').trim();
}

const supabaseUrl = cleanEnvValue(import.meta.env.VITE_SUPABASE_URL).replace(/\/+$/, '');
const supabaseAnonKey = cleanEnvValue(import.meta.env.VITE_SUPABASE_ANON_KEY);

function detectSecretKey(key: string): boolean {
  if (!key) return false;
  if (key.startsWith('sb_secret_')) return true;
  const parts = key.split('.');
  if (parts.length === 3) {
    try {
      const payloadJson = atob(parts[1].replace(/-/g, '+').replace(/_/g, '/'));
      const payload = JSON.parse(payloadJson) as { role?: string };
      if (payload?.role === 'service_role') return true;
    } catch {
      // Not a standard JWT
    }
  }
  return false;
}

export const isSupabaseSecretKeyUsed = detectSecretKey(supabaseAnonKey);

export const isSupabaseConfigured =
  Boolean(supabaseUrl) &&
  Boolean(supabaseAnonKey) &&
  supabaseUrl.startsWith('https://') &&
  !supabaseUrl.includes('YOUR_PROJECT_REF') &&
  !supabaseAnonKey.includes('YOUR_') &&
  !isSupabaseSecretKeyUsed;

export const supabase = createClient(
  isSupabaseConfigured ? supabaseUrl : 'https://placeholder.supabase.co',
  isSupabaseConfigured ? supabaseAnonKey : 'placeholder-anon-key',
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  }
);

export function formatSupabaseError(err: unknown, fallback: string): string {
  if (!err) return fallback;
  const obj = typeof err === 'object' ? (err as { message?: string; details?: string; hint?: string; code?: string }) : null;
  const message =
    err instanceof Error
      ? err.message
      : obj && typeof obj.message === 'string'
      ? obj.message
      : typeof err === 'string'
      ? err
      : '';

  const code = obj?.code || '';
  const lower = message.toLowerCase();

  if (
    code === '42P01' ||
    code === 'PGRST205' ||
    lower.includes('could not find the table') ||
    (lower.includes('relation') && lower.includes('does not exist'))
  ) {
    return 'Tables Supabase manquantes : exécutez le script SQL "supabase/migrations/001_initial_postgresql_schema.sql" dans Supabase → SQL Editor.';
  }

  if (lower.includes('invalid api key')) {
    return 'Clé API Supabase invalide (« Invalid API key »). Vérifiez VITE_SUPABASE_URL et VITE_SUPABASE_ANON_KEY.';
  }

  if (code === '42P17' || lower.includes('infinite recursion')) {
    return 'Erreur de politique RLS (récursion). Ré-exécutez la dernière version de "supabase/migrations/001_initial_postgresql_schema.sql" dans Supabase SQL Editor.';
  }

  if (code === '23503') {
    return `Référence manquante en base de données (${obj?.details || message}). Assurez-vous d’avoir exécuté tout le script "supabase/migrations/001_initial_postgresql_schema.sql" (y compris les 58 wilayas) dans Supabase SQL Editor.`;
  }

  if (
    lower.includes('permission denied for table') ||
    lower.includes('permission denied for schema')
  ) {
    return `Droits PostgreSQL manquants (« ${message} »). Copiez et exécutez la dernière version de "supabase/migrations/001_initial_postgresql_schema.sql" (avec les instructions GRANT) dans Supabase → SQL Editor.`;
  }

  if (code === '42501' || lower.includes('row-level security')) {
    return `Accès refusé par la sécurité Supabase (RLS) : ${message}. Ré-exécutez "supabase/migrations/001_initial_postgresql_schema.sql" et vérifiez que vous êtes bien connecté.`;
  }

  if (message) {
    const extra = [obj?.details, obj?.hint].filter(Boolean).join(' — ');
    return extra ? `${message} (${extra})` : message;
  }

  return fallback;
}
