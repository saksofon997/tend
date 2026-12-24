/** Serbian inflects "every N days" three ways: svaki 21 dan, svaka 3 dana, svakih 7 dana. */
export function serbianDayForms(count: number): { svaki: string; dana: string } {
  const lastTwo = count % 100;
  const last = count % 10;
  const isTeen = lastTwo >= 11 && lastTwo <= 14;

  if (last === 1 && !isTeen) {
    return { svaki: "svaki", dana: "dan" };
  }

  if (last >= 2 && last <= 4 && !isTeen) {
    return { svaki: "svaka", dana: "dana" };
  }

  return { svaki: "svakih", dana: "dana" };
}
