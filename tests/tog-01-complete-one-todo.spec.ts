// spec: specs/todo-test-plan.md
import { test, expect } from '@playwright/test';

test.describe('Completion and Toggle-All', () => {
  test('[Positive] Complete one todo via its checkbox', async ({ page }) => {
    // Precondition: fresh state; add Task A and Task B.
    await page.goto('https://demo.playwright.dev/todomvc/');
    const newTodo = page.locator('input.new-todo');
    const rows = page.locator('li[data-testid="todo-item"]');
    await newTodo.fill('Task A');
    await newTodo.press('Enter');
    await newTodo.fill('Task B');
    await newTodo.press('Enter');

    // 1. Click the input.toggle checkbox on row Task A.
    await rows.nth(0).locator('input.toggle').click();

    // 2. Inspect both rows, counter, Clear button, toggle-all, and storage.
    // 1. Task A row gains class completed; its checkbox is checked.
    //    Task B remains empty class/unchecked.
    const rowA = rows.nth(0);
    const rowB = rows.nth(1);
    await expect(rows).toHaveCount(2);
    await expect(rowA).toHaveClass('completed');
    await expect(rowA.locator('input.toggle')).toBeChecked();
    await expect(rowB).toHaveClass('');
    await expect(rowB.locator('input.toggle')).not.toBeChecked();

    // 2. Titles stay visible on both rows.
    await expect(rowA.locator('[data-testid="todo-title"]')).toBeVisible();
    await expect(rowA.locator('[data-testid="todo-title"]')).toHaveText('Task A');
    await expect(rowB.locator('[data-testid="todo-title"]')).toBeVisible();
    await expect(rowB.locator('[data-testid="todo-title"]')).toHaveText('Task B');

    // 3. Counter reads 1 item left; Clear completed becomes visible;
    //    #toggle-all is unchecked.
    await expect(page.locator('[data-testid="todo-count"]')).toHaveText('1 item left');
    const clear = page.locator('button.clear-completed');
    await expect(clear).toBeVisible();
    await expect(clear).toHaveText('Clear completed');
    await expect(page.locator('#toggle-all')).not.toBeChecked();

    // 4. Storage shows A completed: true, B completed: false.
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('react-todos') ?? 'null'));
    expect(stored).toHaveLength(2);
    expect(stored.map((t: { title: string }) => t.title)).toEqual(['Task A', 'Task B']);
    expect(stored.map((t: { completed: boolean }) => t.completed)).toEqual([true, false]);
  });
});
