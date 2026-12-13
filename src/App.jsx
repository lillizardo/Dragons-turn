import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  InputAdornment,
  IconButton,
  LinearProgress,
  Menu,
  MenuItem,
  Paper,
  TextField,
  ToggleButton,
} from '@mui/material';
import { createNewGame, CONDITIONS, duplicateUnit, nextRound, parseInteger, previousRound, setMaximumHp, sortUnits, validateUnitForm } from './combatLogic.js';
import { DICE_TYPES, MAX_DICE_PER_ROLL, MAX_DICE_PER_TYPE, randomDieValue, rollDice } from './dice.js';
import { useAuth } from './auth/useAuth.js';

function DragonEyeIcon() {
  return <img className="brand-icon" src="/dragon-eye.svg" alt="" aria-hidden="true" />;
}

function AuthScreen({ auth, onSubmit }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  if (auth.status === 'config-error') {
    return (
      <main className="auth-shell">
        <Paper component="section" className="auth-card" elevation={0}>
          <DragonEyeIcon />
          <h1>Dragon’s Turn</h1>
          <Alert severity="error">{auth.error}</Alert>
        </Paper>
      </main>
    );
  }

  if (auth.status === 'error') {
    return (
      <main className="auth-shell">
        <Paper component="section" className="auth-card" elevation={0}>
          <DragonEyeIcon />
          <h1>Dragon’s Turn</h1>
          <Alert severity="error">{auth.error}</Alert>
          <div className="auth-recovery-actions">
            <Button variant="contained" onClick={auth.retrySessionCheck}>Повторить проверку</Button>
            <Button variant="outlined" onClick={auth.signOut} disabled={auth.isSigningOut}>Войти в другой аккаунт</Button>
          </div>
        </Paper>
      </main>
    );
  }

  return (
    <main className="auth-shell">
      <Paper component="section" className="auth-card" elevation={0}>
        <DragonEyeIcon />
        <h1>Dragon’s Turn</h1>
        <p className="auth-description">Войдите, чтобы открыть трекер боя.</p>
        <form className="auth-form" onSubmit={event => {
          event.preventDefault();
          void onSubmit(email.trim(), password);
        }}>
          <TextField
            label="Электронная почта"
            type="email"
            autoComplete="email"
            value={email}
            onChange={event => setEmail(event.target.value)}
            fullWidth
            size="small"
            required
            disabled={auth.isSigningIn}
          />
          <TextField
            label="Пароль"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            value={password}
            onChange={event => setPassword(event.target.value)}
            fullWidth
            size="small"
            required
            disabled={auth.isSigningIn}
            slotProps={{
              input: {
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      aria-label={showPassword ? 'Скрыть пароль' : 'Показать пароль'}
                      onClick={() => setShowPassword(current => !current)}
                      edge="end"
                      size="small"
                      disabled={auth.isSigningIn}
                    >
                      <span aria-hidden="true">{showPassword ? '◉' : '◎'}</span>
                    </IconButton>
                  </InputAdornment>
                ),
              },
            }}
          />
          {auth.error && <Alert severity="error">{auth.error}</Alert>}
          <Button type="submit" variant="contained" fullWidth disabled={auth.isSigningIn}>
            {auth.isSigningIn ? 'Вход…' : 'Войти'}
          </Button>
        </form>
      </Paper>
    </main>
  );
}

function App() {
  const auth = useAuth();
  const [game, setGame] = useState(createNewGame);
  const [hpDrafts, setHpDrafts] = useState({});
  const [hpErrors, setHpErrors] = useState({});
  const [maxHpDrafts, setMaxHpDrafts] = useState({});
  const [maxHpErrors, setMaxHpErrors] = useState({});
  const [dialog, setDialog] = useState(null);
  const [form, setForm] = useState({});
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [confirmAction, setConfirmAction] = useState(null);
  const [editingConditionId, setEditingConditionId] = useState(null);
  const [conditionDraft, setConditionDraft] = useState('');
  const [conditionError, setConditionError] = useState('');
  const [diceOpen, setDiceOpen] = useState(false);
  const [diceCounts, setDiceCounts] = useState(() => Object.fromEntries(DICE_TYPES.map(sides => [sides, 0])));
  const [lastRoll, setLastRoll] = useState(null);
  const [rolling, setRolling] = useState(null);
  const [diceError, setDiceError] = useState('');
  const [accountMenuAnchor, setAccountMenuAnchor] = useState(null);
  const rollIntervalRef = useRef(null);
  const rollTimeoutRef = useRef(null);

  useEffect(() => {
    setGame(createNewGame());
    setHpDrafts({});
    setHpErrors({});
    setMaxHpDrafts({});
    setMaxHpErrors({});
    setDialog(null);
    setForm({});
    setError('');
    setFieldErrors({});
    setConfirmAction(null);
    setEditingConditionId(null);
    setConditionDraft('');
    setConditionError('');
    setDiceOpen(false);
    setDiceCounts(Object.fromEntries(DICE_TYPES.map(sides => [sides, 0])));
    setLastRoll(null);
    setRolling(null);
    setDiceError('');
    setAccountMenuAnchor(null);
    window.clearInterval(rollIntervalRef.current);
    window.clearTimeout(rollTimeoutRef.current);
    rollIntervalRef.current = null;
    rollTimeoutRef.current = null;
  }, [auth.user?.id]);

  const sortedUnits = useMemo(
    () => sortUnits(game.units),
    [game.units],
  );

  useEffect(() => () => {
    window.clearInterval(rollIntervalRef.current);
    window.clearTimeout(rollTimeoutRef.current);
  }, []);

  async function submitLogin(email, password) {
    await auth.signIn(email, password);
  }

  function openAdd() {
    setForm({ name: '', initiative: '' });
    setError('');
    setFieldErrors({});
    setDialog({ type: 'add' });
  }

  function openEdit(unit) {
    setForm({ ...unit, maxHp: unit.maxHp ?? '', hp: unit.hp ?? '', ac: unit.ac ?? '' });
    setError('');
    setFieldErrors({});
    setDialog({ type: 'edit', id: unit.id });
  }

  function duplicateParticipant(unit) {
    setGame(current => duplicateUnit(current, unit.id));
  }

  function saveUnit(event) {
    event.preventDefault();
    const editing = dialog.type === 'edit';
    const { values, errors } = validateUnitForm(form, { editing });
    setFieldErrors(errors);
    if (Object.keys(errors).length) return setError(Object.values(errors)[0]);
    const { name, initiative } = values;

    if (!editing) {
      setGame(current => ({
        ...current,
        nextOrder: current.nextOrder + 1,
        units: [...current.units, {
          id: crypto.randomUUID(), name, initiative, order: current.nextOrder,
          ac: null, maxHp: null, hp: null, conditions: [], acted: false,
        }],
      }));
    } else {
      const { maxHp, ac } = values;
      let { hp } = values;
      const original = game.units.find(unit => unit.id === dialog.id);
      if (original?.maxHp === null && maxHp !== null && hp === null) hp = maxHp;
      setGame(current => ({
        ...current,
        units: current.units.map(unit => unit.id === dialog.id ? { ...unit, name, initiative, maxHp, hp, ac } : unit),
      }));
    }
    setDialog(null);
  }

  function changeHp(unit, value) {
    if (value === '') {
      setHpDrafts(current => ({ ...current, [unit.id]: '' }));
      setHpErrors(current => ({ ...current, [unit.id]: '' }));
      return;
    }
    const hp = parseInteger(value, { min: 0 });
    if (hp === null) {
      setHpDrafts(current => ({ ...current, [unit.id]: value }));
      setHpErrors(current => ({ ...current, [unit.id]: 'Введите целое число от 0.' }));
      return;
    }
    setHpDrafts(current => {
      if (!(unit.id in current)) return current;
      const next = { ...current };
      delete next[unit.id];
      return next;
    });
    setHpErrors(current => ({ ...current, [unit.id]: '' }));
    setGame(current => ({ ...current, units: current.units.map(item => item.id === unit.id ? { ...item, hp } : item) }));
  }

  function clearHpDraft(unitId) {
    setHpDrafts(current => {
      if (!(unitId in current)) return current;
      const next = { ...current };
      delete next[unitId];
      return next;
    });
    setHpErrors(current => ({ ...current, [unitId]: '' }));
  }

  function changeMaxHp(unit, value) {
    setMaxHpDrafts(current => ({ ...current, [unit.id]: value }));
    const maxHp = parseInteger(value, { min: 1 });
    setMaxHpErrors(current => ({ ...current, [unit.id]: value !== '' && maxHp === null ? 'Введите положительное целое число.' : '' }));
  }

  function clearMaxHpDraft(unit) {
    if (unit.id in maxHpDrafts) {
      const rawValue = maxHpDrafts[unit.id];
      if (rawValue === '') {
        setGame(current => ({ ...current, units: current.units.map(item => item.id === unit.id ? { ...item, maxHp: null } : item) }));
      } else {
        const maxHp = parseInteger(rawValue, { min: 1 });
        if (maxHp !== null) {
          setHpDrafts(current => { const next = { ...current }; delete next[unit.id]; return next; });
          setHpErrors(current => ({ ...current, [unit.id]: '' }));
          setGame(current => ({ ...current, units: current.units.map(item => item.id === unit.id ? setMaximumHp(item, maxHp) : item) }));
        }
      }
    }
    setMaxHpDrafts(current => { const next = { ...current }; delete next[unit.id]; return next; });
    setMaxHpErrors(current => ({ ...current, [unit.id]: '' }));
  }

  function toggleCondition(unit, label) {
    const existing = unit.conditions.find(condition => condition.kind === 'builtin' && condition.label === label);
    setGame(current => ({ ...current, units: current.units.map(item => item.id === unit.id ? {
      ...item,
      conditions: existing
        ? item.conditions.filter(condition => condition.id !== existing.id)
        : [...item.conditions, { id: crypto.randomUUID(), label, kind: 'builtin' }],
    } : item) }));
  }

  function addCustomCondition(unit, label) {
    const cleanLabel = label.trim();
    if (!cleanLabel) return;
    setGame(current => ({ ...current, units: current.units.map(item => item.id === unit.id ? {
      ...item, conditions: [...item.conditions, { id: crypto.randomUUID(), label: cleanLabel, kind: 'custom' }],
    } : item) }));
  }

  function editConditions(unit) {
    setForm({ custom: '' });
    setEditingConditionId(null);
    setConditionDraft('');
    setConditionError('');
    setDialog({ type: 'conditions', id: unit.id });
  }

  function saveConditionEdit(unitId) {
    const label = conditionDraft.trim();
    if (!label) {
      setConditionError('Введите текст метки.');
      return;
    }
    setGame(current => ({ ...current, units: current.units.map(unit => unit.id === unitId ? {
      ...unit,
      conditions: unit.conditions.map(condition => condition.id === editingConditionId ? { ...condition, label } : condition),
    } : unit) }));
    setEditingConditionId(null);
    setConditionDraft('');
    setConditionError('');
  }

  function toggleActed(unit) {
    setGame(current => ({
      ...current,
      units: current.units.map(item => item.id === unit.id ? { ...item, acted: !item.acted } : item),
    }));
  }

  function adjustDice(sides, delta) {
    setDiceCounts(current => {
      const total = DICE_TYPES.reduce((sum, type) => sum + current[type], 0);
      const next = Math.max(0, Math.min(MAX_DICE_PER_TYPE, current[sides] + delta));
      if (delta > 0 && total >= MAX_DICE_PER_ROLL) return current;
      return { ...current, [sides]: next };
    });
    setDiceError('');
  }

  function handleRoll() {
    let result;
    try {
      result = rollDice(diceCounts);
    } catch (rollError) {
      setDiceError(rollError.message);
      return;
    }
    setDiceError('');
    const flattened = result.entries.flatMap(entry => entry.values.map(value => ({ sides: entry.sides, value })));
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      setLastRoll(result);
      setRolling(null);
      return;
    }

    window.clearInterval(rollIntervalRef.current);
    window.clearTimeout(rollTimeoutRef.current);
    const startedAt = Date.now();
    const stopTimes = flattened.map((_, index) => startedAt + 700 + (flattened.length > 1 ? index * (250 / (flattened.length - 1)) : 250));
    setRolling({ ...result, values: flattened.map(item => randomDieValue(item.sides)) });
    rollIntervalRef.current = window.setInterval(() => {
      const now = Date.now();
      setRolling(current => current ? {
        ...current,
        values: current.values.map((value, index) => now >= stopTimes[index] ? flattened[index].value : (value % flattened[index].sides) + 1),
      } : current);
    }, 55);
    rollTimeoutRef.current = window.setTimeout(() => {
      window.clearInterval(rollIntervalRef.current);
      setRolling(null);
      setLastRoll(result);
    }, 1010);
  }

  if (auth.status === 'loading' || auth.status === 'checking') {
    return (
      <main className="auth-shell">
        <Paper component="section" className="auth-card auth-loading-card" elevation={0} aria-live="polite">
          <CircularProgress size={28} aria-label="Проверка сессии" />
          <span>{auth.status === 'loading' ? 'Проверяем сессию…' : 'Подтверждаем вход…'}</span>
        </Paper>
      </main>
    );
  }

  if (auth.status !== 'signed-in' || !auth.user) {
    return <AuthScreen auth={auth} onSubmit={submitLogin} />;
  }

  const activeUnit = dialog?.id ? game.units.find(unit => unit.id === dialog.id) : null;

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="#" aria-label="Dragon’s Turn">
          <DragonEyeIcon />
          <span>Dragon’s Turn</span>
        </a>
        <div className="topbar-actions">
          <Button
            className="account-menu-button"
            variant="outlined"
            onClick={event => setAccountMenuAnchor(event.currentTarget)}
            aria-haspopup="menu"
            aria-expanded={Boolean(accountMenuAnchor)}
            aria-label="Меню аккаунта"
          >
            <span className="account-email">{auth.user.email}</span><span className="account-menu-chevron" aria-hidden="true" />
          </Button>
          <Menu anchorEl={accountMenuAnchor} open={Boolean(accountMenuAnchor)} onClose={() => setAccountMenuAnchor(null)}>
            <MenuItem disabled className="account-email-menu-item">{auth.user.email}</MenuItem>
            <MenuItem onClick={() => { setAccountMenuAnchor(null); void auth.signOut(); }} disabled={auth.isSigningOut}>
              {auth.isSigningOut ? 'Выходим…' : 'Выйти'}
            </MenuItem>
          </Menu>
        </div>
      </header>

      <section className="battle-heading" aria-labelledby="battle-title">
        <div>
          <div className="eyebrow">ТЕКУЩАЯ ВСТРЕЧА</div>
          <h1 id="battle-title">Порядок боя</h1>
          <p className="subtitle">Участники и их состояние в этом столкновении</p>
          <p className="temporary-storage-notice" role="status">Бой пока не сохраняется: после выхода или перезагрузки он сбросится.</p>
        </div>
      </section>

      <Paper component="section" className="toolbar" elevation={0} aria-label="Действия боя">
        <div className="toolbar-left">
          <Button className="add-unit-button" variant="contained" onClick={openAdd} startIcon={<span aria-hidden="true">＋</span>}>
            Добавить участника
          </Button>
          <Button className="dice-button" variant="outlined" onClick={() => setDiceOpen(true)} startIcon={<span className="d20-icon" aria-hidden="true">20</span>}>
            Кубики
          </Button>
          <Button className="new-battle-button" variant="outlined" onClick={() => setConfirmAction({ type: 'new' })}>Новый бой</Button>
        </div>
        <Paper className="round-card" elevation={0}>
          <span className="round-label">РАУНД</span>
          <div className="round-controls">
            <IconButton
              aria-label="Уменьшить раунд"
              disabled={game.round <= 1}
              onClick={() => setGame(previousRound)}
            >−</IconButton>
            <strong aria-live="polite">{game.round}</strong>
            <IconButton
              aria-label="Увеличить раунд"
              onClick={() => setGame(nextRound)}
            >＋</IconButton>
          </div>
          <span className="round-dot"><span aria-hidden="true">●</span> В процессе</span>
        </Paper>
      </Paper>

      <Paper component="section" className="list-card" elevation={0} aria-labelledby="participants-title">
        <div className="list-header">
          <div className="list-heading">
            <h2 id="participants-title">Участники <span className="count">{game.units.length}</span></h2>
            <p>Отсортированы по инициативе</p>
          </div>
          <div className="column-labels" aria-hidden="true">
            <span>ИНИЦИАТИВА</span><span>СУЩЕСТВО / ПЕРСОНАЖ</span><span>ТЕК. / МАКС. HP</span><span>КД</span><span>ДЕЙСТВИЯ</span>
          </div>
        </div>

        {sortedUnits.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon" aria-hidden="true">⚔</div>
            <h3>Встреча пока пуста</h3>
            <p>Добавьте первого участника, чтобы начать отслеживать бой.</p>
            <Button variant="contained" onClick={openAdd} startIcon={<span aria-hidden="true">＋</span>}>
              Добавить участника
            </Button>
          </div>
        ) : (
          <div className="unit-list">
            {sortedUnits.map(unit => {
              const defeated = unit.hp === 0;
              const percent = unit.maxHp && unit.hp !== null ? Math.max(0, Math.min(100, unit.hp / unit.maxHp * 100)) : 0;
              return (
                <article className={`unit-row ${defeated ? 'is-defeated' : ''}`} key={unit.id}>
                  <span className="initiative-value" aria-label={`Инициатива ${unit.initiative}`}>{unit.initiative}</span>
                  <div className="unit-identity">
                    <div className="identity-content">
                      <div className="name-line">
                        <strong>{unit.name}</strong>
                      </div>
                      <div className="condition-list">
                        {unit.conditions.map(condition => (
                          <Chip
                            className={`condition-tag ${condition.kind === 'custom' ? 'custom-tag' : ''}`}
                            key={condition.id}
                            label={condition.label}
                            onDelete={() => setGame(current => ({ ...current, units: current.units.map(item => item.id === unit.id ? {
                              ...item, conditions: item.conditions.filter(entry => entry.id !== condition.id),
                            } : item) }))}
                            aria-label={`${condition.label}; удалить`}
                          />
                        ))}
                        <Button className="add-condition" variant="text" size="small" onClick={() => editConditions(unit)}>
                          ＋ Состояние
                        </Button>
                      </div>
                    </div>
                  </div>

                  <div className="hp-cell">
                    <div className="hp-numbers">
                      <TextField
                        className="hp-input current-hp-input"
                        type="number"
                        size="small"
                        value={hpDrafts[unit.id] ?? unit.hp ?? ''}
                        placeholder="—"
                        error={Boolean(hpErrors[unit.id])}
                        helperText={hpErrors[unit.id] || ''}
                        onChange={event => changeHp(unit, event.target.value)}
                        onBlur={() => clearHpDraft(unit.id)}
                        slotProps={{ htmlInput: { min: 0, 'aria-label': `Текущие HP: ${unit.name}` } }}
                      />
                      <span className="hp-divider" aria-hidden="true">/</span>
                      <TextField
                        className="hp-input max-hp-input"
                        type="number"
                        size="small"
                        value={maxHpDrafts[unit.id] ?? unit.maxHp ?? ''}
                        placeholder="Макс."
                        onChange={event => changeMaxHp(unit, event.target.value)}
                        onBlur={() => clearMaxHpDraft(unit)}
                        error={Boolean(maxHpErrors[unit.id])}
                        helperText={maxHpErrors[unit.id] || ''}
                        slotProps={{ htmlInput: { min: 1, 'aria-label': `Максимум HP: ${unit.name}` } }}
                      />
                      <span className="hp-unit">HP</span>
                    </div>
                    <LinearProgress
                      className="hp-track"
                      variant="determinate"
                      value={percent}
                      aria-label={`Здоровье ${unit.name}: ${unit.hp ?? 'не задано'} из ${unit.maxHp ?? 'не задано'} HP`}
                    />
                  </div>

                  <div className="ac-cell" aria-label={`Класс защиты ${unit.ac ?? 'не задан'}`}>
                    <span className="shield" aria-hidden="true">◇</span>{unit.ac ?? '—'}
                  </div>

                  <div className="row-actions">
                    <div className="turn-cell">
                      {defeated ? <span className="turn-defeated">Выбыл</span> : (
                        <ToggleButton
                          className="turn-toggle"
                          value="acted"
                          selected={unit.acted}
                          onChange={() => toggleActed(unit)}
                          aria-label={`${unit.name}: ${unit.acted ? 'Сходил' : 'Ожидает хода'}`}
                        >
                          <span aria-hidden="true">{unit.acted ? '✓' : '○'}</span>
                          {unit.acted ? 'Сходил' : 'Ожидает хода'}
                        </ToggleButton>
                      )}
                    </div>
                    <IconButton aria-label={`Редактировать ${unit.name}`} title="Редактировать" onClick={() => openEdit(unit)}>✎</IconButton>
                    <IconButton aria-label={`Дублировать участника ${unit.name}`} title="Дублировать участника" onClick={() => duplicateParticipant(unit)}>
                      <svg aria-hidden="true" viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="7" y="3.5" width="9.5" height="11" rx="1.5" />
                        <path d="M5.5 6.5H5a1.5 1.5 0 0 0-1.5 1.5v8A1.5 1.5 0 0 0 5 17.5h7a1.5 1.5 0 0 0 1.5-1.5v-.5" />
                      </svg>
                    </IconButton>
                    <IconButton aria-label={`Удалить ${unit.name}`} title="Удалить" onClick={() => setConfirmAction({ type: 'delete', id: unit.id })}>×</IconButton>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </Paper>

      <footer>
        <span>Изменения сохраняются автоматически в этом браузере</span>
      </footer>

      <Dialog open={Boolean(dialog)} onClose={() => setDialog(null)} fullWidth maxWidth="sm" className="battle-dialog">
        {dialog?.type === 'conditions' ? (
          <>
            <DialogTitle>
              <span className="eyebrow">СОСТОЯНИЯ</span>
              <span className="dialog-title-text">Метки участника</span>
            </DialogTitle>
            <DialogContent>
              <p className="dialog-description">{activeUnit?.name}. Добавляйте встроенные состояния или собственные заметки.</p>
              <div className="condition-picker">
                {CONDITIONS.map(condition => {
                  const selected = activeUnit?.conditions.some(item => item.kind === 'builtin' && item.label === condition);
                  return (
                    <ToggleButton
                      key={condition}
                      value={condition}
                      selected={selected}
                      onChange={() => toggleCondition(activeUnit, condition)}
                      aria-pressed={selected}
                    >
                      {condition}{selected ? ' ✓' : ' +'}
                    </ToggleButton>
                  );
                })}
              </div>
              <div className="custom-condition-list" aria-label="Собственные метки">
                {activeUnit?.conditions.filter(condition => condition.kind === 'custom').map(condition => (
                  <div className="custom-condition-row" key={condition.id}>
                    {editingConditionId === condition.id ? (
                      <>
                        <TextField
                          label="Текст метки"
                          value={conditionDraft}
                          onChange={event => { setConditionDraft(event.target.value); setConditionError(''); }}
                          error={Boolean(conditionError)}
                          helperText={conditionError}
                          size="small"
                          autoFocus
                          fullWidth
                        />
                        <Button size="small" variant="contained" onClick={() => saveConditionEdit(activeUnit.id)}>Сохранить</Button>
                        <Button size="small" onClick={() => { setEditingConditionId(null); setConditionError(''); }}>Отмена</Button>
                      </>
                    ) : (
                      <>
                        <Chip className="condition-tag custom-tag" label={condition.label} />
                        <IconButton
                          aria-label={`Редактировать метку ${condition.label}`}
                          title="Редактировать метку"
                          onClick={() => { setEditingConditionId(condition.id); setConditionDraft(condition.label); setConditionError(''); }}
                        >✎</IconButton>
                      </>
                    )}
                  </div>
                ))}
              </div>
              <form className="custom-condition-form" onSubmit={event => {
                event.preventDefault();
                addCustomCondition(activeUnit, form.custom);
                setForm({ custom: '' });
              }}>
                <TextField
                  label="Собственная метка"
                  value={form.custom ?? ''}
                  onChange={event => setForm({ ...form, custom: event.target.value })}
                  placeholder="Например, яд до конца хода"
                  autoFocus
                  fullWidth
                  size="small"
                />
                <Button type="submit" variant="outlined">Добавить метку</Button>
              </form>
            </DialogContent>
            <DialogActions>
              <Button variant="contained" onClick={() => setDialog(null)}>Готово</Button>
            </DialogActions>
          </>
        ) : (
          <form onSubmit={saveUnit}>
            <DialogTitle>
              <span className="eyebrow">{dialog?.type === 'add' ? 'НОВЫЙ УЧАСТНИК' : 'ДАННЫЕ УЧАСТНИКА'}</span>
              <span className="dialog-title-text">{dialog?.type === 'add' ? 'Добавить участника' : 'Редактировать участника'}</span>
            </DialogTitle>
            <DialogContent>
              <p className="dialog-description">
                {dialog?.type === 'add' ? 'Укажите имя и значение инициативы.' : 'Изменения сохраняются автоматически.'}
              </p>
              <div className="form-grid">
                <TextField
                  className="wide"
                  label="Имя"
                  value={form.name ?? ''}
                  error={Boolean(fieldErrors.name)}
                  helperText={fieldErrors.name || ''}
                  onChange={event => { setForm({ ...form, name: event.target.value }); setFieldErrors(current => ({ ...current, name: '' })); setError(''); }}
                  placeholder="Например, Лира"
                  autoFocus
                  fullWidth
                  size="small"
                />
                <TextField
                  label="Инициатива"
                  type="number"
                  value={form.initiative ?? ''}
                  error={Boolean(fieldErrors.initiative)}
                  helperText={fieldErrors.initiative || ''}
                  onChange={event => { setForm({ ...form, initiative: event.target.value }); setFieldErrors(current => ({ ...current, initiative: '' })); setError(''); }}
                  placeholder="15"
                  slotProps={{ htmlInput: { step: 1 } }}
                  fullWidth
                  size="small"
                />
                {dialog?.type === 'edit' && <>
                  <TextField
                    label="Класс защиты (AC)"
                    type="number"
                    value={form.ac}
                    error={Boolean(fieldErrors.ac)}
                    helperText={fieldErrors.ac || ''}
                    onChange={event => { setForm({ ...form, ac: event.target.value }); setFieldErrors(current => ({ ...current, ac: '' })); setError(''); }}
                    placeholder="Не задан"
                    slotProps={{ htmlInput: { min: 0, step: 1 } }}
                    fullWidth
                    size="small"
                  />
                  <TextField
                    label="Максимум HP"
                    type="number"
                    value={form.maxHp}
                    error={Boolean(fieldErrors.maxHp)}
                    helperText={fieldErrors.maxHp || ''}
                    onChange={event => { setForm({ ...form, maxHp: event.target.value }); setFieldErrors(current => ({ ...current, maxHp: '' })); setError(''); }}
                    placeholder="Не задан"
                    slotProps={{ htmlInput: { min: 1, step: 1 } }}
                    fullWidth
                    size="small"
                  />
                  <TextField
                    label="Текущие HP"
                    type="number"
                    value={form.hp}
                    error={Boolean(fieldErrors.hp)}
                    helperText={fieldErrors.hp || ''}
                    onChange={event => { setForm({ ...form, hp: event.target.value }); setFieldErrors(current => ({ ...current, hp: '' })); setError(''); }}
                    placeholder="Не задано"
                    slotProps={{ htmlInput: { min: 0, step: 1 } }}
                    fullWidth
                    size="small"
                  />
                </>}
              </div>
              {error && <Alert className="form-error" severity="error">{error}</Alert>}
            </DialogContent>
            <DialogActions>
              <Button type="button" variant="outlined" onClick={() => setDialog(null)}>Отмена</Button>
              <Button variant="contained" type="submit">Сохранить</Button>
            </DialogActions>
          </form>
        )}
      </Dialog>

      <Dialog
        open={diceOpen}
        onClose={() => { if (!rolling) setDiceOpen(false); }}
        fullWidth
        maxWidth="sm"
        className="battle-dialog dice-dialog"
      >
        <DialogTitle>
          <span className="eyebrow">БРОСОК КУБИКОВ</span>
          <span className="dialog-title-text">Выберите кубики</span>
        </DialogTitle>
        <DialogContent>
          <p className="dialog-description">Можно выбрать несколько типов. Максимум — {MAX_DICE_PER_TYPE} каждого типа и {MAX_DICE_PER_ROLL} за бросок.</p>
          <div className="dice-picker">
            {DICE_TYPES.map(sides => {
              const totalSelected = DICE_TYPES.reduce((sum, type) => sum + diceCounts[type], 0);
              return (
                <div className="dice-picker-row" key={sides}>
                  <strong>д{sides}</strong>
                  <IconButton aria-label={`Убрать один д${sides}`} disabled={diceCounts[sides] === 0 || rolling} onClick={() => adjustDice(sides, -1)}>−</IconButton>
                  <span className="dice-count" aria-live="polite">{diceCounts[sides]}</span>
                  <IconButton aria-label={`Добавить один д${sides}`} disabled={diceCounts[sides] >= MAX_DICE_PER_TYPE || totalSelected >= MAX_DICE_PER_ROLL || rolling} onClick={() => adjustDice(sides, 1)}>＋</IconButton>
                </div>
              );
            })}
          </div>
          {diceError && <Alert severity="error" className="dice-error">{diceError}</Alert>}
          {(rolling || lastRoll) && (
            <section className="roll-results" aria-live="polite" aria-label="Результаты броска">
              {(rolling ? rolling.entries : lastRoll.entries).map((entry, groupIndex) => {
                const preceding = (rolling ? rolling.entries : lastRoll.entries)
                  .slice(0, groupIndex).reduce((sum, item) => sum + item.values.length, 0);
                const visibleValues = entry.values.map((value, valueIndex) => rolling ? rolling.values[preceding + valueIndex] : value);
                return (
                  <div className="roll-result-row" key={entry.sides}>
                    <strong>{entry.values.length} × д{entry.sides}</strong>
                    <div className="roll-values">
                      {visibleValues.map((value, index) => <span className={`roll-value ${rolling ? 'is-rolling' : ''}`} key={`${entry.sides}-${index}`}>{value}</span>)}
                    </div>
                  </div>
                );
              })}
              {!rolling && lastRoll.count > 1 && (
                <div className="roll-total"><span>Сумма</span><strong>{lastRoll.total}</strong></div>
              )}
            </section>
          )}
        </DialogContent>
        <DialogActions>
          <Button variant="outlined" disabled={Boolean(rolling)} onClick={() => setDiceOpen(false)}>Закрыть</Button>
          <Button variant="contained" disabled={Boolean(rolling) || DICE_TYPES.every(sides => diceCounts[sides] === 0)} onClick={handleRoll}>
            {rolling ? 'Бросаем…' : 'Бросить'}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={Boolean(confirmAction)} onClose={() => setConfirmAction(null)} fullWidth maxWidth="xs" className="battle-dialog">
        <DialogTitle>
          <span className="eyebrow">ПОДТВЕРЖДЕНИЕ</span>
          <span className="dialog-title-text">{confirmAction?.type === 'new' ? 'Начать новый бой?' : 'Удалить участника?'}</span>
        </DialogTitle>
        <DialogContent>
          <p className="dialog-description">
            {confirmAction?.type === 'new' ? 'Список участников будет очищен, а раунд начнётся с первого.' : 'Участник будет удалён из текущего боя.'}
          </p>
        </DialogContent>
        <DialogActions>
          <Button variant="outlined" onClick={() => setConfirmAction(null)}>Отмена</Button>
          <Button
            className="confirm-danger"
            variant="contained"
            onClick={() => {
              if (confirmAction.type === 'new') setGame(createNewGame());
              else setGame(current => ({ ...current, units: current.units.filter(unit => unit.id !== confirmAction.id) }));
              setConfirmAction(null);
            }}
          >Подтвердить</Button>
        </DialogActions>
      </Dialog>
    </main>
  );
}

export default App;
