import { expect, test } from '@playwright/test';
import { fileURLToPath } from 'node:url';

const fixture = (name: string) => fileURLToPath(new URL(`fixtures/${name}`, import.meta.url));

test('opens a MusicXML file from the device as staff and tablature (US-703)', async ({ page }) => {
  // Nothing about the file may leave the device.
  const sent: string[] = [];
  page.on('request', (request) => {
    if (request.method() !== 'GET') sent.push(request.url());
  });
  await page.goto('/');
  await page.getByRole('tab', { name: 'Ler' }).click();

  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Abrir arquivo' }).click();
  await (await chooser).setFiles(fixture('escala-de-do.musicxml'));

  await expect(page.getByText('Aberto: escala-de-do.musicxml (Escala de Dó).')).toBeVisible();
  await expect(page.getByText('Preparando a partitura…')).toBeHidden();
  const score = page.getByRole('img', { name: 'Partitura do arquivo aberto' });
  await expect(score.locator('svg').first()).toBeVisible();
  // The bars wrap to the width of the screen: nothing scrolls sideways.
  const box = (await score.boundingBox())!;
  expect(await score.evaluate((element) => element.scrollWidth)).toBeLessThanOrEqual(
    Math.ceil(box.width),
  );
  expect(sent).toEqual([]);
});

test('says clearly when the file is not a score (US-703)', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('tab', { name: 'Ler' }).click();
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Abrir arquivo' }).click();
  await (await chooser).setFiles(fixture('nao-e-partitura.txt'));
  await expect(page.getByRole('alert')).toHaveText(
    'Não deu para ler nao-e-partitura.txt. Escolha um arquivo Guitar Pro ou MusicXML.',
  );
});
