// spec: specs/todo-test-plan.md
import { test, expect } from '@playwright/test';

test.describe('Filters and Hash Routing', () => {
  test('[Positive] Filter links appear only when todos exist and use the expected hrefs/selected state', async ({ page }) => {
    // Precondition: fresh state; app open at Base URL.
    await page.goto('https://demo.playwright.dev/todomvc/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();

    // 1. On the empty list, inspect for ul.filters links.
    // 1. Initially no filter links exist.
    const filterLinks = page.locator('ul.filters a');
    await expect(filterLinks).toHaveCount(0);
    await expect(page.locator('ul.filters')).toHaveCount(0);

    // 2. Add `Task A` and `Task B`.
    const newTodo = page.locator('input.new-todo');
    for (const title of ['Task A', 'Task B']) {
      await newTodo.fill(title);
      await newTodo.press('Enter');
    }

    // 3. Inspect the filter links, hrefs, classes, and selected state.
    // 2. After adding, exactly three links exist: All (href="#/"), Active (href="#/active"), Completed (href="#/completed").
    await expect(filterLinks).toHaveCount(3);
    await expect(filterLinks).toHaveText(['All', 'Active', 'Completed']);
    await expect(filterLinks.nth(0)).toHaveAttribute('href', '#/');
    await expect(filterLinks.nth(1)).toHaveAttribute('href', '#/active');
    await expect(filterLinks.nth(2)).toHaveAttribute('href', '#/completed');

    // 3. Link classes are selected, '' (empty), '' (empty) in that order; only All is selected.
    await expect(filterLinks.nth(0)).toHaveClass('selected');
    await expect(filterLinks.nth(1)).toHaveClass('');
    await expect(filterLinks.nth(2)).toHaveClass('');
    await expect(page.locator('ul.filters a.selected')).toHaveCount(1);
    await expect(page.locator('ul.filters a.selected')).toHaveText('All');

    // 4. URL is #/; all rows are visible.
    await expect(page).toHaveURL('https://demo.playwright.dev/todomvc/#/');
    const rows = page.locator('li[data-testid="todo-item"]');
    await expect(rows).toHaveCount(2);
    await expect(rows.locator('[data-testid="todo-title"]')).toHaveText(['Task A', 'Task B']);
    await expect(rows.nth(0)).toBeVisible();
    await expect(rows.nth(1)).toBeVisible();
  });
});
