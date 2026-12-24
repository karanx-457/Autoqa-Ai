// spec: specs/todo-test-plan.md
import { test, expect } from '@playwright/test';

test.describe('Initial State and Adding Todos', () => {
  test('[Negative] Whitespace-only input is rejected and the whitespace stays in the field', async ({ page }) => {
    // Precondition: fresh state at the Base URL.
    await page.goto('https://demo.playwright.dev/todomvc/');

    const newTodo = page.locator('input.new-todo');
    await newTodo.click();

    const expectRejected = async (value: string) => {
      // 1. No todo row (and no .main or .footer) is created for the input.
      await expect(page.locator('li[data-testid="todo-item"]')).toHaveCount(0);
      await expect(page.locator('.main')).toHaveCount(0);
      await expect(page.locator('.footer')).toHaveCount(0);
      await expect(page.locator('#toggle-all')).toHaveCount(0);
      await expect(page.locator('ul.filters a')).toHaveCount(0);
      await expect(page.locator('[data-testid="todo-count"]')).toHaveCount(0);

      // 2. After the rejected Enter, the field still contains exactly the whitespace typed.
      await expect(newTodo).toHaveValue(value);

      // 3. react-todos remains null; URL stays #/.
      const storage = await page.evaluate(() => ({
        todos: localStorage.getItem('react-todos'),
        keys: Object.keys(localStorage),
      }));
      expect(storage.todos).toBeNull();
      expect(storage.keys).toEqual([]);
      await expect(page).toHaveURL('https://demo.playwright.dev/todomvc/#/');
    };

    // 1-2. Enter exactly three spaces and press Enter.
    await newTodo.fill('   ');
    await expect(newTodo).toHaveValue('   ');
    await newTodo.press('Enter');

    // 3. Inspect rows, footer/main, field value, and storage.
    await expectRejected('   ');

    // 4. Replace the field value with two tab characters and press Enter; inspect.
    await newTodo.fill('\t\t');
    await expect(newTodo).toHaveValue('\t\t');
    await newTodo.press('Enter');
    await expectRejected('\t\t');

    // 5. Replace the field value with mixed tab/space whitespace and press Enter; inspect.
    await newTodo.fill('\t \t ');
    await expect(newTodo).toHaveValue('\t \t ');
    await newTodo.press('Enter');
    await expectRejected('\t \t ');
  });
});
