"use client";

import { useEffect } from "react";
import Button from "@/components/common/Button";
import EmptyState from "@/components/common/EmptyState";
import PageContainer from "@/components/layout/PageContainer";

interface ErrorPageProps {
  error: unknown;
  retry: () => void;
}

/** Shown in place of a page that fails while rendering. The header keeps working. */
export default function ErrorPage({ error, retry }: ErrorPageProps) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <PageContainer>
      <EmptyState
        title="This page could not be displayed"
        action={<Button onClick={retry}>Try again</Button>}
      >
        Something went wrong while loading it. Try again, or choose another page
        from the header.
      </EmptyState>
    </PageContainer>
  );
}
