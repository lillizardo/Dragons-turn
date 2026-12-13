import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const combatService = vi.hoisted(() => ({
  loadCombatState: vi.fn(),
  saveCombatState: vi.fn(),
}));
vi.mock('./combatState.js', () => combatService);

import { useCombatState } from './useCombatState.js';

const gameA = {
  round: 1,
  nextOrder: 2,
  units: [{ id: 'a-unit', name: 'A unit', initiative: 8, order: 1, ac: null, maxHp: null, hp: null, conditions: [], acted: false }],
};
const gameB = {
  round: 4,
  nextOrder: 2,
  units: [{ id: 'b-unit', name: 'B unit', initiative: 3, order: 1, ac: null, maxHp: null, hp: null, conditions: [], acted: false }],
};

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => { resolve = res; reject = rej; });
  return { promise, resolve, reject };
}

beforeEach(() => {
  combatService.loadCombatState.mockResolvedValue(gameA);
  combatService.saveCombatState.mockResolvedValue(true);
});

async function waitForLoaded(result) {
  await waitFor(() => expect(['ready', 'saved']).toContain(result.current.phase));
}

describe('useCombatState loading and autosave queue', () => {
  it('keeps an absent row in memory and does not save until a game edit', async () => {
    combatService.loadCombatState.mockResolvedValueOnce(null);
    const { result } = renderHook(({ userId }) => useCombatState(userId), { initialProps: { userId: 'account-a' } });
    await waitFor(() => expect(result.current.phase).toBe('ready'));
    expect(result.current.game).toEqual({ round: 1, nextOrder: 1, units: [] });
    expect(combatService.saveCombatState).not.toHaveBeenCalled();

    act(() => result.current.updateGame(current => ({ ...current, round: 2 })));
    await waitFor(() => expect(result.current.phase).toBe('saved'));
    expect(combatService.saveCombatState).toHaveBeenCalledWith(
      'account-a', { round: 2, nextOrder: 1, units: [] }, expect.any(AbortSignal),
    );
  });

  it('blocks editing and saving after an initial load error until a retry succeeds', async () => {
    combatService.loadCombatState.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(null);
    const { result } = renderHook(({ userId }) => useCombatState(userId), { initialProps: { userId: 'account-a' } });
    await waitFor(() => expect(result.current.phase).toBe('load-error'));
    act(() => result.current.updateGame(current => ({ ...current, round: 9 })));
    expect(result.current.phase).toBe('load-error');
    expect(combatService.saveCombatState).not.toHaveBeenCalled();

    act(() => result.current.retryLoad());
    await waitFor(() => expect(result.current.phase).toBe('ready'));
    expect(result.current.game).toEqual({ round: 1, nextOrder: 1, units: [] });
    expect(combatService.saveCombatState).not.toHaveBeenCalled();
  });

  it('allows only one write in flight and sends the latest full snapshot after rapid changes', async () => {
    const firstWrite = deferred();
    combatService.saveCombatState.mockReturnValueOnce(firstWrite.promise).mockResolvedValueOnce(true);
    const { result } = renderHook(({ userId }) => useCombatState(userId), { initialProps: { userId: 'account-a' } });
    await waitForLoaded(result);

    act(() => {
      result.current.updateGame(current => ({ ...current, round: 2 }));
      result.current.updateGame(current => ({ ...current, round: 3 }));
      result.current.updateGame(current => ({ ...current, units: [...current.units, { id: 'new-unit', name: 'New', initiative: -2, order: 2, ac: 11, maxHp: 5, hp: 4, conditions: [], acted: true }] }));
    });

    expect(combatService.saveCombatState).toHaveBeenCalledTimes(1);
    expect(combatService.saveCombatState.mock.calls[0][1].round).toBe(2);
    await act(async () => firstWrite.resolve(true));
    await waitFor(() => expect(combatService.saveCombatState).toHaveBeenCalledTimes(2));
    expect(combatService.saveCombatState.mock.calls[1][1]).toMatchObject({
      round: 3,
      units: [{ id: 'a-unit' }, { id: 'new-unit', ac: 11, hp: 4, acted: true }],
    });
    await waitFor(() => expect(result.current.phase).toBe('saved'));
    expect(result.current.dirty).toBe(false);
  });

  it('keeps edits made during a failed save and retries the newest snapshot', async () => {
    const firstWrite = deferred();
    combatService.saveCombatState.mockReturnValueOnce(firstWrite.promise).mockResolvedValueOnce(true);
    const { result } = renderHook(({ userId }) => useCombatState(userId), { initialProps: { userId: 'account-a' } });
    await waitForLoaded(result);

    act(() => result.current.updateGame(current => ({ ...current, round: 2 })));
    act(() => result.current.updateGame(current => ({ ...current, round: 3 })));
    await act(async () => firstWrite.reject(new Error('offline')));
    await waitFor(() => expect(result.current.phase).toBe('error'));
    expect(result.current.game.round).toBe(3);
    expect(result.current.dirty).toBe(true);

    let retryResult;
    await act(async () => { retryResult = await result.current.retrySave(); });
    expect(retryResult).toBe(true);
    expect(combatService.saveCombatState).toHaveBeenCalledTimes(2);
    expect(combatService.saveCombatState.mock.calls[1][1].round).toBe(3);
    expect(result.current.phase).toBe('saved');
  });

  it('does not carry a previous account queue or late response into the next account', async () => {
    combatService.loadCombatState.mockImplementation(userId => Promise.resolve(userId === 'account-a' ? gameA : gameB));
    const firstWrite = deferred();
    combatService.saveCombatState.mockReturnValueOnce(firstWrite.promise);
    const { result, rerender } = renderHook(({ userId }) => useCombatState(userId), { initialProps: { userId: 'account-a' } });
    await waitForLoaded(result);

    act(() => result.current.updateGame(current => ({ ...current, round: 2 })));
    act(() => result.current.updateGame(current => ({ ...current, round: 3 })));
    rerender({ userId: 'account-b' });
    await waitFor(() => expect(result.current.game.units[0]?.id).toBe('b-unit'));
    await act(async () => firstWrite.resolve(true));

    expect(combatService.saveCombatState).toHaveBeenCalledTimes(1);
    expect(combatService.saveCombatState.mock.calls[0][0]).toBe('account-a');
    expect(result.current.game).toEqual(gameB);
    expect(result.current.phase).toBe('saved');
  });

  it('keeps the game and active queue when rerendered with the same user ID', async () => {
    const firstWrite = deferred();
    combatService.saveCombatState.mockReturnValueOnce(firstWrite.promise).mockResolvedValueOnce(true);
    const { result, rerender } = renderHook(({ userId }) => useCombatState(userId), { initialProps: { userId: 'account-a' } });
    await waitForLoaded(result);
    act(() => result.current.updateGame(current => ({ ...current, round: 2 })));
    act(() => result.current.updateGame(current => ({ ...current, round: 3 })));

    rerender({ userId: 'account-a' });
    expect(combatService.loadCombatState).toHaveBeenCalledTimes(1);
    expect(result.current.game.round).toBe(3);
    await act(async () => firstWrite.resolve(true));
    await waitFor(() => expect(result.current.phase).toBe('saved'));
    expect(combatService.saveCombatState).toHaveBeenCalledTimes(2);
  });

  it('registers a beforeunload warning only while changes are unconfirmed', async () => {
    const { result } = renderHook(({ userId }) => useCombatState(userId), { initialProps: { userId: 'account-a' } });
    await waitForLoaded(result);
    const firstWrite = deferred();
    combatService.saveCombatState.mockReturnValueOnce(firstWrite.promise);
    act(() => result.current.updateGame(current => ({ ...current, round: 2 })));
    const event = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    await act(async () => firstWrite.resolve(true));
    await waitFor(() => expect(result.current.dirty).toBe(false));
  });
});
