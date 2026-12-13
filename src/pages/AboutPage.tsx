import { APP_NAME } from '@/src/config/app.ts';
import { useApp } from '@/src/providers/AppContext.tsx';
import { PublicLayout } from '@/src/layouts/PublicLayout.tsx';
import { Card } from '@/src/components/ui/Primitives.tsx';

export function AboutPage() {
  const { lang, t } = useApp();

  const content = {
    fr: {
      title: `À propos de ${APP_NAME}`,
      missionTitle: 'Notre mission',
      missionBody:
        'Faciliter la mise en relation structurée et confidentielle entre les citoyens, les entreprises algériennes et les professionnels du droit (avocats, notaires et huissiers de justice) à travers les 58 wilayas.',
      roleTitle: 'Rôle et limites de la plateforme',
      roleBody:
        'La plateforme agit strictement comme un intermédiaire logiciel technique. Elle ne fournit aucun conseil juridique, ne représente aucun client, ne se substitue à aucun professionnel réglementé et ne garantit aucune issue judiciaire ou notariale.',
      complianceTitle: 'Conformité réglementaire et déontologique',
      complianceBody:
        'Les fonctionnalités liées à la publicité des avocats, au démarchage, au classement payant, aux avis publics ou au partage d’honoraires sont désactivées par défaut et soumises à un contrôle par drapeaux réglementaires.',
    },
    en: {
      title: `About ${APP_NAME}`,
      missionTitle: 'Our Mission',
      missionBody:
        'Enable structured, confidential connection between individuals, Algerian businesses, and qualified legal professionals (lawyers, notaries, and bailiffs) across all 58 wilayas.',
      roleTitle: 'Platform Role and Limitations',
      roleBody:
        'The platform acts strictly as a technical software intermediary. It does not provide legal advice, represent clients, replace regulated practitioners, or guarantee legal outcomes.',
      complianceTitle: 'Regulatory and Ethical Compliance',
      complianceBody:
        'Features involving lawyer advertising, client solicitation, paid ranking, public ratings, or fee commissions remain disabled by default under a strict regulatory feature-flag system.',
    },
    ar: {
      title: `حول منصة ${APP_NAME}`,
      missionTitle: 'مهمتنا',
      missionBody:
        'تسهيل التواصل المنظم والسري بين المواطنين والمؤسسات الجزائرية ومهنيي القانون (المحامين والموثقين والمحضرين القضائيين) عبر جميع الولايات الـ 58.',
      roleTitle: 'دور المنصة وحدودها',
      roleBody:
        'تعمل المنصة بصفتها وسيطاً برمجياً تقنياً فقط. لا تقدم استشارات قانونية، ولا تمثل الموكلين، ولا تحل محل المهنيين القانونيين، ولا تضمن أي نتائج قضائية.',
      complianceTitle: 'الامتثال التنظيمي وأخلاقيات المهنة',
      complianceBody:
        'تبقى الميزات المتعلقة بالإشهار أو جلب العملاء أو الترتيب المدفوع أو التقييمات العامة معطلة افتراضياً ضمن نظام تحكم تنظيمي صارم.',
    },
  }[lang];

  return (
    <PublicLayout>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
        <div className="space-y-2 border-b border-[#1C1B18] dark:border-[#C4A257] pb-4">
          <h1 className="font-serif-title text-3xl sm:text-4xl font-bold text-[#1C1B18] dark:text-[#F5F3EE]">{content.title}</h1>
          <p className="text-sm text-[#1C1B18]/70 dark:text-[#F5F3EE]/70">{t.common.regulatoryBanner}</p>
        </div>

        <div className="space-y-5">
          <Card className="space-y-2">
            <h2 className="font-serif-title text-xl font-bold text-[#1C1B18] dark:text-[#F5F3EE]">{content.missionTitle}</h2>
            <p className="text-sm text-[#1C1B18]/75 dark:text-[#F5F3EE]/75 leading-relaxed">{content.missionBody}</p>
          </Card>
          <Card className="space-y-2">
            <h2 className="font-serif-title text-xl font-bold text-[#1C1B18] dark:text-[#F5F3EE]">{content.roleTitle}</h2>
            <p className="text-sm text-[#1C1B18]/75 dark:text-[#F5F3EE]/75 leading-relaxed">{content.roleBody}</p>
          </Card>
          <Card className="space-y-2">
            <h2 className="font-serif-title text-xl font-bold text-[#1C1B18] dark:text-[#F5F3EE]">{content.complianceTitle}</h2>
            <p className="text-sm text-[#1C1B18]/75 dark:text-[#F5F3EE]/75 leading-relaxed">{content.complianceBody}</p>
          </Card>
        </div>
      </div>
    </PublicLayout>
  );
}
