export const CONDITIONS = ['Ослеплён', 'Испуган', 'Схвачен', 'Отравлен', 'Сбит с ног', 'Оглушён'];

export function sortUnits(units) {
  return [...units].sort((a, b) => b.initiative - a.initiative || a.order - b.order);
}

export function parseInteger(value, { min = Number.MIN_SAFE_INTEGER, max = Number.MAX_SAFE_INTEGER } = {}) {
  if (value === '' || value === null || value === undefined) return null;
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
