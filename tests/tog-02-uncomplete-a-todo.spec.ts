// spec: specs/todo-test-plan.md
import { test, expect } from '@playwright/test';

test.describe('Completion and Toggle-All', () => {
  test('[Positive] Uncomplete a completed todo', async ({ page }) => {
    // Precondition: fresh state; add Task A and Task B; complete Task A
    // (one completed, one active).
    await page.goto('https://demo.playwright.dev/todomvc/');
    const newTodo = page.locator('input.new-todo');
    const rows = page.locator('li[data-testid="todo-item"]');
    await newTodo.fill('Task A');
    await newTodo.press('Enter');
    await newTodo.fill('Task B');
    await newTodo.press('Enter');
    await rows.nth(0).locator('input.toggle').click();
    await expect(rows.nth(0)).toHaveClass('completed');

    // 1. Click the input.toggle checkbox on row Task A again.
    await rows.nth(0).locator('input.toggle').click();

    // 2. Inspect rows, counter, Clear button, and storage.
    // 1. Task A loses class completed; its checkbox is unchecked;
    //    Task B stays active.
    const rowA = rows.nth(0);
    const rowB = rows.nth(1);
    await expect(rows).toHaveCount(2);
    await expect(rowA).toHaveClass('');
    await expect(rowA.locator('input.toggle')).not.toBeChecked();
    await expect(rowA.locator('[data-testid="todo-title"]')).toHaveText('Task A');
    await expect(rowB).toHaveClass('');
    await expect(rowB.locator('input.toggle')).not.toBeChecked();
    await expect(rowB.locator('[data-testid="todo-title"]')).toHaveText('Task B');

    // 2. Counter reads 2 items left; Clear completed disappears;
    //    #toggle-all is unchecked.
    await expect(page.locator('[data-testid="todo-count"]')).toHaveText('2 items left');
    await expect(page.locator('button.clear-completed')).toHaveCount(0);
    await expect(page.locator('#toggle-all')).not.toBeChecked();

    // 3. Storage shows both completed: false.
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('react-todos') ?? 'null'));
    expect(stored).toHaveLength(2);
    expect(stored.map((t: { title: string }) => t.title)).toEqual(['Task A', 'Task B']);
    expect(stored.map((t: { completed: boolean }) => t.completed)).toEqual([false, false]);
  });
});
