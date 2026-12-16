import { expect, test } from '@playwright/test';
import { fileURLToPath } from 'node:url';

// A synthetic A string at 108 Hz, 36 cents low, played as the microphone (US-405).
const sound = fileURLToPath(new URL('./fixtures/corda-la-baixa.wav', import.meta.url));

test.use({
  launchOptions: {
    args: [
      '--use-fake-ui-for-media-stream',
      '--use-fake-device-for-media-stream',
      `--use-file-for-fake-audio-capture=${sound}`,
    ],
  },
  permissions: ['microphone'],
});

test('the tuner hears a low A string and turns the microphone off', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('tab', { name: 'Afinador' }).click();
  const tuner = page.getByRole('region', { name: 'Afinador' });
  await tuner.getByRole('button', { name: 'Ligar' }).click();
  await expect(tuner.getByText('Corda 5 (A)')).toBeVisible();
  await expect(tuner.getByText('Baixa: aperte a corda')).toBeVisible();
  await expect(tuner.getByRole('img', { name: /^-3\d cents$/ })).toBeVisible();
  await tuner.getByRole('button', { name: 'Desligar' }).click();
  await expect(tuner.getByText('Corda 5 (A)')).toBeHidden();
  await tuner.getByRole('button', { name: 'Ligar' }).click();
  await expect(tuner.getByText('Corda 5 (A)')).toBeVisible();
  // Leaving the tab turns the microphone off (US-407).
  await page.getByRole('tab', { name: 'Explorar' }).click();
  await page.getByRole('tab', { name: 'Afinador' }).click();
  await expect(page.getByRole('button', { name: 'Ligar' })).toHaveAttribute(
    'aria-pressed',
    'false',
  );
});
