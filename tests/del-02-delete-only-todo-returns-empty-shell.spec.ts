// spec: specs/todo-test-plan.md
import { test, expect } from '@playwright/test';

test.describe('Deletion', () => {
  test('[Positive] Deleting the only todo returns to the bare initial shell', async ({ page }) => {
    // Precondition: fresh state; add Only Task.
    await page.goto('https://demo.playwright.dev/todomvc/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    const newTodo = page.locator('input.new-todo');
    const rows = page.locator('li[data-testid="todo-item"]');
    await newTodo.fill('Only Task');
    await newTodo.press('Enter');
    await expect(rows).toHaveCount(1);

    let dialogSeen = false;
    page.on('dialog', async (dialog) => {
      dialogSeen = true;
      await dialog.dismiss();
    });

    // 1. Hover the Only Task row.
    const row = rows.first();
    await row.hover();
    const destroy = row.locator('button.destroy');
    await expect(destroy).toBeVisible();
    await expect(destroy).toHaveAccessibleName('Delete');

    // 2. Click its Delete button.
    await destroy.click();

    // 3. Inspect list, main, footer, hash, focus, and storage.
    // 1. Zero rows remain; .main and .footer are absent; no empty-state text.
    await expect(rows).toHaveCount(0);
    await expect(page.locator('.main')).toHaveCount(0);
    await expect(page.locator('.footer')).toHaveCount(0);
    const appText = await page.locator('.todoapp').innerText();
    expect(appText).toBe('todos');
    expect(appText).not.toMatch(/no todos|nothing to do|no completed|empty/i);

    // 2. URL hash remains #/; focus is on BODY.
    await expect(page).toHaveURL('https://demo.playwright.dev/todomvc/#/');
    expect(new URL(page.url()).hash).toBe('#/');
    await expect.poll(() => page.evaluate(() => document.activeElement === document.body)).toBe(true);

    // 3. Storage is []; no dialog appears.
    const storedRaw = await page.evaluate(() => localStorage.getItem('react-todos'));
    expect(storedRaw).toBe('[]');
    expect(dialogSeen).toBe(false);
  });
});
