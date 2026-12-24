// spec: specs/todo-test-plan.md
import { test, expect } from '@playwright/test';

test.describe('Deletion', () => {
  test('[Edge] Deleting the last completed todo hides Clear completed without changing the active count', async ({ page }) => {
    // Precondition: fresh state; add Active One, Completed Two; complete Completed Two.
    await page.goto('https://demo.playwright.dev/todomvc/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    const newTodo = page.locator('input.new-todo');
    const rows = page.locator('li[data-testid="todo-item"]');
    const counter = page.locator('[data-testid="todo-count"]');
    const rowByTitle = (title: string) =>
      rows.filter({ has: page.locator('[data-testid="todo-title"]', { hasText: new RegExp('^' + title + '$') }) });
    for (const title of ['Active One', 'Completed Two']) {
      await newTodo.fill(title);
      await newTodo.press('Enter');
    }
    const completedRow = rowByTitle('Completed Two');
    await completedRow.locator('input.toggle').click();
    await expect(completedRow).toHaveClass('completed');
    await expect(page.locator('button.clear-completed')).toHaveCount(1);
    await expect(counter).toHaveText('1 item left');

    // 1. Hover row Completed Two and click its Delete button.
    await completedRow.hover();
    const destroy = completedRow.locator('button.destroy');
    await expect(destroy).toBeVisible();
    await expect(destroy).toHaveAccessibleName('Delete');
    await destroy.click();

    // 2. Inspect remaining rows, counter, Clear button, toggle-all, and storage.
    // 1. Only Active One remains, with empty class and unchecked toggle.
    await expect(rows).toHaveCount(1);
    await expect(rows.locator('[data-testid="todo-title"]')).toHaveText(['Active One']);
    await expect(rows.first()).toHaveClass('');
    await expect(rows.first().locator('input.toggle')).not.toBeChecked();
    await expect(rowByTitle('Completed Two')).toHaveCount(0);

    // 2. Counter reads 1 item left; Clear completed is absent; #toggle-all is unchecked.
    await expect(counter).toHaveText('1 item left');
    await expect(counter.locator('strong')).toHaveText('1');
    await expect(page.locator('button.clear-completed')).toHaveCount(0);
    await expect(page.locator('#toggle-all')).toHaveCount(1);
    await expect(page.locator('#toggle-all')).not.toBeChecked();

    // 3. Storage contains only Active One, completed: false.
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('react-todos') ?? 'null'));
    expect(stored).toHaveLength(1);
    expect(stored[0].title).toBe('Active One');
    expect(stored[0].completed).toBe(false);
  });
});
