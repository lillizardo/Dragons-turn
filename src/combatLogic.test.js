import { describe, expect, it } from 'vitest';
import {
  createNewGame,
  duplicateUnit,
  nextRound,
  parseInteger,
  previousRound,
  setMaximumHp,
  sortUnits,
  validateUnitForm,
} from './combatLogic.js';

const makeUnit = (overrides = {}) => ({
  id: 'unit-1',
  name: 'Guard',
  initiative: 12,
  order: 1,
  ac: 15,
  maxHp: 10,
  hp: 4,
  conditions: [],
  acted: false,
  ...overrides,
});

describe('parseInteger', () => {
  it('rejects whitespace-only strings instead of treating them as zero', () => {
    expect(parseInteger(' ')).toBeNull();
    expect(parseInteger('\t\n')).toBeNull();
  });

  it('accepts safe integer strings and configured inclusive bounds', () => {
    expect(parseInteger('-3')).toBe(-3);
    expect(parseInteger('0', { min: 0, max: 0 })).toBe(0);
    expect(parseInteger('8', { min: 1, max: 8 })).toBe(8);
  });

  it.each(['', null, undefined, '1.2', 'Infinity', '9007199254740992', '-1'])('rejects empty or invalid integer input %s', value => {
    expect(parseInteger(value, { min: 0 })).toBeNull();
  });
});

describe('combat participant and round logic', () => {
  it('sorts by descending initiative, then by original order including negatives', () => {
    const units = [
      makeUnit({ id: 'slow', name: 'Slow', initiative: -2, order: 1 }),
      makeUnit({ id: 'tie-late', name: 'Tie late', initiative: 10, order: 4 }),
      makeUnit({ id: 'negative-tie-late', name: 'Negative late', initiative: -8, order: 9 }),
      makeUnit({ id: 'tie-first', name: 'Tie first', initiative: 10, order: 2 }),
      makeUnit({ id: 'negative-tie-first', name: 'Negative first', initiative: -8, order: 3 }),
    ];

    expect(sortUnits(units).map(unit => unit.id)).toEqual([
      'tie-first', 'tie-late', 'slow', 'negative-tie-first', 'negative-tie-late',
    ]);
    expect(units[0].id).toBe('slow');
  });

  it('validates required fields and edit-only AC and HP boundaries', () => {
    expect(validateUnitForm({ name: '  ', initiative: '' }).errors).toEqual({
      name: 'Введите имя участника.',
      initiative: 'Введите целое значение инициативы.',
    });
    const valid = validateUnitForm({ name: '  Goblin  ', initiative: '-1', ac: '0', maxHp: '1', hp: '0' }, { editing: true });
    expect(valid.errors).toEqual({});
    expect(valid.values).toEqual({ name: 'Goblin', initiative: -1, maxHp: 1, hp: 0, ac: 0 });
    expect(validateUnitForm({ name: 'Orc', initiative: '2', ac: '-1', maxHp: '0', hp: '-2' }, { editing: true }).errors)
      .toHaveProperty('maxHp');
    expect(validateUnitForm({ name: 'Orc', initiative: '2', ac: '-1', maxHp: '0', hp: '-2' }, { editing: true }).errors)
      .toHaveProperty('hp');
    expect(validateUnitForm({ name: 'Orc', initiative: '2', ac: '-1', maxHp: '0', hp: '-2' }, { editing: true }).errors)
      .toHaveProperty('ac');
  });

  it('fills HP only the first time a maximum is assigned', () => {
    expect(setMaximumHp(makeUnit({ maxHp: null, hp: null }), 14)).toMatchObject({ maxHp: 14, hp: 14 });
    expect(setMaximumHp(makeUnit({ maxHp: 10, hp: 4 }), 14)).toMatchObject({ maxHp: 14, hp: 4 });
    expect(setMaximumHp(makeUnit({ maxHp: null, hp: 0 }), 14)).toMatchObject({ maxHp: 14, hp: 0 });
  });

  it('advances rounds and resets acted flags; previous round never drops below one', () => {
    const game = { round: 2, nextOrder: 3, units: [makeUnit({ acted: true }), makeUnit({ id: 'unit-2', acted: true })] };
    expect(nextRound(game)).toMatchObject({ round: 3, units: [{ acted: false }, { acted: false }] });
    expect(previousRound(game)).toMatchObject({ round: 1, units: [{ acted: false }, { acted: false }] });
    expect(previousRound({ ...game, round: 1 }).round).toBe(1);
    expect(nextRound({ ...game, units: [] })).toMatchObject({ round: 3, units: [] });
  });

  it('creates a new empty battle state', () => {
    expect(createNewGame()).toEqual({ round: 1, nextOrder: 1, units: [] });
  });
});

describe('duplicateUnit', () => {
  it('creates an independent copy with a unique ID, next name and order, preserving only custom notes', () => {
    const source = makeUnit({
      id: 'source-id', name: 'Guard', initiative: -3, order: 2, maxHp: 10, hp: 3, acted: true,
      conditions: [
        { id: 'builtin-id', label: 'Отравлён', kind: 'builtin' },
        { id: 'custom-id', label: 'Marked', kind: 'custom' },
      ],
    });
    const existing = makeUnit({ id: 'other-id', name: 'Guard 2', order: 3, conditions: [{ id: 'other-note-id', label: 'Other', kind: 'custom' }] });
    const game = { round: 4, nextOrder: 4, units: [source, existing] };
    const ids = ['source-id', 'custom-id', 'copy-note-id', 'copy-unit-id'];
    const duplicated = duplicateUnit(game, source.id, () => ids.shift());
    const copy = duplicated.units[2];

    expect(copy).toMatchObject({
      id: 'copy-unit-id', name: 'Guard 3', initiative: -3, order: 4,
      ac: 15, maxHp: 10, hp: 10, acted: false,
      conditions: [{ id: 'copy-note-id', label: 'Marked', kind: 'custom' }],
    });
    expect(new Set(duplicated.units.flatMap(unit => [unit.id, ...unit.conditions.map(item => item.id)])).size).toBe(7);
    expect(copy.conditions).not.toBe(source.conditions);
    copy.conditions[0].label = 'Changed copy';
    expect(source.conditions[1].label).toBe('Marked');
    expect(source.hp).toBe(3);
    expect(duplicated.nextOrder).toBe(5);
  });

  it('copies current HP if maximum HP is unknown and returns the same game for a missing ID', () => {
    const source = makeUnit({ maxHp: null, hp: 0 });
    const game = { round: 1, nextOrder: 2, units: [source] };
    expect(duplicateUnit(game, source.id, () => 'copy-id').units[1].hp).toBe(0);
    expect(duplicateUnit(game, 'missing-id')).toBe(game);
  });
});
