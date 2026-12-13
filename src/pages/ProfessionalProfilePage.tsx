import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Briefcase, Calendar, Globe, MapPin, Phone, ShieldCheck, Star } from 'lucide-react';
import { formatSupabaseError, isSupabaseConfigured, supabase } from '@/src/integrations/supabase/client.ts';
import {
  mapDbProToDomain,
  mapDbReviewToDomain,
  type DbProfessionalRow,
  type DbReviewRow,
} from '@/src/integrations/supabase/mappers.ts';
import {
  DEMO_PROFESSIONALS,
  getSpecialtyLabel,
  getWilayaLabel,
} from '@/src/data/algeria-wilayas.ts';
import { useApp } from '@/src/providers/AppContext.tsx';
import { PublicLayout } from '@/src/layouts/PublicLayout.tsx';
import { AlgeriaMap } from '@/src/features/discovery/AlgeriaMap.tsx';
import {
  Button,
  Card,
  ErrorState,
  LoadingState,
  Select,
  StatusLabel,
  Textarea,
} from '@/src/components/ui/Primitives.tsx';
import type { ProfessionalProfile, ReviewItem } from '@/src/types/domain.ts';

export function ProfessionalProfilePage() {
  const { id } = useParams<{ id: string }>();
  const { lang, t, specialties, sessionUser, userProfile, addToast } = useApp();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<ProfessionalProfile | null>(null);
  const [error, setError] = useState('');
  const [imgFailed, setImgFailed] = useState(false);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [rating, setRating] = useState('5');
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!id) {
        setError(t.common.empty);
        setLoading(false);
        return;
      }
      setLoading(true);
      setImgFailed(false);

      const demoMatch = DEMO_PROFESSIONALS.find((p) => p.id === id);
      if (demoMatch) {
        if (active) {
          setProfile(demoMatch);
          setReviews([
            {
              id: 'rev_demo_1',
              authorName: 'Mourad K. (Client vérifié)',
              rating: 5,
              comment: 'Excellente écoute et professionnalisme remarquable. Dossier traité avec beaucoup de rigueur.',
              createdAt: '2026-11-20',
            },
            {
              id: 'rev_demo_2',
              authorName: 'Amina B. (Client vérifié)',
              rating: 5,
              comment: 'Très bons conseils juridiques et disponibilité exemplaire.',
              createdAt: '2026-12-02',
            },
          ]);
          setLoading(false);
        }
        return;
      }

      if (!isSupabaseConfigured) {
        if (active) {
          setError(t.common.empty);
          setLoading(false);
        }
        return;
      }

      try {
        const { data: proRow, error: proErr } = await supabase
          .from('professionals')
          .select('*')
          .eq('id', id)
          .maybeSingle();

        if (proErr) {
          if (active) setError(formatSupabaseError(proErr, t.common.empty));
          return;
        }
        if (!proRow) {
          if (active) setError(t.common.empty);
          return;
        }

        const mapped = mapDbProToDomain(proRow as DbProfessionalRow);
        const isOwner = sessionUser?.id === mapped.userId;
        if (!mapped.isPublished && !isOwner) {
          if (active) setError(t.common.unauthorized);
          return;
        }

        if (active) setProfile(mapped);

        const { data: revRows } = await supabase
          .from('reviews')
          .select('*')
          .eq('professional_id', id)
          .order('created_at', { ascending: false })
          .limit(40);

        if (revRows && active) {
          setReviews((revRows as DbReviewRow[]).map(mapDbReviewToDomain));
        }
      } catch (err) {
        if (active) setError(formatSupabaseError(err, t.common.errorGeneric));
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [id, sessionUser?.id, t.common.empty, t.common.errorGeneric, t.common.unauthorized]);

  const handleAddReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionUser || !id || !profile) return;
    if (userProfile?.role !== 'client') {
      addToast('error', 'Seuls les comptes Clients inscrits peuvent rédiger un avis.');
      return;
    }

    const numericRating = Math.min(5, Math.max(1, parseInt(rating, 10) || 5));
    const trimmedComment = comment.trim();
    if (trimmedComment.length < 4) {
      addToast('error', 'Votre avis doit contenir au moins 4 caractères.');
      return;
    }

    setSubmittingReview(true);
    try {
      const authorName = userProfile.displayName || sessionUser.email || 'Client';
      if (!profile.isDemoExample && isSupabaseConfigured) {
        const { data: inserted, error: revErr } = await supabase
          .from('reviews')
          .insert({
            professional_id: id,
            client_user_id: sessionUser.id,
            author_name: authorName,
            rating: numericRating,
            comment: trimmedComment,
          })
          .select('*')
          .single();

        if (revErr) throw revErr;
        if (inserted) {
          setReviews((prev) => [mapDbReviewToDomain(inserted as DbReviewRow), ...prev]);
        }
      } else {
        setReviews((prev) => [
          {
            id: `rev_${Date.now()}`,
            authorName,
            rating: numericRating,
            comment: trimmedComment,
            createdAt: new Date().toISOString(),
          },
          ...prev,
        ]);
      }
      setComment('');
      addToast('success', 'Merci, votre avis a été publié.');
    } catch (err) {
      addToast('error', formatSupabaseError(err, t.common.errorGeneric));
    } finally {
      setSubmittingReview(false);
    }
  };

  const initials = profile?.fullName
    ? profile.fullName
        .replace(/^(Me\.|Maître)\s*/i, '')
        .split(' ')
        .map((n) => n[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : 'DZ';

  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
      : '—';

  const hasLocation = Boolean(
    profile && (profile.officeAddress || profile.city || (typeof profile.lat === 'number' && typeof profile.lng === 'number'))
  );

  return (
    <PublicLayout>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        <button
          type="button"
          onClick={() => navigate('/professionals')}
          className="inline-flex items-center gap-2 font-mono-label text-[11px] text-[#1C1B18]/70 dark:text-[#F5F3EE]/70 hover:text-[#1C1B18] dark:hover:text-[#F5F3EE] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
          <span>{t.common.back}</span>
        </button>

        {loading ? (
          <LoadingState message={t.common.loading} />
        ) : error || !profile ? (
          <ErrorState message={error || t.common.empty} />
        ) : (
          <div className="space-y-6">
            {/* Main Profile Card */}
            <Card className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                <div className="flex items-center gap-5">
                  <div className="w-20 h-20 sm:w-24 sm:h-24 shrink-0 bg-[#F2EFE9] dark:bg-[#24221E] border-2 border-[#1C1B18] dark:border-[#C4A257] flex items-center justify-center overflow-hidden">
                    {profile.avatarUrl && !imgFailed ? (
                      <img
                        src={profile.avatarUrl}
                        alt={profile.fullName}
                        onError={() => setImgFailed(true)}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="font-serif-title text-2xl font-bold text-[#1C1B18] dark:text-[#F5F3EE]">
                        {initials}
                      </span>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2 font-mono-label text-[10px] text-[#9A7B38] dark:text-[#C4A257]">
                      <span>{t.professions[profile.category]}</span>
                      <span>·</span>
                      <span>{getWilayaLabel(profile.wilayaCode, lang)}</span>
                      {typeof profile.experienceYears === 'number' && (
                        <>
                          <span>·</span>
                          <span>{profile.experienceYears} ans d’expérience</span>
                        </>
                      )}
                      {typeof profile.casesWon === 'number' && (
                        <>
                          <span>·</span>
                          <span className="font-bold tabular-nums">{profile.casesWon} affaires gagnées</span>
                        </>
                      )}
                    </div>
                    <h1 className="font-serif-title text-2xl sm:text-3xl font-bold text-[#1C1B18] dark:text-[#F5F3EE]">
                      {profile.fullName}
                    </h1>
                    <p className="text-sm font-semibold text-[#1C1B18]/80 dark:text-[#F5F3EE]/80">
                      {profile.officeName}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
                  {profile.consultationFee && (
                    <span className="font-mono-label text-[10px] border border-[#9A7B38] dark:border-[#C4A257] px-2.5 py-1 text-[#9A7B38] dark:text-[#C4A257] bg-[#F2EFE9] dark:bg-[#24221E]">
                      {profile.consultationFee}
                    </span>
                  )}
                  <StatusLabel
                    status={profile.isDemoExample ? 'pending' : profile.verificationStatus}
                    label={
                      profile.isDemoExample
                        ? t.common.demoBadge
                        : profile.verificationStatus === 'approved'
                        ? t.common.verifiedBadge
                        : t.statuses[profile.verificationStatus]
                    }
                  />
                </div>
              </div>

              {/* Verification transparency notice */}
              <div className="border border-[rgba(28,27,24,0.16)] dark:border-[rgba(245,243,238,0.18)] bg-[#F2EFE9] dark:bg-[#24221E] p-4 text-xs text-[#1C1B18]/80 dark:text-[#F5F3EE]/80 flex items-start gap-3">
                <ShieldCheck className="w-4 h-4 text-[#9A7B38] dark:text-[#C4A257] shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-semibold text-[#1C1B18] dark:text-[#F5F3EE]">
                    {t.discovery.verificationExplain}
                  </p>
                  {profile.verifiedAt && (
                    <p className="tabular-nums font-mono-label text-[10px] text-[#1C1B18]/65 dark:text-[#F5F3EE]/65">
                      {t.common.date}: {profile.verifiedAt}
                    </p>
                  )}
                </div>
              </div>

              {/* Career Bio */}
              <div className="space-y-2">
                <h2 className="font-mono-label text-[10px] font-bold text-[#9A7B38] dark:text-[#C4A257]">
                  Description de Carrière
                </h2>
                <p className="text-sm text-[#1C1B18]/85 dark:text-[#F5F3EE]/85 leading-relaxed whitespace-pre-line">
                  {profile.bio}
                </p>
              </div>

              {/* Portfolio & Notable Achievements */}
              {profile.portfolioSummary && (
                <div className="space-y-2 pt-4 border-t border-[rgba(28,27,24,0.14)] dark:border-[rgba(245,243,238,0.15)]">
                  <h2 className="font-mono-label text-[10px] font-bold text-[#9A7B38] dark:text-[#C4A257] flex items-center gap-1.5">
                    <Briefcase className="w-3.5 h-3.5" />
                    <span>Portfolio & Réalisations</span>
                  </h2>
                  <div className="p-4 border border-[rgba(28,27,24,0.12)] dark:border-[rgba(245,243,238,0.14)] bg-[#F9F8F5] dark:bg-[#141311] text-sm text-[#1C1B18]/85 dark:text-[#F5F3EE]/85 leading-relaxed whitespace-pre-line">
                    {profile.portfolioSummary}
                  </div>
                </div>
              )}

              {/* Specialties & Direct Coordinates */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4 border-t border-[rgba(28,27,24,0.14)] dark:border-[rgba(245,243,238,0.15)] text-sm">
                <div className="space-y-2">
                  <p className="font-mono-label text-[10px] font-bold text-[#9A7B38] dark:text-[#C4A257]">
                    {t.common.specialty}
                  </p>
                  <ul className="space-y-1 text-xs text-[#1C1B18]/80 dark:text-[#F5F3EE]/80">
                    {profile.specialties.map((code) => (
                      <li key={code}>• {getSpecialtyLabel(code, specialties, lang)}</li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-3 text-xs text-[#1C1B18]/80 dark:text-[#F5F3EE]/80">
                  <div className="flex items-start gap-2">
                    <MapPin className="w-4 h-4 mt-0.5 text-[#9A7B38] dark:text-[#C4A257] shrink-0" />
                    <span>
                      {profile.officeAddress || profile.city} — {getWilayaLabel(profile.wilayaCode, lang)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Globe className="w-4 h-4 text-[#9A7B38] dark:text-[#C4A257] shrink-0" />
                    <span>{profile.languages.map((l) => l.toUpperCase()).join(' · ')}</span>
                  </div>
                  {profile.officePhone && (
                    <div className="flex items-center gap-2 tabular-nums">
                      <Phone className="w-4 h-4 text-[#9A7B38] dark:text-[#C4A257] shrink-0" />
                      <span>{profile.officePhone}</span>
                    </div>
                  )}
                  {profile.workingHours && (
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-[#9A7B38] dark:text-[#C4A257] shrink-0" />
                      <span>{profile.workingHours}</span>
                    </div>
                  )}
                  {profile.socialLinks && Object.keys(profile.socialLinks).length > 0 && (
                    <div className="flex flex-wrap items-center gap-3 pt-1">
                      {profile.socialLinks.linkedin && (
                        <a href={profile.socialLinks.linkedin} target="_blank" rel="noreferrer" className="text-[#9A7B38] hover:underline">
                          LinkedIn
                        </a>
                      )}
                      {profile.socialLinks.facebook && (
                        <a href={profile.socialLinks.facebook} target="_blank" rel="noreferrer" className="text-[#9A7B38] hover:underline">
                          Facebook
                        </a>
                      )}
                      {profile.socialLinks.website && (
                        <a href={profile.socialLinks.website} target="_blank" rel="noreferrer" className="text-[#9A7B38] hover:underline">
                          Site Web
                        </a>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Direct Contact Bar */}
              <div className="pt-4 border-t border-[rgba(28,27,24,0.14)] dark:border-[rgba(245,243,238,0.15)] flex flex-wrap items-center justify-between gap-4">
                <span className="font-mono-label text-[10px] text-[#9A7B38] dark:text-[#C4A257]">
                  {profile.isAvailable !== false ? '● Disponible pour consultation' : '○ Actuellement occupé'}
                </span>
                <div className="flex flex-wrap items-center gap-3">
                  {profile.whatsappNumber && (
                    <a
                      href={`https://wa.me/${profile.whatsappNumber.replace(/[^0-9]/g, '')}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 min-h-[42px] px-5 py-2 text-xs font-mono-label bg-emerald-700 text-white hover:bg-emerald-800 transition-colors"
                    >
                      Contacter sur WhatsApp
                    </a>
                  )}
                  {profile.officePhone && (
                    <a
                      href={`tel:${profile.officePhone}`}
                      className="inline-flex items-center gap-2 min-h-[42px] px-5 py-2 text-xs font-mono-label bg-[#1C1B18] text-[#F9F8F5] dark:bg-[#C4A257] dark:text-[#141311] transition-colors"
                    >
                      Appeler le Cabinet
                    </a>
                  )}
                </div>
              </div>
            </Card>

            {/* Reviews Section */}
            <Card className="space-y-6">
              <div className="flex items-center justify-between border-b border-[rgba(28,27,24,0.14)] dark:border-[rgba(245,243,238,0.15)] pb-4">
                <h2 className="font-serif-title text-xl font-bold text-[#1C1B18] dark:text-[#F5F3EE]">
                  Avis clients ({reviews.length})
                </h2>
                <span className="font-mono-label text-[10px] text-[#9A7B38] dark:text-[#C4A257]">
                  ★ {avgRating} / 5.0
                </span>
              </div>

              {reviews.length === 0 ? (
                <p className="text-xs text-[#1C1B18]/60 dark:text-[#F5F3EE]/60">
                  Aucun avis publié pour le moment.
                </p>
              ) : (
                <div className="space-y-4">
                  {reviews.map((rev) => (
                    <div
                      key={rev.id}
                      className="p-4 border border-[rgba(28,27,24,0.12)] dark:border-[rgba(245,243,238,0.15)] bg-[#F9F8F5] dark:bg-[#141311] space-y-1.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-[#1C1B18] dark:text-[#F5F3EE]">
                          {rev.authorName}
                        </span>
                        <div className="flex items-center gap-1 text-[#9A7B38] dark:text-[#C4A257]">
                          {Array.from({ length: rev.rating }).map((_, i) => (
                            <Star key={i} className="w-3.5 h-3.5 fill-current" />
                          ))}
                        </div>
                      </div>
                      <p className="text-xs text-[#1C1B18]/75 dark:text-[#F5F3EE]/75 leading-relaxed">
                        {rev.comment}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {/* Client-only Review Submission */}
              {sessionUser ? (
                userProfile?.role === 'client' ? (
                  <form
                    onSubmit={handleAddReview}
                    className="space-y-4 pt-4 border-t border-[rgba(28,27,24,0.14)] dark:border-[rgba(245,243,238,0.15)]"
                  >
                    <h3 className="font-mono-label text-[11px] font-bold text-[#1C1B18] dark:text-[#F5F3EE]">
                      Laisser un avis (compte Client vérifié)
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="text-xs font-medium">Note</label>
                        <Select value={rating} onChange={(e) => setRating(e.target.value)}>
                          <option value="5">★★★★★ (5/5)</option>
                          <option value="4">★★★★☆ (4/5)</option>
                          <option value="3">★★★☆☆ (3/5)</option>
                          <option value="2">★★☆☆☆ (2/5)</option>
                          <option value="1">★☆☆☆☆ (1/5)</option>
                        </Select>
                      </div>
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-medium">Votre commentaire</label>
                      <Textarea
                        required
                        rows={3}
                        value={comment}
                        onChange={(e) => setComment(e.target.value)}
                        placeholder="Partagez votre expérience avec ce cabinet..."
                        minLength={4}
                      />
                    </div>
                    <Button type="submit" loading={submittingReview} size="sm">
                      Publier l’avis
                    </Button>
                  </form>
                ) : (
                  <div className="pt-4 border-t border-[rgba(28,27,24,0.14)] dark:border-[rgba(245,243,238,0.15)] text-center py-3 bg-[#F2EFE9] dark:bg-[#24221E] text-xs text-[#1C1B18]/75 dark:text-[#F5F3EE]/75">
                    Seuls les comptes Clients peuvent rédiger un avis sur un professionnel.
                  </div>
                )
              ) : (
                <div className="pt-4 border-t border-[rgba(28,27,24,0.14)] dark:border-[rgba(245,243,238,0.15)] text-center py-4 bg-[#F2EFE9] dark:bg-[#24221E]">
                  <p className="text-xs text-[#1C1B18]/75 dark:text-[#F5F3EE]/75">
                    Vous devez vous{' '}
                    <button
                      type="button"
                      onClick={() => navigate('/auth')}
                      className="text-[#9A7B38] underline font-bold cursor-pointer"
                    >
                      connecter avec un compte Client
                    </button>{' '}
                    pour laisser un avis sur ce professionnel.
                  </p>
                </div>
              )}
            </Card>

            {/* Location Section under Reviews */}
            {hasLocation && (
              <Card className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[rgba(28,27,24,0.14)] dark:border-[rgba(245,243,238,0.15)] pb-3">
                  <h2 className="font-serif-title text-xl font-bold text-[#1C1B18] dark:text-[#F5F3EE] flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-[#9A7B38] dark:text-[#C4A257]" />
                    <span>Localisation du Cabinet</span>
                  </h2>
                  <span className="text-xs text-[#1C1B18]/75 dark:text-[#F5F3EE]/75">
                    {profile.officeAddress || profile.city} — {getWilayaLabel(profile.wilayaCode, lang)}
                  </span>
                </div>

                <AlgeriaMap
                  professionals={[profile]}
                  selectedWilayaCode={profile.wilayaCode}
                  heightClass="h-[300px]"
                />
              </Card>
            )}
          </div>
        )}
      </div>
    </PublicLayout>
  );
}
