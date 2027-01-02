import PageContainer from "@/components/layout/PageContainer";
import PageHeader from "@/components/layout/PageHeader";
import ArchitectureFlow from "./components/ArchitectureFlow";
import PlatformHero from "./components/PlatformHero";
import PrototypeAccess from "./components/PrototypeAccess";

/** The landing page, from top to bottom. */
export default function OverviewPage() {
  return (
    <PageContainer>
      <PageHeader
        title="Platform Overview"
        description="Multi-Modal Smart City Digital Twin & Cascading Resilience Engine"
        status="Research prototype"
      />
      <PlatformHero />
      <ArchitectureFlow />
      <PrototypeAccess />
    </PageContainer>
  );
}
