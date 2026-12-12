export const DICE_TYPES = [20, 12, 10, 8, 6, 4, 100];
export const MAX_DICE_PER_TYPE = 20;
export const MAX_DICE_PER_ROLL = 100;

export function randomDieValue(sides) {
  const range = 0x100000000;
  const limit = Math.floor(range / sides) * sides;
  const value = new Uint32Array(1);
  do {
    globalThis.crypto.getRandomValues(value);
  } while (value[0] >= limit);
  return (value[0] % sides) + 1;
}

export function rollDice(counts) {
  const totalCount = DICE_TYPES.reduce((sum, sides) => sum + (counts[sides] || 0), 0);
  if (totalCount < 1 || totalCount > MAX_DICE_PER_ROLL) {
    throw new Error(`За один бросок можно бросить от 1 до ${MAX_DICE_PER_ROLL} кубиков.`);
  }
  for (const sides of DICE_TYPES) {
    const count = counts[sides] || 0;
    if (!Number.isInteger(count) || count < 0 || count > MAX_DICE_PER_TYPE) {
      throw new Error(`Количество д${sides} должно быть от 0 до ${MAX_DICE_PER_TYPE}.`);
    }
  }

  const entries = DICE_TYPES
    .filter(sides => counts[sides] > 0)
    .map(sides => ({ sides, values: Array.from({ length: counts[sides] }, () => randomDieValue(sides)) }));
  return { entries, count: totalCount, total: entries.flatMap(entry => entry.values).reduce((sum, value) => sum + value, 0) };
}
