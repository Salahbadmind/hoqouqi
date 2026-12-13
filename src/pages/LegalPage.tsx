import { Link } from 'react-router-dom';
import { APP_NAME } from '@/src/config/app.ts';
import { useApp } from '@/src/providers/AppContext.tsx';
import { PublicLayout } from '@/src/layouts/PublicLayout.tsx';
import { Card } from '@/src/components/ui/Primitives.tsx';

export type LegalDocKind =
  | 'terms'
  | 'privacy'
  | 'cookies'
  | 'professional-conditions'
  | 'documents'
  | 'disputes';

export function LegalPage({ kind }: { kind: LegalDocKind }) {
  const { lang, t } = useApp();

  const titles: Record<LegalDocKind, string> = {
    terms: t.legal.termsTitle,
    privacy: t.legal.privacyTitle,
    cookies: t.legal.cookiesTitle,
    'professional-conditions': t.legal.proConditionsTitle,
    documents: t.legal.docPolicyTitle,
    disputes: t.legal.disputePolicyTitle,
  };

  const bodyText = {
    fr: {
      terms: `Projet de Conditions Générales d’Utilisation pour ${APP_NAME}. La plateforme est un outil logiciel d’intermédiation et de gestion de dossiers. Elle ne constitue ni un cabinet d’avocats, ni une étude notariale, ni une étude d’huissier. Toute disposition finale doit être révisée par un conseil juridique algérien qualifié.`,
      privacy: `Politique de protection des données conçue pour accompagner la conformité à la Loi algérienne n° 18-07 du 10 juin 2018 relative à la protection des personnes physiques dans le traitement des données à caractère personnel, telle que modifiée et complétée par la Loi n° 25-11. Minimisation des données, accès restreint par défaut, journalisation des consultations documentaires et révision préalable des transferts transfrontaliers requis avant mise en production.`,
      cookies: `Utilisation limitée aux préférences essentielles de session, de langue (fr/ar/en) et de thème d’affichage. Aucun cookie publicitaire ou de pistage commercial n’est activé.`,
      'professional-conditions': `La publication d’un profil professionnel requiert la soumission de justificatifs d’inscription auprès du Barreau ou de la Chambre compétente et une validation administrative préalable. La publicité, le démarchage et le classement rémunéré demeurent strictement désactivés.`,
      documents: `Les documents téléversés sont stockés dans des emplacements privés avec contrôle d’accès par liste explicite, validation stricte de taille et de type MIME, interdiction des exécutables et journalisation des accès.`,
      disputes: `Toute réclamation relative à un compte ou à un comportement inapproprié peut être soumise via le formulaire interne privé de réclamation pour examen par les administrateurs habilités.`,
    },
    en: {
      terms: `Draft Terms of Service for ${APP_NAME}. The platform operates strictly as a technical software intermediary and workspace. It is not a law firm, notary chamber, or bailiff office. All clauses are reserved for review by qualified Algerian legal counsel before production.`,
      privacy: `Privacy framework designed to support compliance with Algerian Law No. 18-07 as amended by Law No. 25-11. Includes data minimization, strict access control, document access logging, and mandatory pre-production assessment of data controller obligations and cross-border hosting flows.`,
      cookies: `Storage is limited to essential authentication session state, language preference (fr/ar/en), and display theme. No advertising or commercial tracking cookies are active.`,
      'professional-conditions': `Publication of a professional listing requires submission of Bar or Chamber registration details and manual administrative review. Advertising, client solicitation, and paid ranking remain disabled.`,
      documents: `Uploaded files are confined to private access-controlled storage with strict MIME-type and size validation, executable blocking, and per-document access audit logs.`,
      disputes: `Users may submit private complaints or abuse reports through the platform moderation workflow without exposing confidential matter contents publicly.`,
    },
    ar: {
      terms: `مسودة شروط الاستخدام لمنصة ${APP_NAME}. تعمل المنصة كوسيط برمجي تقني فقط ولا تقدم استشارات قانونية ولا تمثل أي جهة قضائية أو مهنية. تخضع هذه البنود لمراجعة مستشار قانوني جزائري قبل الإطلاق.`,
      privacy: `سياسة حماية المعطيات المصممة لدعم الامتثال للقانون الجزائري رقم 18-07 المعدل والمتمم بالقانون رقم 25-11، وتشمل تقليص البيانات وحصر الصلاحيات وتسجيل عمليات الاطلاع ومراجعة توطين البيانات قبل الإنتاج.`,
      cookies: `يقتصر التخزين المحلي على حالة الجلسة وتفضيل اللغة (العربية/الفرنسية/الإنجليزية) ومظهر العرض دون أي تتبع إعلاني.`,
      'professional-conditions': `يشترط لنشر الملف المهني تقديم رقم القيد ومعلومات المكتب والتحقق الإداري المسبق، مع تعطيل الإشهار والترتيب المدفوع.`,
      documents: `تُحفظ الوثائق في مساحات خاصة محمية بالصلاحيات مع التحقق من الصيغ والحجم ومنع الملفات التنفيذية وتسجيل كل عملية وصول.`,
      disputes: `يمكن تقديم الشكاوى والتبليغات عبر المسار الداخلي السري لمراجعتها من قبل المشرفين المخولين.`,
    },
  }[lang][kind];

  return (
    <PublicLayout>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
        <div className="border border-[#9A7B38]/50 dark:border-[#C4A257]/50 bg-[#F2EFE9] dark:bg-[#24221E] p-4 text-xs font-medium text-[#1C1B18] dark:text-[#F5F3EE]">
          {t.legal.counselReviewNotice}
        </div>
        <h1 className="font-serif-title text-3xl sm:text-4xl font-bold text-[#1C1B18] dark:text-[#F5F3EE]">{titles[kind]}</h1>
        <Card className="space-y-4">
          <p className="text-sm text-[#1C1B18]/80 dark:text-[#F5F3EE]/80 leading-relaxed">{bodyText}</p>
          <div className="pt-4 border-t border-[rgba(28,27,24,0.14)] dark:border-[rgba(245,243,238,0.15)] flex flex-wrap gap-4 font-mono-label text-[10px] text-[#9A7B38] dark:text-[#C4A257]">
            <Link to="/legal/terms" className="hover:underline">{t.legal.termsTitle}</Link>
            <Link to="/legal/privacy" className="hover:underline">{t.legal.privacyTitle}</Link>
            <Link to="/legal/cookies" className="hover:underline">{t.legal.cookiesTitle}</Link>
            <Link to="/legal/professional-conditions" className="hover:underline">{t.legal.proConditionsTitle}</Link>
            <Link to="/legal/documents" className="hover:underline">{t.legal.docPolicyTitle}</Link>
            <Link to="/legal/disputes" className="hover:underline">{t.legal.disputePolicyTitle}</Link>
          </div>
        </Card>
      </div>
    </PublicLayout>
  );
}
