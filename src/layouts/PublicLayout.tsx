import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { APP_NAME, type SupportedLanguage } from '@/src/config/app.ts';
import { useApp } from '@/src/providers/AppContext.tsx';
import { Button } from '@/src/components/ui/Primitives.tsx';

export function PublicLayout({ children }: { children: React.ReactNode }) {
  const { lang, setLang, t, theme, toggleTheme, sessionUser, userProfile, isAdmin } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const navItems = [
    { to: '/', label: t.nav.home },
    { to: '/professionals', label: t.nav.directory },
    { to: '/about', label: t.nav.about },
    { to: '/faq', label: t.nav.faq },
    { to: '/contact', label: t.nav.contact },
  ];

  const dashboardTarget = isAdmin
    ? '/dashboard/admin'
    : userProfile?.role === 'professional'
    ? '/dashboard/profile'
    : '/dashboard/settings';

  const primaryCta = sessionUser
    ? {
        label: isAdmin
          ? t.nav.admin
          : userProfile
          ? userProfile.role === 'professional'
            ? 'Mon Profil Pro'
            : t.common.dashboard
          : t.auth.onboardingTitle,
        action: () => navigate(userProfile || isAdmin ? dashboardTarget : '/onboarding'),
      }
    : {
        label: t.common.signIn,
        action: () => navigate('/auth'),
      };

  return (
    <div className="min-h-screen flex flex-col bg-[#F9F8F5] text-[#1C1B18] dark:bg-[#141311] dark:text-[#F5F3EE]">
      {/* Archival Utility Bar */}
      <div className="border-b border-[rgba(28,27,24,0.14)] dark:border-[rgba(245,243,238,0.15)] bg-white dark:bg-[#1C1B18]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 min-h-[38px] py-1.5 flex flex-wrap items-center justify-between gap-3">
          <p className="font-mono-label text-[10px] text-[#1C1B18]/65 dark:text-[#F5F3EE]/65 leading-snug">
            {t.common.provisionalNotice}
          </p>
          <div className="hidden sm:flex items-center gap-3 shrink-0">
            <div className="inline-flex border border-[rgba(28,27,24,0.14)] dark:border-[rgba(245,243,238,0.18)] bg-[#F9F8F5] dark:bg-[#141311]">
              {(['fr', 'ar', 'en'] as SupportedLanguage[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLang(code)}
                  className={`px-2.5 py-1 text-[10px] font-mono-label transition-colors cursor-pointer ${
                    code === 'ar' ? '[font-family:Verdana] ' : ''
                  }${
                    lang === code
                      ? 'bg-white text-[#1C1B18] font-bold shadow-xs dark:bg-[#1C1B18] dark:text-[#F5F3EE]'
                      : 'text-[#1C1B18]/60 dark:text-[#F5F3EE]/60 hover:text-[#1C1B18] dark:hover:text-[#F5F3EE]'
                  }`}
                >
                  {code === 'fr' ? 'FR' : code === 'ar' ? 'العربية' : 'EN'}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex items-center gap-1.5 border border-[rgba(28,27,24,0.14)] dark:border-[rgba(245,243,238,0.18)] px-2.5 py-1 text-[10px] font-mono-label text-[#1C1B18]/75 dark:text-[#F5F3EE]/75 hover:bg-[#F2EFE9] dark:hover:bg-[#24221E] transition-colors cursor-pointer"
            >
              {theme === 'light' ? <Moon className="w-3 h-3" /> : <Sun className="w-3 h-3" />}
              <span className="[font-family:system-ui]">{theme === 'light' ? t.common.darkMode : t.common.lightMode}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Navigation */}
      <header className="sticky top-0 z-40 border-b-2 border-[#1C1B18] dark:border-[#C4A257] bg-[#F9F8F5]/95 backdrop-blur dark:bg-[#141311]/95">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <Link
            to="/"
            className="font-serif-title text-2xl sm:text-[1.65rem] font-bold tracking-[-0.02em] text-[#1C1B18] dark:text-[#F5F3EE] whitespace-nowrap shrink-0"
          >
            {APP_NAME}
          </Link>

          <nav className="hidden md:flex items-center gap-7">
            {navItems.map((item) => {
              const active = location.pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`font-mono-label text-[11px] whitespace-nowrap shrink-0 transition-colors py-1 border-b-2 ${
                    active
                      ? 'text-[#1C1B18] dark:text-[#F5F3EE] font-bold border-[#9A7B38] dark:border-[#C4A257]'
                      : 'text-[#1C1B18]/65 dark:text-[#F5F3EE]/65 border-transparent hover:text-[#1C1B18] dark:hover:text-[#F5F3EE]'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <Button
              size="sm"
              onClick={primaryCta.action}
              className="hidden sm:inline-flex font-mono-label text-[11px] bg-[#57c465] dark:bg-[#57c465]"
            >
              {primaryCta.label}
            </Button>
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="md:hidden min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-none border border-[rgba(28,27,24,0.2)] dark:border-[rgba(245,243,238,0.25)] text-[#1C1B18] dark:text-[#F5F3EE]"
              aria-label="Menu"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="md:hidden border-t border-[rgba(28,27,24,0.14)] dark:border-[rgba(245,243,238,0.15)] bg-white dark:bg-[#1C1B18] px-4 py-4 space-y-4">
            <div className="flex flex-col gap-1">
              {navItems.map((item) => {
                const active = location.pathname === item.to;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileOpen(false)}
                    className={`py-2.5 px-2 font-mono-label text-xs border-s-2 ${
                      active
                        ? 'border-[#9A7B38] text-[#1C1B18] dark:border-[#C4A257] dark:text-[#F5F3EE] font-bold bg-[#F9F8F5] dark:bg-[#24221E]'
                        : 'border-transparent text-[#1C1B18]/75 dark:text-[#F5F3EE]/75'
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </div>
            <div className="pt-3 border-t border-[rgba(28,27,24,0.14)] dark:border-[rgba(245,243,238,0.15)] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <div className="inline-flex border border-[rgba(28,27,24,0.16)] dark:border-[rgba(245,243,238,0.2)]">
                  {(['fr', 'ar', 'en'] as SupportedLanguage[]).map((code) => (
                    <button
                      key={code}
                      type="button"
                      onClick={() => setLang(code)}
                      className={`px-2.5 py-1.5 text-[10px] font-mono-label cursor-pointer ${
                        lang === code
                          ? 'bg-[#1C1B18] text-[#F9F8F5] dark:bg-[#C4A257] dark:text-[#141311] font-bold'
                          : 'text-[#1C1B18]/65 dark:text-[#F5F3EE]/65'
                      }`}
                    >
                      {code === 'fr' ? 'FR' : code === 'ar' ? 'العربية' : 'EN'}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={toggleTheme}
                  className="min-h-[34px] px-2.5 border border-[rgba(28,27,24,0.16)] dark:border-[rgba(245,243,238,0.2)] inline-flex items-center justify-center text-[#1C1B18] dark:text-[#F5F3EE]"
                  aria-label="Toggle theme"
                >
                  {theme === 'light' ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
                </button>
              </div>
              <Button
                size="sm"
                className="font-mono-label text-[11px]"
                onClick={() => {
                  setMobileOpen(false);
                  primaryCta.action();
                }}
              >
                {primaryCta.label}
              </Button>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      {/* Master Legal Registry Footer */}
      <footer className="border-t-2 border-[#1C1B18] dark:border-[#C4A257] bg-white dark:bg-[#1C1B18] mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-10">
            <div className="md:col-span-4 space-y-3">
              <p className="font-serif-title text-2xl font-bold text-[#1C1B18] dark:text-[#F5F3EE]">
                {APP_NAME}
              </p>
              <p className="text-xs text-[#1C1B18]/65 dark:text-[#F5F3EE]/65 leading-relaxed">
                {t.common.provisionalNotice}
              </p>
              <p className="text-xs text-[#1C1B18]/65 dark:text-[#F5F3EE]/65 leading-relaxed">
                {t.common.regulatoryBanner}
              </p>
            </div>

            <div className="md:col-span-2 space-y-3">
              <p className="font-mono-label text-[10px] font-bold text-[#9A7B38] dark:text-[#C4A257]">
                {t.nav.directory}
              </p>
              <ul className="space-y-2 text-xs text-[#1C1B18]/75 dark:text-[#F5F3EE]/75">
                <li>
                  <Link to="/professionals?category=lawyer" className="hover:text-[#1C1B18] dark:hover:text-[#F5F3EE] hover:underline">
                    {t.professions.lawyersPlural}
                  </Link>
                </li>
                <li>
                  <Link to="/professionals?category=notary" className="hover:text-[#1C1B18] dark:hover:text-[#F5F3EE] hover:underline">
                    {t.professions.notariesPlural}
                  </Link>
                </li>
                <li>
                  <Link to="/professionals?category=bailiff" className="hover:text-[#1C1B18] dark:hover:text-[#F5F3EE] hover:underline">
                    {t.professions.bailiffsPlural}
                  </Link>
                </li>
                <li>
                  <Link to="/about" className="hover:text-[#1C1B18] dark:hover:text-[#F5F3EE] hover:underline">
                    {t.nav.about}
                  </Link>
                </li>
              </ul>
            </div>

            <div className="md:col-span-3 space-y-3">
              <p className="font-mono-label text-[10px] font-bold text-[#9A7B38] dark:text-[#C4A257]">
                {t.legal.termsTitle}
              </p>
              <ul className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-1 gap-2 text-xs text-[#1C1B18]/75 dark:text-[#F5F3EE]/75">
                <li>
                  <Link to="/legal/terms" className="hover:text-[#1C1B18] dark:hover:text-[#F5F3EE] hover:underline">
                    {t.legal.termsTitle}
                  </Link>
                </li>
                <li>
                  <Link to="/legal/privacy" className="hover:text-[#1C1B18] dark:hover:text-[#F5F3EE] hover:underline">
                    {t.legal.privacyTitle}
                  </Link>
                </li>
                <li>
                  <Link to="/legal/cookies" className="hover:text-[#1C1B18] dark:hover:text-[#F5F3EE] hover:underline">
                    {t.legal.cookiesTitle}
                  </Link>
                </li>
                <li>
                  <Link to="/legal/professional-conditions" className="hover:text-[#1C1B18] dark:hover:text-[#F5F3EE] hover:underline">
                    {t.legal.proConditionsTitle}
                  </Link>
                </li>
                <li>
                  <Link to="/legal/documents" className="hover:text-[#1C1B18] dark:hover:text-[#F5F3EE] hover:underline">
                    {t.legal.docPolicyTitle}
                  </Link>
                </li>
                <li>
                  <Link to="/legal/disputes" className="hover:text-[#1C1B18] dark:hover:text-[#F5F3EE] hover:underline">
                    {t.legal.disputePolicyTitle}
                  </Link>
                </li>
              </ul>
            </div>

            <div className="md:col-span-3 space-y-3">
              <p className="font-mono-label text-[10px] font-bold text-[#9A7B38] dark:text-[#C4A257]">
                {t.common.language}
              </p>
              <div className="inline-flex border border-[rgba(28,27,24,0.16)] dark:border-[rgba(245,243,238,0.2)] bg-[#F9F8F5] dark:bg-[#141311]">
                {(['fr', 'ar', 'en'] as SupportedLanguage[]).map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setLang(code)}
                    className={`px-3 py-1.5 text-[11px] font-mono-label transition-colors cursor-pointer ${
                      lang === code
                        ? 'bg-[#1C1B18] text-[#F9F8F5] dark:bg-[#C4A257] dark:text-[#141311] font-bold'
                        : 'text-[#1C1B18]/65 dark:text-[#F5F3EE]/65 hover:text-[#1C1B18] dark:hover:text-[#F5F3EE]'
                    }`}
                  >
                    {code === 'fr' ? 'FR' : code === 'ar' ? 'العربية' : 'EN'}
                  </button>
                ))}
              </div>
              <div>
                <button
                  type="button"
                  onClick={toggleTheme}
                  className="inline-flex items-center gap-2 border border-[rgba(28,27,24,0.16)] dark:border-[rgba(245,243,238,0.2)] px-3 py-1.5 text-xs text-[#1C1B18]/75 dark:text-[#F5F3EE]/75 hover:bg-[#F2EFE9] dark:hover:bg-[#24221E] cursor-pointer transition-colors"
                >
                  {theme === 'light' ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
                  <span>{theme === 'light' ? t.common.darkMode : t.common.lightMode}</span>
                </button>
              </div>
            </div>
          </div>

          <div className="pt-6 border-t border-[rgba(28,27,24,0.14)] dark:border-[rgba(245,243,238,0.15)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 font-mono-label text-[10px] text-[#1C1B18]/60 dark:text-[#F5F3EE]/60">
            <span>© {new Date().getFullYear()} {APP_NAME}</span>
            <span>{t.legal.counselReviewNotice}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
