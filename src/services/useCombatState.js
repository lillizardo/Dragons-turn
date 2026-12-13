import { useCallback, useEffect, useRef, useState } from 'react';
import { createNewGame } from '../combatLogic.js';
import { loadCombatState, saveCombatState } from './combatState.js';

export function useCombatState(userId) {
  const [view, setView] = useState({ ownerId: null, game: createNewGame(), phase: userId ? 'loading' : 'idle', dirty: false, error: '' });
  const sessionRef = useRef(null);
  const viewRef = useRef(view);
  viewRef.current = view;

  const updateGame = useCallback(updater => {
    const session = sessionRef.current;
    if (!session?.ready) return;
    const current = viewRef.current;
    if (current.ownerId !== session.userId || current.phase === 'load-error') return;
    const nextGame = typeof updater === 'function' ? updater(current.game) : updater;
    if (nextGame === current.game) return;
    session.revision += 1;
    session.pending = { game: nextGame, revision: session.revision };
    const nextView = { ownerId: session.userId, game: nextGame, phase: 'saving', dirty: true, error: '' };
    viewRef.current = nextView;
    setView(nextView);
    void runQueue(session);
  }, []);

  const runQueue = useCallback(async session => {
    if (session.running || !session.ready || sessionRef.current !== session) return;
    session.running = true;
    while (session.pending && sessionRef.current === session) {
      const snapshot = session.pending;
      session.pending = null;
      try {
        await saveCombatState(session.userId, snapshot.game, session.controller.signal);
        if (sessionRef.current !== session) return;
        session.persistedRevision = snapshot.revision;
        if (session.pending) {
          setView(current => current.ownerId === session.userId
            ? { ...current, phase: 'saving', dirty: true, error: '' }
            : current);
          continue;
        }
        setView(current => current.ownerId === session.userId
          ? { ...current, phase: 'saved', dirty: false, error: '' }
          : current);
        session.waiters.splice(0).forEach(resolve => resolve(true));
      } catch (error) {
        if (error?.name === 'AbortError' || sessionRef.current !== session) return;
        if (!session.pending || session.pending.revision < snapshot.revision) session.pending = snapshot;
        setView(current => current.ownerId === session.userId
          ? { ...current, phase: 'error', dirty: true, error: error.message || 'Ошибка сохранения. Повторите запрос.' }
          : current);
        session.waiters.splice(0).forEach(resolve => resolve(false));
        break;
      }
    }
    session.running = false;
  }, []);

  useEffect(() => {
    if (!userId) {
      const previous = sessionRef.current;
      sessionRef.current = null;
      previous?.controller.abort();
      previous?.waiters.splice(0).forEach(resolve => resolve(false));
      setView({ ownerId: null, game: createNewGame(), phase: 'idle', dirty: false, error: '' });
      viewRef.current = { ownerId: null, game: createNewGame(), phase: 'idle', dirty: false, error: '' };
      return undefined;
    }
    if (sessionRef.current?.userId === userId) return undefined;

    sessionRef.current?.controller.abort();
    const session = {
      userId, ready: false, running: false, pending: null,
      revision: 0, persistedRevision: 0, waiters: [],
      controller: new AbortController(),
    };
    sessionRef.current = session;
    const loadingView = { ownerId: userId, game: createNewGame(), phase: 'loading', dirty: false, error: '' };
    viewRef.current = loadingView;
    setView(loadingView);
    loadCombatState(userId, session.controller.signal).then(game => {
      if (sessionRef.current !== session) return;
      session.ready = true;
      const loadedView = { ownerId: userId, game: game || createNewGame(), phase: game ? 'saved' : 'ready', dirty: false, error: '' };
      viewRef.current = loadedView;
      setView(loadedView);
    }).catch(error => {
      if (error?.name === 'AbortError' || sessionRef.current !== session) return;
      const failedView = { ownerId: userId, game: createNewGame(), phase: 'load-error', dirty: false, error: error.message || 'Не удалось загрузить бой.' };
      viewRef.current = failedView;
      setView(failedView);
    });
    return () => {
      session.controller.abort();
      if (sessionRef.current === session) {
        sessionRef.current = null;
        session.waiters.splice(0).forEach(resolve => resolve(false));
      }
    };
  }, [userId]);

  const retryLoad = useCallback(() => {
    const session = sessionRef.current;
    if (!session || session.ready) return;
    session.controller.abort();
    session.controller = new AbortController();
    const loadingView = { ownerId: session.userId, game: createNewGame(), phase: 'loading', dirty: false, error: '' };
    viewRef.current = loadingView;
    setView(loadingView);
    loadCombatState(session.userId, session.controller.signal).then(game => {
      if (sessionRef.current !== session) return;
      session.ready = true;
      const loadedView = { ownerId: session.userId, game: game || createNewGame(), phase: game ? 'saved' : 'ready', dirty: false, error: '' };
      viewRef.current = loadedView;
      setView(loadedView);
    }).catch(error => {
      if (error?.name === 'AbortError' || sessionRef.current !== session) return;
      const failedView = { ownerId: session.userId, game: createNewGame(), phase: 'load-error', dirty: false, error: error.message || 'Не удалось загрузить бой.' };
      viewRef.current = failedView;
      setView(failedView);
    });
  }, []);

  const retrySave = useCallback(() => {
    const session = sessionRef.current;
    if (!session?.ready) return Promise.resolve(false);
    if (!session.pending && !session.running) return Promise.resolve(!view.dirty);
    setView(current => current.ownerId === session.userId
      ? { ...current, phase: 'saving', error: '' }
      : current);
    const promise = new Promise(resolve => session.waiters.push(resolve));
    void runQueue(session);
    return promise;
  }, [runQueue, view.dirty]);

  useEffect(() => {
    if (!view.dirty || !userId || view.ownerId !== userId) return undefined;
    const onBeforeUnload = event => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [view.dirty, view.ownerId, userId]);

  return {
    game: view.ownerId === userId ? view.game : createNewGame(),
    phase: view.ownerId === userId ? view.phase : (userId ? 'loading' : 'idle'),
    dirty: view.ownerId === userId && view.dirty,
    error: view.ownerId === userId ? view.error : '',
    updateGame,
    retryLoad,
    retrySave,
  };
}
