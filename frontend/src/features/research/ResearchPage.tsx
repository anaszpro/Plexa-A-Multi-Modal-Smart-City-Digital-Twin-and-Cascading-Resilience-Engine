"use client";

import Card from "@/components/common/Card";
import EmptyState from "@/components/common/EmptyState";
import ErrorMessage from "@/components/common/ErrorMessage";
import LinkButton from "@/components/common/LinkButton";
import PageContainer from "@/components/layout/PageContainer";
import PageHeader from "@/components/layout/PageHeader";
import { ROUTES } from "@/config/navigation";
import BenchmarkTable from "./components/BenchmarkTable";
import CoverageChart from "./components/CoverageChart";
import ErrorChart from "./components/ErrorChart";
import EvidenceNotes from "./components/EvidenceNotes";
import Limitations from "./components/Limitations";
import MainFinding from "./components/MainFinding";
import { getCoverageGoal, getTestResults, MAIN_TEST } from "./evaluation";
import { useEvaluations } from "./hooks/useEvaluations";
import styles from "./ResearchPage.module.css";
import { describeMapModel, findLimits } from "./texts";

/** How well the mobility model works, from top to bottom. All figures come from the backend. */
export default function ResearchPage() {
  const results = useEvaluations();

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Model evidence"
        title="Research & Evaluation"
        description="Compare the underlying model performance and understand the evidence behind routing decisions."
        action={
          <LinkButton href={ROUTES.routeIntelligence} variant="secondary" back>
            Back to operations map
          </LinkButton>
        }
      />
      <ResearchContent results={results} />
    </PageContainer>
  );
}

function ResearchContent({
  results,
}: {
  results: ReturnType<typeof useEvaluations>;
}) {
  if (results.state === "loading") {
    return (
      <Card className={styles.message}>
        <p role="status">{results.message}</p>
      </Card>
    );
  }

  if (results.state === "failed") {
    return (
      <>
        <Card className={styles.message}>
          <ErrorMessage onRetry={results.retry}>{results.message}</ErrorMessage>
        </Card>
        <EvidenceNotes />
      </>
    );
  }

  if (results.state === "not-offered") {
    return (
      <>
        <EmptyState title="Evaluation results are not connected yet">
          Benchmarks will load here from the PLEXA backend. This version of the
          backend does not provide them yet. No sample figures are shown in the
          meantime.
        </EmptyState>
        <EvidenceNotes />
      </>
    );
  }

  const { evaluations } = results;
  const { unit, model_version: modelVersion } = evaluations;
  const tests = getTestResults(evaluations);
  const mainResult = tests.find(({ id }) => id === MAIN_TEST);
  const goal = getCoverageGoal(evaluations);

  return (
    <>
      {mainResult && (
        <MainFinding
          result={mainResult}
          unit={unit}
          modelVersion={modelVersion}
          mapModel={describeMapModel(evaluations)}
        />
      )}
      <div className={styles.charts}>
        <ErrorChart tests={tests} unit={unit} />
        <CoverageChart tests={tests} goal={goal}>
          <Limitations limits={findLimits(evaluations)} />
        </CoverageChart>
      </div>
      <EvidenceNotes />
      <BenchmarkTable tests={tests} unit={unit} modelVersion={modelVersion} />
    </>
  );
}
