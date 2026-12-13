import { ThemeProvider } from '@mui/material/styles';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import theme from './theme.js';

const mocks = vi.hoisted(() => ({
  auth: null,
  loadCombatState: vi.fn(),
  saveCombatState: vi.fn(),
}));
vi.mock('./auth/useAuth.js', () => ({ useAuth: () => mocks.auth }));
vi.mock('./services/combatState.js', () => ({
  loadCombatState: mocks.loadCombatState,
  saveCombatState: mocks.saveCombatState,
}));

import App from './App.jsx';

const savedUnit = {
  id: 'existing-unit', name: 'Guard', initiative: 8, order: 1,
  ac: 14, maxHp: 10, hp: 7, conditions: [], acted: false,
};

function renderApp() {
  return render(<ThemeProvider theme={theme}><App /></ThemeProvider>);
}

beforeEach(() => {
  mocks.auth = {
    status: 'signed-in',
    user: { id: 'account-a', email: 'account-a@example.invalid' },
    error: '',
    authLinkError: '',
    requiresPasswordRecovery: false,
    isSubmittingAuth: false,
    isSigningOut: false,
    signIn: vi.fn(),
    signUp: vi.fn(),
    sendPasswordReset: vi.fn(),
    updatePassword: vi.fn(),
    setFormError: vi.fn(),
    completePasswordRecovery: vi.fn(),
    signOut: vi.fn(),
    retrySessionCheck: vi.fn(),
  };
  mocks.loadCombatState.mockResolvedValue(null);
  mocks.saveCombatState.mockResolvedValue(true);
});

describe('combat tracker interactions', () => {
  it('adds a participant through the dialog and autosaves the resulting state', async () => {
    const user = userEvent.setup();
    renderApp();
    await screen.findByText('Встреча пока пуста');

    await user.click(screen.getAllByRole('button', { name: 'Добавить участника' })[0]);
    const dialog = await screen.findByRole('dialog');
    await user.type(within(dialog).getByRole('textbox', { name: 'Имя' }), 'Scout');
    await user.type(within(dialog).getByRole('spinbutton', { name: 'Инициатива' }), '-4');
    await user.click(within(dialog).getByRole('button', { name: 'Сохранить' }));

    expect(await screen.findByText('Scout')).toBeInTheDocument();
    await waitFor(() => expect(mocks.saveCombatState).toHaveBeenCalledTimes(1));
    const [userId, game] = mocks.saveCombatState.mock.calls[0];
    expect(userId).toBe('account-a');
    expect(game.units).toMatchObject([{ name: 'Scout', initiative: -4, order: 1, conditions: [], acted: false }]);
    await screen.findByRole('button', { name: 'Все изменения сохранены' });
  });

  it('edits participant characteristics and renders the confirmed saved state', async () => {
    const user = userEvent.setup();
    mocks.loadCombatState.mockResolvedValue({ round: 1, nextOrder: 2, units: [savedUnit] });
    renderApp();
    await screen.findByText('Guard');

    await user.click(screen.getByRole('button', { name: 'Редактировать Guard' }));
    const dialog = await screen.findByRole('dialog');
    await user.clear(within(dialog).getByRole('spinbutton', { name: 'Класс защиты (AC)' }));
    await user.type(within(dialog).getByRole('spinbutton', { name: 'Класс защиты (AC)' }), '17');
    await user.clear(within(dialog).getByRole('spinbutton', { name: 'Максимум HP' }));
    await user.type(within(dialog).getByRole('spinbutton', { name: 'Максимум HP' }), '18');
    await user.clear(within(dialog).getByRole('spinbutton', { name: 'Текущие HP' }));
    await user.type(within(dialog).getByRole('spinbutton', { name: 'Текущие HP' }), '0');
    await user.click(within(dialog).getByRole('button', { name: 'Сохранить' }));

    await waitFor(() => expect(mocks.saveCombatState).toHaveBeenCalledTimes(1));
    expect(mocks.saveCombatState.mock.calls[0][1].units[0]).toMatchObject({ ac: 17, maxHp: 18, hp: 0 });
    expect(await screen.findByText('Выбыл')).toBeInTheDocument();
    await screen.findByRole('button', { name: 'Все изменения сохранены' });

    const hpInput = screen.getByRole('spinbutton', { name: 'Текущие HP: Guard' });
    await user.clear(hpInput);
    await user.type(hpInput, '5');
    await waitFor(() => expect(mocks.saveCombatState).toHaveBeenCalledTimes(2));
    expect(mocks.saveCombatState.mock.calls[1][1].units[0].hp).toBe(5);
    expect(screen.queryByText('Выбыл')).not.toBeInTheDocument();
  });

  it('shows a save error and retries the latest edit from the notification', async () => {
    const user = userEvent.setup();
    mocks.saveCombatState.mockRejectedValueOnce(new Error('Не удалось подтвердить сохранение боя. Изменения остались на экране; попробуйте ещё раз.')).mockResolvedValueOnce(true);
    renderApp();
    await screen.findByText('Встреча пока пуста');

    await user.click(screen.getAllByRole('button', { name: 'Добавить участника' })[0]);
    const dialog = await screen.findByRole('dialog');
    await user.type(within(dialog).getByRole('textbox', { name: 'Имя' }), 'Mage');
    await user.type(within(dialog).getByRole('spinbutton', { name: 'Инициатива' }), '1');
    await user.click(within(dialog).getByRole('button', { name: 'Сохранить' }));

    expect(await screen.findByText(/Не удалось подтвердить сохранение боя/)).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(screen.getByRole('button', { name: 'Ошибка сохранения; повторить' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Повторить' }));
    await screen.findByRole('button', { name: 'Все изменения сохранены' });

    expect(mocks.saveCombatState).toHaveBeenCalledTimes(2);
    expect(mocks.saveCombatState.mock.calls[1][1].units).toMatchObject([{ name: 'Mage', initiative: 1 }]);
  });

  it('confirms a new battle and persists the empty initial game', async () => {
    const user = userEvent.setup();
    mocks.loadCombatState.mockResolvedValue({ round: 6, nextOrder: 2, units: [savedUnit] });
    renderApp();
    await screen.findByText('Guard');

    await user.click(screen.getByRole('button', { name: 'Новый бой' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('Начать новый бой?')).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Подтвердить' }));

    await waitFor(() => expect(mocks.saveCombatState).toHaveBeenCalledTimes(1));
    expect(mocks.saveCombatState.mock.calls[0][1]).toEqual({ round: 1, nextOrder: 1, units: [] });
    expect(await screen.findByText('Встреча пока пуста')).toBeInTheDocument();
  });
});
