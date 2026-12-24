// spec: specs/todo-test-plan.md
import { test, expect } from '@playwright/test';

test.describe('Editing', () => {
  test('[Negative] Clearing the title and pressing Enter deletes the todo', async ({ page }) => {
    // Precondition: fresh state; add Only Task.
    await page.goto('https://demo.playwright.dev/todomvc/');
    const newTodo = page.locator('input.new-todo');
    await newTodo.fill('Only Task');
    await newTodo.press('Enter');
    const rows = page.locator('li[data-testid="todo-item"]');
    await expect(rows).toHaveCount(1);

    // 1. Double-click Only Task.
    await rows.first().locator('[data-testid="todo-title"]').dblclick();
    const edit = rows.first().locator('input.edit');
    await expect(rows.first()).toHaveClass('editing');

    // 2. Clear the edit input to an empty string.
    await edit.fill('');
    await expect(edit).toHaveValue('');

    // 3. Press Enter.
    await edit.press('Enter');

    // 4. Inspect list, main/footer, hash, focus, and storage.
    // 1. Zero todo rows remain; .main and .footer are removed; no empty-state message appears.
    await expect(rows).toHaveCount(0);
    await expect(page.locator('.main')).toHaveCount(0);
    await expect(page.locator('.footer')).toHaveCount(0);
    const appText = await page.locator('.todoapp').innerText();
    expect(appText).toBe('todos');

    // 2. URL remains #/; focus is on BODY.
    await expect(page).toHaveURL('https://demo.playwright.dev/todomvc/#/');
    expect(new URL(page.url()).hash).toBe('#/');
    await expect
      .poll(() => page.evaluate(() => document.activeElement === document.body))
      .toBe(true);

    // 3. localStorage.getItem('react-todos') is [].
    const storedRaw = await page.evaluate(() => localStorage.getItem('react-todos'));
    expect(storedRaw).toBe('[]');
  });
});
