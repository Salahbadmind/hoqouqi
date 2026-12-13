import { ExternalLink, Scale } from 'lucide-react';
import { useApp } from '@/src/providers/AppContext.tsx';
import { PublicLayout } from '@/src/layouts/PublicLayout.tsx';
import { Card } from '@/src/components/ui/Primitives.tsx';

export function FaqPage() {
  const { lang, t } = useApp();

  const officialLawsCopy = {
    fr: {
      eyebrow: 'PORTAIL OFFICIEL · MINISTÈRE DE LA JUSTICE',
      title: 'Dernières mises à jour des lois et textes réglementaires',
      desc: 'Consultez les dernières lois, codes et mises à jour juridiques officielles en Algérie directement sur le site du Ministère de la Justice.',
      cta: 'Voir les dernières lois (droit.mjustice.gov.dz)',
    },
    ar: {
      eyebrow: 'البوابة الرسمية · وزارة العدل',
      title: 'آخر التحديثات القانونية والنصوص التشريعية',
      desc: 'اطلع على آخر القوانين والتعديلات والنصوص التشريعية والتنظيمية الرسمية في الجزائر مباشرة عبر بوابة وزارة العدل.',
      cta: 'الاطلاع على آخر تحديثات القوانين',
    },
    en: {
      eyebrow: 'OFFICIAL PORTAL · MINISTRY OF JUSTICE',
      title: 'Latest Algerian Laws & Regulatory Updates',
      desc: 'Access the latest official Algerian laws, legal codes, and regulatory updates directly on the Ministry of Justice portal.',
      cta: 'View Latest Law Updates (droit.mjustice.gov.dz)',
    },
  }[lang];

  const faqs = {
    fr: [
      {
        q: '1. Comment fonctionne l’inscription et la vérification des professionnels ?',
        a: 'Les professionnels sélectionnent leur catégorie (Avocat, Notaire ou Huissier), soumettent leurs informations d’inscription et coordonnées de cabinet. Leur profil reste en attente et invisible publiquement jusqu’à validation manuelle par un administrateur.',
      },
      {
        q: '2. Mes demandes juridiques et documents sont-ils publics ?',
        a: 'Non. Toutes les demandes, conversations privées et pièces justificatives sont strictement privées, inaccessibles aux moteurs de recherche et réservées aux seuls participants autorisés.',
      },
      {
        q: '3. Comment sont gérés les rendez-vous ?',
        a: 'Les clients et professionnels peuvent proposer, confirmer, reporter ou annuler des rendez-vous avec affichage dans le fuseau horaire local (Africa/Algiers par défaut).',
      },
      {
        q: '4. La plateforme fournit-elle des conseils juridiques ?',
        a: 'Non. Il s’agit uniquement d’un logiciel d’intermédiation et d’organisation documentaire. Seul un professionnel qualifié peut vous conseiller ou vous représenter.',
      },
      {
        q: '5. Comment signaler un abus ou déposer une réclamation ?',
        a: 'Depuis votre tableau de bord, un module privé de réclamation et de retour de satisfaction permet de saisir l’équipe de modération sans exposition publique.',
      },
    ],
    en: [
      {
        q: '1. How does professional registration and verification work?',
        a: 'Practitioners select their regulated category (Lawyer, Notary, or Bailiff) and submit registration references and office details. Profiles remain pending and hidden from public search until reviewed by an administrator.',
      },
      {
        q: '2. Are my legal requests and documents public?',
        a: 'No. Legal requests, private conversations, and documents are strictly private, blocked from search indexing, and accessible only to explicitly authorized participants.',
      },
      {
        q: '3. How are appointments scheduled?',
        a: 'Clients and professionals can request, confirm, reschedule, or cancel remote or in-person appointments with timezone-aware scheduling.',
      },
      {
        q: '4. Does the platform provide legal advice?',
        a: 'No. The platform is strictly a software intermediary and workspace. Only a qualified legal professional can provide legal advice or representation.',
      },
      {
        q: '5. How do I report an issue or submit a complaint?',
        a: 'Authenticated users can file private complaints and post-engagement satisfaction feedback directly from their dashboard.',
      },
    ],
    ar: [
      {
        q: '1. كيف يتم تسجيل المهنيين والتحقق من ملفاتهم؟',
        a: 'يختار المهني فئته القانونية (محامٍ، موثق، أو محضر قضائي) ويقدم بيانات القيد ومعلومات المكتب. يظل الملف قيد الانتظار وغير منشور للعموم حتى تتم مراجعته واعتماده يدوياً من الإدارة.',
      },
      {
        q: '2. هل طلباتي القانونية ووثائقي متاحة للعموم؟',
        a: 'لا. جميع الطلبات والمراسلات والوثائق سرية تماماً، وممنوعة من فهرسة محركات البحث، ولا يطلع عليها إلا الأطراف المخولون.',
      },
      {
        q: '3. كيف تتم إدارة المواعيد؟',
        a: 'يمكن للعميل والمهني اقتراح موعد أو تأكيده أو إعادة جدولته أو إلغاؤه حضورياً أو عن بُعد مع مراعاة التوقيت المحلي.',
      },
      {
        q: '4. هل تقدم المنصة استشارات قانونية؟',
        a: 'لا. المنصة أداة برمجية تنظيمية فقط، ولا تقدم استشارات قانونية ولا تحل محل المهنيين القانونيين.',
      },
      {
        q: '5. كيف أقدم شكوى أو تبليغاً؟',
        a: 'من خلال لوحة التحكم، يتوفر نموذج خاص للشكاوى والتقييمات السرية للمراجعة من طرف الإدارة.',
      },
    ],
  }[lang];

  return (
    <PublicLayout>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
        <h1 className="font-serif-title text-3xl sm:text-4xl font-bold text-[#1C1B18] dark:text-[#F5F3EE] border-b border-[#1C1B18] dark:border-[#C4A257] pb-4">{t.nav.faq}</h1>

        <Card className="bg-[#F2EFE9] dark:bg-[#24221E] border-[#1C1B18] dark:border-[#C4A257] flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 font-mono-label text-[10px] font-bold text-[#9A7B38] dark:text-[#C4A257]">
              <Scale className="w-3.5 h-3.5 shrink-0" />
              <span>{officialLawsCopy.eyebrow}</span>
            </div>
            <h2 className="font-serif-title text-xl font-bold text-[#1C1B18] dark:text-[#F5F3EE]">
              {officialLawsCopy.title}
            </h2>
            <p className="text-xs sm:text-sm text-[#1C1B18]/75 dark:text-[#F5F3EE]/75 leading-relaxed">
              {officialLawsCopy.desc}
            </p>
          </div>
          <a
            href="https://droit.mjustice.gov.dz/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[44px] bg-[#1C1B18] text-[#F9F8F5] hover:bg-[#32302B] dark:bg-[#C4A257] dark:text-[#141311] dark:hover:bg-[#D4B56C] border border-[#1C1B18] dark:border-[#C4A257] font-mono-label text-[11px] font-bold whitespace-nowrap shrink-0 transition-colors"
          >
            <span>{officialLawsCopy.cta}</span>
            <ExternalLink className="w-3.5 h-3.5 shrink-0" />
          </a>
        </Card>

        <div className="space-y-4">
          {faqs.map((item) => (
            <Card key={item.q} className="space-y-2">
              <h2 className="font-serif-title text-xl font-bold text-[#1C1B18] dark:text-[#F5F3EE]">{item.q}</h2>
              <p className="text-sm text-[#1C1B18]/75 dark:text-[#F5F3EE]/75 leading-relaxed">{item.a}</p>
            </Card>
          ))}
        </div>
      </div>
    </PublicLayout>
  );
}
