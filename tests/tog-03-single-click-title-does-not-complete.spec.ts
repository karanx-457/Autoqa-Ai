// spec: specs/todo-test-plan.md
import { test, expect } from '@playwright/test';

test.describe('Completion and Toggle-All', () => {
  test('[Negative] Single-clicking a title label does not complete the todo', async ({ page }) => {
    // Precondition: fresh state; add Task A.
    await page.goto('https://demo.playwright.dev/todomvc/');
    const newTodo = page.locator('input.new-todo');
    const rows = page.locator('li[data-testid="todo-item"]');
    await newTodo.fill('Task A');
    await newTodo.press('Enter');

    // 1. Single-click the title label Task A.
    await rows.first().locator('[data-testid="todo-title"]').click();

    // 2. Inspect row class, checkbox, counter, and editing state.
    // 1. Row still has empty class and unchecked checkbox; counter stays 1 item left.
    const row = rows.first();
    await expect(rows).toHaveCount(1);
    await expect(row).toHaveClass('');
    await expect(row.locator('input.toggle')).not.toBeChecked();
    await expect(page.locator('[data-testid="todo-count"]')).toHaveText('1 item left');

    // 2. Row does not have class editing and remains in normal view.
    await expect(row).not.toHaveClass(/editing/);
    await expect(row.locator('.view')).toBeVisible();
    await expect(row.locator('input.edit')).toBeHidden();
  });
});
