import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';

const email = process.env.SMOKE_TEST_EMAIL?.trim();
const password = process.env.SMOKE_TEST_PASSWORD;

function safeMessage(message) {
  let safe = message;
  for (const secret of [email, password].filter(Boolean)) safe = safe.split(secret).join('[redacted]');
  return safe
    .replace(/Bearer\s+\S+/gi, 'Bearer [redacted]')
    .replace(/(access_token|refresh_token|password|token)=([^&\s]+)/gi, '$1=[redacted]');
}

function watchBrowserErrors(page, errors) {
  page.on('pageerror', () => errors.push('Uncaught browser exception'));
  page.on('console', message => {
    if (message.type() === 'error') errors.push(`Browser console error: ${safeMessage(message.text())}`);
  });
}

async function waitForSavedResponse(page) {
  return page.waitForResponse(response => {
    const request = response.request();
    return new URL(response.url()).pathname.endsWith('/rest/v1/combat_states')
      && request.method() === 'POST'
      && response.ok();
  });
}

async function waitForSaveConfirmation(page) {
  await expect(page.getByRole('button', { name: 'Все изменения сохранены' })).toBeVisible();
}

async function removeOnlyThisParticipant(page, name) {
  const row = page.getByRole('article').filter({ has: page.getByText(name, { exact: true }) });
  if (await row.count() === 0) return;

  const saveResponse = waitForSavedResponse(page);
  await row.getByRole('button', { name: `Удалить ${name}` }).click();
  await page.getByRole('button', { name: 'Подтвердить' }).click();
  await saveResponse;
  await expect(row).toHaveCount(0);
  await waitForSaveConfirmation(page);
}

test('public deployment supports authenticated combat state round-trip', async ({ page }) => {
  const browserErrors = [];
  const participantName = `Smoke ${new Date().toISOString().replace(/[-:.TZ]/g, '')}-${randomUUID().slice(0, 8)}`;
  let participantMayExist = false;
  let authenticated = false;
  let primaryFailure;
  watchBrowserErrors(page, browserErrors);

  try {
    const response = await page.goto('./');
    expect(response?.ok(), 'Публичный сайт должен открыться с успешным HTTP-статусом').toBeTruthy();

    await expect(page.getByRole('heading', { name: 'Dragon’s Turn' })).toBeVisible();
    const logo = page.locator('img.brand-icon');
    await expect(logo).toBeVisible();
    await expect.poll(() => logo.evaluate(image => image.complete && image.naturalWidth > 0), {
      message: 'Логотип должен полностью загрузиться и иметь ненулевую ширину',
    }).toBe(true);
    await expect(page.getByRole('textbox', { name: 'Электронная почта' })).toBeVisible();
    await expect(page.locator('#auth-password')).toBeVisible();
    await expect(page.getByRole('alert').filter({ hasText: /сервису входа|Supabase|супабейз/i })).toHaveCount(0);

    await page.getByRole('textbox', { name: 'Электронная почта' }).fill(email);
    await page.locator('#auth-password').fill(password);
    await page.getByRole('button', { name: 'Войти' }).click();
    await expect(page.getByRole('heading', { name: 'Порядок боя' })).toBeVisible();
    authenticated = true;
    await expect(page.getByRole('button', { name: /Бой загружен|Все изменения сохранены/ })).toBeVisible();

    await page.getByRole('region', { name: 'Действия боя' })
      .getByRole('button', { name: 'Добавить участника' }).click();
    const addDialog = page.getByRole('dialog');
    await addDialog.getByRole('textbox', { name: 'Имя' }).fill(participantName);
    await addDialog.getByRole('spinbutton', { name: 'Инициатива' }).fill('17');
    participantMayExist = true;
    const addSave = waitForSavedResponse(page);
    await addDialog.getByRole('button', { name: 'Сохранить' }).click();
    await addSave;
    let row = page.getByRole('article').filter({ has: page.getByText(participantName, { exact: true }) });
    await expect(row).toBeVisible();
    await expect(row.getByLabel('Инициатива 17')).toBeVisible();
    await waitForSaveConfirmation(page);

    await row.getByRole('button', { name: `Редактировать ${participantName}` }).click();
    const editDialog = page.getByRole('dialog');
    await editDialog.getByRole('spinbutton', { name: 'Класс защиты (AC)' }).fill('15');
    await editDialog.getByRole('spinbutton', { name: 'Максимум HP' }).fill('23');
    await editDialog.getByRole('spinbutton', { name: 'Текущие HP' }).fill('23');
    const characteristicsSave = waitForSavedResponse(page);
    await editDialog.getByRole('button', { name: 'Сохранить' }).click();
    await characteristicsSave;
    await expect(row.getByLabel('Класс защиты 15')).toBeVisible();
    await expect(row.getByLabel('Здоровье ' + participantName + ': 23 из 23 HP')).toBeVisible();
    await waitForSaveConfirmation(page);

    const hpInput = row.getByRole('spinbutton', { name: `Текущие HP: ${participantName}` });
    const editSave = waitForSavedResponse(page);
    await hpInput.fill('18');
    await hpInput.press('Tab');
    await editSave;
    await expect(hpInput).toHaveValue('18');
    await expect(row.getByLabel(`Здоровье ${participantName}: 18 из 23 HP`)).toBeVisible();
    await waitForSaveConfirmation(page);

    await page.reload();
    row = page.getByRole('article').filter({ has: page.getByText(participantName, { exact: true }) });
    await expect(page.getByRole('heading', { name: 'Порядок боя' })).toBeVisible();
    await expect(row).toBeVisible();
    await expect(row.getByLabel('Инициатива 17')).toBeVisible();
    await expect(row.getByLabel('Класс защиты 15')).toBeVisible();
    await expect(row.getByRole('spinbutton', { name: `Текущие HP: ${participantName}` })).toHaveValue('18');
    await expect(row.getByLabel(`Здоровье ${participantName}: 18 из 23 HP`)).toBeVisible();
    await waitForSaveConfirmation(page);

    await removeOnlyThisParticipant(page, participantName);
    participantMayExist = false;

    await page.getByRole('button', { name: 'Меню аккаунта' }).click();
    await page.getByRole('menuitem', { name: 'Выйти' }).click();
    await expect(page.getByRole('textbox', { name: 'Электронная почта' })).toBeVisible();
    authenticated = false;

    expect(browserErrors, 'Критические ошибки браузера и ошибки инициализации Supabase').toEqual([]);
  } catch (error) {
    primaryFailure = error;
    throw error;
  } finally {
    let cleanupFailed = false;
    if (participantMayExist && authenticated) {
      try {
        await removeOnlyThisParticipant(page, participantName);
      } catch {
        cleanupFailed = true;
      }
    }

    if (authenticated) {
      try {
        const accountMenu = page.getByRole('button', { name: 'Меню аккаунта' });
        if (await accountMenu.isVisible()) {
          await accountMenu.click();
          await page.getByRole('menuitem', { name: 'Выйти' }).click();
          await expect(page.getByRole('textbox', { name: 'Электронная почта' })).toBeVisible();
        }
      } catch {
        cleanupFailed = true;
      }
    }

    if (cleanupFailed && primaryFailure) {
      test.info().annotations.push({
        type: 'cleanup-failure',
        description: 'Test cleanup also failed; the original smoke-test failure is preserved.',
      });
    } else if (cleanupFailed) {
      throw new Error('Очистка созданного smoke-тестом участника или выход из аккаунта не завершились успешно.');
    }
  }
});
