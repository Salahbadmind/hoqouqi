import React, { useState } from 'react';
import { formatSupabaseError, isSupabaseConfigured, supabase } from '@/src/integrations/supabase/client.ts';
import { contactFormSchema } from '@/src/lib/validation/schemas.ts';
import { useApp } from '@/src/providers/AppContext.tsx';
import { PublicLayout } from '@/src/layouts/PublicLayout.tsx';
import { Button, Card, ErrorState, Input, Textarea } from '@/src/components/ui/Primitives.tsx';

export function ContactPage() {
  const { lang, t, addToast } = useApp();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const parsed = contactFormSchema.safeParse({ name, email, subject, message, honeypot });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || t.common.errorGeneric);
      return;
    }

    if (!isSupabaseConfigured) {
      setError('Configuration Supabase requise pour envoyer un message.');
      return;
    }

    setSubmitting(true);
    try {
      const { error: insertErr } = await supabase.from('contact_messages').insert({
        name: parsed.data.name,
        email: parsed.data.email,
        subject: parsed.data.subject,
        message: parsed.data.message,
        language: lang,
        status: 'new',
      });
      if (insertErr) throw insertErr;

      setSubmitted(true);
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
      addToast('success', t.common.successSaved);
    } catch (err) {
      setError(formatSupabaseError(err, t.common.errorGeneric));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicLayout>
      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
        <div className="space-y-2 border-b border-[#1C1B18] dark:border-[#C4A257] pb-4">
          <h1 className="font-serif-title text-3xl sm:text-4xl font-bold text-[#1C1B18] dark:text-[#F5F3EE]">{t.nav.contact}</h1>
          <p className="text-sm text-[#1C1B18]/70 dark:text-[#F5F3EE]/70">
            {t.common.regulatoryBanner}
          </p>
        </div>

        <Card>
          {submitted ? (
            <div className="space-y-4 py-4">
              <p className="text-base font-semibold text-emerald-700 dark:text-emerald-400">
                {t.common.successSaved}
              </p>
              <Button variant="outline" onClick={() => setSubmitted(false)}>
                {t.common.back}
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && <ErrorState message={error} />}
              <input
                type="text"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
                tabIndex={-1}
                autoComplete="off"
                className="hidden"
                aria-hidden="true"
              />
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#1C1B18]/80 dark:text-[#F5F3EE]/80">
                  {t.auth.emailLabel}
                </label>
                <Input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nom@exemple.dz"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#1C1B18]/80 dark:text-[#F5F3EE]/80">
                  Nom complet
                </label>
                <Input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  minLength={2}
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#1C1B18]/80 dark:text-[#F5F3EE]/80">
                  Objet
                </label>
                <Input
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  minLength={3}
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#1C1B18]/80 dark:text-[#F5F3EE]/80">
                  Message
                </label>
                <Textarea
                  required
                  rows={5}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  minLength={10}
                />
              </div>
              <Button type="submit" loading={submitting} className="w-full sm:w-auto">
                {t.common.submit}
              </Button>
            </form>
          )}
        </Card>
      </div>
    </PublicLayout>
  );
}
