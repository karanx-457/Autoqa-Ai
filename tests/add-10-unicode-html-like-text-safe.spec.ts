// spec: specs/todo-test-plan.md
import { test, expect } from '@playwright/test';

test.describe('Initial State and Adding Todos', () => {
  test('[Edge] Unicode, symbols, quotes, and HTML-like text are displayed literally and safely', async ({ page }) => {
    // Precondition: fresh state at the Base URL.
    await page.goto('https://demo.playwright.dev/todomvc/');

    const specialTitle =
      'Café ☕ 日本語 😀 — “quotes” <b>bold</b> & <img src=x onerror=window.__xss=1>';

    // 1. Add the Unicode/HTML-like string.
    const newTodo = page.locator('input.new-todo');
    await newTodo.fill(specialTitle);
    await newTodo.press('Enter');

    // 2. Inspect the row text, .todo-list descendants, window.__xss, and stored title.
    // 1. The full string is displayed literally as one todo title; Unicode characters remain intact.
    const rows = page.locator('li[data-testid="todo-item"]');
    await expect(rows).toHaveCount(1);
    const title = rows.first().locator('[data-testid="todo-title"]');
    expect(await title.textContent()).toBe(specialTitle);
    expect(await title.textContent()).toContain('Café ☕ 日本語 😀 — “quotes”');

    // 2. .todo-list contains no b or img element created from the title.
    await expect(page.locator('.todo-list b')).toHaveCount(0);
    await expect(page.locator('.todo-list img')).toHaveCount(0);
    await expect(title.locator('b, img')).toHaveCount(0);
    expect(await title.locator('*').count()).toBe(0);

    // 3. Evaluating window.__xss yields undefined.
    const xssValue = await page.evaluate(() => (window as unknown as { __xss?: unknown }).__xss);
    expect(xssValue).toBeUndefined();

    // 4. Stored title equals the entered string; counter reads "1 item left".
    await expect(page.locator('[data-testid="todo-count"]')).toHaveText('1 item left');
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('react-todos') ?? 'null'));
    expect(Array.isArray(stored)).toBe(true);
    expect(stored).toHaveLength(1);
    expect(stored[0].title).toBe(specialTitle);
    expect(stored[0].completed).toBe(false);
  });
});
