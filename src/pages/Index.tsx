import { Fragment, Suspense } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import WhatsAppButton from "@/components/WhatsAppButton";
import DynamicSEO from "@/components/DynamicSEO";
import OrganizationStructuredData from "@/components/OrganizationStructuredData";
import WebSiteStructuredData from "@/components/WebSiteStructuredData";
import LocalBusinessStructuredData from "@/components/LocalBusinessStructuredData";
import { useHomeSectionsPublic } from "@/hooks/useHomeSections";
import { HOME_SECTIONS_REGISTRY } from "@/lib/homeSectionsRegistry";
import { HomeRegistryProvider } from "@/contexts/HomeRegistry";
import { NatalHomeSpotlight, NatalWelcomeInvite } from "@/components/NatalHomeCampaign";
import HeroLoading from "@/components/HeroLoading";
import HomeSectionErrorBoundary from "@/components/HomeSectionErrorBoundary";

/**
 * Altura realista de cada seção, usada no skeleton para reservar espaço
 * antes do componente lazy montar (evita CLS empurrando o footer).
 */
const SECTION_HEIGHTS: Record<string, string> = {
  HeroSlider: "min-h-[460px] md:min-h-[600px]",
  CategoriesScroll: "min-h-[220px] md:min-h-[260px]",
  OccasionsThumbs: "min-h-[260px] md:min-h-[320px]",
  BestSellers: "min-h-[640px] md:min-h-[720px]",
  FeaturedCollections: "min-h-[420px] md:min-h-[520px]",
  FeaturedKits: "min-h-[520px] md:min-h-[600px]",
  QuoteCTABanner: "min-h-[220px] md:min-h-[260px]",
  Testimonials: "min-h-[360px] md:min-h-[420px]",
  FAQSection: "min-h-[480px] md:min-h-[560px]",
  AboutAtelier: "min-h-[300px] md:min-h-[340px]",
  InstagramFeed: "min-h-[320px] md:min-h-[400px]",

};

const SectionFallback = ({ name }: { name?: string }) => name === 'HeroSlider' ? <HeroLoading /> : (
  <div
    className={`w-full animate-pulse bg-muted/30 ${
      (name && SECTION_HEIGHTS[name]) || "min-h-[280px] md:min-h-[360px]"
    }`}
    aria-hidden
  />
);

const Index = () => {
  const { data: sections, isLoading } = useHomeSectionsPublic();
  // Insere a campanha logo após o hero configurável; fallback: primeiro bloco.
  const heroIndex = sections?.findIndex((section) => section.component_name === "HeroSlider") ?? -1;
  const firstSectionIndex = sections?.findIndex((section) => Boolean(HOME_SECTIONS_REGISTRY[section.component_name])) ?? -1;
  const christmasAfter = heroIndex >= 0 ? heroIndex : firstSectionIndex;

  return (
    // Layout vertical rígido: header + main flex-1 + footer fixo no fim.
    <div className="min-h-screen bg-background flex flex-col">
      <DynamicSEO />
      <OrganizationStructuredData />
      <WebSiteStructuredData />
      <LocalBusinessStructuredData />
      <Header />
      {/* flex-1 garante que o footer fique sempre no fim, sem subir antes do conteúdo carregar */}
      <main className="flex-1 min-h-[100vh]">
        <HomeRegistryProvider>
          {isLoading || !sections
            ? // Reserva visual enquanto sections carregam — evita o pop do footer.
              <HeroLoading />
            : sections.map((section, index) => {
                const Component = HOME_SECTIONS_REGISTRY[section.component_name];
                if (!Component) {
                  if (import.meta.env.DEV) {
                    console.warn(
                      `[home] Componente "${section.component_name}" não está registrado em homeSectionsRegistry.`
                    );
                  }
                  return null;
                }
                return (
                  <Fragment key={section.id}>
                    <HomeSectionErrorBoundary key={section.component_name} name={section.component_name}>
                      <Suspense fallback={<SectionFallback name={section.component_name} />}>
                        {index === 0 || section.component_name === "HeroSlider" ? (
                          <Component {...(section.editable_props || {})} />
                        ) : (
                          <div className="scroll-3d">
                            <Component {...(section.editable_props || {})} />
                          </div>
                        )}
                      </Suspense>
                    </HomeSectionErrorBoundary>
                    {index === christmasAfter && <NatalHomeSpotlight />}
                  </Fragment>
                );
              })}
          {!isLoading && sections && christmasAfter < 0 && <NatalHomeSpotlight />}
        </HomeRegistryProvider>
      </main>
      <NatalWelcomeInvite />
      <Footer />
      <WhatsAppButton />
    </div>
  );
};

export default Index;
