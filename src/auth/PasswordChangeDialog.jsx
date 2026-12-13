import { useState } from 'react';
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  InputAdornment,
  TextField,
} from '@mui/material';

function PasswordField({ label, autoComplete, value, onChange, disabled }) {
  const [visible, setVisible] = useState(false);
  return (
    <TextField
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
              <IconButton aria-label={visible ? 'Скрыть пароль' : 'Показать пароль'} onClick={() => setVisible(current => !current)} edge="end" size="small" disabled={disabled}>
                <span aria-hidden="true">{visible ? '◉' : '◎'}</span>
              </IconButton>
            </InputAdornment>
          ),
        },
      }}
    />
  );
}

export function PasswordChangeDialog({ open, onClose, auth }) {
  const [phase, setPhase] = useState('password');
  const [currentPassword, setCurrentPassword] = useState('');
  const [password, setPassword] = useState('');
  const [repeatPassword, setRepeatPassword] = useState('');
  const [nonce, setNonce] = useState('');
  const [notice, setNotice] = useState('');
  const busy = auth.isSubmittingAuth;

  function close() {
    if (busy) return;
    setPhase('password');
    setCurrentPassword('');
    setPassword('');
    setRepeatPassword('');
    setNonce('');
    setNotice('');
    auth.setFormError('');
    onClose();
  }

  async function submit(event) {
    event.preventDefault();
    auth.setFormError('');
    setNotice('');
    if (phase === 'otp') {
      if (!nonce.trim()) {
        auth.setFormError('Введите код из письма.');
        return;
      }
      const result = await auth.updatePassword({ password, currentPassword, nonce: nonce.trim() });
      if (result.ok) {
        setNotice('Пароль изменён.');
      }
      return;
    }
    if (!currentPassword) {
      auth.setFormError('Введите текущий пароль.');
      return;
    }
    if (password.length < 8) {
      auth.setFormError('Пароль должен содержать не менее 8 символов.');
      return;
    }
    if (password !== repeatPassword) {
      auth.setFormError('Пароли не совпадают.');
      return;
    }
    const result = await auth.updatePassword({ password, currentPassword });
    if (result.requiresOtp) {
      setPhase('otp');
      setNotice('На адрес аккаунта отправлен код подтверждения.');
    } else if (result.ok) {
      setNotice('Пароль изменён.');
    }
  }

  return (
    <Dialog open={open} onClose={close} fullWidth maxWidth="xs" aria-labelledby="change-password-title">
      <form onSubmit={submit} noValidate>
        <DialogTitle id="change-password-title">Изменить пароль</DialogTitle>
        <DialogContent className="password-change-form">
          {phase === 'password' ? <>
            <PasswordField label="Текущий пароль" autoComplete="current-password" value={currentPassword} onChange={setCurrentPassword} disabled={busy} />
            <PasswordField label="Новый пароль" autoComplete="new-password" value={password} onChange={setPassword} disabled={busy} />
            <PasswordField label="Повторите новый пароль" autoComplete="new-password" value={repeatPassword} onChange={setRepeatPassword} disabled={busy} />
          </> : <>
            <p className="auth-description">Введите код подтверждения из письма, отправленного на адрес аккаунта.</p>
            <TextField label="Код подтверждения" autoComplete="one-time-code" value={nonce} onChange={event => setNonce(event.target.value)} fullWidth size="small" required disabled={busy} />
          </>}
          {auth.error && <Alert severity="error">{auth.error}</Alert>}
          {notice && <Alert severity="success">{notice}</Alert>}
        </DialogContent>
        <DialogActions>
          <Button onClick={close} disabled={busy}>Отмена</Button>
          <Button type="submit" variant="contained" disabled={busy}>{busy ? 'Сохраняем…' : phase === 'otp' ? 'Подтвердить' : 'Сохранить пароль'}</Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
