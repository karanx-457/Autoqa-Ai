// spec: specs/todo-test-plan.md
import { test, expect } from '@playwright/test';

test.describe('Initial State and Adding Todos', () => {
  test('[Positive] Fresh load shows the empty shell and normalizes the URL to #/', async ({ page }) => {
    // 1. Navigate to https://demo.playwright.dev/todomvc/ with no hash.
    await page.goto('https://demo.playwright.dev/todomvc/');

    // 2. Observe the address bar, page title, and visible text.
    await expect(page).toHaveURL('https://demo.playwright.dev/todomvc/#/');
    await expect(page).toHaveTitle('React • TodoMVC');
    await expect(page.locator('.todoapp h1')).toHaveText('todos');
    await expect(page.locator('input.new-todo')).toHaveAttribute('placeholder', 'What needs to be done?');
    await expect(page.locator('input.new-todo')).toBeVisible();
    await expect(page.getByText('This is just a demo of TodoMVC for testing, not the')).toBeVisible();
    await expect(page.getByRole('link', { name: 'real TodoMVC app.' })).toBeVisible();
    const infoFooter = page.locator('footer.info');
    await expect(infoFooter).toBeVisible();
    await expect(infoFooter).toContainText('Double-click to edit a todo');
    await expect(infoFooter).toContainText('Created by Remo H. Jansen');
    await expect(infoFooter).toContainText('Part of TodoMVC');

    // 3. Inspect the .todoapp contents, the static banner/info footer, and localStorage.
    await expect(page.locator('li[data-testid="todo-item"]')).toHaveCount(0);
    await expect(page.locator('.main')).toHaveCount(0);
    await expect(page.locator('.footer')).toHaveCount(0);
    await expect(page.locator('#toggle-all')).toHaveCount(0);
    await expect(page.locator('ul.filters a')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Clear completed' })).toHaveCount(0);
    await expect(page.locator('[data-testid="todo-count"]')).toHaveCount(0);
    await expect(page.locator('.todo-list')).toHaveCount(0);
    // The empty shell contains no empty-state message beyond the static banner, heading, input, and info footer.
    const bodyText = await page.locator('body').innerText();
    expect(bodyText).not.toMatch(/no todos|nothing to do|empty|add a todo/i);
    expect(
      bodyText.replace('This is just a demo of TodoMVC for testing, not the real TodoMVC app.', '').trim()
    ).toBe('todos\n\nDouble-click to edit a todo\n\nCreated by Remo H. Jansen\n\nPart of TodoMVC');

    // 4. Banner link points to https://todomvc.com/; info links point to http://github.com/remojansen/ and http://todomvc.com.
    const bannerLink = page.locator('a[href="https://todomvc.com/"]');
    await expect(bannerLink).toHaveText('real TodoMVC app.');
    await expect(infoFooter.locator('a[href="http://github.com/remojansen/"]')).toHaveText('Remo H. Jansen');
    await expect(infoFooter.locator('a[href="http://todomvc.com"]')).toHaveText('TodoMVC');
    await expect(page.locator('a')).toHaveCount(3);

    // 5. localStorage.getItem('react-todos') is null and Object.keys(localStorage) is empty.
    const storage = await page.evaluate(() => ({
      todos: localStorage.getItem('react-todos'),
      keys: Object.keys(localStorage),
    }));
    expect(storage.todos).toBeNull();
    expect(storage.keys).toEqual([]);
  });
});
