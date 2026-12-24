// spec: specs/todo-test-plan.md
import { test, expect } from '@playwright/test';

test.describe('Editing', () => {
  test('[Positive] Escape cancels an edit and restores the original title', async ({ page }) => {
    // Precondition: fresh state; add First Task and Second Task; double-click First Task.
    await page.goto('https://demo.playwright.dev/todomvc/');
    const newTodo = page.locator('input.new-todo');
    for (const title of ['First Task', 'Second Task']) {
      await newTodo.fill(title);
      await newTodo.press('Enter');
    }
    const rows = page.locator('li[data-testid="todo-item"]');
    const firstRow = rows.nth(0);
    const edit = firstRow.locator('input.edit');
    await firstRow.locator('[data-testid="todo-title"]').dblclick();
    await expect(firstRow).toHaveClass('editing');

    // 1. Replace the value with CANCEL THIS.
    await edit.fill('CANCEL THIS');
    await expect(edit).toHaveValue('CANCEL THIS');

    // 2. Press Escape.
    await edit.press('Escape');

    // 3. Inspect title, row class, focus, and storage.
    // 1. Title remains First Task; row exits editing; edit input hidden; counter unaffected.
    await expect(firstRow.locator('[data-testid="todo-title"]')).toHaveText('First Task');
    await expect(firstRow).not.toHaveClass(/editing/);
    await expect(firstRow).toHaveClass('');
    await expect(firstRow.locator('.view')).toBeVisible();
    await expect(edit).toBeHidden();
    await expect(page.locator('[data-testid="todo-count"]')).toHaveText('2 items left');
    await expect(rows.nth(1).locator('[data-testid="todo-title"]')).toHaveText('Second Task');

    // 2. Storage still has title First Task; focus leaves the edit field and settles on BODY
    //    (the hidden edit input may still report as activeElement for a tick; auto-retry until settled).
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('react-todos') ?? 'null'));
    expect(stored.map((t: { title: string }) => t.title)).toEqual(['First Task', 'Second Task']);
    await expect
      .poll(() => page.evaluate(() => document.activeElement === document.body))
      .toBe(true);

    // 4. Double-click First Task again and inspect the edit field value and caret.
    // 3. On reopening, edit input value is First Task and caret is at the end (position 10).
    await firstRow.locator('[data-testid="todo-title"]').dblclick();
    await expect(firstRow).toHaveClass('editing');
    await expect(edit).toHaveValue('First Task');
    await expect(edit).toBeFocused();
    expect(
      await edit.evaluate((el: HTMLInputElement) => ({ start: el.selectionStart, end: el.selectionEnd }))
    ).toEqual({ start: 10, end: 10 });
  });
});
