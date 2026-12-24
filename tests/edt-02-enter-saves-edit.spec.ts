// spec: specs/todo-test-plan.md
import { test, expect } from '@playwright/test';

test.describe('Editing', () => {
  test('[Positive] Pressing Enter saves an edit', async ({ page }) => {
    // Precondition: fresh state; add First Task and Second Task; double-click First Task.
    await page.goto('https://demo.playwright.dev/todomvc/');
    const newTodo = page.locator('input.new-todo');
    for (const title of ['First Task', 'Second Task']) {
      await newTodo.fill(title);
      await newTodo.press('Enter');
    }
    const rows = page.locator('li[data-testid="todo-item"]');
    const firstRow = rows.nth(0);
    const secondRow = rows.nth(1);
    await firstRow.locator('[data-testid="todo-title"]').dblclick();
    const edit = firstRow.locator('input.edit');
    await expect(firstRow).toHaveClass('editing');

    // 1. Replace the edit field value with First Task Edited.
    await edit.fill('First Task Edited');
    await expect(edit).toHaveValue('First Task Edited');

    // 2. Press Enter.
    await edit.press('Enter');

    // 3. Inspect rows, focus, counter, and storage.
    // 1. Row title updates to First Task Edited.
    await expect(firstRow.locator('[data-testid="todo-title"]')).toHaveText('First Task Edited');

    // 2. Row loses class editing, view is visible, edit input is hidden.
    await expect(firstRow).not.toHaveClass(/editing/);
    await expect(firstRow).toHaveClass('');
    await expect(firstRow.locator('.view')).toBeVisible();
    await expect(edit).toBeHidden();
    await expect(rows).toHaveCount(2);

    // 3. Counter stays 2 items left; second row is unchanged.
    await expect(page.locator('[data-testid="todo-count"]')).toHaveText('2 items left');
    await expect(secondRow.locator('[data-testid="todo-title"]')).toHaveText('Second Task');
    await expect(secondRow).toHaveClass('');
    await expect(secondRow.locator('input.toggle')).not.toBeChecked();

    // 4. Storage first title is First Task Edited; focus is on BODY.
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('react-todos') ?? 'null'));
    expect(stored).toHaveLength(2);
    expect(stored.map((t: { title: string }) => t.title)).toEqual(['First Task Edited', 'Second Task']);
    expect(stored[0].completed).toBe(false);
    await expect(page.locator('body')).toBeFocused();
    expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true);
  });
});
