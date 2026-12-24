// spec: specs/todo-test-plan.md
import { test, expect } from '@playwright/test';

test.describe('Initial State and Adding Todos', () => {
  test('[Negative] Text typed without Enter is not added, even after blur', async ({ page }) => {
    // Precondition: fresh state at the Base URL.
    await page.goto('https://demo.playwright.dev/todomvc/');

    // 1. Type "Draft not submitted" into input.new-todo without pressing Enter.
    const newTodo = page.locator('input.new-todo');
    await newTodo.click();
    await newTodo.pressSequentially('Draft not submitted');
    await expect(newTodo).toHaveValue('Draft not submitted');
    await expect(newTodo).toBeFocused();

    // 2. Click the "todos" heading to blur the field.
    await page.locator('.todoapp h1').click();

    // 3. Inspect rows, footer/main, field value, focus, and storage.
    // 1. No todo row, .main, or .footer appears.
    await expect(page.locator('li[data-testid="todo-item"]')).toHaveCount(0);
    await expect(page.locator('.main')).toHaveCount(0);
    await expect(page.locator('.footer')).toHaveCount(0);
    await expect(page.locator('#toggle-all')).toHaveCount(0);
    await expect(page.locator('ul.filters a')).toHaveCount(0);

    // 2. The field still contains "Draft not submitted".
    await expect(newTodo).toHaveValue('Draft not submitted');

    // 3. Active element is BODY.
    await expect(page.locator('body')).toBeFocused();

    // 4. react-todos remains absent (null).
    const storage = await page.evaluate(() => ({
      todos: localStorage.getItem('react-todos'),
      keys: Object.keys(localStorage),
    }));
    expect(storage.todos).toBeNull();
    expect(storage.keys).toEqual([]);
    await expect(page).toHaveURL('https://demo.playwright.dev/todomvc/#/');
  });
});
