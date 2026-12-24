// spec: specs/todo-test-plan.md
import { test, expect } from '@playwright/test';

test.describe('Filters and Hash Routing', () => {
  test('[Positive] Browser Back and Forward navigate between filter states and hashes', async ({ page }) => {
    // Precondition: fresh state; add Task A, Task B; complete Task B (All selected at #/).
    const pageErrors: Error[] = [];
    page.on('pageerror', (error) => pageErrors.push(error));
    await page.goto('https://demo.playwright.dev/todomvc/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();

    const newTodo = page.locator('input.new-todo');
    const rows = page.locator('li[data-testid="todo-item"]');
    const counter = page.locator('[data-testid="todo-count"]');
    const selectedLink = page.locator('ul.filters a.selected');
    const rowByTitle = (title: string) =>
      rows.filter({ has: page.locator('[data-testid="todo-title"]', { hasText: new RegExp('^' + title + '$') }) });
    for (const title of ['Task A', 'Task B']) {
      await newTodo.fill(title);
      await newTodo.press('Enter');
    }
    await rowByTitle('Task B').locator('input.toggle').click();
    await expect(page).toHaveURL('https://demo.playwright.dev/todomvc/#/');
    await expect(selectedLink).toHaveText('All');
    await expect(counter).toHaveText('1 item left');

    // 1. Click Active, then Completed, then All, then Active; confirm each state.
    await page.getByRole('link', { name: 'Active', exact: true }).click();
    // 1. Active = #/active, only Task A, Active selected.
    await expect(page).toHaveURL('https://demo.playwright.dev/todomvc/#/active');
    await expect(selectedLink).toHaveCount(1);
    await expect(selectedLink).toHaveText('Active');
    await expect(rows).toHaveCount(1);
    await expect(rows.locator('[data-testid="todo-title"]')).toHaveText(['Task A']);

    await page.getByRole('link', { name: 'Completed', exact: true }).click();
    // 1. Completed = #/completed, only Task B, Completed selected.
    await expect(page).toHaveURL('https://demo.playwright.dev/todomvc/#/completed');
    await expect(selectedLink).toHaveCount(1);
    await expect(selectedLink).toHaveText('Completed');
    await expect(rows).toHaveCount(1);
    await expect(rows.locator('[data-testid="todo-title"]')).toHaveText(['Task B']);
    await expect(rows.nth(0)).toHaveClass('completed');
    await expect(rows.nth(0).locator('input.toggle')).toBeChecked();

    await page.getByRole('link', { name: 'All', exact: true }).click();
    // 1. All = #/, both rows, All selected.
    await expect(page).toHaveURL('https://demo.playwright.dev/todomvc/#/');
    await expect(selectedLink).toHaveCount(1);
    await expect(selectedLink).toHaveText('All');
    await expect(rows).toHaveCount(2);
    await expect(rows.locator('[data-testid="todo-title"]')).toHaveText(['Task A', 'Task B']);
    await expect(rows.nth(0)).toHaveClass('');
    await expect(rows.nth(0).locator('input.toggle')).not.toBeChecked();
    await expect(rows.nth(1)).toHaveClass('completed');
    await expect(rows.nth(1).locator('input.toggle')).toBeChecked();

    await page.getByRole('link', { name: 'Active', exact: true }).click();
    // 1. Active = #/active, only Task A, Active selected.
    await expect(page).toHaveURL('https://demo.playwright.dev/todomvc/#/active');
    await expect(selectedLink).toHaveCount(1);
    await expect(selectedLink).toHaveText('Active');
    await expect(rows).toHaveCount(1);
    await expect(rows.locator('[data-testid="todo-title"]')).toHaveText(['Task A']);
    await expect(counter).toHaveText('1 item left');

    // 2. Press browser Back once; inspect state.
    await page.goBack();
    // 2. Back 1: URL #/, All selected, both rows visible, counter 1 item left.
    await expect(page).toHaveURL('https://demo.playwright.dev/todomvc/#/');
    await expect(selectedLink).toHaveCount(1);
    await expect(selectedLink).toHaveText('All');
    await expect(rows).toHaveCount(2);
    await expect(rows.locator('[data-testid="todo-title"]')).toHaveText(['Task A', 'Task B']);
    await expect(rows.nth(0)).toHaveClass('');
    await expect(rows.nth(0).locator('input.toggle')).not.toBeChecked();
    await expect(rows.nth(1)).toHaveClass('completed');
    await expect(rows.nth(1).locator('input.toggle')).toBeChecked();
    await expect(counter).toHaveText('1 item left');

    // 3. Press Back again; inspect state.
    await page.goBack();
    // 3. Back 2: URL #/completed, Completed selected, only Task B visible (completed/checked).
    await expect(page).toHaveURL('https://demo.playwright.dev/todomvc/#/completed');
    await expect(selectedLink).toHaveCount(1);
    await expect(selectedLink).toHaveText('Completed');
    await expect(rows).toHaveCount(1);
    await expect(rows.locator('[data-testid="todo-title"]')).toHaveText(['Task B']);
    await expect(rows.nth(0)).toHaveClass('completed');
    await expect(rows.nth(0).locator('input.toggle')).toBeChecked();
    await expect(counter).toHaveText('1 item left');

    // 4. Press Back a third time; inspect state.
    await page.goBack();
    // 4. Back 3: URL #/active, Active selected, only Task A visible (active/unchecked).
    await expect(page).toHaveURL('https://demo.playwright.dev/todomvc/#/active');
    await expect(selectedLink).toHaveCount(1);
    await expect(selectedLink).toHaveText('Active');
    await expect(rows).toHaveCount(1);
    await expect(rows.locator('[data-testid="todo-title"]')).toHaveText(['Task A']);
    await expect(rows.nth(0)).toHaveClass('');
    await expect(rows.nth(0).locator('input.toggle')).not.toBeChecked();
    await expect(counter).toHaveText('1 item left');

    // 5. Press Forward once; inspect state.
    await page.goForward();
    // 5. Forward 1: URL #/completed, Completed selected, only Task B visible.
    await expect(page).toHaveURL('https://demo.playwright.dev/todomvc/#/completed');
    await expect(selectedLink).toHaveCount(1);
    await expect(selectedLink).toHaveText('Completed');
    await expect(rows).toHaveCount(1);
    await expect(rows.locator('[data-testid="todo-title"]')).toHaveText(['Task B']);
    await expect(rows.nth(0)).toHaveClass('completed');
    await expect(rows.nth(0).locator('input.toggle')).toBeChecked();
    await expect(counter).toHaveText('1 item left');

    // 6. Press Forward again; inspect state.
    await page.goForward();
    // 6. Forward 2: URL #/, All selected, both rows visible.
    await expect(page).toHaveURL('https://demo.playwright.dev/todomvc/#/');
    await expect(selectedLink).toHaveCount(1);
    await expect(selectedLink).toHaveText('All');
    await expect(rows).toHaveCount(2);
    await expect(rows.locator('[data-testid="todo-title"]')).toHaveText(['Task A', 'Task B']);
    await expect(rows.nth(0)).toHaveClass('');
    await expect(rows.nth(0).locator('input.toggle')).not.toBeChecked();
    await expect(rows.nth(1)).toHaveClass('completed');
    await expect(rows.nth(1).locator('input.toggle')).toBeChecked();
    await expect(counter).toHaveText('1 item left');
    expect(pageErrors).toEqual([]);
  });
});
