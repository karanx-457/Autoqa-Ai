// spec: specs/todo-test-plan.md
import { test, expect } from '@playwright/test';

test.describe('Filters and Hash Routing', () => {
  test('[Edge] Hash-only navigation to an unknown hash keeps the previously active filter until a reload', async ({ page }) => {
    // Precondition: fresh state; add Active A, Done B; complete Done B;
    // click Completed (only Done B visible, Completed selected).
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
    for (const title of ['Active A', 'Done B']) {
      await newTodo.fill(title);
      await newTodo.press('Enter');
    }
    await rowByTitle('Done B').locator('input.toggle').click();
    await page.getByRole('link', { name: 'Completed', exact: true }).click();
    await expect(page).toHaveURL('https://demo.playwright.dev/todomvc/#/completed');
    await expect(selectedLink).toHaveCount(1);
    await expect(selectedLink).toHaveText('Completed');
    await expect(rows).toHaveCount(1);
    await expect(rows.locator('[data-testid="todo-title"]')).toHaveText(['Done B']);
    await expect(counter).toHaveText('1 item left');
    const storedBefore = await page.evaluate(() => localStorage.getItem('react-todos'));
    expect(storedBefore).not.toBeNull();

    // 1. Execute location.hash = '#/bogus' without reloading.
    await page.evaluate(() => {
      location.hash = '#/bogus';
    });

    // 2. Wait for the hash change; inspect URL, selected link, visible rows, and counter without reloading.
    await expect(page).toHaveURL('https://demo.playwright.dev/todomvc/#/bogus');
    expect(await page.evaluate(() => location.hash)).toBe('#/bogus');
    // Allow the following hashchange event to settle before asserting the quirk.
    await page.waitForTimeout(150);
    // 1. Without reload: URL hash becomes #/bogus, but the app does NOT reset to All:
    //    Completed remains selected and only Done B remains visible; counter still 1 item left;
    //    no error is thrown and storage is unchanged.
    await expect(page).toHaveURL('https://demo.playwright.dev/todomvc/#/bogus');
    await expect(selectedLink).toHaveCount(1);
    await expect(selectedLink).toHaveText('Completed');
    await expect(rows).toHaveCount(1);
    await expect(rows.locator('[data-testid="todo-title"]')).toHaveText(['Done B']);
    await expect(rows.nth(0)).toHaveClass('completed');
    await expect(rows.nth(0).locator('input.toggle')).toBeChecked();
    await expect(counter).toHaveText('1 item left');
    expect(await page.evaluate(() => localStorage.getItem('react-todos'))).toBe(storedBefore);
    expect(pageErrors).toEqual([]);

    // 3. Reload the page; inspect URL, selected link, visible rows, and counter again.
    await page.reload();
    // 2. After reload: URL hash is still #/bogus, and the app now falls back to the All view —
    //    both Active A and Done B are visible, All is selected, counter reads 1 item left.
    await expect(page).toHaveURL('https://demo.playwright.dev/todomvc/#/bogus');
    expect(await page.evaluate(() => location.hash)).toBe('#/bogus');
    await expect(selectedLink).toHaveCount(1);
    await expect(selectedLink).toHaveText('All');
    await expect(rows).toHaveCount(2);
    await expect(rows.locator('[data-testid="todo-title"]')).toHaveText(['Active A', 'Done B']);
    await expect(rows.nth(0)).toHaveClass('');
    await expect(rows.nth(0).locator('input.toggle')).not.toBeChecked();
    await expect(rows.nth(1)).toHaveClass('completed');
    await expect(rows.nth(1).locator('input.toggle')).toBeChecked();
    await expect(counter).toHaveText('1 item left');
    expect(await page.evaluate(() => localStorage.getItem('react-todos'))).toBe(storedBefore);
    expect(pageErrors).toEqual([]);
  });
});
