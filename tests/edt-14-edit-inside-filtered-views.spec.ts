// spec: specs/todo-test-plan.md
import { test, expect } from '@playwright/test';

test.describe('Editing', () => {
  test('[Edge] Editing works inside Active and Completed filtered views', async ({ page }) => {
    // Fresh state: clear storage and reload.
    // Precondition: add Filter One, Filter Two; complete Filter Two.
    await page.goto('https://demo.playwright.dev/todomvc/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    const newTodo = page.locator('input.new-todo');
    for (const title of ['Filter One', 'Filter Two']) {
      await newTodo.fill(title);
      await newTodo.press('Enter');
    }
    const rows = page.locator('li[data-testid="todo-item"]');
    await expect(rows).toHaveCount(2);
    await rows.nth(1).locator('input.toggle').click();
    await expect(rows.nth(1)).toHaveClass('completed');
    await expect(rows.nth(1).locator('input.toggle')).toBeChecked();
    await expect(page.locator('[data-testid="todo-count"]')).toHaveText('1 item left');

    // 1. Click Active; double-click Filter One; replace with Filter One Edited; press Enter.
    await page.locator('ul.filters a[href="#/active"]').click();
    await expect(page.locator('ul.filters a.selected')).toHaveText('Active');
    await expect(rows).toHaveCount(1);
    await expect(rows.locator('[data-testid="todo-title"]')).toHaveText(['Filter One']);
    await rows.first().locator('[data-testid="todo-title"]').dblclick();
    const activeEdit = rows.first().locator('input.edit');
    await expect(rows.first()).toHaveClass('editing');
    await expect(activeEdit).toBeFocused();
    await expect(activeEdit).toHaveValue('Filter One');
    await activeEdit.fill('Filter One Edited');
    await activeEdit.press('Enter');

    // 2. Inspect URL, visible titles, selected filter, and storage.
    // 1. URL stays #/active; Active selected; only Filter One Edited is visible,
    //    with empty class; counter 1 item left; storage updated.
    await expect(page).toHaveURL('https://demo.playwright.dev/todomvc/#/active');
    expect(new URL(page.url()).hash).toBe('#/active');
    await expect(page.locator('ul.filters a.selected')).toHaveText('Active');
    await expect(rows).toHaveCount(1);
    await expect(rows.locator('[data-testid="todo-title"]')).toHaveText(['Filter One Edited']);
    await expect(rows.first()).toHaveClass('');
    await expect(rows.first()).not.toHaveClass(/editing/);
    await expect(rows.first()).not.toHaveClass(/completed/);
    await expect(rows.first().locator('input.toggle')).not.toBeChecked();
    await expect(page.locator('li[data-testid="todo-item"].editing')).toHaveCount(0);
    await expect(page.locator('[data-testid="todo-count"]')).toHaveText('1 item left');
    let stored = await page.evaluate(() =>
      JSON.parse(localStorage.getItem('react-todos') ?? 'null')
    );
    expect(stored.map((t: { title: string }) => t.title)).toEqual([
      'Filter One Edited',
      'Filter Two',
    ]);
    expect(stored.map((t: { completed: boolean }) => t.completed)).toEqual([false, true]);

    // 3. Click Completed; double-click Filter Two; replace with Filter Two Edited; press Enter.
    await page.locator('ul.filters a[href="#/completed"]').click();
    await expect(page.locator('ul.filters a.selected')).toHaveText('Completed');
    await expect(rows).toHaveCount(1);
    await expect(rows.locator('[data-testid="todo-title"]')).toHaveText(['Filter Two']);
    await rows.first().locator('[data-testid="todo-title"]').dblclick();
    const completedEdit = rows.first().locator('input.edit');
    await expect(rows.first()).toHaveClass(/editing/);
    await expect(completedEdit).toBeFocused();
    await expect(completedEdit).toHaveValue('Filter Two');
    await expect(rows.first()).toHaveClass('completed editing');
    await completedEdit.fill('Filter Two Edited');
    await completedEdit.press('Enter');

    // 4. Inspect URL, visible title, row class, checkbox, counter, and storage.
    // 2. URL stays #/completed; Completed selected; only Filter Two Edited is visible,
    //    with class completed and checked checkbox; counter remains 1 item left; storage updated.
    await expect(page).toHaveURL('https://demo.playwright.dev/todomvc/#/completed');
    expect(new URL(page.url()).hash).toBe('#/completed');
    await expect(page.locator('ul.filters a.selected')).toHaveText('Completed');
    await expect(rows).toHaveCount(1);
    await expect(rows.locator('[data-testid="todo-title"]')).toHaveText(['Filter Two Edited']);
    await expect(rows.first()).toHaveClass('completed');
    await expect(rows.first()).not.toHaveClass(/editing/);
    await expect(rows.first().locator('input.toggle')).toBeChecked();
    await expect(page.locator('li[data-testid="todo-item"].editing')).toHaveCount(0);
    await expect(page.locator('[data-testid="todo-count"]')).toHaveText('1 item left');
    stored = await page.evaluate(() => JSON.parse(localStorage.getItem('react-todos') ?? 'null'));
    expect(stored.map((t: { title: string }) => t.title)).toEqual([
      'Filter One Edited',
      'Filter Two Edited',
    ]);
    expect(stored.map((t: { completed: boolean }) => t.completed)).toEqual([false, true]);
  });
});
