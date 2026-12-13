import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LogOut,
  Menu,
  Moon,
  Settings,
  ShieldCheck,
  Sun,
  UserCheck,
  X,
} from 'lucide-react';
import { APP_NAME, type SupportedLanguage } from '@/src/config/app.ts';
import { useApp } from '@/src/providers/AppContext.tsx';
import { Button, LoadingState } from '@/src/components/ui/Primitives.tsx';

export function DashboardLayout({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const {
    authReady,
    sessionUser,
    userProfile,
    isAdmin,
    lang,
    setLang,
    theme,
    toggleTheme,
    t,
    logout,
  } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  React.useEffect(() => {
    if (authReady && !sessionUser) {
      navigate('/auth', { replace: true });
    } else if (authReady && sessionUser && !userProfile && !isAdmin) {
      navigate('/onboarding', { replace: true });
    } else if (authReady && location.pathname.startsWith('/dashboard/admin') && !isAdmin) {
      navigate(userProfile?.role === 'professional' ? '/dashboard/profile' : '/professionals', { replace: true });
    }
  }, [authReady, sessionUser, userProfile, isAdmin, location.pathname, navigate]);

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F9F8F5] dark:bg-[#141311]">
        <LoadingState message={t.common.loading} />
      </div>
    );
  }

  if (!sessionUser || (!userProfile && !isAdmin)) {
    return null;
  }

  if (location.pathname.startsWith('/dashboard/admin') && !isAdmin) {
    return null;
  }

  const role = isAdmin ? 'admin' : userProfile?.role || 'client';

  const links = [
    {
      to: '/dashboard/profile',
      label: 'Mon Profil & Portfolio',
      icon: UserCheck,
      show: role === 'professional',
    },
    {
      to: '/dashboard/verification',
      label: t.nav.verification,
      icon: ShieldCheck,
      show: role === 'professional',
    },
    {
      to: '/dashboard/settings',
      label: t.nav.settings,
      icon: Settings,
      show: true,
    },
    {
      to: '/dashboard/admin',
      label: t.nav.admin,
      icon: ShieldCheck,
      show: isAdmin,
    },
  ].filter((item) => item.show);

  const sidebarContent = (
    <div className="flex flex-col h-full justify-between p-4 space-y-6">
      <div className="space-y-6">
        <div className="flex items-center justify-between px-2 pb-3 border-b border-[rgba(28,27,24,0.14)] dark:border-[rgba(245,243,238,0.15)]">
          <Link to="/" className="font-serif-title text-xl font-bold tracking-tight text-[#1C1B18] dark:text-[#F5F3EE]">
            {APP_NAME}
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 border border-[rgba(28,27,24,0.16)] dark:border-[rgba(245,243,238,0.2)] text-[#1C1B18]/70 dark:text-[#F5F3EE]/70 hover:bg-[#F2EFE9] dark:hover:bg-[#24221E]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="space-y-1">
          {links.map((item) => {
            const Icon = item.icon;
            const active = location.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center justify-between px-3 py-2.5 text-sm font-medium transition-colors border-s-2 ${
                  active
                    ? 'bg-[#1C1B18] text-[#F9F8F5] border-[#9A7B38] dark:bg-[#C4A257] dark:text-[#141311] dark:border-[#F5F3EE]'
                    : 'border-transparent text-[#1C1B18]/75 hover:bg-[#F2EFE9] dark:text-[#F5F3EE]/75 dark:hover:bg-[#24221E]'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="space-y-3 pt-4 border-t border-[rgba(28,27,24,0.14)] dark:border-[rgba(245,243,238,0.15)]">
        <div className="px-2 space-y-0.5">
          <p className="text-xs font-semibold text-[#1C1B18] dark:text-[#F5F3EE] truncate">
            {userProfile?.displayName || sessionUser.email}
          </p>
          <p className="font-mono-label text-[10px] text-[#9A7B38] dark:text-[#C4A257]">
            {role.toUpperCase()}
          </p>
        </div>

        <div className="flex items-center justify-between gap-2 px-1">
          <div className="inline-flex border border-[rgba(28,27,24,0.16)] dark:border-[rgba(245,243,238,0.2)] bg-[#F9F8F5] dark:bg-[#141311]">
            {(['fr', 'ar', 'en'] as SupportedLanguage[]).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => setLang(code)}
                className={`px-2 py-1 text-[10px] font-mono-label cursor-pointer ${
                  lang === code
                    ? 'bg-[#1C1B18] text-[#F9F8F5] dark:bg-[#C4A257] dark:text-[#141311] font-bold'
                    : 'text-[#1C1B18]/60 dark:text-[#F5F3EE]/60'
                }`}
              >
                {code.toUpperCase()}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={toggleTheme}
            className="p-2 border border-[rgba(28,27,24,0.16)] dark:border-[rgba(245,243,238,0.2)] text-[#1C1B18]/75 dark:text-[#F5F3EE]/75 hover:bg-[#F2EFE9] dark:hover:bg-[#24221E] cursor-pointer"
            aria-label="Toggle theme"
          >
            {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
          </button>
        </div>

        <Button
          variant="outline"
          size="sm"
          className="w-full justify-start font-mono-label text-[11px]"
          onClick={async () => {
            await logout();
            navigate('/');
          }}
        >
          <LogOut className="w-4 h-4" />
          <span>{t.common.signOut}</span>
        </Button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F9F8F5] text-[#1C1B18] dark:bg-[#141311] dark:text-[#F5F3EE]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-e border-[rgba(28,27,24,0.14)] dark:border-[rgba(245,243,238,0.15)] bg-white dark:bg-[#1C1B18] sticky top-0 h-screen overflow-y-auto">
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#141311]/70"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-white dark:bg-[#1C1B18] h-full overflow-y-auto z-10 border-e border-[rgba(28,27,24,0.14)] dark:border-[rgba(245,243,238,0.15)]">
            {sidebarContent}
          </aside>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 border-b-2 border-[#1C1B18] dark:border-[#C4A257] bg-white dark:bg-[#1C1B18] px-4 sm:px-8 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden min-h-[40px] min-w-[40px] inline-flex items-center justify-center border border-[rgba(28,27,24,0.2)] dark:border-[rgba(245,243,238,0.2)]"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="font-serif-title text-xl sm:text-2xl font-bold text-[#1C1B18] dark:text-[#F5F3EE] truncate">
              {title}
            </h1>
          </div>
          <Link
            to="/professionals"
            className="font-mono-label text-[11px] font-bold text-[#9A7B38] dark:text-[#C4A257] hover:underline whitespace-nowrap shrink-0"
          >
            {t.nav.directory} →
          </Link>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-6xl w-full mx-auto space-y-6">
          {children}
        </main>
      </div>
    </div>
  );
}
