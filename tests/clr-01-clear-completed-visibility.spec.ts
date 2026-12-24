// spec: specs/todo-test-plan.md
import { test, expect } from '@playwright/test';

test.describe('Counter and Clear Completed', () => {
  test('[Positive] “Clear completed” appears only while at least one todo is completed', async ({ page }) => {
    // Precondition: fresh state; add Task A and Task B.
    await page.goto('https://demo.playwright.dev/todomvc/');
    const newTodo = page.locator('input.new-todo');
    const rows = page.locator('li[data-testid="todo-item"]');
    const rowByTitle = (title: string) =>
      rows.filter({ has: page.locator('[data-testid="todo-title"]', { hasText: new RegExp('^' + title + '$') }) });
    const clear = page.locator('button.clear-completed');
    await newTodo.fill('Task A');
    await newTodo.press('Enter');
    await newTodo.fill('Task B');
    await newTodo.press('Enter');
    const toggleA = rowByTitle('Task A').locator('input.toggle');

    // 1. Inspect footer before completing anything.
    await expect(page.locator('.footer')).toBeVisible();
    await expect(clear).toHaveCount(0);

    // 2. Complete Task A; inspect footer.
    await toggleA.click();
    await expect(clear).toBeVisible();
    await expect(clear).toHaveText('Clear completed');

    // 3. Uncomplete Task A; inspect footer.
    await toggleA.click();
    await expect(clear).toHaveCount(0);

    // 4. Complete Task A again; inspect footer.
    await toggleA.click();
    await expect(clear).toBeVisible();
    await expect(clear).toHaveText('Clear completed');
  });
});
