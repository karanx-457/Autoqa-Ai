// spec: specs/todo-test-plan.md
import { test, expect } from '@playwright/test';

test.describe('Initial State and Adding Todos', () => {
  test('[Positive] Add multiple todos in creation order with plural counter', async ({ page }) => {
    // Precondition: fresh state at the Base URL.
    await page.goto('https://demo.playwright.dev/todomvc/');

    const newTodo = page.locator('input.new-todo');
    const rows = page.locator('li[data-testid="todo-item"]');
    const rowTitles = page.locator('li[data-testid="todo-item"] [data-testid="todo-title"]');

    // 1. Add "Buy milk".
    await newTodo.fill('Buy milk');
    await newTodo.press('Enter');
    // 5. After each add, the new-todo field is cleared and remains focused.
    await expect(newTodo).toHaveValue('');
    await expect(newTodo).toBeFocused();

    // 2. Add "Walk dog".
    await newTodo.fill('Walk dog');
    await newTodo.press('Enter');
    await expect(newTodo).toHaveValue('');
    await expect(newTodo).toBeFocused();

    // 3. Add "Read book".
    await newTodo.fill('Read book');
    await newTodo.press('Enter');
    await expect(newTodo).toHaveValue('');
    await expect(newTodo).toBeFocused();

    // 4. Inspect rows, order, counter, and storage.
    // 1. Three rows appear in order: "Buy milk", "Walk dog", "Read book".
    await expect(rows).toHaveCount(3);
    await expect(rowTitles).toHaveText(['Buy milk', 'Walk dog', 'Read book']);

    // 2. All three checkboxes are unchecked and all rows have empty class.
    for (let i = 0; i < 3; i++) {
      await expect(rows.nth(i)).toHaveClass('');
      await expect(rows.nth(i).locator('input.toggle')).not.toBeChecked();
    }

    // 3. Counter reads "3 items left" (<strong>3</strong> items left).
    const counter = page.locator('[data-testid="todo-count"]');
    await expect(counter).toHaveText('3 items left');
    await expect(counter).toHaveJSProperty('innerHTML', '<strong>3</strong> items left');

    // 4. react-todos has three objects in the same order, each completed: false, with distinct IDs.
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('react-todos') ?? 'null'));
    expect(Array.isArray(stored)).toBe(true);
    expect(stored).toHaveLength(3);
    expect(stored.map((t: { title: string }) => t.title)).toEqual(['Buy milk', 'Walk dog', 'Read book']);
    expect(stored.map((t: { completed: boolean }) => t.completed)).toEqual([false, false, false]);
    const ids = stored.map((t: { id: string }) => t.id);
    expect(new Set(ids).size).toBe(3);
    for (const id of ids) {
      expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);
    }
  });
});
