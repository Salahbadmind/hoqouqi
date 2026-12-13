import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Building2, Lock, Scale, Search, ShieldCheck, UserCheck } from 'lucide-react';
import { APP_NAME, VISUAL_ASSETS } from '@/src/config/app.ts';
import { ALGERIA_WILAYAS } from '@/src/data/algeria-wilayas.ts';
import { useApp } from '@/src/providers/AppContext.tsx';
import { PublicLayout } from '@/src/layouts/PublicLayout.tsx';
import { Button, Select } from '@/src/components/ui/Primitives.tsx';
import type { ProfessionCategory } from '@/src/types/domain.ts';

export function HomePage() {
  const { lang, t, specialties } = useApp();
  const navigate = useNavigate();

  const [category, setCategory] = useState<string>('');
  const [wilayaCode, setWilayaCode] = useState<string>('');
  const [specialty, setSpecialty] = useState<string>('');
  const [searchLang, setSearchLang] = useState<string>('');
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [failedCats, setFailedCats] = useState<Record<string, boolean>>({});

  const filteredSpecialties = useMemo(() => {
    return specialties.filter((s) => s.isActive && (!category || s.profession === category));
  }, [specialties, category]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (category) params.set('category', category);
    if (wilayaCode) params.set('wilaya', wilayaCode);
    if (specialty) params.set('specialty', specialty);
    if (searchLang) params.set('lang', searchLang);
    navigate(`/professionals?${params.toString()}`);
  };

  const categoryCards: {
    indexLabel: string;
    key: ProfessionCategory;
    title: string;
    desc: string;
    image: string;
  }[] = [
    {
      indexLabel: 'Section 01',
      key: 'lawyer',
      title: t.professions.lawyersPlural,
      desc: t.professions.lawyerDesc,
      image: VISUAL_ASSETS.categoryLawyer,
    },
    {
      indexLabel: 'Section 02',
      key: 'notary',
      title: t.professions.notariesPlural,
      desc: t.professions.notaryDesc,
      image: VISUAL_ASSETS.categoryNotary,
    },
    {
      indexLabel: 'Section 03',
      key: 'bailiff',
      title: t.professions.bailiffsPlural,
      desc: t.professions.bailiffDesc,
      image: VISUAL_ASSETS.categoryBailiff,
    },
  ];

  const workflowSteps = [
    { num: '01', title: t.home.step1Title, desc: t.home.step1Desc },
    { num: '02', title: t.home.step2Title, desc: t.home.step2Desc },
    { num: '03', title: t.home.step3Title, desc: t.home.step3Desc },
  ];

  return (
    <PublicLayout>
      {/* Hero Split + Search Terminal */}
      <section className="border-b border-[rgba(28,27,24,0.14)] dark:border-[rgba(245,243,238,0.15)] bg-[#F9F8F5] dark:bg-[#141311]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14 space-y-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            {/* Hero Left */}
            <div className="lg:col-span-7 flex flex-col justify-center space-y-5">
              <p className="font-mono-label text-[11px] font-bold text-[#9A7B38] dark:text-[#C4A257]">
                [01] {t.nav.directory}
              </p>
              <h1
                className="font-serif-title font-bold tracking-[-0.03em] text-[#1C1B18] dark:text-[#F5F3EE] leading-[0.98]"
                style={{ fontSize: 'clamp(2.25rem, 4.3vw, 3.65rem)', textWrap: 'balance' }}
              >
                {t.home.heroTitle}
              </h1>
              <p className="text-base sm:text-lg text-[#1C1B18]/72 dark:text-[#F5F3EE]/72 leading-relaxed max-w-2xl">
                {t.home.heroSubtitle}
              </p>
              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <Button size="lg" onClick={() => navigate('/professionals')}>
                  <span>{t.home.heroPrimaryCta}</span>
                  <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  onClick={() => navigate('/auth?intent=professional')}
                >
                  {t.home.heroSecondaryCta}
                </Button>
              </div>
              <p className="text-xs text-[#1C1B18]/60 dark:text-[#F5F3EE]/60 leading-relaxed max-w-2xl pt-2">
                {t.common.regulatoryBanner}
              </p>
            </div>

            {/* Hero Right: Archival Registry Plate */}
            <div className="lg:col-span-5 flex">
              <div className="w-full border border-[rgba(28,27,24,0.16)] dark:border-[rgba(245,243,238,0.18)] bg-[#F2EFE9] dark:bg-[#24221E] p-3.5 flex flex-col">
                <div className="flex-1 bg-white dark:bg-[#1C1B18] border border-[#1C1B18] dark:border-[#C4A257] p-5 sm:p-6 flex flex-col justify-between gap-5">
                  <div className="flex items-center justify-between gap-3 border-b border-[rgba(28,27,24,0.12)] dark:border-[rgba(245,243,238,0.15)] pb-3">
                    <span className="font-mono-label text-[10px] font-bold text-[#1C1B18] dark:text-[#F5F3EE]">
                      REGISTRE DZ-58
                    </span>
                    <span className="font-mono-label text-[10px] text-[#9A7B38] dark:text-[#C4A257]">
                      AR · FR · EN
                    </span>
                  </div>

                  <div className="space-y-4">
                    <div className="aspect-[16/9] overflow-hidden border border-[rgba(28,27,24,0.14)] dark:border-[rgba(245,243,238,0.16)] bg-[#1C1B18]">
                      {!heroImgFailed ? (
                        <img
                          src={VISUAL_ASSETS.heroArchitecture}
                          alt={APP_NAME}
                          referrerPolicy="no-referrer"
                          onError={() => setHeroImgFailed(true)}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center text-[#F9F8F5]">
                          <Scale className="w-8 h-8 mb-2 text-[#C4A257]" />
                          <p className="font-serif-title text-lg font-bold">{APP_NAME}</p>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 shrink-0 rounded-full border border-[#9A7B38] dark:border-[#C4A257] flex items-center justify-center">
                        <Scale className="w-5 h-5 text-[#9A7B38] dark:text-[#C4A257]" />
                      </div>
                      <p className="font-serif-title italic text-base sm:text-lg text-[#1C1B18]/85 dark:text-[#F5F3EE]/90 leading-snug [font-family:Arial]">
                        {t.home.securityTitle}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-3 pt-4 border-t border-[rgba(28,27,24,0.14)] dark:border-[rgba(245,243,238,0.15)] text-center">
                    <div>
                      <p className="font-serif-title text-2xl font-bold text-[#1C1B18] dark:text-[#F5F3EE] tabular-nums [font-family:Arial]">
                        58
                      </p>
                      <p className="font-mono-label text-[9px] text-[#1C1B18]/65 dark:text-[#F5F3EE]/65">
                        {t.common.wilaya}
                      </p>
                    </div>
                    <div className="border-x border-[rgba(28,27,24,0.12)] dark:border-[rgba(245,243,238,0.14)] px-2">
                      <p className="font-serif-title text-2xl font-bold text-[#1C1B18] dark:text-[#F5F3EE] tabular-nums [font-family:Arial]">
                        03
                      </p>
                      <p className="font-mono-label text-[9px] text-[#1C1B18]/65 dark:text-[#F5F3EE]/65">
                        {t.common.profession}
                      </p>
                    </div>
                    <div>
                      <p className="font-serif-title text-2xl font-bold text-[#9A7B38] dark:text-[#C4A257] tabular-nums [font-family:Arial]">
                        18-07
                      </p>
                      <p className="font-mono-label text-[9px] text-[#1C1B18]/65 dark:text-[#F5F3EE]/65">
                        PDP · DZ
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Search Terminal Ribbon */}
          <form
            onSubmit={handleSearch}
            className="bg-white dark:bg-[#1C1B18] border border-[#1C1B18] dark:border-[#C4A257] p-5 sm:p-6 shadow-[4px_4px_0px_#1C1B18] dark:shadow-[4px_4px_0px_#C4A257] space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-mono-label text-[11px] font-bold text-[#1C1B18] dark:text-[#F5F3EE]">
                {t.home.searchTitle}
              </p>
              <span className="font-mono-label text-[10px] text-[#9A7B38] dark:text-[#C4A257] tabular-nums">
                58 WILAYAS
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <Select
                value={category}
                onChange={(e) => {
                  setCategory(e.target.value);
                  setSpecialty('');
                }}
                aria-label={t.common.profession}
              >
                <option value="">{t.common.allProfessions}</option>
                <option value="lawyer">{t.professions.lawyer}</option>
                <option value="notary">{t.professions.notary}</option>
                <option value="bailiff">{t.professions.bailiff}</option>
              </Select>

              <Select
                value={wilayaCode}
                onChange={(e) => setWilayaCode(e.target.value)}
                aria-label={t.common.wilaya}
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
                onChange={(e) => setSpecialty(e.target.value)}
                aria-label={t.common.specialty}
              >
                <option value="">{t.common.allSpecialties}</option>
                {filteredSpecialties.map((sp) => (
                  <option key={sp.id} value={sp.code}>
                    {lang === 'ar' ? sp.labelAr : lang === 'en' ? sp.labelEn : sp.labelFr}
                  </option>
                ))}
              </Select>

              <Select
                value={searchLang}
                onChange={(e) => setSearchLang(e.target.value)}
                aria-label={t.common.languages}
              >
                <option value="">{t.common.allLanguages}</option>
                <option value="fr">Français</option>
                <option value="ar">العربية</option>
                <option value="en">English</option>
              </Select>

              <Button type="submit" variant="secondary" className="w-full font-mono-label text-xs">
                <Search className="w-4 h-4" />
                <span>{t.common.search}</span>
              </Button>
            </div>
          </form>
        </div>
      </section>

      {/* Dual Pane: Regulated Professions + Operational Workflow */}
      <section className="border-b border-[rgba(28,27,24,0.14)] dark:border-[rgba(245,243,238,0.15)] bg-white dark:bg-[#1C1B18]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
            {/* Left Pane: 3 Professions */}
            <div className="lg:col-span-7 flex flex-col justify-between space-y-6">
              <div className="border-b border-[#1C1B18] dark:border-[#C4A257] pb-3 flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-serif-title text-2xl sm:text-3xl font-bold text-[#1C1B18] dark:text-[#F5F3EE] [font-family:monospace]">
                  {t.home.categoriesTitle}
                </h2>
                <span className="font-mono-label text-[10px] text-[#9A7B38] dark:text-[#C4A257]">
                  {t.discovery.subtitle}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 flex-1">
                {categoryCards.map((cat) => (
                  <div
                    key={cat.key}
                    className="bg-[#F9F8F5] dark:bg-[#141311] border border-[rgba(28,27,24,0.16)] dark:border-[rgba(245,243,238,0.16)] hover:border-[#1C1B18] dark:hover:border-[#C4A257] transition-colors flex flex-col justify-between"
                  >
                    <div className="aspect-[4/3] bg-[#F2EFE9] dark:bg-[#24221E] overflow-hidden border-b border-[rgba(28,27,24,0.14)] dark:border-[rgba(245,243,238,0.15)]">
                      {!failedCats[cat.key] ? (
                        <img
                          src={cat.image}
                          alt={cat.title}
                          referrerPolicy="no-referrer"
                          loading="lazy"
                          onError={() => setFailedCats((prev) => ({ ...prev, [cat.key]: true }))}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <Scale className="w-6 h-6 text-[#9A7B38] dark:text-[#C4A257]" />
                        </div>
                      )}
                    </div>

                    <div className="p-4 flex-1 flex flex-col justify-between space-y-4">
                      <div className="space-y-1.5">
                        <p className="font-mono-label text-[10px] text-[#9A7B38] dark:text-[#C4A257]">
                          {cat.indexLabel}
                        </p>
                        <h3 className="font-serif-title text-xl font-bold text-[#1C1B18] dark:text-[#F5F3EE]">
                          {cat.title}
                        </h3>
                        <p className="text-xs text-[#1C1B18]/70 dark:text-[#F5F3EE]/70 leading-relaxed">
                          {cat.desc}
                        </p>
                      </div>

                      <Link
                        to={`/professionals?category=${cat.key}`}
                        className="inline-flex items-center gap-1.5 font-mono-label text-[10px] font-bold text-[#1C1B18] dark:text-[#C4A257] hover:text-[#9A7B38] hover:underline pt-2 border-t border-[rgba(28,27,24,0.1)] dark:border-[rgba(245,243,238,0.12)]"
                      >
                        <span>{t.common.search}</span>
                        <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right Pane: Workflow Panel */}
            <div className="lg:col-span-5">
              <div className="h-full border border-[rgba(28,27,24,0.16)] dark:border-[rgba(245,243,238,0.18)] bg-[#F2EFE9] dark:bg-[#24221E] p-6 sm:p-7 flex flex-col justify-between space-y-6">
                <div className="space-y-2 border-b border-[rgba(28,27,24,0.16)] dark:border-[rgba(245,243,238,0.16)] pb-4">
                  <p className="font-mono-label text-[10px] font-bold text-[#9A7B38] dark:text-[#C4A257]">
                    [02] {t.home.howItWorksTitle}
                  </p>
                  <h2 className="font-serif-title text-2xl sm:text-3xl font-bold text-[#1C1B18] dark:text-[#F5F3EE]">
                    {t.home.howItWorksTitle}
                  </h2>
                </div>

                <div className="divide-y divide-dotted divide-[rgba(28,27,24,0.24)] dark:divide-[rgba(245,243,238,0.22)] flex-1 flex flex-col justify-center">
                  {workflowSteps.map((step) => (
                    <div key={step.num} className="py-4 first:pt-0 last:pb-0 flex items-start gap-4">
                      <span className="font-serif-title text-2xl font-bold text-[#9A7B38] dark:text-[#C4A257] tabular-nums leading-none pt-0.5 shrink-0">
                        {step.num}
                      </span>
                      <div className="space-y-1">
                        <h3 className="text-sm font-semibold text-[#1C1B18] dark:text-[#F5F3EE]">
                          {step.title}
                        </h3>
                        <p className="text-xs text-[#1C1B18]/72 dark:text-[#F5F3EE]/72 leading-relaxed">
                          {step.desc}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Bottom Row: 3 Audience Poles + Dark Compliance Box */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-8">
        <div className="border-b border-[#1C1B18] dark:border-[#C4A257] pb-3 flex items-baseline justify-between gap-4">
          <h2 className="font-serif-title text-2xl sm:text-3xl font-bold text-[#1C1B18] dark:text-[#F5F3EE]">
            {t.home.benefitsTitle}
          </h2>
          <span className="font-mono-label text-[10px] text-[#9A7B38] dark:text-[#C4A257]">
            [03]
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="bg-white dark:bg-[#1C1B18] border border-[rgba(28,27,24,0.14)] dark:border-[rgba(245,243,238,0.15)] p-6 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-mono-label text-[10px] font-bold text-[#9A7B38] dark:text-[#C4A257]">
                PÔLE 01
              </span>
              <UserCheck className="w-4 h-4 text-[#9A7B38] dark:text-[#C4A257]" />
            </div>
            <h3 className="font-serif-title text-xl font-bold text-[#1C1B18] dark:text-[#F5F3EE]">
              {t.home.clientBenefitTitle}
            </h3>
            <p className="text-xs text-[#1C1B18]/72 dark:text-[#F5F3EE]/72 leading-relaxed">
              {t.home.clientBenefitDesc}
            </p>
          </div>

          <div className="bg-white dark:bg-[#1C1B18] border border-[rgba(28,27,24,0.14)] dark:border-[rgba(245,243,238,0.15)] p-6 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-mono-label text-[10px] font-bold text-[#9A7B38] dark:text-[#C4A257]">
                PÔLE 02
              </span>
              <Building2 className="w-4 h-4 text-[#9A7B38] dark:text-[#C4A257]" />
            </div>
            <h3 className="font-serif-title text-xl font-bold text-[#1C1B18] dark:text-[#F5F3EE]">
              {t.home.businessBenefitTitle}
            </h3>
            <p className="text-xs text-[#1C1B18]/72 dark:text-[#F5F3EE]/72 leading-relaxed">
              {t.home.businessBenefitDesc}
            </p>
          </div>

          <div className="bg-white dark:bg-[#1C1B18] border border-[rgba(28,27,24,0.14)] dark:border-[rgba(245,243,238,0.15)] p-6 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-mono-label text-[10px] font-bold text-[#9A7B38] dark:text-[#C4A257]">
                PÔLE 03
              </span>
              <ShieldCheck className="w-4 h-4 text-[#9A7B38] dark:text-[#C4A257]" />
            </div>
            <h3 className="font-serif-title text-xl font-bold text-[#1C1B18] dark:text-[#F5F3EE]">
              {t.home.proBenefitTitle}
            </h3>
            <p className="text-xs text-[#1C1B18]/72 dark:text-[#F5F3EE]/72 leading-relaxed">
              {t.home.proBenefitDesc}
            </p>
          </div>

          {/* Dark Compliance Box */}
          <div className="bg-[#1C1B18] text-[#F9F8F5] dark:bg-[#1C1B18] border border-[#1C1B18] dark:border-[#C4A257] p-6 flex flex-col justify-between space-y-5">
            <div className="space-y-2.5">
              <div className="inline-flex items-center gap-2 font-mono-label text-[10px] text-[#C4A257]">
                <Lock className="w-3.5 h-3.5 shrink-0" />
                <span>LOI 18-07 / LOI 25-11</span>
              </div>
              <h3 className="font-serif-title text-xl font-bold text-[#F9F8F5]">
                {t.home.securityTitle}
              </h3>
              <p className="text-xs text-[#F9F8F5]/75 leading-relaxed">
                {t.home.securityDesc}
              </p>
            </div>
            <Button
              variant="secondary"
              size="sm"
              className="w-full justify-between font-mono-label text-[10px]"
              onClick={() => navigate('/faq')}
            >
              <span>{t.home.faqPreviewTitle}</span>
              <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
            </Button>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
