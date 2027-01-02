// Short names that stay in capitals.
const ABBREVIATIONS = new Set(["FDR", "JFK", "NY", "US"]);

/** The backend writes street names in capitals: "EAST 8 STREET" becomes "East 8 Street". */
export function formatStreetName(name: string) {
  return name
    .split(" ")
    .map((word) =>
      ABBREVIATIONS.has(word)
        ? word
        : word.charAt(0) + word.slice(1).toLowerCase(),
    )
    .join(" ");
}
