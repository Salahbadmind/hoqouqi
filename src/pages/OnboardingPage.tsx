import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { formatSupabaseError, isSupabaseConfigured, supabase } from '@/src/integrations/supabase/client.ts';
import { ALGERIA_WILAYAS } from '@/src/data/algeria-wilayas.ts';
import {
  onboardingClientSchema,
  onboardingProfessionalSchema,
} from '@/src/lib/validation/schemas.ts';
import { useApp } from '@/src/providers/AppContext.tsx';
import { PublicLayout } from '@/src/layouts/PublicLayout.tsx';
import {
  Button,
  Card,
  ErrorState,
  Input,
  LoadingState,
  Select,
  Textarea,
} from '@/src/components/ui/Primitives.tsx';
import type { ProfessionCategory } from '@/src/types/domain.ts';

export function OnboardingPage() {
  const { authReady, sessionUser, userProfile, lang, t, specialties, refreshProfile, addToast } = useApp();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const intent = searchParams.get('intent') || sessionUser?.user_metadata?.intended_role;

  const [role, setRole] = useState<'client' | 'professional'>(
    intent === 'professional' ? 'professional' : 'client'
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Shared & minimal client fields
  const [displayName, setDisplayName] = useState(
    (sessionUser?.user_metadata?.full_name as string) || ''
  );
  const [wilayaCode, setWilayaCode] = useState('16');
  const [city, setCity] = useState('Alger Centre');

  // Professional fields
  const [category, setCategory] = useState<ProfessionCategory>('lawyer');
  const [officeName, setOfficeName] = useState('');
  const [officeAddress, setOfficeAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [registrationNumber, setRegistrationNumber] = useState('');
  const [chamberOrBarName, setChamberOrBarName] = useState('');
  const [consultationFee, setConsultationFee] = useState('5000 DA / consultation');
  const [workingHours, setWorkingHours] = useState('Dim – Jeu: 08:30 – 17:00');
  const [experienceYears, setExperienceYears] = useState('5');
  const [casesWon, setCasesWon] = useState('40');
  const [evidenceSummary, setEvidenceSummary] = useState('');
  const [selectedSpecialties, setSelectedSpecialties] = useState<string[]>(['civil_law']);
  const [selectedLanguages, setSelectedLanguages] = useState<('fr' | 'ar' | 'en')[]>(['fr', 'ar']);
  const [bio, setBio] = useState('');
  const [portfolioSummary, setPortfolioSummary] = useState('');
  const [remoteAvailable, setRemoteAvailable] = useState(true);
  const [inPersonAvailable, setInPersonAvailable] = useState(true);

  useEffect(() => {
    if (authReady && !sessionUser) {
      navigate('/auth', { replace: true });
    } else if (userProfile) {
      navigate(
        userProfile.role === 'professional' ? '/dashboard/profile' : '/professionals',
        { replace: true }
      );
    }
  }, [authReady, sessionUser, userProfile, navigate]);

  useEffect(() => {
    const firstCity = ALGERIA_WILAYAS.find((w) => w.code === wilayaCode)?.cities[0];
    if (firstCity) setCity(firstCity);
  }, [wilayaCode]);

  const scopedSpecialties = useMemo(() => {
    return specialties.filter((s) => s.isActive && s.profession === category);
  }, [specialties, category]);

  useEffect(() => {
    if (scopedSpecialties.length > 0) {
      setSelectedSpecialties([scopedSpecialties[0].code]);
    }
  }, [category, scopedSpecialties]);

  if (!authReady) {
    return (
      <PublicLayout>
        <LoadingState message={t.common.loading} />
      </PublicLayout>
    );
  }

  const toggleSpecialty = (code: string) => {
    setSelectedSpecialties((prev) =>
      prev.includes(code) ? prev.filter((item) => item !== code) : [...prev.slice(0, 9), code]
    );
  };

  const toggleLangOption = (l: 'fr' | 'ar' | 'en') => {
    setSelectedLanguages((prev) =>
      prev.includes(l) ? (prev.length > 1 ? prev.filter((x) => x !== l) : prev) : [...prev, l]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionUser) return;
    if (!isSupabaseConfigured) {
      setError('Configuration Supabase requise.');
      return;
    }
    setError('');

    const { data: sessionCheck } = await supabase.auth.getSession();
    if (!sessionCheck.session) {
      setError('Session expirée ou non confirmée. Veuillez vous reconnecter sur /auth.');
      return;
    }

    const uid = sessionCheck.session.user.id;
    const email = sessionCheck.session.user.email || 'user@example.com';

    if (role === 'client') {
      const parsed = onboardingClientSchema.safeParse({ displayName, wilayaCode });
      if (!parsed.success) {
        setError(parsed.error.issues[0]?.message || t.common.errorGeneric);
        return;
      }
      setSubmitting(true);
      try {
        const { data: existingProfile, error: selectProfErr } = await supabase
          .from('profiles')
          .select('id')
          .eq('id', uid)
          .maybeSingle();
        if (selectProfErr) throw selectProfErr;

        if (!existingProfile) {
          const { error: profErr } = await supabase.from('profiles').insert({
            id: uid,
            display_name: parsed.data.displayName,
            email,
            role: 'client',
            account_status: 'active',
            preferred_language: lang,
            wilaya_code: parsed.data.wilayaCode || '16',
          });
          if (profErr) throw profErr;
        } else {
          const { error: profErr } = await supabase
            .from('profiles')
            .update({
              display_name: parsed.data.displayName,
              preferred_language: lang,
              wilaya_code: parsed.data.wilayaCode || '16',
            })
            .eq('id', uid);
          if (profErr) throw profErr;
        }

        await refreshProfile();
        addToast('success', 'Profil client activé. Vous pouvez maintenant laisser des avis.');
        navigate('/professionals');
      } catch (err) {
        setError(formatSupabaseError(err, t.common.errorGeneric));
      } finally {
        setSubmitting(false);
      }
      return;
    }

    const parsed = onboardingProfessionalSchema.safeParse({
      category,
      fullName: displayName,
      officeName,
      wilayaCode,
      city,
      officeAddress,
      officePhone: phone,
      whatsappNumber,
      registrationNumber,
      chamberOrBarName,
      evidenceSummary,
      specialties: selectedSpecialties,
      languages: selectedLanguages,
      bio,
      portfolioSummary,
      remoteAvailable,
      inPersonAvailable,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || t.common.errorGeneric);
      return;
    }

    const wilayaMeta = ALGERIA_WILAYAS.find((w) => w.code === wilayaCode);

    setSubmitting(true);
    try {
      const { data: existingProfile, error: selectProfErr } = await supabase
        .from('profiles')
        .select('id')
        .eq('id', uid)
        .maybeSingle();
      if (selectProfErr) throw selectProfErr;

      if (!existingProfile) {
        const { error: profileErr } = await supabase.from('profiles').insert({
          id: uid,
          display_name: parsed.data.fullName,
          email,
          role: 'professional',
          account_status: 'active',
          preferred_language: lang,
          phone: parsed.data.officePhone,
          wilaya_code: parsed.data.wilayaCode,
          city: parsed.data.city,
        });
        if (profileErr) throw profileErr;
      } else {
        const { error: profileErr } = await supabase
          .from('profiles')
          .update({
            display_name: parsed.data.fullName,
            preferred_language: lang,
            phone: parsed.data.officePhone,
            wilaya_code: parsed.data.wilayaCode,
            city: parsed.data.city,
          })
          .eq('id', uid);
        if (profileErr) throw profileErr;
      }

      const proPayload = {
        category: parsed.data.category,
        full_name: parsed.data.fullName,
        office_name: parsed.data.officeName,
        wilaya_code: parsed.data.wilayaCode,
        city: parsed.data.city,
        lat: wilayaMeta?.lat ?? 36.75,
        lng: wilayaMeta?.lng ?? 3.05,
        specialties: parsed.data.specialties,
        languages: parsed.data.languages,
        bio: parsed.data.bio,
        portfolio_summary: parsed.data.portfolioSummary || '',
        office_address: parsed.data.officeAddress,
        office_phone: parsed.data.officePhone,
        whatsapp_number: whatsappNumber.trim(),
        consultation_fee: consultationFee.trim() || '5000 DA / consultation',
        working_hours: workingHours.trim() || 'Dim – Jeu: 08:30 – 17:00',
        experience_years: Math.max(0, parseInt(experienceYears, 10) || 1),
        cases_won: Math.max(0, parseInt(casesWon, 10) || 0),
        registration_number: parsed.data.registrationNumber,
        chamber_or_bar_name: parsed.data.chamberOrBarName,
        evidence_summary: parsed.data.evidenceSummary,
        remote_available: parsed.data.remoteAvailable,
        in_person_available: parsed.data.inPersonAvailable,
        is_available: true,
        is_published: true,
        subscription_status: 'active',
        subscription_paid_amount: 7900,
      };

      const { data: existingPro, error: selectProErr } = await supabase
        .from('professionals')
        .select('id')
        .eq('user_id', uid)
        .maybeSingle();
      if (selectProErr) throw selectProErr;

      if (!existingPro) {
        const { error: proErr } = await supabase.from('professionals').insert({
          user_id: uid,
          verification_status: 'pending',
          ...proPayload,
        });
        if (proErr) throw proErr;
      } else {
        const { error: proErr } = await supabase
          .from('professionals')
          .update(proPayload)
          .eq('user_id', uid);
        if (proErr) throw proErr;
      }

      await refreshProfile();
      addToast('success', 'Profil créé ! Ajoutez maintenant votre photo et complétez votre vitrine.');
      navigate('/dashboard/profile');
    } catch (err) {
      setError(formatSupabaseError(err, t.common.errorGeneric));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicLayout>
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
        <div className="space-y-1.5">
          <h1 className="font-serif-title text-3xl sm:text-4xl font-bold text-[#1C1B18] dark:text-[#F5F3EE]">
            {t.auth.onboardingTitle}
          </h1>
          <p className="text-sm text-[#1C1B18]/70 dark:text-[#F5F3EE]/70">
            Choisissez votre profil : inscription rapide pour les Clients, ou fiche complète pour les Professionnels du droit.
          </p>
        </div>

        {/* Role Selector (2 types only: Client vs Professional) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {([
            {
              id: 'client',
              title: t.auth.roleClient,
              desc: 'Inscription rapide : recherchez un professionnel et publiez vos avis clients.',
            },
            {
              id: 'professional',
              title: t.auth.roleProfessional,
              desc: 'Avocat, Notaire ou Huissier — créez votre page vitrine complète (7 900 DA/an).',
            },
          ] as const).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setRole(item.id)}
              className={`text-start rounded-none border p-5 transition-colors cursor-pointer space-y-1.5 ${
                role === item.id
                  ? 'border-[#1C1B18] bg-[#F2EFE9] dark:border-[#C4A257] dark:bg-[#24221E] shadow-[3px_3px_0px_#1C1B18] dark:shadow-[3px_3px_0px_#C4A257]'
                  : 'border-[rgba(28,27,24,0.16)] bg-white dark:border-[rgba(245,243,238,0.18)] dark:bg-[#1C1B18]'
              }`}
            >
              <p className="font-serif-title text-lg font-bold text-[#1C1B18] dark:text-[#F5F3EE]">
                {item.title}
              </p>
              <p className="text-xs text-[#1C1B18]/70 dark:text-[#F5F3EE]/70 leading-relaxed">
                {item.desc}
              </p>
            </button>
          ))}
        </div>

        <Card>
          <form onSubmit={handleSubmit} className="space-y-5">
            {error && <ErrorState message={error} />}

            {role === 'client' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-[#1C1B18]/80 dark:text-[#F5F3EE]/80">
                    Nom complet
                  </label>
                  <Input
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Ex: Amine Benmansour"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-[#1C1B18]/80 dark:text-[#F5F3EE]/80">
                    {t.common.wilaya} (optionnel)
                  </label>
                  <Select value={wilayaCode} onChange={(e) => setWilayaCode(e.target.value)}>
                    {ALGERIA_WILAYAS.map((w) => (
                      <option key={w.code} value={w.code}>
                        {w.code} — {lang === 'ar' ? w.nameAr : lang === 'en' ? w.nameEn : w.nameFr}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>
            ) : (
              <div className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-[#1C1B18]/80 dark:text-[#F5F3EE]/80">
                      {t.common.profession}
                    </label>
                    <Select
                      value={category}
                      onChange={(e) => setCategory(e.target.value as ProfessionCategory)}
                    >
                      <option value="lawyer">{t.professions.lawyer}</option>
                      <option value="notary">{t.professions.notary}</option>
                      <option value="bailiff">{t.professions.bailiff}</option>
                    </Select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-medium text-[#1C1B18]/80 dark:text-[#F5F3EE]/80">
                      Nom légal complet (ex: Me. Karim Benali)
                    </label>
                    <Input
                      required
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-medium text-[#1C1B18]/80 dark:text-[#F5F3EE]/80">
                      Nom du Cabinet / Étude
                    </label>
                    <Input
                      required
                      value={officeName}
                      onChange={(e) => setOfficeName(e.target.value)}
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-medium text-[#1C1B18]/80 dark:text-[#F5F3EE]/80">
                      {t.common.wilaya}
                    </label>
                    <Select value={wilayaCode} onChange={(e) => setWilayaCode(e.target.value)}>
                      {ALGERIA_WILAYAS.map((w) => (
                        <option key={w.code} value={w.code}>
                          {w.code} — {lang === 'ar' ? w.nameAr : lang === 'en' ? w.nameEn : w.nameFr}
                        </option>
                      ))}
                    </Select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-medium text-[#1C1B18]/80 dark:text-[#F5F3EE]/80">
                      {t.common.city}
                    </label>
                    <Input required value={city} onChange={(e) => setCity(e.target.value)} />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-medium text-[#1C1B18]/80 dark:text-[#F5F3EE]/80">
                      Téléphone du cabinet
                    </label>
                    <Input
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+213 21 ..."
                    />
                  </div>

                  <div className="space-y-1 sm:col-span-2">
                    <label className="text-xs font-medium text-[#1C1B18]/80 dark:text-[#F5F3EE]/80">
                      Adresse complète du cabinet
                    </label>
                    <Input
                      required
                      value={officeAddress}
                      onChange={(e) => setOfficeAddress(e.target.value)}
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-medium text-[#1C1B18]/80 dark:text-[#F5F3EE]/80">
                      Numéro WhatsApp
                    </label>
                    <Input
                      value={whatsappNumber}
                      onChange={(e) => setWhatsappNumber(e.target.value)}
                      placeholder="+213 550 ..."
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-medium text-[#1C1B18]/80 dark:text-[#F5F3EE]/80">
                      {t.dashboard.registrationNumber}
                    </label>
                    <Input
                      required
                      value={registrationNumber}
                      onChange={(e) => setRegistrationNumber(e.target.value)}
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-medium text-[#1C1B18]/80 dark:text-[#F5F3EE]/80">
                      {t.dashboard.chamberName}
                    </label>
                    <Input
                      required
                      value={chamberOrBarName}
                      onChange={(e) => setChamberOrBarName(e.target.value)}
                      placeholder="Barreau d'Alger / Chambre..."
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-medium text-[#1C1B18]/80 dark:text-[#F5F3EE]/80">
                      Tarif / Honoraires
                    </label>
                    <Input
                      value={consultationFee}
                      onChange={(e) => setConsultationFee(e.target.value)}
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-medium text-[#1C1B18]/80 dark:text-[#F5F3EE]/80">
                      Horaires d’ouverture
                    </label>
                    <Input
                      value={workingHours}
                      onChange={(e) => setWorkingHours(e.target.value)}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-[#1C1B18]/80 dark:text-[#F5F3EE]/80">
                        Années d’exp.
                      </label>
                      <Input
                        type="number"
                        min="0"
                        max="60"
                        value={experienceYears}
                        onChange={(e) => setExperienceYears(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-[#1C1B18]/80 dark:text-[#F5F3EE]/80">
                        Affaires gagnées
                      </label>
                      <Input
                        type="number"
                        min="0"
                        value={casesWon}
                        onChange={(e) => setCasesWon(e.target.value)}
                      />
                    </div>
                  </div>
                </div>

                <div className="border border-[#9A7B38] dark:border-[#C4A257] bg-[#F2EFE9] dark:bg-[#24221E] p-4 flex items-center justify-between gap-4 text-xs">
                  <div className="space-y-0.5">
                    <p className="font-bold text-[#1C1B18] dark:text-[#F5F3EE]">
                      Abonnement Annuel Professionnel
                    </p>
                    <p className="text-[#1C1B18]/70 dark:text-[#F5F3EE]/70">
                      Page vitrine dédiée, photo de profil optimisée, portfolio, géolocalisation et contacts directs.
                    </p>
                  </div>
                  <span className="font-serif-title text-xl font-bold text-[#9A7B38] dark:text-[#C4A257] tabular-nums whitespace-nowrap">
                    7 900 DA / an
                  </span>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[#1C1B18]/80 dark:text-[#F5F3EE]/80">
                    {t.common.specialty} ({t.professions[category]})
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {scopedSpecialties.map((sp) => {
                      const active = selectedSpecialties.includes(sp.code);
                      return (
                        <button
                          key={sp.id}
                          type="button"
                          onClick={() => toggleSpecialty(sp.code)}
                          className={`px-3 py-1.5 text-xs rounded-none border cursor-pointer ${
                            active
                              ? 'bg-[#1C1B18] text-[#F9F8F5] border-[#1C1B18] dark:bg-[#C4A257] dark:text-[#141311] dark:border-[#C4A257]'
                              : 'bg-white text-[#1C1B18] border-[rgba(28,27,24,0.2)] dark:bg-[#1C1B18] dark:text-[#F5F3EE] dark:border-[rgba(245,243,238,0.2)]'
                          }`}
                        >
                          {lang === 'ar' ? sp.labelAr : lang === 'en' ? sp.labelEn : sp.labelFr}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[#1C1B18]/80 dark:text-[#F5F3EE]/80">
                    {t.common.languages}
                  </label>
                  <div className="flex gap-2">
                    {(['fr', 'ar', 'en'] as const).map((code) => (
                      <button
                        key={code}
                        type="button"
                        onClick={() => toggleLangOption(code)}
                        className={`px-3 py-1.5 text-xs font-mono-label rounded-none border cursor-pointer ${
                          selectedLanguages.includes(code)
                            ? 'bg-[#1C1B18] text-[#F9F8F5] border-[#1C1B18] dark:bg-[#C4A257] dark:text-[#141311] dark:border-[#C4A257]'
                            : 'bg-white text-[#1C1B18] border-[rgba(28,27,24,0.2)] dark:bg-[#1C1B18] dark:text-[#F5F3EE] dark:border-[rgba(245,243,238,0.2)]'
                        }`}
                      >
                        {code.toUpperCase()}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap gap-5 text-xs">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={remoteAvailable}
                      onChange={(e) => setRemoteAvailable(e.target.checked)}
                    />
                    <span>{t.common.remote}</span>
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={inPersonAvailable}
                      onChange={(e) => setInPersonAvailable(e.target.checked)}
                    />
                    <span>{t.common.inPerson}</span>
                  </label>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-[#1C1B18]/80 dark:text-[#F5F3EE]/80">
                    Description de carrière & Présentation
                  </label>
                  <Textarea
                    required
                    rows={3}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    minLength={10}
                    placeholder="Présentez votre parcours, votre juridiction et votre approche..."
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-[#1C1B18]/80 dark:text-[#F5F3EE]/80">
                    Portfolio / Réalisations & Affaires notables
                  </label>
                  <Textarea
                    rows={3}
                    value={portfolioSummary}
                    onChange={(e) => setPortfolioSummary(e.target.value)}
                    placeholder="Listez vos dossiers marquants, diplômes et domaines d'expertise..."
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-[#1C1B18]/80 dark:text-[#F5F3EE]/80">
                    {t.dashboard.evidenceSummary}
                  </label>
                  <Textarea
                    required
                    rows={2}
                    value={evidenceSummary}
                    onChange={(e) => setEvidenceSummary(e.target.value)}
                    minLength={5}
                    placeholder="Référence carte professionnelle / arrêté ministériel..."
                  />
                </div>
              </div>
            )}

            <Button type="submit" loading={submitting} className="w-full sm:w-auto">
              {role === 'client' ? 'Activer mon compte Client' : 'Créer ma page Professionnelle'}
            </Button>
          </form>
        </Card>
      </div>
    </PublicLayout>
  );
}
