const missing = [
  !process.env.SMOKE_TEST_EMAIL?.trim() && 'SMOKE_TEST_EMAIL',
  !process.env.SMOKE_TEST_PASSWORD && 'SMOKE_TEST_PASSWORD',
].filter(Boolean);

if (missing.length) {
  console.error(`Для smoke-теста задайте обязательные переменные окружения: ${missing.join(', ')}.`);
  process.exitCode = 1;
}
