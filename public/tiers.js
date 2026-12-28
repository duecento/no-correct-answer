// Shared by the server and the browser. All counts are out of CROWD people.
export const CROWD = 1000;

// Each tier covers two rows of the board; `floors` are the fewest people
// an answer needs to stop on that row. Rarer answers fall further.
export const TIERS = [
  { id: 'bronze', name: 'Bronze', meaning: 'Very popular', floors: [350, 200] },
  { id: 'silver', name: 'Silver', meaning: 'Solidly popular', floors: [140, 100] },
  { id: 'gold', name: 'Gold', meaning: 'Fairly rare', floors: [70, 40] },
  { id: 'platinum', name: 'Platinum', meaning: 'Rare', floors: [25, 10] },
  { id: 'diamond', name: 'Diamond', meaning: 'Entirely rare', floors: [3, 0] },
];

export const ROW_FLOORS = TIERS.flatMap((t) => t.floors);
export const rowFor = (count) => ROW_FLOORS.findIndex((floor) => count >= floor);
export const tierForRow = (row) => TIERS[Math.floor(row / 2)];

export function rangeLabel(index) {
  const low = TIERS[index].floors[1];
  if (index === 0) return `${low}+ people`;
  const high = TIERS[index - 1].floors[1] - 1;
  return low === 0 ? `Under ${high + 1} people` : `${low}–${high} people`;
}
