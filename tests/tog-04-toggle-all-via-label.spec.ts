// spec: specs/todo-test-plan.md
import { test, expect } from '@playwright/test';

test.describe('Completion and Toggle-All', () => {
  test('[Positive] Clicking the “Mark all as complete” label completes every todo', async ({ page }) => {
    // Precondition: fresh state; add Task A, Task B, Task C, Task D;
    // complete Task B and Task D individually.
    await page.goto('https://demo.playwright.dev/todomvc/');
    const newTodo = page.locator('input.new-todo');
    const rows = page.locator('li[data-testid="todo-item"]');
    const rowByTitle = (title: string) =>
      rows.filter({ has: page.locator('[data-testid="todo-title"]', { hasText: new RegExp('^' + title + '$') }) });
    for (const title of ['Task A', 'Task B', 'Task C', 'Task D']) {
      await newTodo.fill(title);
      await newTodo.press('Enter');
    }
    await rowByTitle('Task B').locator('input.toggle').click();
    await rowByTitle('Task D').locator('input.toggle').click();

    // 1. Click label[for="toggle-all"] (Mark all as complete).
    const toggleAllLabel = page.locator('label[for="toggle-all"]');
    await expect(toggleAllLabel).toHaveText('Mark all as complete');
    await toggleAllLabel.click();

    // 2. Inspect all rows, toggle-all, counter, Clear button, and storage.
    // 1. All four rows have class completed and checked toggles.
    await expect(rows).toHaveCount(4);
    await expect(rows.locator('[data-testid="todo-title"]')).toHaveText(['Task A', 'Task B', 'Task C', 'Task D']);
    for (let i = 0; i < 4; i++) {
      await expect(rows.nth(i)).toHaveClass('completed');
      await expect(rows.nth(i).locator('input.toggle')).toBeChecked();
    }

    // 2. #toggle-all is checked.
    await expect(page.locator('#toggle-all')).toBeChecked();

    // 3. Counter reads 0 items left; Clear completed is visible.
    await expect(page.locator('[data-testid="todo-count"]')).toHaveText('0 items left');
    const clear = page.locator('button.clear-completed');
    await expect(clear).toBeVisible();
    await expect(clear).toHaveText('Clear completed');

    // 4. Storage has all four completed: true.
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('react-todos') ?? 'null'));
    expect(stored).toHaveLength(4);
    expect(stored.map((t: { title: string }) => t.title)).toEqual(['Task A', 'Task B', 'Task C', 'Task D']);
    expect(stored.map((t: { completed: boolean }) => t.completed)).toEqual([true, true, true, true]);
  });
});
