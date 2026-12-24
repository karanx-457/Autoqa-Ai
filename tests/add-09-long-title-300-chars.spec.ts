// spec: specs/todo-test-plan.md
import { test, expect } from '@playwright/test';

test.describe('Initial State and Adding Todos', () => {
  test('[Edge] Long title is accepted, displayed, and stored in full', async ({ page }) => {
    // Precondition: fresh state at the Base URL.
    await page.goto('https://demo.playwright.dev/todomvc/');

    const longTitle = 'L'.repeat(300);
    const newTodo = page.locator('input.new-todo');

    // 1. Add a title consisting of "L" repeated 300 times.
    await newTodo.fill(longTitle);
    await newTodo.press('Enter');

    // 2. Inspect the row title and stored title.
    // 1. Exactly one row exists; its title text has length 300 and equals the input string.
    const rows = page.locator('li[data-testid="todo-item"]');
    await expect(rows).toHaveCount(1);
    const titleText = await rows.first().locator('[data-testid="todo-title"]').textContent();
    expect(titleText).toBe(longTitle);
    expect(titleText).toHaveLength(300);

    // 2. Counter reads "1 item left".
    await expect(page.locator('[data-testid="todo-count"]')).toHaveText('1 item left');

    // 3. Stored title length is 300; no truncation or maxlength rejection occurs.
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('react-todos') ?? 'null'));
    expect(Array.isArray(stored)).toBe(true);
    expect(stored).toHaveLength(1);
    expect(stored[0].title).toBe(longTitle);
    expect(stored[0].title).toHaveLength(300);
    expect(stored[0].completed).toBe(false);
  });
});
