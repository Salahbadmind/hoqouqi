import type { ProfessionalProfile, ReviewItem, SpecialtyItem, UserAccount } from '@/src/types/domain.ts';

export interface DbProfileRow {
  id: string;
  display_name: string;
  email: string;
  role: 'client' | 'professional' | 'admin';
  account_status: 'active' | 'pending' | 'suspended';
  preferred_language: 'fr' | 'ar' | 'en';
  phone?: string | null;
  wilaya_code?: string | null;
  city?: string | null;
  notify_email?: boolean | null;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface DbProfessionalRow {
  id: string;
  user_id: string;
  category: 'lawyer' | 'notary' | 'bailiff';
  full_name: string;
  office_name: string;
  wilaya_code: string;
  city: string;
  lat?: number | null;
  lng?: number | null;
  specialties?: string[] | null;
  languages?: ('fr' | 'ar' | 'en')[] | null;
  bio?: string | null;
  portfolio_summary?: string | null;
  avatar_url?: string | null;
  office_address?: string | null;
  office_phone?: string | null;
  whatsapp_number?: string | null;
  consultation_fee?: string | null;
  working_hours?: string | null;
  experience_years?: number | null;
  cases_won?: number | null;
  social_links?: { linkedin?: string; facebook?: string; website?: string } | null;
  remote_available?: boolean | null;
  in_person_available?: boolean | null;
  is_available?: boolean | null;
  registration_number?: string | null;
  chamber_or_bar_name?: string | null;
  evidence_summary?: string | null;
  verification_status: ProfessionalProfile['verificationStatus'];
  review_reason?: string | null;
  verified_at?: string | null;
  is_published: boolean;
  subscription_status?: 'active' | 'pending' | 'expired' | null;
  subscription_paid_amount?: number | null;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface DbReviewRow {
  id: string;
  professional_id: string;
  client_user_id: string;
  author_name: string;
  rating: number;
  comment: string;
  created_at: string;
}

export interface DbSpecialtyRow {
  id: string;
  code: string;
  profession: 'lawyer' | 'notary' | 'bailiff';
  label_fr: string;
  label_ar: string;
  label_en: string;
  is_active: boolean;
  updated_at?: string | null;
}

export function mapDbProfileToUserAccount(row: DbProfileRow): UserAccount {
  return {
    uid: row.id,
    displayName: row.display_name,
    role: row.role,
    accountStatus: row.account_status,
    preferredLanguage: row.preferred_language,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapDbProToDomain(row: DbProfessionalRow): ProfessionalProfile {
  return {
    id: row.id,
    userId: row.user_id,
    category: row.category,
    fullName: row.full_name,
    officeName: row.office_name,
    wilayaCode: row.wilaya_code,
    city: row.city,
    lat: row.lat ?? undefined,
    lng: row.lng ?? undefined,
    specialties: Array.isArray(row.specialties) ? row.specialties : [],
    languages: Array.isArray(row.languages) && row.languages.length > 0 ? row.languages : ['fr', 'ar'],
    bio: row.bio || '',
    portfolioSummary: row.portfolio_summary || '',
    avatarUrl: row.avatar_url || '',
    officeAddress: row.office_address || '',
    officePhone: row.office_phone || '',
    whatsappNumber: row.whatsapp_number || '',
    consultationFee: row.consultation_fee || '',
    workingHours: row.working_hours || '',
    experienceYears: typeof row.experience_years === 'number' ? row.experience_years : 1,
    casesWon: typeof row.cases_won === 'number' ? row.cases_won : 0,
    socialLinks: row.social_links || {},
    remoteAvailable: row.remote_available ?? true,
    inPersonAvailable: row.in_person_available ?? true,
    isAvailable: row.is_available ?? true,
    registrationNumber: row.registration_number || '',
    chamberOrBarName: row.chamber_or_bar_name || '',
    evidenceSummary: row.evidence_summary || '',
    reviewReason: row.review_reason || '',
    verificationStatus: row.verification_status,
    verifiedAt: row.verified_at || '',
    isPublished: row.is_published,
    isDemoExample: false,
    subscriptionStatus: row.subscription_status || 'active',
    subscriptionPaidAmount: row.subscription_paid_amount ?? 7900,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapDbReviewToDomain(row: DbReviewRow): ReviewItem {
  return {
    id: row.id,
    professionalId: row.professional_id,
    clientUserId: row.client_user_id,
    authorName: row.author_name,
    rating: row.rating,
    comment: row.comment,
    createdAt: row.created_at,
  };
}

export function mapDbSpecialtyToDomain(row: DbSpecialtyRow): SpecialtyItem {
  return {
    id: row.id,
    code: row.code,
    profession: row.profession,
    labelFr: row.label_fr,
    labelAr: row.label_ar,
    labelEn: row.label_en,
    isActive: row.is_active,
    updatedAt: row.updated_at,
  };
}
