import type { Incident } from "@/types/incident";

export type ReportCategory = "flood" | "blockage" | "other";

interface ReportClassification {
  /** Decides the colour on the map. */
  category: ReportCategory;
  label: string;
}

/** Puts the result of the Safety rules into words. A match never means "confirmed". */
export function describeClassification({
  status,
  hazard_type,
}: Incident["classification"]): ReportClassification {
  if (status === "ok" && hazard_type === "flood") {
    return { category: "flood", label: "Flood-rule match" };
  }
  if (status === "ok" && hazard_type === "road_blockage") {
    return { category: "blockage", label: "Road-blockage-rule match" };
  }
  if (status === "skipped") {
    return { category: "other", label: "Outside current safety rules" };
  }
  return { category: "other", label: "Safety classification unavailable" };
}
