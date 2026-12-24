// spec: specs/todo-test-plan.md
import { test, expect } from '@playwright/test';

test.describe('Editing', () => {
  test('[Negative] Pressing Enter without changing an edit exits cleanly with no data change', async ({ page }) => {
    // Fresh state: clear storage and reload. Precondition: add Task A.
    await page.goto('https://demo.playwright.dev/todomvc/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    const newTodo = page.locator('input.new-todo');
    await newTodo.fill('Task A');
    await newTodo.press('Enter');
    const rows = page.locator('li[data-testid="todo-item"]');
    await expect(rows).toHaveCount(1);
    const row = rows.first();
    const edit = row.locator('input.edit');
    const storedBefore = await page.evaluate(() => localStorage.getItem('react-todos'));

    // 1. Double-click Task A and immediately press Enter without modifying the value.
    await row.locator('[data-testid="todo-title"]').dblclick();
    await expect(row).toHaveClass('editing');
    await expect(edit).toHaveValue('Task A');
    await expect(edit).toBeFocused();
    await edit.press('Enter');

    // 2. Inspect row, title, focus, and storage.
    // 1. Title stays Task A; row loses class editing; view visible; edit hidden.
    await expect(rows).toHaveCount(1);
    await expect(row).not.toHaveClass(/editing/);
    await expect(row).toHaveClass('');
    await expect(row.locator('[data-testid="todo-title"]')).toHaveText('Task A');
    await expect(row.locator('.view')).toBeVisible();
    await expect(edit).toBeHidden();

    // 2. Counter stays 1 item left; focus is on BODY; storage is unchanged.
    await expect(page.locator('[data-testid="todo-count"]')).toHaveText('1 item left');
    await expect
      .poll(() => page.evaluate(() => document.activeElement === document.body))
      .toBe(true);
    expect(await page.evaluate(() => localStorage.getItem('react-todos'))).toBe(storedBefore);
  });
});
