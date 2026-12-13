export type SupportedLanguage = 'fr' | 'ar' | 'en';

function cleanBrowserEnv(value: string | undefined): string {
  return (value || '').trim().replace(/^['"]+|['"]+$/g, '').trim();
}

export function normalizeLanguage(value: string | null | undefined): SupportedLanguage {
  const cleaned = cleanBrowserEnv(value || undefined).toLowerCase();
  if (cleaned === 'ar' || cleaned.startsWith('ar-') || cleaned === 'arabic') return 'ar';
  if (cleaned === 'en' || cleaned.startsWith('en-') || cleaned === 'english') return 'en';
  if (cleaned === 'fr' || cleaned.startsWith('fr-') || cleaned === 'french') return 'fr';
  return 'fr';
}

export const APP_NAME =
  cleanBrowserEnv(typeof import.meta !== 'undefined' ? import.meta.env?.VITE_APP_NAME : undefined) ||
  'Al-Mizan Legal';

export const DEFAULT_LANGUAGE: SupportedLanguage = normalizeLanguage(
  typeof import.meta !== 'undefined' ? import.meta.env?.VITE_DEFAULT_LANGUAGE : undefined
);

export const BOOTSTRAP_ADMIN_EMAIL =
  cleanBrowserEnv(typeof import.meta !== 'undefined' ? import.meta.env?.VITE_ADMIN_EMAIL : undefined) ||
  'sbouragbi@gmail.com';

export const APP_TIMEZONE_DEFAULT = 'Africa/Algiers';

export const ALLOWED_DOCUMENT_MIME_TYPES = [
  'application/pdf',
  'image/png',
  'image/jpeg',
  'text/plain',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
] as const;

export const MAX_DOCUMENT_SIZE_BYTES = 600_000; // 600 KB strict limit for private Firestore storage

export const VISUAL_ASSETS = {
  heroArchitecture: '/src/assets/images/hero_legal_architecture_1797076314262.jpg',
  categoryLawyer: '/src/assets/images/category_lawyer_1797076314458.jpg',
  categoryNotary: '/src/assets/images/category_notary_1797076314210.jpg',
  categoryBailiff: '/src/assets/images/category_bailiff_1797076314490.jpg',
} as const;

export interface DefaultFeatureFlagConfig {
  key: string;
  enabled: boolean;
  requiresLegalReview: boolean;
  legalReviewApproved: boolean;
  description: string;
}

export const DEFAULT_FEATURE_FLAGS: DefaultFeatureFlagConfig[] = [
  {
    key: 'lawyer_advertising',
    enabled: false,
    requiresLegalReview: true,
    legalReviewApproved: false,
    description: 'Promotional advertising for lawyers (disabled pending Algerian Bar & regulatory review).',
  },
  {
    key: 'paid_ranking',
    enabled: false,
    requiresLegalReview: true,
    legalReviewApproved: false,
    description: 'Paid search ranking or featured placement (disabled pending legal review).',
  },
  {
    key: 'public_reviews',
    enabled: false,
    requiresLegalReview: true,
    legalReviewApproved: false,
    description: 'Public client ratings and reviews (disabled; private satisfaction feedback active).',
  },
  {
    key: 'lead_selling',
    enabled: false,
    requiresLegalReview: true,
    legalReviewApproved: false,
    description: 'Automated lead selling or bidding (disabled per Algerian professional regulations).',
  },
  {
    key: 'commission_payments',
    enabled: false,
    requiresLegalReview: true,
    legalReviewApproved: false,
    description: 'Platform commissions on legal fees (disabled pending regulatory clearance).',
  },
  {
    key: 'business_saas_workspace',
    enabled: true,
    requiresLegalReview: false,
    legalReviewApproved: true,
    description: 'B2B legal request organization and document folder workspace.',
  },
  {
    key: 'video_meetings',
    enabled: true,
    requiresLegalReview: false,
    legalReviewApproved: true,
    description: 'Private appointment scheduling with optional remote meeting links.',
  },
];

export const VERIFICATION_CHECKLISTS = {
  lawyer: [
    'national_identity_confirmed',
    'bar_council_registration_checked',
    'professional_card_reference',
    'office_address_verified',
  ],
  notary: [
    'national_identity_confirmed',
    'notarial_chamber_decree_checked',
    'ministry_appointment_reference',
    'notarial_office_verified',
  ],
  bailiff: [
    'national_identity_confirmed',
    'bailiff_chamber_registration_checked',
    'judicial_jurisdiction_verified',
    'office_address_verified',
  ],
} as const;
