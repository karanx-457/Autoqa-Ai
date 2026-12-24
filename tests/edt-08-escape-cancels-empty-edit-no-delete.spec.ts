// spec: specs/todo-test-plan.md
import { test, expect } from '@playwright/test';

test.describe('Editing', () => {
  test('[Positive] Escape cancels an empty or whitespace-only edit without deleting', async ({ page }) => {
    // Fresh state: clear storage and reload. Precondition: add Task A and Task B.
    await page.goto('https://demo.playwright.dev/todomvc/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    const newTodo = page.locator('input.new-todo');
    for (const title of ['Task A', 'Task B']) {
      await newTodo.fill(title);
      await newTodo.press('Enter');
    }
    const rows = page.locator('li[data-testid="todo-item"]');
    await expect(rows).toHaveCount(2);
    const firstRow = rows.nth(0);
    const secondRow = rows.nth(1);
    const edit = firstRow.locator('input.edit');
    const storedBefore = await page.evaluate(() => localStorage.getItem('react-todos'));

    // 1. Double-click Task A, clear the edit field to empty, and press Escape.
    await firstRow.locator('[data-testid="todo-title"]').dblclick();
    await expect(firstRow).toHaveClass('editing');
    await expect(edit).toHaveValue('Task A');
    await edit.fill('');
    await expect(edit).toHaveValue('');
    await edit.press('Escape');

    // 2. Inspect titles, editing count, storage, and focus.
    // 1. Both rows remain titled Task A and Task B; zero rows have class editing;
    //    storage is unchanged; focus is on BODY.
    await expect(rows).toHaveCount(2);
    await expect(firstRow.locator('[data-testid="todo-title"]')).toHaveText('Task A');
    await expect(secondRow.locator('[data-testid="todo-title"]')).toHaveText('Task B');
    await expect(firstRow).not.toHaveClass(/editing/);
    await expect(firstRow).toHaveClass('');
    await expect(secondRow).toHaveClass('');
    await expect(page.locator('li.editing')).toHaveCount(0);
    expect(await page.evaluate(() => localStorage.getItem('react-todos'))).toBe(storedBefore);
    await expect
      .poll(() => page.evaluate(() => document.activeElement === document.body))
      .toBe(true);

    // 3. Double-click Task A again, fill it with three spaces, and press Escape.
    await firstRow.locator('[data-testid="todo-title"]').dblclick();
    await expect(firstRow).toHaveClass('editing');
    await expect(edit).toHaveValue('Task A');
    await edit.fill('   ');
    await expect(edit).toHaveValue('   ');
    await edit.press('Escape');

    // 4. Inspect titles, editing count, and storage.
    // 2. Both titles and counter (2 items left) are unchanged and no row is editing.
    await expect(rows).toHaveCount(2);
    await expect(firstRow.locator('[data-testid="todo-title"]')).toHaveText('Task A');
    await expect(secondRow.locator('[data-testid="todo-title"]')).toHaveText('Task B');
    await expect(firstRow).not.toHaveClass(/editing/);
    await expect(firstRow).toHaveClass('');
    await expect(secondRow).toHaveClass('');
    await expect(page.locator('li.editing')).toHaveCount(0);
    await expect(page.locator('[data-testid="todo-count"]')).toHaveText('2 items left');
    expect(await page.evaluate(() => localStorage.getItem('react-todos'))).toBe(storedBefore);
    await expect
      .poll(() => page.evaluate(() => document.activeElement === document.body))
      .toBe(true);
  });
});
