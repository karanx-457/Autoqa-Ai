// spec: specs/todo-test-plan.md
import { test, expect } from '@playwright/test';

test.describe('Filters and Hash Routing', () => {
  test('[Positive] Clicking All restores every todo and the `#/` hash', async ({ page }) => {
    // Precondition: fresh state; add Active A, Done B; complete Done B;
    // click Active, then Completed.
    await page.goto('https://demo.playwright.dev/todomvc/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    const newTodo = page.locator('input.new-todo');
    const rows = page.locator('li[data-testid="todo-item"]');
    const counter = page.locator('[data-testid="todo-count"]');
    const rowByTitle = (title: string) =>
      rows.filter({ has: page.locator('[data-testid="todo-title"]', { hasText: new RegExp('^' + title + '$') }) });
    for (const title of ['Active A', 'Done B']) {
      await newTodo.fill(title);
      await newTodo.press('Enter');
    }
    await rowByTitle('Done B').locator('input.toggle').click();
    await page.getByRole('link', { name: 'Active', exact: true }).click();
    await expect(page).toHaveURL('https://demo.playwright.dev/todomvc/#/active');
    await expect(page.locator('ul.filters a.selected')).toHaveText('Active');
    await expect(rows.locator('[data-testid="todo-title"]')).toHaveText(['Active A']);
    await page.getByRole('link', { name: 'Completed', exact: true }).click();
    await expect(page).toHaveURL('https://demo.playwright.dev/todomvc/#/completed');
    await expect(page.locator('ul.filters a.selected')).toHaveText('Completed');
    await expect(rows.locator('[data-testid="todo-title"]')).toHaveText(['Done B']);

    // 1. Click the `All` filter link.
    await page.getByRole('link', { name: 'All', exact: true }).click();

    // 2. Inspect URL, selected link, visible titles/classes, and counter.
    // 1. URL becomes https://demo.playwright.dev/todomvc/#/; only `All` is selected.
    await expect(page).toHaveURL('https://demo.playwright.dev/todomvc/#/');
    await expect(page.locator('ul.filters a.selected')).toHaveCount(1);
    await expect(page.locator('ul.filters a.selected')).toHaveText('All');
    await expect(page.locator('ul.filters a')).toHaveText(['All', 'Active', 'Completed']);
    await expect(page.locator('ul.filters a').nth(1)).not.toHaveClass(/selected/);
    await expect(page.locator('ul.filters a').nth(2)).not.toHaveClass(/selected/);

    // 2. Both rows are visible in creation order: Active A (empty class, unchecked)
    //    then Done B (class completed, checked).
    await expect(rows).toHaveCount(2);
    await expect(rows.locator('[data-testid="todo-title"]')).toHaveText(['Active A', 'Done B']);
    await expect(rows.nth(0)).toBeVisible();
    await expect(rows.nth(0)).toHaveClass('');
    await expect(rows.nth(0).locator('input.toggle')).not.toBeChecked();
    await expect(rows.nth(1)).toBeVisible();
    await expect(rows.nth(1)).toHaveClass('completed');
    await expect(rows.nth(1).locator('input.toggle')).toBeChecked();

    // 3. Counter reads 1 item left.
    await expect(counter).toHaveText('1 item left');
  });
});
