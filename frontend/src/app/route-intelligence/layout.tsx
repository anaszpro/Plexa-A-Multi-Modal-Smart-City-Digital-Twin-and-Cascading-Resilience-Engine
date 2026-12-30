import RouteWorkspace from "@/features/route-intelligence/RouteWorkspace";

/**
 * The workspace belongs to the layout, not to one page. The same map therefore stays
 * when the user goes from the city to a scenario. The pages only add their title.
 */
export default function RouteIntelligenceLayout({
  children,
}: LayoutProps<"/route-intelligence">) {
  return (
    <>
      {children}
      <RouteWorkspace />
    </>
  );
}
