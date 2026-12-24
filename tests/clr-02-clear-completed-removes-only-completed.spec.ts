// spec: specs/todo-test-plan.md
import { test, expect } from '@playwright/test';

test.describe('Counter and Clear Completed', () => {
  test('[Positive] Clear completed removes only completed todos from a mixed list', async ({ page }) => {
    // Precondition: fresh state; add Task A, Task B, Task C, Task D;
    // complete Task B and Task D.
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
    const clear = page.locator('button.clear-completed');
    await expect(clear).toBeVisible();

    // 1. Click Clear completed.
    await clear.click();

    // 2. Inspect remaining rows, counter, toggle-all, Clear button, URL, and storage.
    // 1. Only Task A and Task C remain, both active and in original order.
    await expect(rows).toHaveCount(2);
    await expect(rows.locator('[data-testid="todo-title"]')).toHaveText(['Task A', 'Task C']);
    for (let i = 0; i < 2; i++) {
      await expect(rows.nth(i)).toHaveClass('');
      await expect(rows.nth(i).locator('input.toggle')).not.toBeChecked();
    }

    // 2. Counter reads 2 items left; Clear completed disappears;
    //    #toggle-all is unchecked.
    await expect(page.locator('[data-testid="todo-count"]')).toHaveText('2 items left');
    await expect(clear).toHaveCount(0);
    await expect(page.locator('#toggle-all')).not.toBeChecked();

    // 3. URL remains #/; storage contains only A and C, both completed: false.
    await expect(page).toHaveURL('https://demo.playwright.dev/todomvc/#/');
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('react-todos') ?? 'null'));
    expect(stored).toHaveLength(2);
    expect(stored.map((t: { title: string }) => t.title)).toEqual(['Task A', 'Task C']);
    expect(stored.map((t: { completed: boolean }) => t.completed)).toEqual([false, false]);
  });
});
