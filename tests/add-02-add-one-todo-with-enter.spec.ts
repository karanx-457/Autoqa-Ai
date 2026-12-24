// spec: specs/todo-test-plan.md
import { test, expect } from '@playwright/test';

test.describe('Initial State and Adding Todos', () => {
  test('[Positive] Add one todo with Enter', async ({ page }) => {
    // Precondition: fresh state at the Base URL.
    await page.goto('https://demo.playwright.dev/todomvc/');

    // 1. Focus input.new-todo, type "Buy milk", and press Enter.
    const newTodo = page.locator('input.new-todo');
    await newTodo.click();
    await newTodo.fill('Buy milk');
    await newTodo.press('Enter');

    // 2. Inspect the list, count, focus, and stored data.
    // 1. Exactly one todo row appears with empty class and title "Buy milk".
    const rows = page.locator('li[data-testid="todo-item"]');
    await expect(rows).toHaveCount(1);
    const row = rows.first();
    await expect(row).toHaveClass('');
    await expect(row.locator('[data-testid="todo-title"]')).toHaveText('Buy milk');

    // 2. Its input.toggle is unchecked.
    await expect(row.locator('input.toggle')).not.toBeChecked();
    await expect(row.locator('input.toggle')).toHaveAttribute('aria-label', 'Toggle Todo');

    // 3. Counter reads "1 item left" with markup <strong>1</strong> item left.
    const counter = page.locator('[data-testid="todo-count"]');
    await expect(counter).toHaveText('1 item left');
    await expect(counter).toHaveJSProperty('innerHTML', '<strong>1</strong> item left');

    // 4. #toggle-all exists and is unchecked; .main and .footer are present;
    //    "Clear completed" is absent; the All filter link is selected.
    await expect(page.locator('#toggle-all')).toHaveCount(1);
    await expect(page.locator('#toggle-all')).not.toBeChecked();
    await expect(page.locator('.main')).toBeVisible();
    await expect(page.locator('.footer')).toBeVisible();
    await expect(page.locator('button.clear-completed')).toHaveCount(0);
    await expect(page.locator('ul.filters a')).toHaveCount(3);
    await expect(page.locator('ul.filters a').nth(0)).toHaveText('All');
    await expect(page.locator('ul.filters a').nth(0)).toHaveClass('selected');
    await expect(page.locator('ul.filters a').nth(1)).toHaveClass('');
    await expect(page.locator('ul.filters a').nth(2)).toHaveClass('');

    // 5. The new-todo field is empty and remains the active element.
    await expect(newTodo).toHaveValue('');
    await expect(newTodo).toBeFocused();

    // 6. react-todos is a one-element JSON array whose only object has
    //    title "Buy milk", completed false, and a 36-character UUID-style id.
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('react-todos') ?? 'null'));
    expect(Array.isArray(stored)).toBe(true);
    expect(stored).toHaveLength(1);
    expect(stored[0].title).toBe('Buy milk');
    expect(stored[0].completed).toBe(false);
    expect(stored[0].id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);
    expect(stored[0].id).toHaveLength(36);
    expect(Object.keys(stored[0]).sort()).toEqual(['completed', 'id', 'title']);
  });
});
