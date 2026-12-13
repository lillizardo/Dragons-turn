import { supabase } from '../lib/supabase.js';

export const COMBAT_SCHEMA_VERSION = 1;

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isInteger(value, minimum = Number.MIN_SAFE_INTEGER) {
  return Number.isInteger(value) && value >= minimum;
}

export function validateCombatState(value) {
  if (!isRecord(value) || !isInteger(value.round, 1) || !isInteger(value.nextOrder, 1) || !Array.isArray(value.units)) {
    throw new Error('Сохранённый бой имеет неподдерживаемую структуру. Данные не изменены.');
  }
  const ids = new Set();
  for (const unit of value.units) {
    if (!isRecord(unit)
      || typeof unit.id !== 'string' || !unit.id
      || typeof unit.name !== 'string'
      || !isInteger(unit.initiative)
      || !isInteger(unit.order, 1)
      || !(unit.ac === null || isInteger(unit.ac, 0))
      || !(unit.maxHp === null || isInteger(unit.maxHp, 1))
      || !(unit.hp === null || isInteger(unit.hp, 0))
      || typeof unit.acted !== 'boolean'
      || !Array.isArray(unit.conditions)
      || ids.has(unit.id)) {
      throw new Error('Сохранённый бой имеет неподдерживаемую структуру участников. Данные не изменены.');
    }
    ids.add(unit.id);
    for (const condition of unit.conditions) {
      if (!isRecord(condition)
        || typeof condition.id !== 'string' || !condition.id
        || typeof condition.label !== 'string'
        || !['builtin', 'custom'].includes(condition.kind)
        || ids.has(condition.id)) {
        throw new Error('Сохранённый бой имеет неподдерживаемую структуру состояний. Данные не изменены.');
      }
      ids.add(condition.id);
    }
  }
  return value;
}

function throwIfAborted(signal) {
  if (signal?.aborted) throw new DOMException('Request aborted', 'AbortError');
}

export async function loadCombatState(userId, signal) {
  if (!supabase) throw new Error('Подключение Supabase не настроено.');
  throwIfAborted(signal);
  let result;
  try {
    result = await supabase
      .from('combat_states')
      .select('game_state,schema_version')
      .eq('user_id', userId)
      .abortSignal(signal)
      .maybeSingle();
  } catch {
    throwIfAborted(signal);
    throw new Error('Не удалось загрузить бой из облака. Проверьте подключение и повторите загрузку.');
  }
  const { data, error } = result;
  if (error) throw new Error('Не удалось загрузить бой из облака. Проверьте подключение и повторите загрузку.');
  throwIfAborted(signal);
  if (!data) return null;
  if (data.schema_version !== COMBAT_SCHEMA_VERSION) {
    throw new Error(`Версия сохранённого боя (${data.schema_version}) не поддерживается. Данные не изменены.`);
  }
  return validateCombatState(data.game_state);
}

export async function saveCombatState(userId, game, signal) {
  if (!supabase) throw new Error('Подключение Supabase не настроено.');
  validateCombatState(game);
  throwIfAborted(signal);
  let result;
  try {
    result = await supabase
      .from('combat_states')
      .upsert({ user_id: userId, game_state: game, schema_version: COMBAT_SCHEMA_VERSION }, { onConflict: 'user_id' })
      .select('user_id')
      .single()
      .abortSignal(signal);
  } catch {
    throwIfAborted(signal);
    throw new Error('Не удалось подтвердить сохранение боя. Изменения остались на экране; попробуйте ещё раз.');
  }
  const { data, error } = result;
  if (error || data?.user_id !== userId) {
    throw new Error('Не удалось подтвердить сохранение боя. Изменения остались на экране; попробуйте ещё раз.');
  }
  return true;
}
