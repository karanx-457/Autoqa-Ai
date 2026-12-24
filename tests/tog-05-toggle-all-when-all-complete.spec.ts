// spec: specs/todo-test-plan.md
import { test, expect } from '@playwright/test';

test.describe('Completion and Toggle-All', () => {
  test('[Positive] Clicking toggle-all when all are complete reactivates all todos', async ({ page }) => {
    // Precondition: fresh state; add Task A and Task B; click #toggle-all
    // so both are completed.
    await page.goto('https://demo.playwright.dev/todomvc/');
    const newTodo = page.locator('input.new-todo');
    const rows = page.locator('li[data-testid="todo-item"]');
    await newTodo.fill('Task A');
    await newTodo.press('Enter');
    await newTodo.fill('Task B');
    await newTodo.press('Enter');
    await page.locator('#toggle-all').click();
    await expect(page.locator('#toggle-all')).toBeChecked();

    // 1. Click #toggle-all again.
    await page.locator('#toggle-all').click();

    // 2. Inspect rows, toggle-all, counter, Clear button, and storage.
    // 1. Both rows lose class completed and have unchecked checkboxes.
    await expect(rows).toHaveCount(2);
    await expect(rows.locator('[data-testid="todo-title"]')).toHaveText(['Task A', 'Task B']);
    for (let i = 0; i < 2; i++) {
      await expect(rows.nth(i)).toHaveClass('');
      await expect(rows.nth(i).locator('input.toggle')).not.toBeChecked();
    }

    // 2. #toggle-all is unchecked.
    await expect(page.locator('#toggle-all')).not.toBeChecked();

    // 3. Counter reads 2 items left; Clear completed is absent.
    await expect(page.locator('[data-testid="todo-count"]')).toHaveText('2 items left');
    await expect(page.locator('button.clear-completed')).toHaveCount(0);

    // 4. Storage shows both completed: false.
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('react-todos') ?? 'null'));
    expect(stored).toHaveLength(2);
    expect(stored.map((t: { title: string }) => t.title)).toEqual(['Task A', 'Task B']);
    expect(stored.map((t: { completed: boolean }) => t.completed)).toEqual([false, false]);
  });
});
