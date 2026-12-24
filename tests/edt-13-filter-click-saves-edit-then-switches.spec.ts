// spec: specs/todo-test-plan.md
import { test, expect } from '@playwright/test';

test.describe('Editing', () => {
  test('[Edge] Clicking a filter link while editing saves the edit, then switches filters', async ({ page }) => {
    // Fresh state: clear storage and reload.
    // Precondition: add Task A, Task B, Task C; complete Task B.
    await page.goto('https://demo.playwright.dev/todomvc/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    const newTodo = page.locator('input.new-todo');
    for (const title of ['Task A', 'Task B', 'Task C']) {
      await newTodo.fill(title);
      await newTodo.press('Enter');
    }
    const rows = page.locator('li[data-testid="todo-item"]');
    await expect(rows).toHaveCount(3);
    await rows.nth(1).locator('input.toggle').click();
    await expect(rows.nth(1)).toHaveClass('completed');
    await expect(rows.nth(1).locator('input.toggle')).toBeChecked();

    // 1. Double-click Task A, replace value with Saved By Filter Click (do not press Enter).
    const taskARow = rows.nth(0);
    await taskARow.locator('[data-testid="todo-title"]').dblclick();
    const edit = taskARow.locator('input.edit');
    await expect(taskARow).toHaveClass('editing');
    await expect(edit).toBeFocused();
    await edit.fill('Saved By Filter Click');
    await expect(edit).toHaveValue('Saved By Filter Click');
    await expect(taskARow.locator('[data-testid="todo-title"]')).toHaveText('Task A');

    // 2. Click the Active filter link.
    await page.locator('ul.filters a[href="#/active"]').click();

    // 3. Inspect URL, visible titles, selected filter, editing state, and storage.
    // 1. URL becomes #/active; Active is selected.
    await expect(page).toHaveURL('https://demo.playwright.dev/todomvc/#/active');
    expect(new URL(page.url()).hash).toBe('#/active');
    const activeLink = page.locator('ul.filters a', { hasText: 'Active' });
    await expect(activeLink).toHaveClass(/selected/);
    await expect(page.locator('ul.filters a.selected')).toHaveText('Active');
    await expect(page.locator('ul.filters a.selected')).toHaveCount(1);

    // 2. Visible rows are Saved By Filter Click and Task C; Task B is hidden by the filter.
    await expect(rows).toHaveCount(2);
    await expect(rows.locator('[data-testid="todo-title"]')).toHaveText([
      'Saved By Filter Click',
      'Task C',
    ]);
    await expect(page.locator('[data-testid="todo-title"]', { hasText: 'Task B' })).toHaveCount(0);
    await expect(rows.nth(0)).toHaveClass('');
    await expect(rows.nth(1)).toHaveClass('');
    await expect(page.locator('[data-testid="todo-count"]')).toHaveText('2 items left');

    // 3. No row is editing; stored title for the first todo is Saved By Filter Click.
    await expect(page.locator('li[data-testid="todo-item"].editing')).toHaveCount(0);
    await expect(page.locator('.editing')).toHaveCount(0);
    const stored = await page.evaluate(() =>
      JSON.parse(localStorage.getItem('react-todos') ?? 'null')
    );
    expect(stored).toHaveLength(3);
    expect(stored[0].title).toBe('Saved By Filter Click');
    expect(stored.map((t: { title: string }) => t.title)).toEqual([
      'Saved By Filter Click',
      'Task B',
      'Task C',
    ]);
    expect(stored.map((t: { completed: boolean }) => t.completed)).toEqual([false, true, false]);
  });
});
