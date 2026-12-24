// spec: specs/todo-test-plan.md
import { test, expect } from '@playwright/test';

test.describe('Initial State and Adding Todos', () => {
  test('[Negative] Pressing Enter on an empty field does nothing', async ({ page }) => {
    // Precondition: fresh state at the Base URL; new-todo is empty and focused.
    await page.goto('https://demo.playwright.dev/todomvc/');
    const newTodo = page.locator('input.new-todo');
    await expect(newTodo).toHaveValue('');
    await expect(newTodo).toBeFocused();

    // 1. Press Enter without typing anything.
    await page.keyboard.press('Enter');

    // 2. Inspect the page and storage.
    // 1. No todo rows, .main, or .footer are created.
    await expect(page.locator('li[data-testid="todo-item"]')).toHaveCount(0);
    await expect(page.locator('.main')).toHaveCount(0);
    await expect(page.locator('.footer')).toHaveCount(0);
    await expect(page.locator('.todo-list')).toHaveCount(0);

    // 2. The field remains empty; URL stays #/.
    await expect(newTodo).toHaveValue('');
    await expect(page).toHaveURL('https://demo.playwright.dev/todomvc/#/');

    // 3. react-todos remains null.
    const storage = await page.evaluate(() => ({
      todos: localStorage.getItem('react-todos'),
      keys: Object.keys(localStorage),
    }));
    expect(storage.todos).toBeNull();
    expect(storage.keys).toEqual([]);
  });
});
