import type { Metadata } from "next";
import PageContainer from "@/components/layout/PageContainer";
import PageHeader from "@/components/layout/PageHeader";
import IncidentWorkspace from "@/features/integration-demo/IncidentWorkspace";
import { loadSyntheticExample } from "@/features/integration-demo/load-fixtures";

export const metadata: Metadata = { title: "Synthetic integration demo" };

/** A test page that works without the backend. All of its data is made up. */
export default function Page() {
  const { fixture, response } = loadSyntheticExample();

  return (
    <PageContainer>
      <PageHeader
        title="Integration demo"
        description="Made-up reports and routes for testing the map and the panels. Nothing here comes from the backend."
        status="Synthetic data"
      />
      <IncidentWorkspace fixture={fixture} response={response} />
    </PageContainer>
  );
}
