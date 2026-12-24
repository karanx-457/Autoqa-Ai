// spec: specs/todo-test-plan.md
import { test, expect } from '@playwright/test';

test.describe('Counter and Clear Completed', () => {
  test('[Positive] Counter grammar for 1, plural, and zero', async ({ page }) => {
    // Precondition: fresh state at the Base URL.
    await page.goto('https://demo.playwright.dev/todomvc/');
    const newTodo = page.locator('input.new-todo');
    const counter = page.locator('[data-testid="todo-count"]');

    // 1. Add Task A; inspect counter text and inner HTML.
    await newTodo.fill('Task A');
    await newTodo.press('Enter');
    await expect(counter).toHaveText('1 item left');
    await expect(counter).toHaveJSProperty('innerHTML', '<strong>1</strong> item left');

    // 2. Add Task B; inspect counter.
    await newTodo.fill('Task B');
    await newTodo.press('Enter');
    await expect(counter).toHaveText('2 items left');
    await expect(counter).toHaveJSProperty('innerHTML', '<strong>2</strong> items left');

    // 3. Click #toggle-all to complete both; inspect counter.
    await page.locator('#toggle-all').click();
    await expect(counter).toHaveText('0 items left');
    await expect(counter).toHaveJSProperty('innerHTML', '<strong>0</strong> items left');
  });
});
