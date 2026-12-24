// spec: specs/todo-test-plan.md
import { test, expect } from '@playwright/test';

test.describe('Counter and Clear Completed', () => {
  test('[Edge] Counter always reflects total active todos, not filtered visible rows', async ({ page }) => {
    // Precondition: fresh state; add Active A, Done B, Active C, Done D;
    // complete Done B and Done D.
    await page.goto('https://demo.playwright.dev/todomvc/');
    const newTodo = page.locator('input.new-todo');
    const rows = page.locator('li[data-testid="todo-item"]');
    const counter = page.locator('[data-testid="todo-count"]');
    const rowByTitle = (title: string) =>
      rows.filter({ has: page.locator('[data-testid="todo-title"]', { hasText: new RegExp('^' + title + '$') }) });
    for (const title of ['Active A', 'Done B', 'Active C', 'Done D']) {
      await newTodo.fill(title);
      await newTodo.press('Enter');
    }
    await rowByTitle('Done B').locator('input.toggle').click();
    await rowByTitle('Done D').locator('input.toggle').click();

    // 1. On All, record counter.
    await expect(page).toHaveURL('https://demo.playwright.dev/todomvc/#/');
    await expect(page.getByRole('link', { name: 'All', exact: true })).toHaveClass('selected');
    await expect(rows).toHaveCount(4);
    await expect(rows.locator('[data-testid="todo-title"]')).toHaveText(['Active A', 'Done B', 'Active C', 'Done D']);
    await expect(counter).toHaveText('2 items left');

    // 2. Click Active; record counter and visible titles.
    await page.getByRole('link', { name: 'Active', exact: true }).click();
    await expect(page).toHaveURL('https://demo.playwright.dev/todomvc/#/active');
    await expect(page.getByRole('link', { name: 'Active', exact: true })).toHaveClass('selected');
    await expect(rows).toHaveCount(2);
    await expect(rows.locator('[data-testid="todo-title"]')).toHaveText(['Active A', 'Active C']);
    await expect(counter).toHaveText('2 items left');

    // 3. Click Completed; record counter and visible titles.
    await page.getByRole('link', { name: 'Completed', exact: true }).click();
    await expect(page).toHaveURL('https://demo.playwright.dev/todomvc/#/completed');
    await expect(page.getByRole('link', { name: 'Completed', exact: true })).toHaveClass('selected');
    await expect(rows).toHaveCount(2);
    await expect(rows.locator('[data-testid="todo-title"]')).toHaveText(['Done B', 'Done D']);
    await expect(counter).toHaveText('2 items left');
  });
});
