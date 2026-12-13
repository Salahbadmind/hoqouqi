import React, { useState } from 'react';
import { formatSupabaseError, isSupabaseConfigured, supabase } from '@/src/integrations/supabase/client.ts';
import { ALGERIA_WILAYAS } from '@/src/data/algeria-wilayas.ts';
import { useApp } from '@/src/providers/AppContext.tsx';
import { DashboardLayout } from '@/src/layouts/DashboardLayout.tsx';
import { Button, Card, Input, Select } from '@/src/components/ui/Primitives.tsx';
import type { SupportedLanguage } from '@/src/config/app.ts';

export function SettingsPage() {
  const {
    sessionUser,
    userProfile,
    privateInfo,
    lang,
    setLang,
    t,
    refreshProfile,
    addToast,
  } = useApp();

  const [displayName, setDisplayName] = useState(userProfile?.displayName || '');
  const [phone, setPhone] = useState(privateInfo?.phone || '');
  const [wilayaCode, setWilayaCode] = useState(privateInfo?.wilayaCode || '16');
  const [city, setCity] = useState(privateInfo?.city || 'Alger Centre');
  const [notifyEmail, setNotifyEmail] = useState(privateInfo?.notifyEmail ?? true);
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionUser || !isSupabaseConfigured) return;
    setSaving(true);
    try {
      const { error } = await supabase
        .from('profiles')
        .update({
          display_name: displayName.trim() || userProfile?.displayName || 'Utilisateur',
          preferred_language: lang,
          phone: phone.trim(),
          wilaya_code: wilayaCode,
          city: city.trim(),
          notify_email: notifyEmail,
        })
        .eq('id', sessionUser.id);

      if (error) throw error;
      await refreshProfile();
      addToast('success', t.common.successSaved);
    } catch (err) {
      addToast('error', formatSupabaseError(err, t.common.errorGeneric));
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout title={t.nav.settings}>
      <Card>
        <form onSubmit={handleSave} className="space-y-5 max-w-xl">
          <h2 className="font-serif-title text-xl font-bold text-[#1C1B18] dark:text-[#F5F3EE]">
            {t.dashboard.privacySettings}
          </h2>

          <div className="space-y-1">
            <label className="text-xs font-medium">Nom affiché</label>
            <Input value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium">{t.common.language}</label>
            <Select value={lang} onChange={(e) => setLang(e.target.value as SupportedLanguage)}>
              <option value="fr">Français</option>
              <option value="ar">العربية</option>
              <option value="en">English</option>
            </Select>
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
              <Input value={city} onChange={(e) => setCity(e.target.value)} />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium">Téléphone</label>
            <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
          </div>

          <div className="space-y-2.5 pt-2 border-t border-[rgba(28,27,24,0.14)] dark:border-[rgba(245,243,238,0.15)] text-sm">
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={notifyEmail}
                onChange={(e) => setNotifyEmail(e.target.checked)}
              />
              <span className="text-xs text-[#1C1B18]/75 dark:text-[#F5F3EE]/75">
                {t.dashboard.notifyEmail}
              </span>
            </label>
          </div>

          <Button type="submit" loading={saving}>
            {t.common.save}
          </Button>
        </form>
      </Card>
    </DashboardLayout>
  );
}
