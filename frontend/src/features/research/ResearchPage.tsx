import EmptyState from "@/components/common/EmptyState";
import PageContainer from "@/components/layout/PageContainer";
import PageHeader from "@/components/layout/PageHeader";

/** Shows no figures until the backend supplies them, so nothing here is hardcoded. */
export default function ResearchPage() {
  return (
    <PageContainer>
      <PageHeader
        title="Research & Evaluation"
        description="Model benchmarks, prediction errors, uncertainty and limitations."
      />
      <EmptyState title="Evaluation results are not connected yet">
        Benchmarks will load here from the PLEXA backend, which does not provide
        them yet. No sample figures are shown in the meantime.
      </EmptyState>
    </PageContainer>
  );
}
