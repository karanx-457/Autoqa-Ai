// spec: specs/todo-test-plan.md
import { test, expect } from '@playwright/test';

test.describe('Editing', () => {
  test('[Positive] Double-clicking a title enters edit mode with focus at the end', async ({ page }) => {
    // Precondition: fresh state at Base URL; add First Task and Second Task.
    await page.goto('https://demo.playwright.dev/todomvc/');
    const newTodo = page.locator('input.new-todo');
    for (const title of ['First Task', 'Second Task']) {
      await newTodo.fill(title);
      await newTodo.press('Enter');
    }
    const rows = page.locator('li[data-testid="todo-item"]');
    const firstRow = rows.nth(0);
    const edit = firstRow.locator('input.edit');

    // 1. Double-click the title label First Task.
    await firstRow.locator('[data-testid="todo-title"]').dblclick();

    // 2. Inspect row class, view/edit display, edit value, active element, selection, and storage.
    // 1. First row has class editing; its .view has display: none; its input.edit is displayed (display: block).
    await expect(rows).toHaveCount(2);
    await expect(firstRow).toHaveClass('editing');
    await expect(firstRow.locator('.view')).toBeHidden();
    await expect(edit).toBeVisible();
    expect(await firstRow.locator('.view').evaluate((el) => getComputedStyle(el).display)).toBe('none');
    expect(await edit.evaluate((el) => getComputedStyle(el).display)).toBe('block');

    // 2. Edit input value is First Task; its accessible label is Edit.
    await expect(edit).toHaveValue('First Task');
    await expect(firstRow.getByRole('textbox', { name: 'Edit' })).toHaveValue('First Task');
    await expect(edit).toHaveAttribute('aria-label', 'Edit');

    // 3. The edit input is the active element and caret is at the end: selectionStart = selectionEnd = 10.
    await expect(edit).toBeFocused();
    expect(
      await edit.evaluate((el: HTMLInputElement) => ({ start: el.selectionStart, end: el.selectionEnd }))
    ).toEqual({ start: 10, end: 10 });

    // 4. Second row is unchanged; counter still 2 items left; storage still has original title First Task.
    const secondRow = rows.nth(1);
    await expect(secondRow).toHaveClass('');
    await expect(secondRow.locator('[data-testid="todo-title"]')).toHaveText('Second Task');
    await expect(secondRow.locator('.view')).toBeVisible();
    await expect(secondRow.locator('input.edit')).toBeHidden();
    await expect(page.locator('[data-testid="todo-count"]')).toHaveText('2 items left');
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('react-todos') ?? 'null'));
    expect(stored).toHaveLength(2);
    expect(stored.map((t: { title: string }) => t.title)).toEqual(['First Task', 'Second Task']);
    expect(stored.map((t: { completed: boolean }) => t.completed)).toEqual([false, false]);
  });
});
