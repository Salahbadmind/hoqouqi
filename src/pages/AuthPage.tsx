import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Check, Eye, EyeOff, Lock } from 'lucide-react';
import {
  formatSupabaseError,
  isSupabaseConfigured,
  isSupabaseSecretKeyUsed,
  supabase,
} from '@/src/integrations/supabase/client.ts';
import { strongPasswordSchema } from '@/src/lib/validation/schemas.ts';
import { useApp } from '@/src/providers/AppContext.tsx';
import { PublicLayout } from '@/src/layouts/PublicLayout.tsx';
import { Button, Card, ErrorState, Input } from '@/src/components/ui/Primitives.tsx';

export function AuthPage() {
  const { sessionUser, userProfile, isAdmin, t, addToast } = useApp();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const intentParam = searchParams.get('intent') || '';

  const [mode, setMode] = useState<'login' | 'register'>(
    intentParam === 'professional' ? 'register' : 'login'
  );
  const [accountType, setAccountType] = useState<'client' | 'professional'>(
    intentParam === 'professional' ? 'professional' : 'client'
  );
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!sessionUser) return;
    if (isAdmin || userProfile?.role === 'admin') {
      navigate('/dashboard/admin', { replace: true });
    } else if (userProfile) {
      if (userProfile.role === 'professional') {
        navigate('/dashboard/profile', { replace: true });
      } else {
        navigate('/professionals', { replace: true });
      }
    } else {
      const metaIntent = sessionUser.user_metadata?.intended_role;
      const resolvedIntent =
        metaIntent === 'professional' || accountType === 'professional'
          ? 'professional'
          : 'client';
      navigate(
        resolvedIntent === 'professional' ? '/onboarding?intent=professional' : '/onboarding',
        { replace: true }
      );
    }
  }, [sessionUser, userProfile, isAdmin, navigate, accountType]);

  const passwordChecks = {
    length: password.length >= 8,
    upper: /[A-Z]/.test(password),
    lower: /[a-z]/.test(password),
    digit: /\d/.test(password),
    matches: password.length > 0 && password === confirmPassword,
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (isSupabaseSecretKeyUsed) {
      setError(
        'Clé secrète détectée dans VITE_SUPABASE_ANON_KEY : utilisez uniquement votre clé publique (sb_publishable_... ou anon public), jamais sb_secret_...'
      );
      return;
    }

    if (!isSupabaseConfigured) {
      setError(
        'Configuration Supabase requise : définissez VITE_SUPABASE_URL et VITE_SUPABASE_ANON_KEY.'
      );
      return;
    }

    if (mode === 'register') {
      const parsedPassword = strongPasswordSchema.safeParse(password);
      if (!parsedPassword.success) {
        setError(parsedPassword.error.issues[0]?.message || 'Mot de passe trop faible.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Les deux mots de passe saisis ne correspondent pas.');
        return;
      }
    }

    setLoading(true);
    try {
      if (mode === 'login') {
        const { error: signInErr } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (signInErr) throw signInErr;
      } else {
        const { data, error: signUpErr } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              intended_role: accountType,
            },
          },
        });
        if (signUpErr) throw signUpErr;

        if (!data.session) {
          addToast(
            'info',
            'Compte créé. Vérifiez votre boîte e-mail pour confirmer votre adresse puis connectez-vous.'
          );
          setMode('login');
          setPassword('');
          setConfirmPassword('');
        } else {
          addToast('success', 'Compte créé avec succès.');
        }
      }
    } catch (err) {
      setError(formatSupabaseError(err, t.common.errorGeneric));
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async () => {
    if (!email.trim()) {
      setError('Veuillez saisir votre adresse e-mail pour réinitialiser le mot de passe.');
      return;
    }
    if (!isSupabaseConfigured) {
      setError('Supabase n’est pas encore configuré.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const { error: resetErr } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/auth`,
      });
      if (resetErr) throw resetErr;
      addToast('success', t.auth.resetSent);
    } catch (err) {
      setError(formatSupabaseError(err, t.common.errorGeneric));
    } finally {
      setLoading(false);
    }
  };

  return (
    <PublicLayout>
      <div className="max-w-md mx-auto px-4 py-14 space-y-6">
        <div className="text-center space-y-2">
          <h1 className="font-serif-title text-3xl font-bold text-[#1C1B18] dark:text-[#F5F3EE]">
            {t.auth.title}
          </h1>
          <p className="text-sm text-[#1C1B18]/70 dark:text-[#F5F3EE]/70">
            Accédez à votre espace Client ou Professionnel (Avocat, Notaire, Huissier).
          </p>
        </div>

        <Card className="space-y-5">
          {isSupabaseSecretKeyUsed && (
            <ErrorState message="Erreur de configuration : vous avez placé une clé secrète Supabase (sb_secret_... ou service_role) dans VITE_SUPABASE_ANON_KEY. Remplacez-la par votre clé publique Publishable (sb_publishable_... ou anon public) dans Supabase → Settings → API Keys." />
          )}
          {error && <ErrorState message={error} />}

          {/* Account Type Selector: Client vs Professional */}
          <div className="space-y-1.5">
            <label className="font-mono-label text-[10px] text-[#1C1B18]/65 dark:text-[#F5F3EE]/65">
              Type de Compte
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setAccountType('client')}
                className={`py-2.5 px-3 text-xs font-mono-label border cursor-pointer transition-colors ${
                  accountType === 'client'
                    ? 'bg-[#1C1B18] text-[#F9F8F5] border-[#1C1B18] dark:bg-[#C4A257] dark:text-[#141311] font-bold'
                    : 'bg-white text-[#1C1B18] border-[rgba(28,27,24,0.2)] dark:bg-[#1C1B18] dark:text-[#F5F3EE]'
                }`}
              >
                Client / Citoyen
              </button>
              <button
                type="button"
                onClick={() => setAccountType('professional')}
                className={`py-2.5 px-3 text-xs font-mono-label border cursor-pointer transition-colors ${
                  accountType === 'professional'
                    ? 'bg-[#1C1B18] text-[#F9F8F5] border-[#1C1B18] dark:bg-[#C4A257] dark:text-[#141311] font-bold'
                    : 'bg-white text-[#1C1B18] border-[rgba(28,27,24,0.2)] dark:bg-[#1C1B18] dark:text-[#F5F3EE]'
                }`}
              >
                Avocat / Notaire / Huissier
              </button>
            </div>
          </div>

          <div className="flex items-center p-1 border border-[rgba(28,27,24,0.16)] dark:border-[rgba(245,243,238,0.2)] bg-[#F2EFE9] dark:bg-[#24221E]">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`flex-1 py-1.5 text-[11px] font-mono-label cursor-pointer ${
                mode === 'login'
                  ? 'bg-[#1C1B18] text-[#F9F8F5] dark:bg-[#C4A257] dark:text-[#141311] font-bold'
                  : 'text-[#1C1B18]/65 dark:text-[#F5F3EE]/65'
              }`}
            >
              {t.auth.signInEmail}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
              }}
              className={`flex-1 py-1.5 text-[11px] font-mono-label cursor-pointer ${
                mode === 'register'
                  ? 'bg-[#1C1B18] text-[#F9F8F5] dark:bg-[#C4A257] dark:text-[#141311] font-bold'
                  : 'text-[#1C1B18]/65 dark:text-[#F5F3EE]/65'
              }`}
            >
              {t.auth.registerEmail}
            </button>
          </div>

          <form onSubmit={handleEmailAuth} className="space-y-4">
            <div className="space-y-1">
              <label className="text-xs font-medium text-[#1C1B18]/80 dark:text-[#F5F3EE]/80">
                {t.auth.emailLabel}
              </label>
              <Input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nom@exemple.dz"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-[#1C1B18]/80 dark:text-[#F5F3EE]/80">
                {t.auth.passwordLabel}
              </label>
              <div className="relative">
                <Input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="pe-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                  className="absolute inset-y-0 end-0 px-3 flex items-center text-[#1C1B18]/55 hover:text-[#1C1B18] dark:text-[#F5F3EE]/55 dark:hover:text-[#F5F3EE] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {mode === 'register' && (
              <>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-[#1C1B18]/80 dark:text-[#F5F3EE]/80">
                    Confirmer le mot de passe
                  </label>
                  <div className="relative">
                    <Input
                      type={showConfirmPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="••••••••"
                      className="pe-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((prev) => !prev)}
                      aria-label={showConfirmPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                      className="absolute inset-y-0 end-0 px-3 flex items-center text-[#1C1B18]/55 hover:text-[#1C1B18] dark:text-[#F5F3EE]/55 dark:hover:text-[#F5F3EE] cursor-pointer"
                    >
                      {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="p-3 border border-[rgba(28,27,24,0.14)] dark:border-[rgba(245,243,238,0.16)] bg-[#F9F8F5] dark:bg-[#141311] space-y-1.5 text-[11px]">
                  <p className="font-mono-label text-[10px] text-[#9A7B38] dark:text-[#C4A257] flex items-center gap-1.5">
                    <Lock className="w-3 h-3" />
                    <span>Exigences de sécurité</span>
                  </p>
                  <div className="grid grid-cols-2 gap-1 text-[#1C1B18]/75 dark:text-[#F5F3EE]/75">
                    <span className={`inline-flex items-center gap-1 ${passwordChecks.length ? 'text-emerald-700 dark:text-emerald-400 font-medium' : ''}`}>
                      <Check className="w-3 h-3" /> 8+ caractères
                    </span>
                    <span className={`inline-flex items-center gap-1 ${passwordChecks.upper ? 'text-emerald-700 dark:text-emerald-400 font-medium' : ''}`}>
                      <Check className="w-3 h-3" /> 1 majuscule
                    </span>
                    <span className={`inline-flex items-center gap-1 ${passwordChecks.lower ? 'text-emerald-700 dark:text-emerald-400 font-medium' : ''}`}>
                      <Check className="w-3 h-3" /> 1 minuscule
                    </span>
                    <span className={`inline-flex items-center gap-1 ${passwordChecks.digit ? 'text-emerald-700 dark:text-emerald-400 font-medium' : ''}`}>
                      <Check className="w-3 h-3" /> 1 chiffre
                    </span>
                    <span className={`col-span-2 inline-flex items-center gap-1 ${passwordChecks.matches ? 'text-emerald-700 dark:text-emerald-400 font-medium' : ''}`}>
                      <Check className="w-3 h-3" /> Confirmation identique
                    </span>
                  </div>
                </div>
              </>
            )}

            <Button type="submit" loading={loading} className="w-full font-mono-label text-xs" size="lg">
              {mode === 'login' ? t.auth.signInEmail : t.auth.registerEmail}
            </Button>
          </form>

          <div className="flex items-center justify-between text-xs pt-1">
            <button
              type="button"
              onClick={handleReset}
              className="font-mono-label text-[11px] text-[#9A7B38] dark:text-[#C4A257] hover:underline cursor-pointer"
            >
              {t.auth.resetPassword}
            </button>
          </div>
        </Card>
      </div>
    </PublicLayout>
  );
}
