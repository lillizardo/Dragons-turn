import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DICE_TYPES, MAX_DICE_PER_ROLL, MAX_DICE_PER_TYPE, randomDieValue, rollDice } from './dice.js';

function stubRandomValues(values) {
  const queue = [...values];
  return vi.spyOn(globalThis.crypto, 'getRandomValues').mockImplementation(array => {
    array[0] = queue.shift() ?? 0;
    return array;
  });
}

describe('randomDieValue', () => {
  it('includes the lowest and highest die results', () => {
    stubRandomValues([0, 19]);
    expect(randomDieValue(20)).toBe(1);
    expect(randomDieValue(20)).toBe(20);
  });

  it('rejects values outside the unbiased range before accepting a result', () => {
    const random = stubRandomValues([0xffffffff, 5]);
    expect(randomDieValue(6)).toBe(6);
    expect(random).toHaveBeenCalledTimes(2);
  });

  it.each(DICE_TYPES)('returns a value between 1 and %i', sides => {
    stubRandomValues([0xffffffff, 0]);
    const result = randomDieValue(sides);
    expect(result).toBeGreaterThanOrEqual(1);
    expect(result).toBeLessThanOrEqual(sides);
  });
});

describe('rollDice', () => {
  beforeEach(() => { stubRandomValues([0]); });

  it('groups requested dice, returns the accepted values and calculates their total', () => {
    const result = rollDice({ 20: 2, 12: 1, 10: 0, 8: 0, 6: 0, 4: 1, 100: 0 });
    expect(result).toEqual({
      entries: [{ sides: 20, values: [1, 1] }, { sides: 12, values: [1] }, { sides: 4, values: [1] }],
      count: 4,
      total: 4,
    });
  });

  it('accepts one die, the per-type limit and exactly 100 dice overall', () => {
    expect(rollDice({ 20: 1 }).count).toBe(1);
    expect(rollDice({ 100: MAX_DICE_PER_TYPE }).count).toBe(MAX_DICE_PER_TYPE);
    const exactlyOneHundred = { 20: 20, 12: 20, 10: 20, 8: 20, 6: 20 };
    expect(rollDice(exactlyOneHundred).count).toBe(MAX_DICE_PER_ROLL);
  });

  it('rejects zero dice and a total above the global limit', () => {
    expect(() => rollDice({})).toThrow('от 1 до 100');
    expect(() => rollDice({ 20: 20, 12: 20, 10: 20, 8: 20, 6: 20, 4: 1 })).toThrow('от 1 до 100');
  });

  it.each([
    [{ 20: -1, 12: 2 }, 'от 0 до 20'],
    [{ 20: 1.5 }, 'от 0 до 20'],
    [{ 20: 21 }, 'от 0 до 20'],
  ])('rejects invalid per-type counts %#', (counts, message) => {
    expect(() => rollDice(counts)).toThrow(message);
  });
});
