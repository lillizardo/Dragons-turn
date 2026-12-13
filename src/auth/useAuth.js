import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase, supabaseConfigError, getAuthRedirectUrl } from '../lib/supabase.js';

function describeAuthError(error, fallback, rateLimitMessage = 'Слишком много попыток. Подождите и попробуйте снова.') {
  const code = String(error?.code || '').toLowerCase();
  const message = String(error?.message || '').toLowerCase();
  if (error?.status === 429 || /rate.?limit|over_email_send_rate_limit|over_request_rate_limit/.test(`${code} ${message}`)) {
    return rateLimitMessage;
  }
  if (code === 'weak_password' || message.includes('password should')) {
    return 'Пароль не соответствует требованиям безопасности Supabase.';
  }
  if (code === 'reauthentication_needed') {
    return 'Для смены пароля требуется дополнительное подтверждение. Проверьте почту.';
  }
  if (!error?.status || error.status >= 500) {
    return 'Не удалось связаться с Supabase. Проверьте подключение и попробуйте снова.';
  }
  return fallback;
}

function readAuthLinkState() {
  const params = new URLSearchParams(window.location.search);
  const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''));
  const errorCode = params.get('error_code') || hash.get('error_code') || '';
  const errorDescription = params.get('error_description') || hash.get('error_description') || '';
  const recovery = params.get('auth') === 'recovery' && !errorCode;
  let linkError = '';
  if (errorCode) {
    linkError = errorCode === 'otp_expired' || errorCode.includes('expired') || errorCode.includes('invalid')
      ? 'Ссылка недействительна или срок её действия истёк. Запросите новую.'
      : 'Не удалось подтвердить ссылку. Запросите новую и попробуйте ещё раз.';
  } else if (errorDescription) {
    linkError = 'Не удалось подтвердить ссылку. Запросите новую и попробуйте ещё раз.';
  }
  return { recovery, linkError };
}

export function useAuth() {
  const initialLinkState = readAuthLinkState();
  const [status, setStatus] = useState(supabase ? 'loading' : 'config-error');
  const [user, setUser] = useState(null);
  const [error, setError] = useState(initialLinkState.linkError || supabaseConfigError);
  const [authLinkError, setAuthLinkError] = useState(initialLinkState.linkError);
  const [requiresPasswordRecovery, setRequiresPasswordRecovery] = useState(initialLinkState.recovery);
  const [isSubmittingAuth, setIsSubmittingAuth] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const requestLockRef = useRef(false);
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
      if (!initialLinkState.linkError) setError('');

      if (!session) {
        setStatus('signed-out');
        return;
      }

      setStatus('checking');
      const { data, error: claimsError } = await supabase.auth.getClaims();
      if (!active || requestId !== validationId) return;
      if (claimsError) {
        setError('Не удалось проверить сессию Supabase. Проверьте подключение и повторите попытку.');
        setStatus('error');
        return;
      }

      const claims = data?.claims;
      if (!claims?.sub || claims.sub !== session.user.id) {
        await supabase.auth.signOut({ scope: 'local' });
        if (active && requestId === validationId) {
          setUser(null);
          setError('Сессия недействительна. Войдите снова.');
          setStatus('signed-out');
        }
        return;
      }

      setUser({ id: claims.sub, email: claims.email || session.user.email || '' });
      if (!requiresPasswordRecovery) setStatus('signed-in');
    }

    validationRef.current = validateSession;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') {
        validationId += 1;
        setUser(null);
        setRequiresPasswordRecovery(true);
        setError('');
        setStatus('signed-out');
        return;
      }
      if (!session) {
        validationId += 1;
        setUser(null);
        setError(initialLinkState.linkError);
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
    if (!supabase || requestLockRef.current) return false;
    requestLockRef.current = true;
    setIsSubmittingAuth(true);
    setError('');
    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
      if (signInError) {
        setError(describeAuthError(signInError, 'Не удалось войти. Проверьте адрес электронной почты и пароль.'));
        return false;
      }
      setAuthLinkError('');
      const cleanUrl = new URL(window.location.href);
      cleanUrl.searchParams.delete('auth');
      cleanUrl.searchParams.delete('error_code');
      cleanUrl.searchParams.delete('error_description');
      cleanUrl.hash = '';
      window.history.replaceState({}, '', cleanUrl);
      return true;
    } catch (signInError) {
      setError(describeAuthError(signInError, 'Не удалось войти. Проверьте адрес электронной почты и пароль.'));
      return false;
    } finally {
      requestLockRef.current = false;
      setIsSubmittingAuth(false);
    }
  }, []);

  const signUp = useCallback(async (email, password) => {
    if (!supabase || requestLockRef.current) return { ok: false };
    requestLockRef.current = true;
    setIsSubmittingAuth(true);
    setError('');
    try {
      const { error: signupError } = await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: getAuthRedirectUrl('confirm') },
      });
      if (signupError) {
        const code = String(signupError.code || '').toLowerCase();
        if (code.includes('already') || code.includes('exists')) {
          return { ok: true, neutral: true };
        }
        setError(describeAuthError(signupError, 'Не удалось отправить письмо. Проверьте введённые данные и попробуйте позже.', 'Достигнут лимит отправки писем. Подождите и попробуйте снова.'));
        return { ok: false };
      }
      return { ok: true, neutral: true };
    } catch (signupError) {
      setError(describeAuthError(signupError, 'Не удалось отправить письмо. Проверьте введённые данные и попробуйте позже.', 'Достигнут лимит отправки писем. Подождите и попробуйте снова.'));
      return { ok: false };
    } finally {
      requestLockRef.current = false;
      setIsSubmittingAuth(false);
    }
  }, []);

  const sendPasswordReset = useCallback(async email => {
    if (!supabase || requestLockRef.current) return false;
    requestLockRef.current = true;
    setIsSubmittingAuth(true);
    setError('');
    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: getAuthRedirectUrl('recovery'),
      });
      if (resetError) {
        setError(describeAuthError(resetError, 'Не удалось отправить письмо. Проверьте адрес и попробуйте позже.', 'Достигнут лимит отправки писем. Подождите и попробуйте снова.'));
        return false;
      }
      return true;
    } catch (resetError) {
      setError(describeAuthError(resetError, 'Не удалось отправить письмо. Проверьте адрес и попробуйте позже.', 'Достигнут лимит отправки писем. Подождите и попробуйте снова.'));
      return false;
    } finally {
      requestLockRef.current = false;
      setIsSubmittingAuth(false);
    }
  }, []);

  const updatePassword = useCallback(async ({ password, currentPassword, nonce }) => {
    if (!supabase || requestLockRef.current) return { ok: false };
    requestLockRef.current = true;
    setIsSubmittingAuth(true);
    setError('');
    try {
      const attributes = { password };
      // Supabase validates this value on its server when the project requires it.
      if (currentPassword) attributes.current_password = currentPassword;
      if (nonce) attributes.nonce = nonce;
      const { error: updateError } = await supabase.auth.updateUser(attributes);
      if (updateError) {
        if (updateError.code === 'reauthentication_needed' && !nonce) {
          const { error: reauthError } = await supabase.auth.reauthenticate();
          if (!reauthError) return { ok: false, requiresOtp: true };
          setError(describeAuthError(reauthError, 'Не удалось отправить код подтверждения. Попробуйте позже.', 'Достигнут лимит отправки писем. Подождите и попробуйте снова.'));
          return { ok: false };
        }
        setError(describeAuthError(updateError, 'Не удалось изменить пароль. Проверьте текущий пароль и попробуйте снова.'));
        return { ok: false };
      }
      return { ok: true };
    } catch (updateError) {
      setError(describeAuthError(updateError, 'Не удалось изменить пароль. Проверьте текущий пароль и попробуйте снова.'));
      return { ok: false };
    } finally {
      requestLockRef.current = false;
      setIsSubmittingAuth(false);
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

  const setFormError = useCallback(message => setError(message), []);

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

  const completePasswordRecovery = useCallback(() => {
    setRequiresPasswordRecovery(false);
    setAuthLinkError('');
    const url = new URL(window.location.href);
    url.searchParams.delete('auth');
    url.searchParams.delete('error_code');
    url.searchParams.delete('error_description');
    url.hash = '';
    window.history.replaceState({}, '', url);
    setStatus('signed-in');
  }, []);

  return {
    status,
    user,
    error,
    authLinkError,
    requiresPasswordRecovery,
    isSubmittingAuth,
    isSigningOut,
    signIn,
    signUp,
    sendPasswordReset,
    updatePassword,
    setFormError,
    completePasswordRecovery,
    signOut,
    retrySessionCheck,
  };
}
