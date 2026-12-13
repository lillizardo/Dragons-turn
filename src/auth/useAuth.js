import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase, supabaseConfigError } from '../lib/supabase.js';

function describeAuthError(error) {
  if (error?.status === 429) return 'Слишком много попыток. Подождите немного и попробуйте снова.';
  if (!error?.status || error.status >= 500) return 'Не удалось связаться с Supabase. Проверьте подключение к интернету и попробуйте снова.';
  return 'Не удалось войти. Проверьте адрес электронной почты и пароль.';
}

export function useAuth() {
  const [status, setStatus] = useState(supabase ? 'loading' : 'config-error');
  const [user, setUser] = useState(null);
  const [error, setError] = useState(supabaseConfigError);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const signInLockRef = useRef(false);
  const signOutLockRef = useRef(false);
  const validationRef = useRef(null);

  useEffect(() => {
    if (!supabase) return undefined;

    let active = true;
    let validationId = 0;

    async function validateSession(session) {
      if (!active) return;
      const requestId = ++validationId;
      setUser(current => (session && current?.id === session.user.id ? current : null));
      setError('');

      if (!session) {
        setStatus('signed-out');
        return;
      }

      setStatus('checking');
      const { data, error: claimsError } = await supabase.auth.getClaims();
      if (!active || requestId !== validationId) return;

      const claims = data?.claims;
      if (claimsError) {
        setError('Не удалось проверить сессию Supabase. Проверьте подключение и повторите попытку.');
        setStatus('error');
        return;
      }

      if (!claims?.sub || claims.sub !== session.user.id) {
        setStatus('checking');
        await supabase.auth.signOut({ scope: 'local' });
        if (active && requestId === validationId) {
          setUser(null);
          setError('Сессия недействительна. Войдите снова.');
          setStatus('signed-out');
        }
        return;
      }

      setUser({ id: claims.sub, email: claims.email || session.user.email || '' });
      setStatus('signed-in');
    }

    validationRef.current = validateSession;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) {
        validationId += 1;
        setUser(null);
        setError('');
        setStatus('signed-out');
        return;
      }

      setUser(current => (current?.id === session.user.id ? current : null));
      setStatus('checking');
      // Start after the auth callback releases its internal lock.
      window.setTimeout(() => { void validateSession(session); }, 0);
    });

    return () => {
      active = false;
      validationId += 1;
      validationRef.current = null;
      subscription.unsubscribe();
    };
  }, []);

  const signIn = useCallback(async (email, password) => {
    if (!supabase || signInLockRef.current) return false;

    signInLockRef.current = true;
    setIsSigningIn(true);
    setError('');
    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
      if (signInError) {
        setError(describeAuthError(signInError));
        return false;
      }
      return true;
    } catch (signInError) {
      setError(describeAuthError(signInError));
      return false;
    } finally {
      signInLockRef.current = false;
      setIsSigningIn(false);
    }
  }, []);

  const signOut = useCallback(async () => {
    if (!supabase || signOutLockRef.current) return;

    signOutLockRef.current = true;
    setIsSigningOut(true);
    setError('');
    try {
      const { error: signOutError } = await supabase.auth.signOut({ scope: 'local' });
      if (signOutError) setError('Локальный вход закрыт, но Supabase не подтвердил завершение сеанса.');
    } catch {
      setError('Локальный вход закрыт, но не удалось связаться с Supabase.');
    } finally {
      signOutLockRef.current = false;
      setIsSigningOut(false);
    }
  }, []);

  const retrySessionCheck = useCallback(async () => {
    if (!supabase) return;

    setError('');
    setStatus('checking');
    const { data, error: sessionError } = await supabase.auth.getSession();
    if (sessionError) {
      setError('Не удалось восстановить сессию. Проверьте подключение и повторите попытку.');
      setStatus('error');
      return;
    }
    await validationRef.current?.(data.session);
  }, []);

  return {
    status,
    user,
    error,
    isSigningIn,
    isSigningOut,
    signIn,
    signOut,
    retrySessionCheck,
  };
}
