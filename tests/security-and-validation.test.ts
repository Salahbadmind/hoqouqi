import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  contactFormSchema,
  onboardingProfessionalSchema,
  sanitizeFileName,
  strongPasswordSchema,
  validateDocumentFile,
} from '../src/lib/validation/schemas.ts';
import { ALGERIA_WILAYAS, INITIAL_SPECIALTIES } from '../src/data/algeria-wilayas.ts';
import { DEFAULT_FEATURE_FLAGS } from '../src/config/app.ts';
import { fr } from '../src/i18n/locales/fr.ts';
import { ar } from '../src/i18n/locales/ar.ts';
import { en } from '../src/i18n/locales/en.ts';
import { isRtlLanguage } from '../src/i18n/index.ts';

// 1. Verify all 58 Algerian Wilayas are present with valid coordinates
assert.equal(ALGERIA_WILAYAS.length, 58, 'Must include all 58 Algerian wilayas');
assert.ok(ALGERIA_WILAYAS.every((w) => typeof w.lat === 'number' && typeof w.lng === 'number'));

// 2. Verify regulated profession specialties & scope separation
const categories = new Set(INITIAL_SPECIALTIES.map((s) => s.profession));
assert.deepEqual(categories, new Set(['lawyer', 'notary', 'bailiff']));

// 3. Verify restricted commercial/advertising feature flags default to disabled
for (const key of ['lawyer_advertising', 'paid_ranking', 'lead_selling', 'commission_payments']) {
  const flag = DEFAULT_FEATURE_FLAGS.find((f) => f.key === key);
  assert.ok(flag, `Missing flag ${key}`);
  assert.equal(flag.enabled, false, `Restricted flag ${key} must default to disabled`);
}

// 4. Verify strong password policy & Zod input validation
assert.equal(strongPasswordSchema.safeParse('weak').success, false, 'Weak password must be rejected');
assert.equal(strongPasswordSchema.safeParse('StrongPass2026').success, true, 'Strong password must pass');

const spamRes = contactFormSchema.safeParse({
  name: 'Bot',
  email: 'bot@example.com',
  subject: 'Spam test',
  message: 'Automated spam message content',
  honeypot: 'filled-by-bot',
});
assert.equal(spamRes.success, false, 'Honeypot must reject automated bot submission');

const proInvalid = onboardingProfessionalSchema.safeParse({
  category: 'notary',
  fullName: 'Me Test',
  officeName: 'Etude Test',
  wilayaCode: '16',
  city: 'Alger',
  officeAddress: 'Rue Test',
  officePhone: '0550000000',
  registrationNumber: '123',
  chamberOrBarName: 'Chambre Alger',
  evidenceSummary: 'Justificatif test',
  specialties: [], // invalid: empty
  languages: ['fr'],
  bio: 'Description valide de test.',
  remoteAvailable: true,
  inPersonAvailable: true,
});
assert.equal(proInvalid.success, false);

// 5. Verify file upload security (block executables, oversized files, sanitize path traversal)
const exeFile = { name: 'payload.exe', type: 'application/x-msdownload', size: 1024 } as File;
assert.equal(validateDocumentFile(exeFile).valid, false);
const hugePdf = { name: 'big.pdf', type: 'application/pdf', size: 2_000_000 } as File;
assert.equal(validateDocumentFile(hugePdf).valid, false);
const validPdf = { name: '../../contrat_alger.pdf', type: 'application/pdf', size: 50_000 } as File;
assert.equal(validateDocumentFile(validPdf).valid, true);
assert.equal(sanitizeFileName('../../contrat_alger.pdf').includes('/'), false);

// 6. Verify i18n RTL/LTR and key parity across FR, AR, EN
assert.equal(isRtlLanguage('ar'), true);
assert.equal(isRtlLanguage('fr'), false);
assert.equal(isRtlLanguage('en'), false);
assert.deepEqual(Object.keys(fr), Object.keys(ar));
assert.deepEqual(Object.keys(fr), Object.keys(en));

// 7. Verify Supabase PostgreSQL RLS migration enforces anti-escalation & client-only reviews
const sql = fs.readFileSync('supabase/migrations/001_initial_postgresql_schema.sql', 'utf8');
assert.ok(sql.includes('ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;'), 'Must enable RLS on profiles');
assert.ok(sql.includes('ALTER TABLE public.professionals ENABLE ROW LEVEL SECURITY;'), 'Must enable RLS on professionals');
assert.ok(sql.includes('ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;'), 'Must enable RLS on reviews');
assert.ok(sql.includes("role IN ('client', 'professional')"), 'Must block self-assigned admin role');
assert.ok(sql.includes("p.role = 'client'"), 'Must restrict review insertion to client accounts');
assert.equal(fs.existsSync('firestore.rules'), false, 'Firebase firestore.rules must be removed');

console.log('All Supabase RLS, password, validation, geography, and i18n tests passed!');
