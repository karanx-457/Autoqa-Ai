// spec: specs/todo-test-plan.md
import { test, expect } from '@playwright/test';

test.describe('Filters and Hash Routing', () => {
  test('[Edge] Active view with only completed todos is empty and shows 0 items left', async ({ page }) => {
    // Precondition: fresh state; add Done B, Done D; click #toggle-all so both are completed.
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
    for (const title of ['Done B', 'Done D']) {
      await newTodo.fill(title);
      await newTodo.press('Enter');
    }
    await expect(rows).toHaveCount(2);
    await toggleAll.click();
    await expect(toggleAll).toBeChecked();
    await expect(rows).toHaveCount(2);
    await expect(rows.nth(0)).toHaveClass('completed');
    await expect(rows.nth(1)).toHaveClass('completed');
    await expect(counter).toHaveText('0 items left');

    // 1. Click Active.
    await page.getByRole('link', { name: 'Active', exact: true }).click();

    // 2. Inspect URL, rows, main/footer, selected link, counter, toggle-all, Clear button, and page text.
    // 1. URL is #/active; Active is selected; zero rows are rendered.
    await expect(page).toHaveURL('https://demo.playwright.dev/todomvc/#/active');
    await expect(selectedLink).toHaveCount(1);
    await expect(selectedLink).toHaveText('Active');
    await expect(rows).toHaveCount(0);
    await expect(page.locator('.todo-list li')).toHaveCount(0);

    // 2. .main and .footer remain; no empty-state message text appears.
    await expect(page.locator('.main')).toHaveCount(1);
    await expect(page.locator('.footer')).toHaveCount(1);
    await expect(page.locator('.main')).toBeVisible();
    await expect(page.locator('.footer')).toBeVisible();
    const appText = await page.locator('.todoapp').innerText();
    expect(appText).not.toMatch(/no todos|nothing to do|no completed|empty/i);

    // 3. Counter reads 0 items left; #toggle-all is checked; Clear completed is visible.
    await expect(counter).toHaveText('0 items left');
    await expect(counter.locator('strong')).toHaveText('0');
    await expect(toggleAll).toBeVisible();
    await expect(toggleAll).toBeChecked();
    await expect(clear).toBeVisible();
    expect(pageErrors).toEqual([]);
  });
});
