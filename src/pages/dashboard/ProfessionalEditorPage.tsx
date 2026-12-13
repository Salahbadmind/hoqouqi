import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Camera, ExternalLink, MapPin, Upload } from 'lucide-react';
import { formatSupabaseError, isSupabaseConfigured, supabase } from '@/src/integrations/supabase/client.ts';
import { uploadAvatarToCloudflareR2 } from '@/src/lib/media/avatarUpload.ts';
import { ALGERIA_WILAYAS } from '@/src/data/algeria-wilayas.ts';
import { useApp } from '@/src/providers/AppContext.tsx';
import { DashboardLayout } from '@/src/layouts/DashboardLayout.tsx';
import { AlgeriaMap } from '@/src/features/discovery/AlgeriaMap.tsx';
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  Input,
  Select,
  StatusLabel,
  Textarea,
} from '@/src/components/ui/Primitives.tsx';
import type { ProfessionCategory } from '@/src/types/domain.ts';

export function ProfessionalEditorPage() {
  const {
    sessionUser,
    professionalProfile,
    lang,
    t,
    specialties,
    refreshProfile,
    addToast,
  } = useApp();

  const [category, setCategory] = useState<ProfessionCategory>('lawyer');
  const [fullName, setFullName] = useState('');
  const [officeName, setOfficeName] = useState('');
  const [wilayaCode, setWilayaCode] = useState('16');
  const [city, setCity] = useState('');
  const [officeAddress, setOfficeAddress] = useState('');
  const [lat, setLat] = useState('36.7538');
  const [lng, setLng] = useState('3.0588');
  const [officePhone, setOfficePhone] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [consultationFee, setConsultationFee] = useState('');
  const [workingHours, setWorkingHours] = useState('');
  const [experienceYears, setExperienceYears] = useState('1');
  const [casesWon, setCasesWon] = useState('0');
  const [bio, setBio] = useState('');
  const [portfolioSummary, setPortfolioSummary] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [facebookUrl, setFacebookUrl] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [selectedSpecialties, setSelectedSpecialties] = useState<string[]>([]);
  const [selectedLanguages, setSelectedLanguages] = useState<('fr' | 'ar' | 'en')[]>(['fr', 'ar']);
  const [isAvailable, setIsAvailable] = useState(true);
  const [remoteAvailable, setRemoteAvailable] = useState(true);
  const [inPersonAvailable, setInPersonAvailable] = useState(true);

  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!professionalProfile) return;
    setCategory(professionalProfile.category);
    setFullName(professionalProfile.fullName);
    setOfficeName(professionalProfile.officeName);
    setWilayaCode(professionalProfile.wilayaCode);
    setCity(professionalProfile.city);
    setOfficeAddress(professionalProfile.officeAddress || '');
    setLat(typeof professionalProfile.lat === 'number' ? String(professionalProfile.lat) : '36.7538');
    setLng(typeof professionalProfile.lng === 'number' ? String(professionalProfile.lng) : '3.0588');
    setOfficePhone(professionalProfile.officePhone || '');
    setWhatsappNumber(professionalProfile.whatsappNumber || '');
    setConsultationFee(professionalProfile.consultationFee || '');
    setWorkingHours(professionalProfile.workingHours || '');
    setExperienceYears(String(professionalProfile.experienceYears ?? 1));
    setCasesWon(String(professionalProfile.casesWon ?? 0));
    setBio(professionalProfile.bio || '');
    setPortfolioSummary(professionalProfile.portfolioSummary || '');
    setAvatarUrl(professionalProfile.avatarUrl || '');
    setLinkedinUrl(professionalProfile.socialLinks?.linkedin || '');
    setFacebookUrl(professionalProfile.socialLinks?.facebook || '');
    setWebsiteUrl(professionalProfile.socialLinks?.website || '');
    setSelectedSpecialties(professionalProfile.specialties || []);
    setSelectedLanguages(professionalProfile.languages || ['fr', 'ar']);
    setIsAvailable(professionalProfile.isAvailable ?? true);
    setRemoteAvailable(professionalProfile.remoteAvailable ?? true);
    setInPersonAvailable(professionalProfile.inPersonAvailable ?? true);
  }, [professionalProfile]);

  const scopedSpecialties = useMemo(() => {
    return specialties.filter((s) => s.isActive && s.profession === category);
  }, [specialties, category]);

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !professionalProfile || !sessionUser) return;
    setUploadError('');
    setUploadingAvatar(true);
    try {
      const uploaded = await uploadAvatarToCloudflareR2(file);
      const { error } = await supabase
        .from('professionals')
        .update({ avatar_url: uploaded.url })
        .eq('id', professionalProfile.id);
      if (error) throw error;

      setAvatarUrl(uploaded.url);
      await refreshProfile();
      addToast(
        'success',
        `Photo optimisée en WebP (${Math.round(uploaded.bytes / 1024)} Ko) enregistrée sur Cloudflare R2.`
      );
    } catch (err) {
      const msg = formatSupabaseError(err, t.common.errorGeneric);
      setUploadError(msg);
      addToast('error', msg);
    } finally {
      setUploadingAvatar(false);
      e.target.value = '';
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!professionalProfile || !sessionUser || !isSupabaseConfigured) return;

    setSaving(true);
    try {
      const parsedLat = parseFloat(lat);
      const parsedLng = parseFloat(lng);

      const { error } = await supabase
        .from('professionals')
        .update({
          category,
          full_name: fullName.trim(),
          office_name: officeName.trim(),
          wilaya_code: wilayaCode,
          city: city.trim(),
          office_address: officeAddress.trim(),
          lat: Number.isFinite(parsedLat) ? parsedLat : null,
          lng: Number.isFinite(parsedLng) ? parsedLng : null,
          office_phone: officePhone.trim(),
          whatsapp_number: whatsappNumber.trim(),
          consultation_fee: consultationFee.trim(),
          working_hours: workingHours.trim(),
          experience_years: Math.max(0, parseInt(experienceYears, 10) || 0),
          cases_won: Math.max(0, parseInt(casesWon, 10) || 0),
          bio: bio.trim(),
          portfolio_summary: portfolioSummary.trim(),
          social_links: {
            ...(linkedinUrl.trim() ? { linkedin: linkedinUrl.trim() } : {}),
            ...(facebookUrl.trim() ? { facebook: facebookUrl.trim() } : {}),
            ...(websiteUrl.trim() ? { website: websiteUrl.trim() } : {}),
          },
          specialties: selectedSpecialties,
          languages: selectedLanguages,
          is_available: isAvailable,
          remote_available: remoteAvailable,
          in_person_available: inPersonAvailable,
        })
        .eq('id', professionalProfile.id);

      if (error) throw error;

      await supabase
        .from('profiles')
        .update({ display_name: fullName.trim() })
        .eq('id', sessionUser.id);

      await refreshProfile();
      addToast('success', 'Votre page publique a été mise à jour.');
    } catch (err) {
      addToast('error', formatSupabaseError(err, t.common.errorGeneric));
    } finally {
      setSaving(false);
    }
  };

  const centerOnWilaya = () => {
    const w = ALGERIA_WILAYAS.find((item) => item.code === wilayaCode);
    if (w) {
      setLat(String(w.lat));
      setLng(String(w.lng));
    }
  };

  const initials = fullName
    ? fullName
        .replace(/^(Me\.|Maître)\s*/i, '')
        .split(' ')
        .map((n) => n[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : 'PRO';

  return (
    <DashboardLayout title="Mon Profil & Portfolio">
      {!professionalProfile ? (
        <EmptyState title="Aucun cabinet professionnel configuré. Complétez l'inscription professionnelle pour éditer votre vitrine." />
      ) : (
        <div className="space-y-6">
          {/* Header status & Public Page Preview Link */}
          <Card className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="font-mono-label text-[10px] text-[#9A7B38] dark:text-[#C4A257]">
                  ABONNEMENT ANNUEL : 7 900 DA / AN
                </span>
                <StatusLabel
                  status={professionalProfile.verificationStatus}
                  label={t.statuses[professionalProfile.verificationStatus] || professionalProfile.verificationStatus}
                />
              </div>
              <h2 className="font-serif-title text-2xl font-bold text-[#1C1B18] dark:text-[#F5F3EE]">
                {professionalProfile.fullName} — {professionalProfile.officeName}
              </h2>
            </div>
            <Link
              to={`/professionals/${professionalProfile.id}`}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-mono-label bg-[#1C1B18] text-[#F9F8F5] dark:bg-[#C4A257] dark:text-[#141311] hover:opacity-90"
            >
              <span>Voir ma page publique</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </Card>

          {/* Cloudflare R2 Profile Picture Uploader */}
          <Card className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center gap-6">
              <div className="w-24 h-24 shrink-0 border-2 border-[#1C1B18] dark:border-[#C4A257] bg-[#F2EFE9] dark:bg-[#24221E] flex items-center justify-center overflow-hidden">
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={fullName}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="font-serif-title text-2xl font-bold text-[#1C1B18] dark:text-[#F5F3EE]">
                    {initials}
                  </span>
                )}
              </div>

              <div className="space-y-2 flex-1">
                <div className="flex items-center gap-2">
                  <Camera className="w-4 h-4 text-[#9A7B38] dark:text-[#C4A257]" />
                  <h3 className="font-serif-title text-xl font-bold text-[#1C1B18] dark:text-[#F5F3EE]">
                    Photo de profil professionnelle
                  </h3>
                </div>
                <p className="text-xs text-[#1C1B18]/70 dark:text-[#F5F3EE]/70">
                  Convertie automatiquement en WebP (max 512px) et hébergée sur Cloudflare R2 pour un chargement ultra-rapide sans frais de bande passante.
                </p>
                <label className="inline-flex items-center gap-2 px-4 py-2 text-xs font-mono-label border border-[#1C1B18] dark:border-[#C4A257] cursor-pointer hover:bg-[#F2EFE9] dark:hover:bg-[#24221E]">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploadingAvatar ? 'Compression & Envoi WebP...' : 'Changer la photo de profil'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    disabled={uploadingAvatar}
                    onChange={handleAvatarUpload}
                  />
                </label>
              </div>
            </div>
            {uploadError && <ErrorState message={uploadError} />}
          </Card>

          {/* Full Profile, Bio, Portfolio, Pricing, Contacts & Map Form */}
          <form onSubmit={handleSave} className="space-y-6">
            <Card className="space-y-5">
              <h3 className="font-serif-title text-xl font-bold border-b border-[rgba(28,27,24,0.12)] dark:border-[rgba(245,243,238,0.14)] pb-3">
                Identité, Tarifs & Disponibilité
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-medium">{t.common.profession}</label>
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
                  <label className="text-xs font-medium">Nom complet</label>
                  <Input required value={fullName} onChange={(e) => setFullName(e.target.value)} />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium">Nom du Cabinet / Étude</label>
                  <Input required value={officeName} onChange={(e) => setOfficeName(e.target.value)} />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium">Tarif / Honoraires</label>
                  <Input
                    value={consultationFee}
                    onChange={(e) => setConsultationFee(e.target.value)}
                    placeholder="5000 DA / consultation"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium">Horaires de travail</label>
                  <Input
                    value={workingHours}
                    onChange={(e) => setWorkingHours(e.target.value)}
                    placeholder="Dim – Jeu: 08:30 – 17:00"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-medium">Années d’exp.</label>
                    <Input
                      type="number"
                      min="0"
                      value={experienceYears}
                      onChange={(e) => setExperienceYears(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium">Affaires gagnées</label>
                    <Input
                      type="number"
                      min="0"
                      value={casesWon}
                      onChange={(e) => setCasesWon(e.target.value)}
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-6 pt-2 text-xs">
                <label className="inline-flex items-center gap-2 cursor-pointer font-medium">
                  <input
                    type="checkbox"
                    checked={isAvailable}
                    onChange={(e) => setIsAvailable(e.target.checked)}
                    className="accent-[#9A7B38]"
                  />
                  <span>Disponible actuellement pour de nouveaux clients</span>
                </label>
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
            </Card>

            <Card className="space-y-5">
              <h3 className="font-serif-title text-xl font-bold border-b border-[rgba(28,27,24,0.12)] dark:border-[rgba(245,243,238,0.14)] pb-3">
                Description de Carrière & Portfolio
              </h3>

              <div className="space-y-1">
                <label className="text-xs font-medium">Description de carrière (Bio)</label>
                <Textarea
                  required
                  rows={4}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Décrivez votre parcours juridique, vos agréations et votre méthode..."
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium">Portfolio & Dossiers notables</label>
                <Textarea
                  rows={5}
                  value={portfolioSummary}
                  onChange={(e) => setPortfolioSummary(e.target.value)}
                  placeholder="• Exemples d'affaires résolues, accompagnement d'entreprises, spécialités phares..."
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium">{t.common.specialty}</label>
                <div className="flex flex-wrap gap-2">
                  {scopedSpecialties.map((sp) => {
                    const active = selectedSpecialties.includes(sp.code);
                    return (
                      <button
                        key={sp.id}
                        type="button"
                        onClick={() =>
                          setSelectedSpecialties((prev) =>
                            prev.includes(sp.code)
                              ? prev.filter((c) => c !== sp.code)
                              : [...prev, sp.code]
                          )
                        }
                        className={`px-3 py-1.5 text-xs border cursor-pointer ${
                          active
                            ? 'bg-[#1C1B18] text-[#F9F8F5] border-[#1C1B18] dark:bg-[#C4A257] dark:text-[#141311]'
                            : 'bg-white text-[#1C1B18] border-[rgba(28,27,24,0.2)] dark:bg-[#1C1B18] dark:text-[#F5F3EE]'
                        }`}
                      >
                        {lang === 'ar' ? sp.labelAr : lang === 'en' ? sp.labelEn : sp.labelFr}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium">{t.common.languages}</label>
                <div className="flex gap-2">
                  {(['fr', 'ar', 'en'] as const).map((code) => (
                    <button
                      key={code}
                      type="button"
                      onClick={() =>
                        setSelectedLanguages((prev) =>
                          prev.includes(code)
                            ? prev.length > 1
                              ? prev.filter((l) => l !== code)
                              : prev
                            : [...prev, code]
                        )
                      }
                      className={`px-3 py-1.5 text-xs font-mono-label border cursor-pointer ${
                        selectedLanguages.includes(code)
                          ? 'bg-[#1C1B18] text-[#F9F8F5] border-[#1C1B18] dark:bg-[#C4A257] dark:text-[#141311]'
                          : 'bg-white text-[#1C1B18] border-[rgba(28,27,24,0.2)] dark:bg-[#1C1B18] dark:text-[#F5F3EE]'
                      }`}
                    >
                      {code.toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>
            </Card>

            <Card className="space-y-5">
              <h3 className="font-serif-title text-xl font-bold border-b border-[rgba(28,27,24,0.12)] dark:border-[rgba(245,243,238,0.14)] pb-3">
                Contacts Directs & Réseaux Sociaux
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-medium">Téléphone du cabinet</label>
                  <Input
                    required
                    value={officePhone}
                    onChange={(e) => setOfficePhone(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium">Numéro WhatsApp</label>
                  <Input
                    value={whatsappNumber}
                    onChange={(e) => setWhatsappNumber(e.target.value)}
                    placeholder="+213550..."
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium">LinkedIn (URL)</label>
                  <Input
                    type="url"
                    value={linkedinUrl}
                    onChange={(e) => setLinkedinUrl(e.target.value)}
                    placeholder="https://linkedin.com/in/..."
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium">Facebook (URL)</label>
                  <Input
                    type="url"
                    value={facebookUrl}
                    onChange={(e) => setFacebookUrl(e.target.value)}
                    placeholder="https://facebook.com/..."
                  />
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <label className="text-xs font-medium">Site Web du cabinet (URL)</label>
                  <Input
                    type="url"
                    value={websiteUrl}
                    onChange={(e) => setWebsiteUrl(e.target.value)}
                    placeholder="https://mon-cabinet.dz"
                  />
                </div>
              </div>
            </Card>

            <Card className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[rgba(28,27,24,0.12)] dark:border-[rgba(245,243,238,0.14)] pb-3">
                <h3 className="font-serif-title text-xl font-bold flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#9A7B38] dark:text-[#C4A257]" />
                  <span>Localisation du Cabinet</span>
                </h3>
                <Button type="button" size="sm" variant="outline" onClick={centerOnWilaya}>
                  Centrer sur la wilaya
                </Button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-medium">{t.common.wilaya}</label>
                  <Select value={wilayaCode} onChange={(e) => setWilayaCode(e.target.value)}>
                    {ALGERIA_WILAYAS.map((w) => (
                      <option key={w.code} value={w.code}>
                        {w.code} — {lang === 'ar' ? w.nameAr : lang === 'en' ? w.nameEn : w.nameFr}
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium">{t.common.city}</label>
                  <Input required value={city} onChange={(e) => setCity(e.target.value)} />
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <label className="text-xs font-medium">Adresse exacte</label>
                  <Input
                    required
                    value={officeAddress}
                    onChange={(e) => setOfficeAddress(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium">Latitude (Carte)</label>
                  <Input value={lat} onChange={(e) => setLat(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium">Longitude (Carte)</label>
                  <Input value={lng} onChange={(e) => setLng(e.target.value)} />
                </div>
              </div>

              <AlgeriaMap
                professionals={[
                  {
                    ...professionalProfile,
                    fullName: fullName || professionalProfile.fullName,
                    city: city || professionalProfile.city,
                    wilayaCode,
                    lat: parseFloat(lat) || undefined,
                    lng: parseFloat(lng) || undefined,
                  },
                ]}
                selectedWilayaCode={wilayaCode}
                heightClass="h-[260px]"
              />
            </Card>

            <div className="flex justify-end">
              <Button type="submit" size="lg" loading={saving}>
                Enregistrer toutes les modifications
              </Button>
            </div>
          </form>
        </div>
      )}
    </DashboardLayout>
  );
}
