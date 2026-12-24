// spec: specs/todo-test-plan.md
import { test, expect } from '@playwright/test';

test.describe('Filters and Hash Routing', () => {
  test('[Positive] Clicking Active shows only active todos and updates the hash', async ({ page }) => {
    // Precondition: fresh state; add Active A, Done B, Active C; complete Done B.
    await page.goto('https://demo.playwright.dev/todomvc/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    const newTodo = page.locator('input.new-todo');
    const rows = page.locator('li[data-testid="todo-item"]');
    const counter = page.locator('[data-testid="todo-count"]');
    const rowByTitle = (title: string) =>
      rows.filter({ has: page.locator('[data-testid="todo-title"]', { hasText: new RegExp('^' + title + '$') }) });
    for (const title of ['Active A', 'Done B', 'Active C']) {
      await newTodo.fill(title);
      await newTodo.press('Enter');
    }
    await rowByTitle('Done B').locator('input.toggle').click();

    // 1. Click the `Active` filter link.
    await page.getByRole('link', { name: 'Active', exact: true }).click();

    // 2. Inspect URL, selected link, visible titles, row classes/checks, counter, Clear button, and toggle-all.
    // 1. URL becomes https://demo.playwright.dev/todomvc/#/active; only `Active` has class `selected`.
    await expect(page).toHaveURL('https://demo.playwright.dev/todomvc/#/active');
    await expect(page.locator('ul.filters a.selected')).toHaveCount(1);
    await expect(page.locator('ul.filters a.selected')).toHaveText('Active');
    await expect(page.locator('ul.filters a')).toHaveText(['All', 'Active', 'Completed']);
    await expect(page.locator('ul.filters a').nth(0)).not.toHaveClass(/selected/);
    await expect(page.locator('ul.filters a').nth(2)).not.toHaveClass(/selected/);

    // 2. Visible rows in order are `Active A`, `Active C`; `Done B` is not rendered.
    await expect(rows).toHaveCount(2);
    await expect(rows.locator('[data-testid="todo-title"]')).toHaveText(['Active A', 'Active C']);
    await expect(rows.filter({ hasText: 'Done B' })).toHaveCount(0);

    // 3. Both visible rows have empty class and unchecked toggles; counter reads `2 items left`.
    for (let i = 0; i < 2; i++) {
      await expect(rows.nth(i)).toHaveClass('');
      await expect(rows.nth(i).locator('input.toggle')).not.toBeChecked();
    }
    await expect(counter).toHaveText('2 items left');

    // 4. `Clear completed` is still visible (Done B exists); `#toggle-all` is unchecked;
    //    `.main` and `.footer` remain.
    const clear = page.locator('button.clear-completed');
    await expect(clear).toBeVisible();
    await expect(clear).toHaveText('Clear completed');
    await expect(page.locator('#toggle-all')).toBeVisible();
    await expect(page.locator('#toggle-all')).not.toBeChecked();
    await expect(page.locator('.main')).toBeVisible();
    await expect(page.locator('.footer')).toBeVisible();
  });
});
