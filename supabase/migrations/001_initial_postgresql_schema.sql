-- ============================================================================
-- AL-MIZAN LEGAL — SUPABASE POSTGRESQL SCHEMA & ROW LEVEL SECURITY (RLS)
-- Paste and run this entire script once in the Supabase SQL Editor.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. PROFILES TABLE (linked 1:1 with auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name VARCHAR(120) NOT NULL,
  email VARCHAR(254) NOT NULL,
  role VARCHAR(24) NOT NULL DEFAULT 'client' CHECK (role IN ('client', 'professional', 'admin')),
  account_status VARCHAR(24) NOT NULL DEFAULT 'active' CHECK (account_status IN ('active', 'pending', 'suspended')),
  preferred_language VARCHAR(4) NOT NULL DEFAULT 'fr' CHECK (preferred_language IN ('fr', 'ar', 'en')),
  phone VARCHAR(40) DEFAULT '',
  wilaya_code VARCHAR(4) DEFAULT '16',
  city VARCHAR(100) DEFAULT '',
  notify_email BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. WILAYAS (58 Algerian Provinces)
CREATE TABLE IF NOT EXISTS public.wilayas (
  code VARCHAR(4) PRIMARY KEY,
  name_fr VARCHAR(100) NOT NULL,
  name_ar VARCHAR(100) NOT NULL,
  name_en VARCHAR(100) NOT NULL,
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL
);

-- 3. SPECIALTIES (Regulated Scopes by Profession)
CREATE TABLE IF NOT EXISTS public.specialties (
  id VARCHAR(64) PRIMARY KEY,
  code VARCHAR(80) UNIQUE NOT NULL,
  profession VARCHAR(24) NOT NULL CHECK (profession IN ('lawyer', 'notary', 'bailiff')),
  label_fr VARCHAR(140) NOT NULL,
  label_ar VARCHAR(140) NOT NULL,
  label_en VARCHAR(140) NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. PROFESSIONALS (Lawyers, Notaries, Bailiffs public showcase & credentials)
CREATE TABLE IF NOT EXISTS public.professionals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  category VARCHAR(24) NOT NULL CHECK (category IN ('lawyer', 'notary', 'bailiff')),
  full_name VARCHAR(120) NOT NULL,
  office_name VARCHAR(160) NOT NULL,
  wilaya_code VARCHAR(4) NOT NULL REFERENCES public.wilayas(code),
  city VARCHAR(100) NOT NULL,
  lat DOUBLE PRECISION,
  lng DOUBLE PRECISION,
  specialties TEXT[] NOT NULL DEFAULT '{}',
  languages TEXT[] NOT NULL DEFAULT ARRAY['fr', 'ar'],
  bio TEXT NOT NULL DEFAULT '',
  portfolio_summary TEXT NOT NULL DEFAULT '',
  avatar_url TEXT DEFAULT '',
  office_address VARCHAR(300) DEFAULT '',
  office_phone VARCHAR(40) DEFAULT '',
  whatsapp_number VARCHAR(40) DEFAULT '',
  consultation_fee VARCHAR(120) DEFAULT '5000 DA / consultation',
  working_hours VARCHAR(160) DEFAULT 'Dim – Jeu: 08:30 – 17:00',
  experience_years INTEGER NOT NULL DEFAULT 1 CHECK (experience_years >= 0 AND experience_years <= 70),
  cases_won INTEGER NOT NULL DEFAULT 0 CHECK (cases_won >= 0),
  social_links JSONB NOT NULL DEFAULT '{}'::jsonb,
  remote_available BOOLEAN NOT NULL DEFAULT TRUE,
  in_person_available BOOLEAN NOT NULL DEFAULT TRUE,
  is_available BOOLEAN NOT NULL DEFAULT TRUE,
  registration_number VARCHAR(80) NOT NULL DEFAULT '',
  chamber_or_bar_name VARCHAR(160) NOT NULL DEFAULT '',
  evidence_summary TEXT DEFAULT '',
  verification_status VARCHAR(32) NOT NULL DEFAULT 'pending'
    CHECK (verification_status IN ('not_submitted', 'pending', 'under_review', 'more_info_required', 'approved', 'rejected', 'suspended')),
  review_reason TEXT DEFAULT '',
  verified_at VARCHAR(32) DEFAULT '',
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  subscription_status VARCHAR(32) NOT NULL DEFAULT 'active' CHECK (subscription_status IN ('active', 'pending', 'expired')),
  subscription_paid_amount INTEGER NOT NULL DEFAULT 7900,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. CLIENT REVIEWS (Authenticated Client accounts only)
CREATE TABLE IF NOT EXISTS public.reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  professional_id UUID NOT NULL REFERENCES public.professionals(id) ON DELETE CASCADE,
  client_user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  author_name VARCHAR(120) NOT NULL,
  rating SMALLINT NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment TEXT NOT NULL CHECK (char_length(comment) >= 4 AND char_length(comment) <= 2000),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. CONTACT MESSAGES
CREATE TABLE IF NOT EXISTS public.contact_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(120) NOT NULL,
  email VARCHAR(254) NOT NULL,
  subject VARCHAR(160) NOT NULL,
  message TEXT NOT NULL,
  language VARCHAR(4) NOT NULL DEFAULT 'fr',
  status VARCHAR(24) NOT NULL DEFAULT 'new',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. REGULATORY FEATURE FLAGS
CREATE TABLE IF NOT EXISTS public.feature_flags (
  key VARCHAR(80) PRIMARY KEY,
  enabled BOOLEAN NOT NULL DEFAULT FALSE,
  requires_legal_review BOOLEAN NOT NULL DEFAULT TRUE,
  legal_review_approved BOOLEAN NOT NULL DEFAULT FALSE,
  description TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. AUDIT LOGS
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_uid UUID NOT NULL,
  actor_email VARCHAR(254) DEFAULT '',
  action VARCHAR(120) NOT NULL,
  target_collection VARCHAR(80) NOT NULL,
  target_id VARCHAR(128),
  details TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- UPDATED_AT TRIGGER
CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

DROP TRIGGER IF EXISTS trg_professionals_updated_at ON public.professionals;
CREATE TRIGGER trg_professionals_updated_at
  BEFORE UPDATE ON public.professionals
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- SECURITY HELPERS (SECURITY DEFINER avoids RLS recursion on self-lookups)
CREATE OR REPLACE FUNCTION public.is_platform_admin()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$$;

CREATE OR REPLACE FUNCTION public.get_my_profile_role()
RETURNS TEXT
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid() LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.get_my_profile_status()
RETURNS TEXT
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT account_status FROM public.profiles WHERE id = auth.uid() LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.get_my_pro_verification_status()
RETURNS TEXT
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT verification_status FROM public.professionals WHERE user_id = auth.uid() LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.get_my_pro_verified_at()
RETURNS TEXT
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT COALESCE(verified_at, '') FROM public.professionals WHERE user_id = auth.uid() LIMIT 1;
$$;

-- ============================================================================
-- EXPLICIT POSTGRESQL GRANTS (required for Supabase PostgREST API roles)
-- ============================================================================
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT ALL PRIVILEGES ON ALL FUNCTIONS IN SCHEMA public TO service_role;

GRANT SELECT, INSERT, UPDATE ON TABLE public.profiles TO authenticated;
GRANT SELECT ON TABLE public.wilayas TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.specialties TO authenticated;
GRANT SELECT ON TABLE public.specialties TO anon;
GRANT SELECT ON TABLE public.professionals TO anon, authenticated;
GRANT INSERT, UPDATE ON TABLE public.professionals TO authenticated;
GRANT SELECT ON TABLE public.reviews TO anon, authenticated;
GRANT INSERT, DELETE ON TABLE public.reviews TO authenticated;
GRANT SELECT ON TABLE public.feature_flags TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.feature_flags TO authenticated;
GRANT INSERT ON TABLE public.contact_messages TO anon, authenticated;
GRANT SELECT, UPDATE ON TABLE public.contact_messages TO authenticated;
GRANT SELECT, INSERT ON TABLE public.audit_logs TO authenticated;

GRANT EXECUTE ON FUNCTION public.is_platform_admin() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_my_profile_role() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_my_profile_status() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_my_pro_verification_status() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_my_pro_verified_at() TO anon, authenticated;

-- ============================================================================
-- ENABLE ROW LEVEL SECURITY (RLS)
-- ============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wilayas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.specialties ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.professionals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.feature_flags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- PROFILES POLICIES
DROP POLICY IF EXISTS "profiles_select_own_or_admin" ON public.profiles;
CREATE POLICY "profiles_select_own_or_admin" ON public.profiles
  FOR SELECT USING (auth.uid() = id OR public.is_platform_admin());

DROP POLICY IF EXISTS "profiles_insert_self_no_admin" ON public.profiles;
CREATE POLICY "profiles_insert_self_no_admin" ON public.profiles
  FOR INSERT WITH CHECK (
    auth.uid() = id
    AND role IN ('client', 'professional')
    AND account_status IN ('active', 'pending')
  );

DROP POLICY IF EXISTS "profiles_update_own_safe" ON public.profiles;
CREATE POLICY "profiles_update_own_safe" ON public.profiles
  FOR UPDATE USING (auth.uid() = id OR public.is_platform_admin())
  WITH CHECK (
    public.is_platform_admin()
    OR (
      auth.uid() = id
      AND role = COALESCE(public.get_my_profile_role(), role)
      AND account_status = COALESCE(public.get_my_profile_status(), account_status)
    )
  );

-- WILAYAS & SPECIALTIES & FEATURE FLAGS POLICIES
DROP POLICY IF EXISTS "wilayas_public_read" ON public.wilayas;
CREATE POLICY "wilayas_public_read" ON public.wilayas FOR SELECT USING (TRUE);

DROP POLICY IF EXISTS "specialties_public_read" ON public.specialties;
CREATE POLICY "specialties_public_read" ON public.specialties FOR SELECT USING (TRUE);

DROP POLICY IF EXISTS "specialties_admin_write" ON public.specialties;
CREATE POLICY "specialties_admin_write" ON public.specialties
  FOR ALL USING (public.is_platform_admin()) WITH CHECK (public.is_platform_admin());

DROP POLICY IF EXISTS "feature_flags_public_read" ON public.feature_flags;
CREATE POLICY "feature_flags_public_read" ON public.feature_flags FOR SELECT USING (TRUE);

DROP POLICY IF EXISTS "feature_flags_admin_write" ON public.feature_flags;
CREATE POLICY "feature_flags_admin_write" ON public.feature_flags
  FOR ALL USING (public.is_platform_admin()) WITH CHECK (public.is_platform_admin());

-- PROFESSIONALS POLICIES (Owner edits profile; non-admin cannot self-approve)
DROP POLICY IF EXISTS "professionals_public_or_owner_read" ON public.professionals;
CREATE POLICY "professionals_public_or_owner_read" ON public.professionals
  FOR SELECT USING (
    is_published = TRUE
    OR auth.uid() = user_id
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS "professionals_insert_owner_pending" ON public.professionals;
CREATE POLICY "professionals_insert_owner_pending" ON public.professionals
  FOR INSERT WITH CHECK (
    auth.uid() = user_id
    AND verification_status IN ('not_submitted', 'pending')
    AND (verified_at IS NULL OR verified_at = '')
  );

DROP POLICY IF EXISTS "professionals_update_owner_or_admin" ON public.professionals;
CREATE POLICY "professionals_update_owner_or_admin" ON public.professionals
  FOR UPDATE USING (auth.uid() = user_id OR public.is_platform_admin())
  WITH CHECK (
    public.is_platform_admin()
    OR (
      auth.uid() = user_id
      AND verification_status = COALESCE(public.get_my_pro_verification_status(), verification_status)
      AND COALESCE(verified_at, '') = COALESCE(public.get_my_pro_verified_at(), '')
    )
  );

-- REVIEWS POLICIES (Public read; client-only insert)
DROP POLICY IF EXISTS "reviews_public_read" ON public.reviews;
CREATE POLICY "reviews_public_read" ON public.reviews FOR SELECT USING (TRUE);

DROP POLICY IF EXISTS "reviews_client_insert" ON public.reviews;
CREATE POLICY "reviews_client_insert" ON public.reviews
  FOR INSERT WITH CHECK (
    auth.uid() = client_user_id
    AND EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.role = 'client'
    )
  );

DROP POLICY IF EXISTS "reviews_delete_owner_or_admin" ON public.reviews;
CREATE POLICY "reviews_delete_owner_or_admin" ON public.reviews
  FOR DELETE USING (auth.uid() = client_user_id OR public.is_platform_admin());

-- CONTACT MESSAGES & AUDIT LOGS POLICIES
DROP POLICY IF EXISTS "contact_messages_public_insert" ON public.contact_messages;
CREATE POLICY "contact_messages_public_insert" ON public.contact_messages
  FOR INSERT WITH CHECK (TRUE);

DROP POLICY IF EXISTS "contact_messages_admin_read" ON public.contact_messages;
CREATE POLICY "contact_messages_admin_read" ON public.contact_messages
  FOR SELECT USING (public.is_platform_admin());

DROP POLICY IF EXISTS "audit_logs_admin_only" ON public.audit_logs;
CREATE POLICY "audit_logs_admin_only" ON public.audit_logs
  FOR ALL USING (public.is_platform_admin()) WITH CHECK (public.is_platform_admin());

-- ============================================================================
-- SEED DATA: 58 WILAYAS, 18 SPECIALTIES, FEATURE FLAGS
-- ============================================================================
INSERT INTO public.wilayas (code, name_fr, name_ar, name_en, lat, lng) VALUES
  ('01', 'Adrar', 'أدرار', 'Adrar', 27.8742, -0.2939),
  ('02', 'Chlef', 'الشلف', 'Chlef', 36.1652, 1.3345),
  ('03', 'Laghouat', 'الأغواط', 'Laghouat', 33.8000, 2.8651),
  ('04', 'Oum El Bouaghi', 'أم البواقي', 'Oum El Bouaghi', 35.8754, 7.1135),
  ('05', 'Batna', 'باتنة', 'Batna', 35.5559, 6.1741),
  ('06', 'Béjaïa', 'بجاية', 'Bejaia', 36.7509, 5.0567),
  ('07', 'Biskra', 'بسكرة', 'Biskra', 34.8504, 5.7280),
  ('08', 'Béchar', 'بشار', 'Bechar', 31.6167, -2.2167),
  ('09', 'Blida', 'البليدة', 'Blida', 36.4700, 2.8277),
  ('10', 'Bouira', 'البويرة', 'Bouira', 36.3749, 3.9020),
  ('11', 'Tamanrasset', 'تمنراست', 'Tamanrasset', 22.7850, 5.5228),
  ('12', 'Tébessa', 'تبسة', 'Tebessa', 35.4042, 8.1242),
  ('13', 'Tlemcen', 'تلمسان', 'Tlemcen', 34.8783, -1.3150),
  ('14', 'Tiaret', 'تيارت', 'Tiaret', 35.3710, 1.3170),
  ('15', 'Tizi Ouzou', 'تيزي وزو', 'Tizi Ouzou', 36.7118, 4.0459),
  ('16', 'Alger', 'الجزائر', 'Algiers', 36.7538, 3.0588),
  ('17', 'Djelfa', 'الجلفة', 'Djelfa', 34.6728, 3.2630),
  ('18', 'Jijel', 'جيجل', 'Jijel', 36.8205, 5.7667),
  ('19', 'Sétif', 'سطيف', 'Setif', 36.1911, 5.4137),
  ('20', 'Saïda', 'سعيدة', 'Saida', 34.8303, 0.1517),
  ('21', 'Skikda', 'سكيكدة', 'Skikda', 36.8762, 6.9092),
  ('22', 'Sidi Bel Abbès', 'سيدي بلعباس', 'Sidi Bel Abbes', 35.1899, -0.6308),
  ('23', 'Annaba', 'عنابة', 'Annaba', 36.9000, 7.7667),
  ('24', 'Guelma', 'قالمة', 'Guelma', 36.4621, 7.4261),
  ('25', 'Constantine', 'قسنطينة', 'Constantine', 36.3650, 6.6147),
  ('26', 'Médéa', 'المدية', 'Medea', 36.2642, 2.7539),
  ('27', 'Mostaganem', 'مستغانم', 'Mostaganem', 35.9311, 0.0892),
  ('28', 'M’Sila', 'المسيلة', 'M’Sila', 35.7058, 4.5419),
  ('29', 'Mascara', 'معسكر', 'Mascara', 35.3966, 0.1403),
  ('30', 'Ouargla', 'ورقلة', 'Ouargla', 31.9493, 5.3250),
  ('31', 'Oran', 'وهران', 'Oran', 35.6969, -0.6331),
  ('32', 'El Bayadh', 'البيض', 'El Bayadh', 33.6832, 1.0193),
  ('33', 'Illizi', 'إليزي', 'Illizi', 26.5050, 8.4820),
  ('34', 'Bordj Bou Arréridj', 'برج بوعريريج', 'Bordj Bou Arreridj', 36.0732, 4.7611),
  ('35', 'Boumerdès', 'بومرداس', 'Boumerdes', 36.7594, 3.4772),
  ('36', 'El Tarf', 'الطارف', 'El Tarf', 36.7672, 8.3138),
  ('37', 'Tindouf', 'تندوف', 'Tindouf', 27.6711, -8.1474),
  ('38', 'Tissemsilt', 'تيسمسيلت', 'Tissemsilt', 35.6072, 1.8108),
  ('39', 'El Oued', 'الوادي', 'El Oued', 33.3683, 6.8674),
  ('40', 'Khenchela', 'خنشلة', 'Khenchela', 35.4358, 7.1433),
  ('41', 'Souk Ahras', 'سوق أهراس', 'Souk Ahras', 36.2864, 7.9511),
  ('42', 'Tipaza', 'تيبازة', 'Tipaza', 36.5897, 2.4475),
  ('43', 'Mila', 'ميلة', 'Mila', 36.4503, 6.2644),
  ('44', 'Aïn Defla', 'عين الدفلى', 'Ain Defla', 36.2640, 1.9679),
  ('45', 'Naâma', 'النعامة', 'Naama', 33.2667, -0.3167),
  ('46', 'Aïn Témouchent', 'عين تموشنت', 'Ain Temouchent', 35.2975, -1.1404),
  ('47', 'Ghardaïa', 'غرداية', 'Ghardaia', 32.4909, 3.6735),
  ('48', 'Relizane', 'غليزان', 'Relizane', 35.7373, 0.5560),
  ('49', 'Timimoun', 'تيميمون', 'Timimoun', 29.2639, 0.2310),
  ('50', 'Bordj Badji Mokhtar', 'برج باجي مختار', 'Bordj Badji Mokhtar', 21.3289, 0.9469),
  ('51', 'Ouled Djellal', 'أولاد جلال', 'Ouled Djellal', 34.4167, 5.0667),
  ('52', 'Béni Abbès', 'بني عباس', 'Beni Abbes', 30.1322, -2.1669),
  ('53', 'In Salah', 'عين صالح', 'In Salah', 27.1935, 2.4607),
  ('54', 'In Guezzam', 'عين قزام', 'In Guezzam', 19.5686, 5.7722),
  ('55', 'Touggourt', 'تقرت', 'Touggourt', 33.1053, 6.0580),
  ('56', 'Djanet', 'جانت', 'Djanet', 24.5542, 9.4844),
  ('57', 'El M’Ghair', 'المغير', 'El M’Ghair', 33.9506, 5.9242),
  ('58', 'El Meniaa', 'المنيعة', 'El Meniaa', 30.5792, 2.8794)
ON CONFLICT (code) DO NOTHING;

INSERT INTO public.specialties (id, code, profession, label_fr, label_ar, label_en, is_active) VALUES
  ('sp_civil', 'civil_law', 'lawyer', 'Droit civil', 'القانون المدني', 'Civil law', TRUE),
  ('sp_commercial', 'commercial_law', 'lawyer', 'Droit commercial', 'القانون التجاري', 'Commercial law', TRUE),
  ('sp_business', 'business_law', 'lawyer', 'Droit des affaires', 'قانون الأعمال', 'Business law', TRUE),
  ('sp_employment', 'employment_law', 'lawyer', 'Droit du travail', 'قانون العمل', 'Employment law', TRUE),
  ('sp_family', 'family_law', 'lawyer', 'Droit de la famille', 'قانون الأسرة', 'Family law', TRUE),
  ('sp_property', 'property_law', 'lawyer', 'Droit immobilier & foncier', 'القانون العقاري', 'Property law', TRUE),
  ('sp_admin', 'administrative_law', 'lawyer', 'Droit administratif', 'القانون الإداري', 'Administrative law', TRUE),
  ('sp_criminal', 'criminal_defense', 'lawyer', 'Défense pénale', 'الدفاع الجزائي', 'Criminal defense', TRUE),
  ('sp_tax', 'tax_law', 'lawyer', 'Fiscalité & contentieux fiscal', 'المنازعات الجبائية', 'Tax-related legal matters', TRUE),
  ('sp_notary_real_estate', 'property_deeds', 'notary', 'Actes immobiliers & fonciers', 'العقود العقارية', 'Property and real-estate deeds', TRUE),
  ('sp_notary_inheritance', 'inheritance_deeds', 'notary', 'Successions & partage (Faraïd)', 'الفريضة وعقود الميراث', 'Inheritance and succession deeds', TRUE),
  ('sp_notary_company', 'company_acts', 'notary', 'Statuts & actes de sociétés', 'عقود تأسيس وتعديل الشركات', 'Company-related notarial acts', TRUE),
  ('sp_notary_poa', 'powers_of_attorney', 'notary', 'Procurations officielles', 'الوكالات الرسمية', 'Powers of attorney', TRUE),
  ('sp_notary_auth', 'notarial_authentication', 'notary', 'Authentification & actes divers', 'التصديق وتوثيق المحررات', 'Authentication and authorized acts', TRUE),
  ('sp_bailiff_service', 'service_of_documents', 'bailiff', 'Signification d’actes & exploits', 'تبليغ المحررات القضائية', 'Service of judicial documents', TRUE),
  ('sp_bailiff_findings', 'official_findings', 'bailiff', 'Procès-verbaux de constat', 'محاضر المعاينة الرسمية', 'Official findings (Constats)', TRUE),
  ('sp_bailiff_enforcement', 'enforcement_procedures', 'bailiff', 'Exécution des décisions de justice', 'تنفيذ الأحكام القضائية', 'Enforcement procedures', TRUE),
  ('sp_bailiff_duties', 'judicial_officer_duties', 'bailiff', 'Missions réglementées d’huissier', 'المهام القانونية للمحضر القضائي', 'Authorized judicial-officer duties', TRUE)
ON CONFLICT (code) DO NOTHING;

INSERT INTO public.feature_flags (key, enabled, requires_legal_review, legal_review_approved, description) VALUES
  ('lawyer_advertising', FALSE, TRUE, FALSE, 'Promotional advertising for lawyers (disabled pending regulatory review).'),
  ('paid_ranking', FALSE, TRUE, FALSE, 'Paid search ranking or featured placement (disabled pending legal review).'),
  ('public_reviews', TRUE, FALSE, TRUE, 'Client account reviews on professional profile pages.'),
  ('lead_selling', FALSE, TRUE, FALSE, 'Automated lead selling or bidding (disabled).'),
  ('commission_payments', FALSE, TRUE, FALSE, 'Platform commissions on legal fees (disabled).')
ON CONFLICT (key) DO NOTHING;

-- ============================================================================
-- BOOTSTRAP ADMIN ROLE (Grants 'admin' role in DB to the owner email only)
-- ============================================================================
INSERT INTO public.profiles (id, display_name, email, role, account_status, preferred_language)
SELECT
  id,
  COALESCE(raw_user_meta_data ->> 'full_name', 'Administrateur Al-Mizan'),
  email,
  'admin',
  'active',
  'fr'
FROM auth.users
WHERE LOWER(email) = 'sbouragbi@gmail.com'
ON CONFLICT (id) DO UPDATE
  SET role = 'admin',
      account_status = 'active';
