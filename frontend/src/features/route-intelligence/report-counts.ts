/**
 * How many reports arrived in the hour before each hour of the replay: the difference
 * between two totals. Null where one of them is unknown, as for the first hour.
 */
export function getNewReports(totals: (number | null)[]) {
  return totals.map((total, index) => {
    const before = index > 0 ? totals[index - 1] : null;
    return total === null || before === null ? null : total - before;
  });
}
