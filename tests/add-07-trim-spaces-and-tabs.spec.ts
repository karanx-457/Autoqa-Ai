// spec: specs/todo-test-plan.md
import { test, expect } from '@playwright/test';

test.describe('Initial State and Adding Todos', () => {
  test('[Edge] Leading/trailing spaces and tabs are trimmed; internal spaces are preserved', async ({ page }) => {
    // Precondition: fresh state at the Base URL.
    await page.goto('https://demo.playwright.dev/todomvc/');

    const newTodo = page.locator('input.new-todo');
    const rows = page.locator('li[data-testid="todo-item"]');
    const titles = rows.locator('[data-testid="todo-title"]');

    // 1. Add "   Trim me please   ".
    await newTodo.fill('   Trim me please   ');
    await newTodo.press('Enter');

    // 2. Add "Internal   multiple    spaces".
    await newTodo.fill('Internal   multiple    spaces');
    await newTodo.press('Enter');

    // 3. Add a title with tab characters around it: <Tab>Tabbed<Tab>.
    //    fill() sets the value programmatically, so the literal tab characters are entered.
    await newTodo.fill('\tTabbed\t');
    await expect(newTodo).toHaveValue('\tTabbed\t');
    await newTodo.press('Enter');

    // 4. Inspect titles, counter, and stored titles.
    // 1. Displayed titles in order are "Trim me please", "Internal   multiple    spaces", "Tabbed".
    await expect(rows).toHaveCount(3);
    // Use textContent (allTextContents) so internal runs of spaces are compared literally
    // rather than whitespace-normalized.
    expect(await titles.allTextContents()).toEqual([
      'Trim me please',
      'Internal   multiple    spaces',
      'Tabbed',
    ]);

    // 2. The internal runs of spaces in the second title are unchanged.
    expect(await titles.nth(1).textContent()).toBe('Internal   multiple    spaces');
    expect(await titles.nth(1).textContent()).toContain('   multiple    ');

    // 3. Counter reads "3 items left".
    await expect(page.locator('[data-testid="todo-count"]')).toHaveText('3 items left');

    // 4. Stored title values equal the displayed titles with no outer whitespace.
    const storedTitles = await page.evaluate(() =>
      JSON.parse(localStorage.getItem('react-todos') ?? '[]').map((t: { title: string }) => t.title)
    );
    expect(storedTitles).toEqual(['Trim me please', 'Internal   multiple    spaces', 'Tabbed']);
    for (const title of storedTitles) {
      expect(title).toBe(title.trim());
    }
    expect(storedTitles[1]).toBe('Internal   multiple    spaces');
  });
});
