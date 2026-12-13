export const CONDITIONS = ['Ослеплён', 'Испуган', 'Схвачен', 'Отравлен', 'Сбит с ног', 'Оглушён'];

export function sortUnits(units) {
  return [...units].sort((a, b) => b.initiative - a.initiative || a.order - b.order);
}

export function parseInteger(value, { min = Number.MIN_SAFE_INTEGER, max = Number.MAX_SAFE_INTEGER } = {}) {
  if (value === '' || value === null || value === undefined) return null;
  if (typeof value === 'string' && value.trim() === '') return null;
  const number = Number(value);
  return Number.isSafeInteger(number) && number >= min && number <= max ? number : null;
}

export function validateUnitForm(form, { editing = false } = {}) {
  const values = {
    name: String(form.name ?? '').trim(),
    initiative: parseInteger(form.initiative),
  };
  const errors = {};
  if (!values.name) errors.name = 'Введите имя участника.';
  if (values.initiative === null) errors.initiative = 'Введите целое значение инициативы.';

  if (editing) {
    values.maxHp = form.maxHp === '' ? null : parseInteger(form.maxHp, { min: 1 });
    values.hp = form.hp === '' ? null : parseInteger(form.hp, { min: 0 });
    values.ac = form.ac === '' ? null : parseInteger(form.ac, { min: 0 });
    if (form.maxHp !== '' && values.maxHp === null) errors.maxHp = 'Максимум HP должен быть положительным целым числом.';
    if (form.hp !== '' && values.hp === null) errors.hp = 'Текущие HP должны быть неотрицательным целым числом.';
    if (form.ac !== '' && values.ac === null) errors.ac = 'AC должен быть неотрицательным целым числом или оставаться пустым.';
  }
  return { values, errors };
}

export function setMaximumHp(unit, maxHp) {
  return {
    ...unit,
    maxHp,
    hp: unit.maxHp === null && unit.hp === null ? maxHp : unit.hp,
  };
}

function normalizedName(name) {
  return String(name ?? '').trim().replace(/\s+/g, ' ').toLowerCase();
}

function getNameSequence(name) {
  const cleanName = String(name ?? '').trim();
  const match = /^(.*\S)\s+(\d+)$/.exec(cleanName);
  if (!match) return { base: cleanName, sequence: 1n };
  return { base: match[1].trim(), sequence: BigInt(match[2]) };
}

function nextDuplicateName(sourceName, units) {
  const { base, sequence } = getNameSequence(sourceName);
  const existingNames = new Set(units.map(unit => normalizedName(unit.name)));
  let nextSequence = sequence + 1n;
  if (nextSequence < 2n) nextSequence = 2n;

  let candidate = `${base} ${nextSequence}`;
  while (existingNames.has(normalizedName(candidate))) {
    nextSequence += 1n;
    candidate = `${base} ${nextSequence}`;
  }
  return candidate;
}

export function duplicateUnit(game, sourceId, createId = () => crypto.randomUUID()) {
  const source = game.units.find(unit => unit.id === sourceId);
  if (!source) return game;

  const usedIds = new Set(game.units.flatMap(unit => [
    unit.id,
    ...(unit.conditions ?? []).map(condition => condition.id),
  ]));
  const createUniqueId = () => {
    let id = createId();
    while (usedIds.has(id)) id = createId();
    usedIds.add(id);
    return id;
  };
  const conditions = (source.conditions ?? [])
    .filter(condition => condition.kind === 'custom')
    .map(condition => ({ ...condition, id: createUniqueId() }));
  const maxHp = source.maxHp ?? null;

  const duplicate = {
    id: createUniqueId(),
    name: nextDuplicateName(source.name, game.units),
    initiative: source.initiative,
    order: game.nextOrder,
    ac: source.ac ?? null,
    maxHp,
    hp: maxHp !== null ? maxHp : source.hp ?? null,
    conditions,
    acted: false,
  };

  return {
    ...game,
    nextOrder: game.nextOrder + 1,
    units: [...game.units, duplicate],
  };
}

export function nextRound(game) {
  return {
    ...game,
    round: game.round + 1,
    units: game.units.map(unit => ({ ...unit, acted: false })),
  };
}

export function previousRound(game) {
  return {
    ...game,
    round: Math.max(1, game.round - 1),
    units: game.units.map(unit => ({ ...unit, acted: false })),
  };
}

export function createNewGame() {
  return { round: 1, nextOrder: 1, units: [] };
}
