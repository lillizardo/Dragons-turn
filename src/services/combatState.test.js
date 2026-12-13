import { beforeEach, describe, expect, it, vi } from 'vitest';

const { supabase } = vi.hoisted(() => ({ supabase: { from: vi.fn() } }));
vi.mock('../lib/supabase.js', () => ({ supabase }));

import { COMBAT_SCHEMA_VERSION, loadCombatState, saveCombatState, validateCombatState } from './combatState.js';

const validGame = {
  round: 2,
  nextOrder: 3,
  customField: 'preserved',
  units: [{
    id: 'unit-a', name: 'Guard', initiative: -2, order: 1,
    ac: 14, maxHp: 10, hp: 0, acted: true,
    conditions: [
      { id: 'condition-a', label: 'Отравлён', kind: 'builtin' },
      { id: 'condition-b', label: 'Mark', kind: 'custom' },
    ],
  }],
};

function mockQuery(result) {
  const query = {
    select: vi.fn(() => query),
    eq: vi.fn(() => query),
    upsert: vi.fn(() => query),
    abortSignal: vi.fn(() => query),
    maybeSingle: vi.fn(() => Promise.resolve(result)),
    single: vi.fn(() => query),
    then: (resolve, reject) => Promise.resolve(result).then(resolve, reject),
  };
  supabase.from.mockReturnValue(query);
  return query;
}

beforeEach(() => supabase.from.mockReset());

describe('validateCombatState', () => {
  it('accepts and returns the complete game object without discarding fields', () => {
    expect(validateCombatState(validGame)).toBe(validGame);
    expect(validateCombatState(validGame).customField).toBe('preserved');
  });

  it.each([
    null,
    [],
    { round: 0, nextOrder: 1, units: [] },
    { round: 1, nextOrder: 0, units: [] },
    { round: 1, nextOrder: 1, units: {} },
    { round: 1, nextOrder: 1, units: [{ ...validGame.units[0], hp: -1 }] },
    { round: 1, nextOrder: 1, units: [{ ...validGame.units[0], conditions: [{ id: 'x', label: 'bad', kind: 'other' }] }] },
    { round: 1, nextOrder: 1, units: [validGame.units[0], { ...validGame.units[0], id: 'unit-a' }] },
  ])('rejects malformed state %#', value => {
    expect(() => validateCombatState(value)).toThrow();
  });
});

describe('loadCombatState', () => {
  it('queries only the requested user and accepts the current schema version', async () => {
    const query = mockQuery({ data: { game_state: validGame, schema_version: COMBAT_SCHEMA_VERSION }, error: null });
    await expect(loadCombatState('account-a')).resolves.toBe(validGame);
    expect(supabase.from).toHaveBeenCalledWith('combat_states');
    expect(query.select).toHaveBeenCalledWith('game_state,schema_version');
    expect(query.eq).toHaveBeenCalledWith('user_id', 'account-a');
  });

  it('returns null only for an actual absent row', async () => {
    mockQuery({ data: null, error: null });
    await expect(loadCombatState('account-a')).resolves.toBeNull();
  });

  it('rejects unsupported schema versions, invalid JSON and query failures', async () => {
    mockQuery({ data: { game_state: validGame, schema_version: COMBAT_SCHEMA_VERSION + 1 }, error: null });
    await expect(loadCombatState('account-a')).rejects.toThrow('не поддерживается');

    mockQuery({ data: { game_state: { round: 0 }, schema_version: COMBAT_SCHEMA_VERSION }, error: null });
    await expect(loadCombatState('account-a')).rejects.toThrow('структуру');

    mockQuery({ data: null, error: new Error('mock network failure') });
    await expect(loadCombatState('account-a')).rejects.toThrow('Не удалось загрузить бой');
  });
});

describe('saveCombatState', () => {
  it('upserts the complete game for the requested account and confirms the response', async () => {
    const query = mockQuery({ data: { user_id: 'account-a' }, error: null });
    await expect(saveCombatState('account-a', validGame)).resolves.toBe(true);
    expect(supabase.from).toHaveBeenCalledWith('combat_states');
    expect(query.upsert).toHaveBeenCalledWith({
      user_id: 'account-a', game_state: validGame, schema_version: COMBAT_SCHEMA_VERSION,
    }, { onConflict: 'user_id' });
    expect(query.select).toHaveBeenCalledWith('user_id');
  });

  it('does not contact Supabase for invalid state and reports server errors', async () => {
    await expect(saveCombatState('account-a', { round: 1, nextOrder: 1, units: [{}] })).rejects.toThrow('структуру участников');
    expect(supabase.from).not.toHaveBeenCalled();

    mockQuery({ data: null, error: new Error('mock rejected request') });
    await expect(saveCombatState('account-a', validGame)).rejects.toThrow('Не удалось подтвердить сохранение');
  });
});
