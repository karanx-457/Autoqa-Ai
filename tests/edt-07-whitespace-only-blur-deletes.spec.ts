// spec: specs/todo-test-plan.md
import { test, expect } from '@playwright/test';

test.describe('Editing', () => {
  test('[Negative] Saving a whitespace-only title by blur deletes the todo', async ({ page }) => {
    // Fresh state: clear storage and reload. Precondition: add Only Task.
    await page.goto('https://demo.playwright.dev/todomvc/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    const newTodo = page.locator('input.new-todo');
    await newTodo.fill('Only Task');
    await newTodo.press('Enter');
    const rows = page.locator('li[data-testid="todo-item"]');
    await expect(rows).toHaveCount(1);
    const row = rows.first();
    const edit = row.locator('input.edit');

    // 1. Double-click Only Task.
    await row.locator('[data-testid="todo-title"]').dblclick();
    await expect(row).toHaveClass('editing');
    await expect(edit).toHaveValue('Only Task');
    await expect(edit).toBeFocused();

    // 2. Replace the value with exactly four spaces.
    await edit.fill('    ');
    await expect(edit).toHaveValue('    ');

    // 3. Click the todos heading to blur the edit field.
    await page.locator('.todoapp header h1').click();

    // 4. Inspect list, main/footer, focus, and storage.
    // 1. Todo is deleted: zero rows, no .main, no .footer.
    await expect(rows).toHaveCount(0);
    await expect(page.locator('.main')).toHaveCount(0);
    await expect(page.locator('.footer')).toHaveCount(0);
    expect(await page.locator('.todoapp').innerText()).toBe('todos');

    // 2. Storage is []; focus is on BODY.
    expect(await page.evaluate(() => localStorage.getItem('react-todos'))).toBe('[]');
    await expect
      .poll(() => page.evaluate(() => document.activeElement === document.body))
      .toBe(true);
    await expect(page).toHaveURL('https://demo.playwright.dev/todomvc/#/');
  });
});
