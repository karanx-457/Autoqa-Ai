// spec: specs/todo-test-plan.md
import { test, expect } from '@playwright/test';

test.describe('Initial State and Adding Todos', () => {
  test('[Edge] Duplicate titles are allowed as separate todos', async ({ page }) => {
    // Precondition: fresh state at the Base URL.
    await page.goto('https://demo.playwright.dev/todomvc/');

    const newTodo = page.locator('input.new-todo');
    const rows = page.locator('li[data-testid="todo-item"]');

    // 1. Add "Duplicate".
    await newTodo.fill('Duplicate');
    await newTodo.press('Enter');

    // 2. Add "Duplicate" again.
    await newTodo.fill('Duplicate');
    await newTodo.press('Enter');

    // 3. Inspect row count, counters, and stored objects.
    // 1. Two separate rows appear, both titled "Duplicate", both active/unchecked.
    await expect(rows).toHaveCount(2);
    for (let i = 0; i < 2; i++) {
      await expect(rows.nth(i).locator('[data-testid="todo-title"]')).toHaveText('Duplicate');
      await expect(rows.nth(i)).toHaveClass('');
      await expect(rows.nth(i).locator('input.toggle')).not.toBeChecked();
    }

    // 2. Counter reads "2 items left".
    await expect(page.locator('[data-testid="todo-count"]')).toHaveText('2 items left');

    // 3. Storage contains two objects with title "Duplicate", completed: false, and two different IDs.
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('react-todos') ?? 'null'));
    expect(Array.isArray(stored)).toBe(true);
    expect(stored).toHaveLength(2);
    for (const item of stored) {
      expect(item.title).toBe('Duplicate');
      expect(item.completed).toBe(false);
    }
    expect(stored[0].id).toBeTruthy();
    expect(stored[1].id).toBeTruthy();
    expect(stored[0].id).not.toBe(stored[1].id);
  });
});
