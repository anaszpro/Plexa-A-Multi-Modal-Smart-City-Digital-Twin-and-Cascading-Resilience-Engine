import type { Metadata } from "next";
import EmptyState from "@/components/common/EmptyState";
import LinkButton from "@/components/common/LinkButton";
import PageContainer from "@/components/layout/PageContainer";
import { ROUTES } from "@/config/navigation";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <PageContainer>
      <EmptyState
        title="Page not found"
        action={
          <LinkButton href={ROUTES.overview}>Go to the overview</LinkButton>
        }
      >
        There is no page at this address. Check the link, or start again from
        the overview.
      </EmptyState>
    </PageContainer>
  );
}
