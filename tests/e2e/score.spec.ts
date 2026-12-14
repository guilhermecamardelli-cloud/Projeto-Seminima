import { expect, test, type Page } from '@playwright/test';

/** Marks the places, picks the figure and adds the step, as the user does. */
async function addStep(page: Page, places: [string: number, fret: number][], figure: string) {
  for (const [string, fret] of places) {
    await page.locator(`button[data-string="${string}"][data-fret="${fret}"]`).click();
  }
  await page.getByLabel('Figura do passo').selectOption({ label: figure });
  await page.getByRole('button', { name: 'Acrescentar passo' }).click();
}

test('draws the sequence as staff and tablature, and marks the step that sounds (US-701, US-702)', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('radio', { name: 'Livre' }).check();
  await addStep(page, [[1, 2]], 'mínima');
  await addStep(
    page,
    [
      [6, 0],
      [3, 0],
    ],
    'semínima',
  );

  const score = page.getByRole('img', { name: 'Pauta e tablatura da sequência' });
  await score.scrollIntoViewIfNeeded();
  await expect(page.getByText('Preparando a pauta e a tablatura…')).toBeHidden();
  const drawing = score.locator('svg');
  await expect(drawing).toHaveCount(1);
  // The staff over the tablature makes the drawing much taller than the tablature alone.
  expect((await drawing.boundingBox())!.height).toBeGreaterThan(200);

  await page.getByRole('button', { name: 'Tocar a sequência' }).click();
  const mark = score.getByTestId('tablature-mark');
  await expect(mark).toHaveCount(1);
  // The mark covers the staff and the tablature together.
  expect((await mark.boundingBox())!.height).toBeGreaterThan(150);
});
