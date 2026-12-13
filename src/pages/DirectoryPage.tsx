import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Globe, MapPin, ShieldCheck } from 'lucide-react';
import { isSupabaseConfigured, supabase } from '@/src/integrations/supabase/client.ts';
import { mapDbProToDomain, type DbProfessionalRow } from '@/src/integrations/supabase/mappers.ts';
import {
  ALGERIA_WILAYAS,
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
  EmptyState,
  Input,
  LoadingState,
  Select,
  StatusLabel,
} from '@/src/components/ui/Primitives.tsx';
import type { ProfessionalProfile } from '@/src/types/domain.ts';

const PAGE_SIZE = 6;

function getInitials(name: string): string {
  return name
    .replace(/^(Me\.|Maître)\s*/i, '')
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

export function DirectoryPage() {
  const { lang, t, specialties } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const [category, setCategory] = useState(searchParams.get('category') || '');
  const [wilayaCode, setWilayaCode] = useState(searchParams.get('wilaya') || '');
  const [specialty, setSpecialty] = useState(searchParams.get('specialty') || '');
  const [languageFilter, setLanguageFilter] = useState(searchParams.get('lang') || '');
  const [cityFilter, setCityFilter] = useState('');
  const [remoteOnly, setRemoteOnly] = useState(false);
  const [inPersonOnly, setInPersonOnly] = useState(false);
  const [viewMode, setViewMode] = useState<'split' | 'list' | 'map'>('split');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [dbPros, setDbPros] = useState<ProfessionalProfile[]>([]);

  useEffect(() => {
    let active = true;
    async function fetchPublished() {
      if (!isSupabaseConfigured) {
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const { data, error } = await supabase
          .from('professionals')
          .select('*')
          .eq('is_published', true)
          .order('created_at', { ascending: false })
          .limit(60);

        if (!error && data && active) {
          setDbPros((data as DbProfessionalRow[]).map(mapDbProToDomain));
        }
      } catch {
        // Fallback smoothly to demo directory if table not yet populated
      } finally {
        if (active) setLoading(false);
      }
    }
    fetchPublished();
    return () => {
      active = false;
    };
  }, []);

  const allPublished = useMemo(() => {
    const existingIds = new Set(dbPros.map((p) => p.id));
    const merged = [...dbPros];
    for (const demo of DEMO_PROFESSIONALS) {
      if (!existingIds.has(demo.id)) {
        merged.push(demo);
      }
    }
    return merged;
  }, [dbPros]);

  const filtered = useMemo(() => {
    return allPublished.filter((pro) => {
      if (category && pro.category !== category) return false;
      if (wilayaCode && pro.wilayaCode !== wilayaCode) return false;
      if (specialty && !pro.specialties.includes(specialty)) return false;
      if (languageFilter && !pro.languages.includes(languageFilter as 'fr' | 'ar' | 'en')) return false;
      if (cityFilter.trim() && !pro.city.toLowerCase().includes(cityFilter.trim().toLowerCase())) {
        return false;
      }
      if (remoteOnly && !pro.remoteAvailable) return false;
      if (inPersonOnly && !pro.inPersonAvailable) return false;
      return true;
    });
  }, [allPublished, category, wilayaCode, specialty, languageFilter, cityFilter, remoteOnly, inPersonOnly]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, page]);

  const availableSpecialties = useMemo(() => {
    return specialties.filter((s) => s.isActive && (!category || s.profession === category));
  }, [specialties, category]);

  const resetFilters = () => {
    setCategory('');
    setWilayaCode('');
    setSpecialty('');
    setLanguageFilter('');
    setCityFilter('');
    setRemoteOnly(false);
    setInPersonOnly(false);
    setPage(1);
    setSearchParams({});
  };

  return (
    <PublicLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <h1 className="font-serif-title text-3xl sm:text-4xl font-bold tracking-tight text-[#1C1B18] dark:text-[#F5F3EE]">
              {t.discovery.title}
            </h1>
            <p className="text-sm text-[#1C1B18]/70 dark:text-[#F5F3EE]/70 max-w-2xl">
              {t.discovery.subtitle}
            </p>
          </div>

          <div className="inline-flex items-center border border-[rgba(28,27,24,0.16)] dark:border-[rgba(245,243,238,0.2)] bg-[#F2EFE9] dark:bg-[#24221E] p-1 self-start">
            {(['split', 'list', 'map'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setViewMode(mode)}
                className={`px-3 py-1.5 text-[11px] font-mono-label transition-colors whitespace-nowrap cursor-pointer ${
                  viewMode === mode
                    ? 'bg-[#1C1B18] text-[#F9F8F5] dark:bg-[#C4A257] dark:text-[#141311] font-bold'
                    : 'text-[#1C1B18]/65 dark:text-[#F5F3EE]/65 hover:text-[#1C1B18] dark:hover:text-[#F5F3EE]'
                }`}
              >
                {mode === 'split'
                  ? t.discovery.splitView
                  : mode === 'list'
                  ? t.discovery.listView
                  : t.discovery.mapView}
              </button>
            ))}
          </div>
        </div>

        {/* Filter Bar */}
        <Card className="p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <Select
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setSpecialty('');
                setPage(1);
              }}
            >
              <option value="">{t.common.allProfessions}</option>
              <option value="lawyer">{t.professions.lawyer}</option>
              <option value="notary">{t.professions.notary}</option>
              <option value="bailiff">{t.professions.bailiff}</option>
            </Select>

            <Select
              value={wilayaCode}
              onChange={(e) => {
                setWilayaCode(e.target.value);
                setPage(1);
              }}
            >
              <option value="">{t.common.allWilayas}</option>
              {ALGERIA_WILAYAS.map((w) => (
                <option key={w.code} value={w.code}>
                  {w.code} — {lang === 'ar' ? w.nameAr : lang === 'en' ? w.nameEn : w.nameFr}
                </option>
              ))}
            </Select>

            <Select
              value={specialty}
              onChange={(e) => {
                setSpecialty(e.target.value);
                setPage(1);
              }}
            >
              <option value="">{t.common.allSpecialties}</option>
              {availableSpecialties.map((sp) => (
                <option key={sp.id} value={sp.code}>
                  {lang === 'ar' ? sp.labelAr : lang === 'en' ? sp.labelEn : sp.labelFr}
                </option>
              ))}
            </Select>

            <Select
              value={languageFilter}
              onChange={(e) => {
                setLanguageFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">{t.common.allLanguages}</option>
              <option value="fr">Français</option>
              <option value="ar">العربية</option>
              <option value="en">English</option>
            </Select>

            <Input
              value={cityFilter}
              onChange={(e) => {
                setCityFilter(e.target.value);
                setPage(1);
              }}
              placeholder={t.common.city}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-1 text-xs text-[#1C1B18]/70 dark:text-[#F5F3EE]/70">
            <div className="flex flex-wrap items-center gap-5">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={remoteOnly}
                  onChange={(e) => {
                    setRemoteOnly(e.target.checked);
                    setPage(1);
                  }}
                  className="rounded-none border-[rgba(28,27,24,0.3)] accent-[#9A7B38]"
                />
                <span>{t.discovery.remoteOnly}</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={inPersonOnly}
                  onChange={(e) => {
                    setInPersonOnly(e.target.checked);
                    setPage(1);
                  }}
                  className="rounded-none border-[rgba(28,27,24,0.3)] accent-[#9A7B38]"
                />
                <span>{t.discovery.inPersonOnly}</span>
              </label>
            </div>

            <div className="flex items-center gap-4">
              <span className="tabular-nums font-mono-label text-[11px] font-bold">
                {filtered.length} {t.discovery.resultsCount}
              </span>
              <button
                type="button"
                onClick={resetFilters}
                className="font-mono-label text-[11px] text-[#9A7B38] dark:text-[#C4A257] hover:underline cursor-pointer"
              >
                {t.common.reset}
              </button>
            </div>
          </div>
        </Card>

        {loading ? (
          <LoadingState message={t.common.loading} />
        ) : (
          <div
            className={
              viewMode === 'split'
                ? 'grid grid-cols-1 lg:grid-cols-12 gap-6 items-start'
                : 'space-y-6'
            }
          >
            {viewMode !== 'map' && (
              <div className={viewMode === 'split' ? 'lg:col-span-7 space-y-4' : 'grid grid-cols-1 md:grid-cols-2 gap-4'}>
                {paginated.length === 0 ? (
                  <div className="col-span-full">
                    <EmptyState
                      title={t.discovery.noResults}
                      action={
                        <Button variant="outline" onClick={resetFilters}>
                          {t.common.reset}
                        </Button>
                      }
                    />
                  </div>
                ) : (
                  paginated.map((pro) => (
                    <Card key={pro.id} className="space-y-3">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="flex items-start gap-3.5">
                          <div className="w-12 h-12 shrink-0 bg-[#F2EFE9] dark:bg-[#24221E] border border-[#1C1B18] dark:border-[#C4A257] flex items-center justify-center overflow-hidden">
                            {pro.avatarUrl ? (
                              <img
                                src={pro.avatarUrl}
                                alt={pro.fullName}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <span className="font-serif-title text-base font-bold text-[#1C1B18] dark:text-[#F5F3EE]">
                                {getInitials(pro.fullName)}
                              </span>
                            )}
                          </div>
                          <div>
                            <div className="flex flex-wrap items-center gap-1.5 font-mono-label text-[10px] text-[#9A7B38] dark:text-[#C4A257]">
                              <span>{t.professions[pro.category]}</span>
                              <span>·</span>
                              <span>{getWilayaLabel(pro.wilayaCode, lang)}</span>
                              {typeof pro.experienceYears === 'number' && (
                                <>
                                  <span>·</span>
                                  <span>{pro.experienceYears} ans exp.</span>
                                </>
                              )}
                              {typeof pro.casesWon === 'number' && (
                                <>
                                  <span>·</span>
                                  <span className="tabular-nums font-bold">{pro.casesWon} affaires gagnées</span>
                                </>
                              )}
                            </div>
                            <h2 className="font-serif-title text-xl font-bold text-[#1C1B18] dark:text-[#F5F3EE] mt-0.5">
                              {pro.fullName}
                            </h2>
                            <p className="text-xs text-[#1C1B18]/75 dark:text-[#F5F3EE]/75 font-medium">{pro.officeName}</p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          {pro.consultationFee && (
                            <span className="font-mono-label text-[10px] border border-[#9A7B38] dark:border-[#C4A257] px-2 py-1 text-[#9A7B38] dark:text-[#C4A257] bg-[#F2EFE9] dark:bg-[#24221E]">
                              {pro.consultationFee}
                            </span>
                          )}
                          <StatusLabel
                            status={pro.isDemoExample ? 'pending' : pro.verificationStatus}
                            label={
                              pro.isDemoExample
                                ? t.common.demoBadge
                                : pro.verificationStatus === 'approved'
                                ? t.common.verifiedBadge
                                : t.statuses[pro.verificationStatus]
                            }
                          />
                        </div>
                      </div>

                      <p className="text-xs text-[#1C1B18]/70 dark:text-[#F5F3EE]/70 line-clamp-2 leading-relaxed">
                        {pro.bio}
                      </p>

                      {pro.specialties.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {pro.specialties.slice(0, 3).map((code) => (
                            <span
                              key={code}
                              className="text-[10px] font-mono-label px-2 py-0.5 bg-[#F2EFE9] dark:bg-[#24221E] text-[#1C1B18]/75 dark:text-[#F5F3EE]/75"
                            >
                              {getSpecialtyLabel(code, specialties, lang)}
                            </span>
                          ))}
                        </div>
                      )}

                      <div className="text-xs text-[#1C1B18]/65 dark:text-[#F5F3EE]/65 flex flex-wrap items-center gap-x-3 gap-y-1">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5" />
                          {pro.city}
                        </span>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1">
                          <Globe className="w-3.5 h-3.5" />
                          {pro.languages.map((l) => l.toUpperCase()).join(' / ')}
                        </span>
                        {pro.workingHours && (
                          <>
                            <span>·</span>
                            <span>{pro.workingHours}</span>
                          </>
                        )}
                      </div>

                      <div className="pt-3 border-t border-[rgba(28,27,24,0.14)] dark:border-[rgba(245,243,238,0.15)] flex flex-wrap items-center justify-between gap-3">
                        <span className="font-mono-label text-[10px] text-[#9A7B38] dark:text-[#C4A257]">
                          {pro.isAvailable !== false ? '● Disponible' : '○ Occupé'}
                        </span>
                        <div className="flex flex-wrap items-center gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => navigate(`/professionals/${pro.id}`)}
                            className="font-mono-label text-[10px]"
                          >
                            {t.common.viewProfile}
                          </Button>
                          {pro.whatsappNumber && (
                            <a
                              href={`https://wa.me/${pro.whatsappNumber.replace(/[^0-9]/g, '')}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 text-[10px] font-mono-label bg-emerald-700 text-white hover:bg-emerald-800 transition-colors"
                            >
                              WhatsApp
                            </a>
                          )}
                          {pro.officePhone && (
                            <a
                              href={`tel:${pro.officePhone}`}
                              className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 text-[10px] font-mono-label bg-[#1C1B18] text-[#F9F8F5] dark:bg-[#C4A257] dark:text-[#141311] transition-colors"
                            >
                              Appeler
                            </a>
                          )}
                        </div>
                      </div>
                    </Card>
                  ))
                )}

                {totalPages > 1 && (
                  <div className="col-span-full flex items-center justify-between pt-2">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                    >
                      {t.common.back}
                    </Button>
                    <span className="text-xs text-[#1C1B18]/70 dark:text-[#F5F3EE]/70 tabular-nums">
                      {page} / {totalPages}
                    </span>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={page >= totalPages}
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    >
                      Suivant
                    </Button>
                  </div>
                )}
              </div>
            )}

            {viewMode !== 'list' && (
              <div className={viewMode === 'split' ? 'lg:col-span-5 lg:sticky lg:top-20 space-y-3' : 'space-y-3'}>
                <AlgeriaMap
                  professionals={filtered}
                  selectedWilayaCode={wilayaCode}
                  onSelectProfessional={(id) => navigate(`/professionals/${id}`)}
                />
                <p className="text-xs text-[#1C1B18]/65 dark:text-[#F5F3EE]/65 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#9A7B38] dark:text-[#C4A257] shrink-0" />
                  <span>{t.discovery.verificationExplain}</span>
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </PublicLayout>
  );
}
