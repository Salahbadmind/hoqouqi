import React, { useCallback, useEffect, useState } from 'react';
import { formatSupabaseError, isSupabaseConfigured, supabase } from '@/src/integrations/supabase/client.ts';
import {
  mapDbProfileToUserAccount,
  mapDbProToDomain,
  type DbProfessionalRow,
  type DbProfileRow,
} from '@/src/integrations/supabase/mappers.ts';
import { formatLocalizedDate } from '@/src/i18n/index.ts';
import { useApp } from '@/src/providers/AppContext.tsx';
import { DashboardLayout } from '@/src/layouts/DashboardLayout.tsx';
import {
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Input,
  LoadingState,
  Select,
  StatusLabel,
} from '@/src/components/ui/Primitives.tsx';
import type {
  AuditLog,
  FeatureFlag,
  ProfessionCategory,
  ProfessionalProfile,
  UserAccount,
  VerificationStatus,
} from '@/src/types/domain.ts';

interface ContactMsg {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  created_at: string;
}

export function AdminPage() {
  const {
    sessionUser,
    isAdmin,
    lang,
    t,
    featureFlags,
    specialties,
    refreshPlatformConfig,
    addToast,
  } = useApp();

  const [tab, setTab] = useState<'verifications' | 'users' | 'flags' | 'specialties' | 'messages' | 'audit'>('verifications');
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [professionals, setProfessionals] = useState<ProfessionalProfile[]>([]);
  const [messages, setMessages] = useState<ContactMsg[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [reviewReason, setReviewReason] = useState<Record<string, string>>({});

  // Add specialty form
  const [spCode, setSpCode] = useState('');
  const [spProf, setSpProf] = useState<ProfessionCategory>('lawyer');
  const [spFr, setSpFr] = useState('');
  const [spAr, setSpAr] = useState('');
  const [spEn, setSpEn] = useState('');

  const [confirmAction, setConfirmAction] = useState<{
    title: string;
    description: string;
    danger?: boolean;
    run: () => Promise<void>;
  } | null>(null);

  const loadAdminData = useCallback(async () => {
    if (!isAdmin || !isSupabaseConfigured) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [uRes, pRes, mRes, aRes] = await Promise.all([
        supabase.from('profiles').select('*').order('created_at', { ascending: false }).limit(80),
        supabase.from('professionals').select('*').order('created_at', { ascending: false }).limit(80),
        supabase.from('contact_messages').select('*').order('created_at', { ascending: false }).limit(50),
        supabase.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(60),
      ]);

      const queryErr = uRes.error || pRes.error || mRes.error || aRes.error;
      if (queryErr) throw queryErr;

      if (uRes.data) {
        setUsers((uRes.data as DbProfileRow[]).map(mapDbProfileToUserAccount));
      }
      if (pRes.data) {
        setProfessionals((pRes.data as DbProfessionalRow[]).map(mapDbProToDomain));
      }
      if (mRes.data) {
        setMessages(mRes.data as ContactMsg[]);
      }
      if (aRes.data) {
        setAuditLogs(
          aRes.data.map((row) => ({
            id: row.id,
            actorUid: row.actor_uid,
            actorEmail: row.actor_email || '',
            action: row.action,
            targetCollection: row.target_collection,
            targetId: row.target_id || '',
            details: row.details || '',
            createdAt: row.created_at,
          }))
        );
      }
    } catch (err) {
      addToast('error', formatSupabaseError(err, t.common.errorGeneric));
    } finally {
      setLoading(false);
    }
  }, [isAdmin, addToast, t.common.errorGeneric]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const recordAudit = async (action: string, targetCollection: string, targetId: string, details: string) => {
    if (!sessionUser || !isSupabaseConfigured) return;
    await supabase.from('audit_logs').insert({
      actor_uid: sessionUser.id,
      actor_email: sessionUser.email || '',
      action,
      target_collection: targetCollection,
      target_id: targetId,
      details,
    });
  };

  const handleReviewVerification = async (
    pro: ProfessionalProfile,
    nextStatus: VerificationStatus
  ) => {
    if (!sessionUser) return;
    const reason = (reviewReason[pro.id] || '').trim() || `Decision: ${nextStatus}`;
    const publish = nextStatus !== 'rejected' && nextStatus !== 'suspended';

    try {
      const { error } = await supabase
        .from('professionals')
        .update({
          verification_status: nextStatus,
          is_published: publish,
          review_reason: reason,
          verified_at: nextStatus === 'approved' ? new Date().toISOString().slice(0, 10) : '',
        })
        .eq('id', pro.id);

      if (error) throw error;

      await recordAudit(`verification_${nextStatus}`, 'professionals', pro.id, reason);
      addToast('success', t.common.successSaved);
      await loadAdminData();
    } catch (err) {
      addToast('error', formatSupabaseError(err, t.common.errorGeneric));
    }
  };

  const handleToggleFlag = async (flag: FeatureFlag) => {
    if (!sessionUser) return;
    const nextEnabled = !flag.enabled;
    try {
      const { error } = await supabase.from('feature_flags').upsert({
        key: flag.key,
        enabled: nextEnabled,
        requires_legal_review: flag.requiresLegalReview,
        legal_review_approved: nextEnabled ? true : flag.legalReviewApproved,
        description: flag.description || '',
      });
      if (error) throw error;
      await recordAudit('toggle_feature_flag', 'feature_flags', flag.key, `enabled=${String(nextEnabled)}`);
      await refreshPlatformConfig();
      addToast('success', t.common.successSaved);
    } catch (err) {
      addToast('error', formatSupabaseError(err, t.common.errorGeneric));
    }
  };

  const handleAddSpecialty = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!spCode.trim() || !spFr.trim() || !spAr.trim() || !spEn.trim()) return;
    const cleanId = `sp_${spCode.trim().toLowerCase().replace(/[^a-z0-9_]/g, '_')}`;
    try {
      const { error } = await supabase.from('specialties').upsert({
        id: cleanId,
        code: spCode.trim().toLowerCase(),
        profession: spProf,
        label_fr: spFr.trim(),
        label_ar: spAr.trim(),
        label_en: spEn.trim(),
        is_active: true,
      });
      if (error) throw error;
      await recordAudit('add_specialty', 'specialties', cleanId, spCode.trim());
      setSpCode('');
      setSpFr('');
      setSpAr('');
      setSpEn('');
      await refreshPlatformConfig();
      addToast('success', t.common.successSaved);
    } catch (err) {
      addToast('error', formatSupabaseError(err, t.common.errorGeneric));
    }
  };

  if (!isAdmin) {
    return (
      <DashboardLayout title={t.nav.admin}>
        <ErrorState message={t.common.unauthorized} />
      </DashboardLayout>
    );
  }

  const pendingCount = professionals.filter((p) =>
    ['pending', 'under_review', 'more_info_required'].includes(p.verificationStatus)
  ).length;

  return (
    <DashboardLayout title={t.nav.admin}>
      <div className="flex flex-wrap items-center gap-1 p-1 border border-[rgba(28,27,24,0.16)] dark:border-[rgba(245,243,238,0.2)] bg-[#F2EFE9] dark:bg-[#24221E] w-fit">
        {([
          ['verifications', `${t.nav.verification} (${pendingCount})`],
          ['users', `Comptes (${users.length})`],
          ['flags', t.dashboard.featureFlagsTitle],
          ['specialties', t.common.specialty],
          ['messages', `${t.nav.contact} (${messages.length})`],
          ['audit', 'Audit'],
        ] as const).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`px-3 py-1.5 text-[11px] font-mono-label cursor-pointer ${
              tab === key
                ? 'bg-[#1C1B18] text-[#F9F8F5] dark:bg-[#C4A257] dark:text-[#141311] font-bold'
                : 'text-[#1C1B18]/65 dark:text-[#F5F3EE]/65 hover:text-[#1C1B18] dark:hover:text-[#F5F3EE]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingState message={t.common.loading} />
      ) : (
        <>
          {tab === 'verifications' && (
            <div className="space-y-4">
              {professionals.length === 0 ? (
                <EmptyState title={t.common.empty} />
              ) : (
                professionals.map((pro) => (
                  <Card key={pro.id} className="space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="font-mono-label text-[10px] text-[#9A7B38] dark:text-[#C4A257]">
                          {t.professions[pro.category]} · Reg: {pro.registrationNumber || 'N/A'} · 7 900 DA/an
                        </p>
                        <h3 className="font-serif-title text-lg font-bold">
                          {pro.fullName} — {pro.officeName}
                        </h3>
                        <p className="text-xs text-[#1C1B18]/75 dark:text-[#F5F3EE]/75 mt-1">
                          {pro.chamberOrBarName} · {pro.evidenceSummary}
                        </p>
                      </div>
                      <StatusLabel
                        status={pro.verificationStatus}
                        label={t.statuses[pro.verificationStatus] || pro.verificationStatus}
                      />
                    </div>

                    <Input
                      value={reviewReason[pro.id] || ''}
                      onChange={(e) =>
                        setReviewReason((prev) => ({ ...prev, [pro.id]: e.target.value }))
                      }
                      placeholder="Motif de décision / remarque interne"
                    />

                    <div className="flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        onClick={() =>
                          setConfirmAction({
                            title: t.common.confirm,
                            description: `Approuver ${pro.fullName} (${pro.registrationNumber}) ?`,
                            run: () => handleReviewVerification(pro, 'approved'),
                          })
                        }
                      >
                        {t.statuses.approved}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleReviewVerification(pro, 'more_info_required')}
                      >
                        {t.statuses.more_info_required}
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() =>
                          setConfirmAction({
                            title: t.common.confirm,
                            description: `Refuser la vérification pour ${pro.fullName} ?`,
                            danger: true,
                            run: () => handleReviewVerification(pro, 'rejected'),
                          })
                        }
                      >
                        {t.statuses.rejected}
                      </Button>
                    </div>
                  </Card>
                ))
              )}
            </div>
          )}

          {tab === 'users' && (
            <Card className="overflow-x-auto">
              <table className="w-full text-sm text-start border-collapse">
                <thead>
                  <tr className="border-b border-[rgba(28,27,24,0.14)] dark:border-[rgba(245,243,238,0.15)] text-xs text-[#1C1B18]/65 dark:text-[#F5F3EE]/65">
                    <th className="py-2 text-start">Nom</th>
                    <th className="py-2 text-start">Rôle</th>
                    <th className="py-2 text-start">{t.common.status}</th>
                    <th className="py-2 text-end">{t.common.actions}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[rgba(28,27,24,0.1)] dark:divide-[rgba(245,243,238,0.1)]">
                  {users.map((u) => (
                    <tr key={u.uid}>
                      <td className="py-3 font-medium">{u.displayName}</td>
                      <td className="py-3 font-mono-label text-xs">{u.role}</td>
                      <td className="py-3">
                        <StatusLabel
                          status={u.accountStatus}
                          label={t.statuses[u.accountStatus] || u.accountStatus}
                        />
                      </td>
                      <td className="py-3 text-end">
                        <Button
                          size="sm"
                          variant={u.accountStatus === 'suspended' ? 'outline' : 'danger'}
                          onClick={() =>
                            setConfirmAction({
                              title: t.common.confirm,
                              description: `${u.displayName} — basculer le statut du compte ?`,
                              danger: u.accountStatus !== 'suspended',
                              run: async () => {
                                const next = u.accountStatus === 'suspended' ? 'active' : 'suspended';
                                await supabase
                                  .from('profiles')
                                  .update({ account_status: next })
                                  .eq('id', u.uid);
                                await recordAudit('account_status_change', 'profiles', u.uid, next);
                                await loadAdminData();
                              },
                            })
                          }
                        >
                          {u.accountStatus === 'suspended' ? 'Réactiver' : 'Suspendre'}
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          )}

          {tab === 'flags' && (
            <div className="space-y-4">
              <Card className="text-xs text-amber-900 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/30 border-amber-300 dark:border-amber-800">
                {t.dashboard.featureFlagWarning}
              </Card>
              {Object.values(featureFlags).map((flag) => (
                <Card key={flag.key} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <p className="text-sm font-semibold font-mono">{flag.key}</p>
                    <p className="text-xs text-[#1C1B18]/70 dark:text-[#F5F3EE]/70">{flag.description}</p>
                  </div>
                  <Button
                    size="sm"
                    variant={flag.enabled ? 'secondary' : 'outline'}
                    onClick={() =>
                      setConfirmAction({
                        title: t.common.confirm,
                        description: `Basculer le drapeau "${flag.key}" ?`,
                        danger: !flag.enabled && flag.requiresLegalReview,
                        run: () => handleToggleFlag(flag),
                      })
                    }
                  >
                    {flag.enabled ? 'Activé' : 'Désactivé'}
                  </Button>
                </Card>
              ))}
            </div>
          )}

          {tab === 'specialties' && (
            <div className="space-y-6">
              <Card>
                <form onSubmit={handleAddSpecialty} className="grid grid-cols-1 sm:grid-cols-6 gap-3">
                  <Select
                    value={spProf}
                    onChange={(e) => setSpProf(e.target.value as ProfessionCategory)}
                  >
                    <option value="lawyer">{t.professions.lawyer}</option>
                    <option value="notary">{t.professions.notary}</option>
                    <option value="bailiff">{t.professions.bailiff}</option>
                  </Select>
                  <Input required value={spCode} onChange={(e) => setSpCode(e.target.value)} placeholder="code_key" />
                  <Input required value={spFr} onChange={(e) => setSpFr(e.target.value)} placeholder="Label FR" />
                  <Input required value={spAr} onChange={(e) => setSpAr(e.target.value)} placeholder="التسمية بالعربية" />
                  <Input required value={spEn} onChange={(e) => setSpEn(e.target.value)} placeholder="Label EN" />
                  <Button type="submit">{t.common.submit}</Button>
                </form>
              </Card>

              <Card className="overflow-x-auto">
                <table className="w-full text-xs text-start border-collapse">
                  <thead>
                    <tr className="border-b border-[rgba(28,27,24,0.14)] dark:border-[rgba(245,243,238,0.15)]">
                      <th className="py-2 text-start">Profession</th>
                      <th className="py-2 text-start">FR</th>
                      <th className="py-2 text-start">AR</th>
                      <th className="py-2 text-start">EN</th>
                      <th className="py-2 text-end">Statut</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[rgba(28,27,24,0.1)] dark:divide-[rgba(245,243,238,0.1)]">
                    {specialties.map((s) => (
                      <tr key={s.id}>
                        <td className="py-2.5 font-mono">{s.profession}</td>
                        <td className="py-2.5">{s.labelFr}</td>
                        <td className="py-2.5">{s.labelAr}</td>
                        <td className="py-2.5">{s.labelEn}</td>
                        <td className="py-2.5 text-end">
                          <button
                            type="button"
                            onClick={async () => {
                              await supabase
                                .from('specialties')
                                .update({ is_active: !s.isActive })
                                .eq('id', s.id);
                              await refreshPlatformConfig();
                            }}
                            className="font-mono-label text-[11px] text-[#9A7B38] dark:text-[#C4A257] hover:underline cursor-pointer"
                          >
                            {s.isActive ? 'Actif' : 'Inactif'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Card>
            </div>
          )}

          {tab === 'messages' && (
            <div className="space-y-3">
              {messages.length === 0 ? (
                <EmptyState title={t.common.empty} />
              ) : (
                messages.map((m) => (
                  <Card key={m.id} className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-semibold">{m.subject}</p>
                      <span className="text-xs text-[#1C1B18]/60 dark:text-[#F5F3EE]/60">
                        {m.name} ({m.email})
                      </span>
                    </div>
                    <p className="text-xs text-[#1C1B18]/80 dark:text-[#F5F3EE]/80">{m.message}</p>
                  </Card>
                ))
              )}
            </div>
          )}

          {tab === 'audit' && (
            <Card className="space-y-2">
              {auditLogs.length === 0 ? (
                <EmptyState title={t.common.empty} />
              ) : (
                auditLogs.map((log) => (
                  <div
                    key={log.id}
                    className="py-2 border-b border-[rgba(28,27,24,0.1)] dark:border-[rgba(245,243,238,0.1)] text-xs flex flex-wrap items-center justify-between gap-2"
                  >
                    <span className="font-mono">
                      {log.action} · {log.targetCollection}/{log.targetId || ''}
                    </span>
                    <span className="text-[#1C1B18]/60 dark:text-[#F5F3EE]/60 tabular-nums">
                      {log.actorEmail || log.actorUid} · {formatLocalizedDate(log.createdAt, lang)}
                    </span>
                  </div>
                ))
              )}
            </Card>
          )}
        </>
      )}

      <ConfirmDialog
        open={Boolean(confirmAction)}
        title={confirmAction?.title || t.common.confirm}
        description={confirmAction?.description || ''}
        confirmLabel={t.common.confirm}
        cancelLabel={t.common.cancel}
        danger={confirmAction?.danger}
        onCancel={() => setConfirmAction(null)}
        onConfirm={async () => {
          if (confirmAction) {
            await confirmAction.run();
            setConfirmAction(null);
          }
        }}
      />
    </DashboardLayout>
  );
}
