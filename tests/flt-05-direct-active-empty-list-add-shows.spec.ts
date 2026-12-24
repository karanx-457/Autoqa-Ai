// spec: specs/todo-test-plan.md
import { test, expect } from '@playwright/test';

test.describe('Filters and Hash Routing', () => {
  test('[Edge] Direct load of `#/active` with an empty list: adding shows the todo immediately', async ({ page }) => {
    // Precondition: fresh state; no todos.
    // Clear storage for the origin, then navigate directly to the #/active URL.
    const pageErrors: Error[] = [];
    page.on('pageerror', (error) => pageErrors.push(error));
    await page.goto('https://demo.playwright.dev/todomvc/');
    await page.evaluate(() => localStorage.clear());

    // 1. Navigate directly to https://demo.playwright.dev/todomvc/#/active.
    await page.goto('https://demo.playwright.dev/todomvc/#/active');

    // 2. Observe initial shell.
    // 1. Initially the app shows the empty shell: no .main, .footer, rows, or filter links; no error.
    await expect(page).toHaveURL('https://demo.playwright.dev/todomvc/#/active');
    await expect(page.locator('input.new-todo')).toBeVisible();
    await expect(page.locator('.main')).toHaveCount(0);
    await expect(page.locator('.footer')).toHaveCount(0);
    await expect(page.locator('li[data-testid="todo-item"]')).toHaveCount(0);
    await expect(page.locator('ul.filters a')).toHaveCount(0);
    await expect(page.locator('.main')).toHaveCount(0);
    expect(pageErrors).toEqual([]);

    // 3. Add `Fresh Active Task`.
    const newTodo = page.locator('input.new-todo');
    await newTodo.fill('Fresh Active Task');
    await newTodo.press('Enter');

    // 4. Inspect URL, rows, classes, count, selected link, toggle-all, and Clear button.
    // 2. After adding, `Fresh Active Task` appears immediately as a row with empty class
    //    and unchecked toggle.
    const rows = page.locator('li[data-testid="todo-item"]');
    await expect(rows).toHaveCount(1);
    await expect(rows.locator('[data-testid="todo-title"]')).toHaveText(['Fresh Active Task']);
    await expect(rows.nth(0)).toBeVisible();
    await expect(rows.nth(0)).toHaveClass('');
    await expect(rows.nth(0).locator('input.toggle')).not.toBeChecked();

    // 3. URL remains #/active; Active is selected; counter 1 item left;
    //    #toggle-all unchecked; Clear completed absent; .main/.footer now present.
    await expect(page).toHaveURL('https://demo.playwright.dev/todomvc/#/active');
    await expect(page.locator('ul.filters a.selected')).toHaveCount(1);
    await expect(page.locator('ul.filters a.selected')).toHaveText('Active');
    await expect(page.locator('[data-testid="todo-count"]')).toHaveText('1 item left');
    await expect(page.locator('#toggle-all')).toBeVisible();
    await expect(page.locator('#toggle-all')).not.toBeChecked();
    await expect(page.locator('button.clear-completed')).toHaveCount(0);
    await expect(page.locator('.main')).toBeVisible();
    await expect(page.locator('.footer')).toBeVisible();
    expect(pageErrors).toEqual([]);
  });
});
