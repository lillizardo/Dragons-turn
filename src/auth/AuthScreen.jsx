import { useState } from 'react';
import {
  Alert,
  Button,
  IconButton,
  InputAdornment,
  Paper,
  TextField,
} from '@mui/material';

function PasswordField({ label, value, onChange, autoComplete, disabled, id }) {
  const [visible, setVisible] = useState(false);
  return (
    <TextField
      id={id}
      label={label}
      type={visible ? 'text' : 'password'}
      autoComplete={autoComplete}
      value={value}
      onChange={event => onChange(event.target.value)}
      fullWidth
      size="small"
      required
      disabled={disabled}
      slotProps={{
        input: {
          endAdornment: (
            <InputAdornment position="end">
              <IconButton
                aria-label={visible ? 'Скрыть пароль' : 'Показать пароль'}
                onClick={() => setVisible(current => !current)}
                edge="end"
                size="small"
                disabled={disabled}
              >
                <span aria-hidden="true">{visible ? '◉' : '◎'}</span>
              </IconButton>
            </InputAdornment>
          ),
        },
      }}
    />
  );
}

function DragonEyeIcon() {
  return <img className="brand-icon" src={`${import.meta.env.BASE_URL}dragon-eye.svg`} alt="" aria-hidden="true" />;
}

export function AuthScreen({ auth }) {
  const [mode, setMode] = useState(auth.requiresPasswordRecovery ? 'recovery' : 'login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [repeatPassword, setRepeatPassword] = useState('');
  const [notice, setNotice] = useState('');
  const busy = auth.isSubmittingAuth;

  function changeMode(nextMode) {
    setMode(nextMode);
    setPassword('');
    setRepeatPassword('');
    setNotice('');
    auth.setFormError('');
  }

  function validateEmail() {
    const trimmed = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      return 'Введите корректный адрес электронной почты.';
    }
    return '';
  }

  function validatePasswordPair() {
    if (password.length < 8) return 'Пароль должен содержать не менее 8 символов.';
    if (password !== repeatPassword) return 'Пароли не совпадают.';
    return '';
  }

  async function submit(event) {
    event.preventDefault();
    setNotice('');
    if (displayMode !== 'recovery') {
      const emailError = validateEmail();
      if (emailError) {
        auth.setFormError?.(emailError);
        return;
      }
    }
    if (displayMode === 'login') {
      if (!password) {
        auth.setFormError('Введите пароль.');
        return;
      }
      await auth.signIn(email.trim(), password);
      return;
    }
    if (displayMode === 'register') {
      const passwordError = validatePasswordPair();
      if (passwordError) {
        auth.setFormError?.(passwordError);
        return;
      }
      const result = await auth.signUp(email.trim(), password);
      if (result.ok) {
        setNotice('Если адрес можно зарегистрировать, на него отправлено письмо для подтверждения.');
        setPassword('');
        setRepeatPassword('');
        setMode('login');
      }
      return;
    }
    if (displayMode === 'forgot') {
      if (await auth.sendPasswordReset(email.trim())) {
        setNotice('Если аккаунт существует, на адрес отправлена ссылка для восстановления пароля.');
      }
      return;
    }
    const passwordError = validatePasswordPair();
    if (passwordError) {
      auth.setFormError?.(passwordError);
      return;
    }
    const result = await auth.updatePassword({ password });
    if (result.ok) {
      auth.completePasswordRecovery();
    }
  }

  const displayMode = auth.requiresPasswordRecovery ? 'recovery' : mode;
  const isRecovery = displayMode === 'recovery';
  const description = displayMode === 'register'
    ? 'Создайте аккаунт, чтобы открыть трекер боя.'
    : displayMode === 'forgot'
      ? 'Отправим ссылку для восстановления пароля.'
      : isRecovery
        ? 'Укажите новый пароль для аккаунта.'
        : 'Войдите, чтобы открыть трекер боя.';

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
        <p className="auth-description">{description}</p>
        <form className="auth-form" onSubmit={submit} noValidate>
          {displayMode !== 'recovery' && (
            <TextField
              label="Электронная почта"
              type="email"
              autoComplete="email"
              value={email}
              onChange={event => setEmail(event.target.value)}
              fullWidth
              size="small"
              required
              disabled={busy}
            />
          )}
          {displayMode !== 'forgot' && (
            <PasswordField
              id="auth-password"
              label={isRecovery ? 'Новый пароль' : 'Пароль'}
              autoComplete={isRecovery ? 'new-password' : displayMode === 'register' ? 'new-password' : 'current-password'}
              value={password}
              onChange={setPassword}
              disabled={busy}
            />
          )}
          {(displayMode === 'register' || isRecovery) && (
            <PasswordField
              id="auth-password-repeat"
              label="Повторите пароль"
              autoComplete="new-password"
              value={repeatPassword}
              onChange={setRepeatPassword}
              disabled={busy}
            />
          )}
          {auth.error && <Alert severity="error">{auth.error}</Alert>}
          {notice && <Alert severity="success">{notice}</Alert>}
          <Button type="submit" variant="contained" fullWidth disabled={busy}>
            {busy ? 'Подождите…' : displayMode === 'register' ? 'Зарегистрироваться' : displayMode === 'forgot' ? 'Отправить ссылку' : isRecovery ? 'Сохранить пароль' : 'Войти'}
          </Button>
        </form>
        <div className="auth-recovery-actions">
          {displayMode === 'login' && <>
            <Button size="small" onClick={() => changeMode('register')} disabled={busy}>Регистрация</Button>
            <Button size="small" onClick={() => changeMode('forgot')} disabled={busy}>Забыли пароль?</Button>
          </>}
          {(displayMode === 'register' || displayMode === 'forgot') && (
            <Button size="small" onClick={() => changeMode('login')} disabled={busy}>Ко входу</Button>
          )}
          {isRecovery && auth.error && (
            <Button size="small" onClick={() => { auth.completePasswordRecovery(); changeMode('login'); }} disabled={busy}>Ко входу</Button>
          )}
        </div>
      </Paper>
    </main>
  );
}
