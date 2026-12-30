import EmptyState from "@/components/common/EmptyState";
import LinkButton from "@/components/common/LinkButton";
import PageContainer from "@/components/layout/PageContainer";
import PageHeader from "@/components/layout/PageHeader";
import { SCENARIOS } from "@/features/scenarios/scenarios";

/** Opens without a scenario. The user picks one, so no demonstration starts by itself. */
export default function RouteIntelligencePage() {
  return (
    <PageContainer>
      <PageHeader
        title="Route Intelligence"
        description="Inspect incident evidence and compare modeled route costs."
      />
      <EmptyState
        title="No scenario is open"
        action={SCENARIOS.map(({ id, name, dates, href }) => (
          <LinkButton key={id} href={href}>
            Open {name} · {dates}
          </LinkButton>
        ))}
      >
        The citywide workspace is under development. Open a historical scenario
        to explore its reports and compare routes.
      </EmptyState>
    </PageContainer>
  );
}
