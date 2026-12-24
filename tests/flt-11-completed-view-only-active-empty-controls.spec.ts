// spec: specs/todo-test-plan.md
import { test, expect } from '@playwright/test';

test.describe('Filters and Hash Routing', () => {
  test('[Edge] Completed view with only active todos is empty but keeps footer, counter, and filters', async ({ page }) => {
    // Precondition: fresh state; add Active A, Active C (both active).
    const pageErrors: Error[] = [];
    page.on('pageerror', (error) => pageErrors.push(error));
    await page.goto('https://demo.playwright.dev/todomvc/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();

    const newTodo = page.locator('input.new-todo');
    const rows = page.locator('li[data-testid="todo-item"]');
    const counter = page.locator('[data-testid="todo-count"]');
    const selectedLink = page.locator('ul.filters a.selected');
    const clear = page.locator('button.clear-completed');
    const toggleAll = page.locator('#toggle-all');
    for (const title of ['Active A', 'Active C']) {
      await newTodo.fill(title);
      await newTodo.press('Enter');
    }
    await expect(rows).toHaveCount(2);

    // 1. Click Completed.
    await page.getByRole('link', { name: 'Completed', exact: true }).click();

    // 2. Inspect URL, rows, main/footer, selected link, counter, toggle-all, Clear button, and page text.
    // 1. URL is #/completed; Completed is selected; zero rows are rendered.
    await expect(page).toHaveURL('https://demo.playwright.dev/todomvc/#/completed');
    await expect(selectedLink).toHaveCount(1);
    await expect(selectedLink).toHaveText('Completed');
    await expect(rows).toHaveCount(0);
    await expect(page.locator('.todo-list li')).toHaveCount(0);

    // 2. .main and .footer remain; no empty-state message text appears.
    await expect(page.locator('.main')).toHaveCount(1);
    await expect(page.locator('.footer')).toHaveCount(1);
    await expect(page.locator('.main')).toBeVisible();
    await expect(page.locator('.footer')).toBeVisible();
    const appText = await page.locator('.todoapp').innerText();
    expect(appText).not.toMatch(/no todos|nothing to do|no completed|empty/i);

    // 3. Counter reads 2 items left; #toggle-all is unchecked; Clear completed is absent.
    await expect(counter).toHaveText('2 items left');
    await expect(toggleAll).toBeVisible();
    await expect(toggleAll).not.toBeChecked();
    await expect(clear).toHaveCount(0);
    expect(pageErrors).toEqual([]);
  });
});
