import React, { useEffect, useState } from 'react';
import { formatSupabaseError, isSupabaseConfigured, supabase } from '@/src/integrations/supabase/client.ts';
import { VERIFICATION_CHECKLISTS } from '@/src/config/app.ts';
import { useApp } from '@/src/providers/AppContext.tsx';
import { DashboardLayout } from '@/src/layouts/DashboardLayout.tsx';
import {
  Button,
  Card,
  EmptyState,
  Input,
  StatusLabel,
  Textarea,
} from '@/src/components/ui/Primitives.tsx';

export function VerificationPage() {
  const { sessionUser, professionalProfile, t, refreshProfile, addToast } = useApp();

  const [registrationNumber, setRegistrationNumber] = useState('');
  const [chamberOrBarName, setChamberOrBarName] = useState('');
  const [evidenceSummary, setEvidenceSummary] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!professionalProfile) return;
    setRegistrationNumber(professionalProfile.registrationNumber || '');
    setChamberOrBarName(professionalProfile.chamberOrBarName || '');
    setEvidenceSummary(professionalProfile.evidenceSummary || '');
  }, [professionalProfile]);

  const handleResubmitVerification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionUser || !professionalProfile || !isSupabaseConfigured) return;
    setSaving(true);
    try {
      const { error } = await supabase
        .from('professionals')
        .update({
          registration_number: registrationNumber.trim(),
          chamber_or_bar_name: chamberOrBarName.trim(),
          evidence_summary: evidenceSummary.trim(),
          verification_status: 'pending',
        })
        .eq('id', professionalProfile.id);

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
    <DashboardLayout title={t.nav.verification}>
      {!professionalProfile ? (
        <EmptyState title={t.common.empty} />
      ) : (
        <Card className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-serif-title text-xl font-bold text-[#1C1B18] dark:text-[#F5F3EE]">
                {t.professions[professionalProfile.category]} — {professionalProfile.officeName}
              </h2>
              <p className="text-xs text-[#1C1B18]/70 dark:text-[#F5F3EE]/70">
                {t.discovery.verificationExplain}
              </p>
            </div>
            <StatusLabel
              status={professionalProfile.verificationStatus}
              label={t.statuses[professionalProfile.verificationStatus] || professionalProfile.verificationStatus}
            />
          </div>

          {professionalProfile.reviewReason && (
            <div className="p-3 border border-amber-300 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/30 text-xs text-amber-900 dark:text-amber-200">
              {professionalProfile.reviewReason}
            </div>
          )}

          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#1C1B18] dark:text-[#F5F3EE]">
              {t.dashboard.verificationChecklist}
            </p>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-[#1C1B18]/75 dark:text-[#F5F3EE]/75">
              {VERIFICATION_CHECKLISTS[professionalProfile.category].map((item) => (
                <li key={item} className="p-2.5 border border-[rgba(28,27,24,0.14)] dark:border-[rgba(245,243,238,0.16)]">
                  ✓ {item.replace(/_/g, ' ')}
                </li>
              ))}
            </ul>
          </div>

          <form
            onSubmit={handleResubmitVerification}
            className="space-y-4 pt-4 border-t border-[rgba(28,27,24,0.14)] dark:border-[rgba(245,243,238,0.15)]"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-medium">{t.dashboard.registrationNumber}</label>
                <Input
                  required
                  value={registrationNumber}
                  onChange={(e) => setRegistrationNumber(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium">{t.dashboard.chamberName}</label>
                <Input
                  required
                  value={chamberOrBarName}
                  onChange={(e) => setChamberOrBarName(e.target.value)}
                />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <label className="text-xs font-medium">{t.dashboard.evidenceSummary}</label>
                <Textarea
                  rows={3}
                  value={evidenceSummary}
                  onChange={(e) => setEvidenceSummary(e.target.value)}
                />
              </div>
            </div>

            {['not_submitted', 'pending', 'more_info_required', 'rejected'].includes(
              professionalProfile.verificationStatus
            ) && (
              <Button type="submit" loading={saving}>
                {t.dashboard.submitVerification}
              </Button>
            )}
          </form>
        </Card>
      )}
    </DashboardLayout>
  );
}
