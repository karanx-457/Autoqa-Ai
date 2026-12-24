// spec: specs/todo-test-plan.md
import { test, expect } from '@playwright/test';

test.describe('Filters and Hash Routing', () => {
  test('[Positive] Reloading on a filtered route preserves saved data and the selected filter', async ({ page }) => {
    // Precondition: fresh state; add Active A, Done B, Active C; complete Done B.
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
    for (const title of ['Active A', 'Done B', 'Active C']) {
      await newTodo.fill(title);
      await newTodo.press('Enter');
    }
    await rowByTitle('Done B').locator('input.toggle').click();
    await expect(counter).toHaveText('2 items left');
    const storageBeforeReloads = await page.evaluate(() => JSON.parse(localStorage.getItem('react-todos') ?? 'null'));
    expect(storageBeforeReloads).toHaveLength(3);
    expect(storageBeforeReloads.map((t: { title: string }) => t.title)).toEqual(['Active A', 'Done B', 'Active C']);
    expect(storageBeforeReloads.map((t: { completed: boolean }) => t.completed)).toEqual([false, true, false]);

    // 1. Click Active; reload the page; inspect URL, selected link, visible rows, counter, and storage.
    await page.getByRole('link', { name: 'Active', exact: true }).click();
    await expect(page).toHaveURL('https://demo.playwright.dev/todomvc/#/active');
    await expect(selectedLink).toHaveText('Active');
    await expect(rows).toHaveCount(2);
    await expect(rows.locator('[data-testid="todo-title"]')).toHaveText(['Active A', 'Active C']);
    await page.reload();

    // 1. After Active reload: URL is #/active; Active selected; visible rows Active A, Active C;
    //    counter 2 items left; storage still has all three todos with Done B completed.
    await expect(page).toHaveURL('https://demo.playwright.dev/todomvc/#/active');
    await expect(selectedLink).toHaveCount(1);
    await expect(selectedLink).toHaveText('Active');
    await expect(rows).toHaveCount(2);
    await expect(rows.locator('[data-testid="todo-title"]')).toHaveText(['Active A', 'Active C']);
    for (let i = 0; i < 2; i++) {
      await expect(rows.nth(i)).toHaveClass('');
      await expect(rows.nth(i).locator('input.toggle')).not.toBeChecked();
    }
    await expect(counter).toHaveText('2 items left');
    const storageAfterActiveReload = await page.evaluate(() => JSON.parse(localStorage.getItem('react-todos') ?? 'null'));
    expect(storageAfterActiveReload).toEqual(storageBeforeReloads);
    expect(storageAfterActiveReload.map((t: { completed: boolean }) => t.completed)).toEqual([false, true, false]);

    // 2. Click Completed; reload the page; inspect the same items.
    await page.getByRole('link', { name: 'Completed', exact: true }).click();
    await expect(page).toHaveURL('https://demo.playwright.dev/todomvc/#/completed');
    await expect(selectedLink).toHaveText('Completed');
    await expect(rows).toHaveCount(1);
    await expect(rows.locator('[data-testid="todo-title"]')).toHaveText(['Done B']);
    await page.reload();

    // 2. After Completed reload: URL is #/completed; Completed selected; only Done B visible
    //    with class completed and checked toggle; counter 2 items left; storage still intact.
    await expect(page).toHaveURL('https://demo.playwright.dev/todomvc/#/completed');
    await expect(selectedLink).toHaveCount(1);
    await expect(selectedLink).toHaveText('Completed');
    await expect(rows).toHaveCount(1);
    await expect(rows.locator('[data-testid="todo-title"]')).toHaveText(['Done B']);
    await expect(rows.nth(0)).toHaveClass('completed');
    await expect(rows.nth(0).locator('input.toggle')).toBeChecked();
    await expect(counter).toHaveText('2 items left');
    const storageAfterCompletedReload = await page.evaluate(() => JSON.parse(localStorage.getItem('react-todos') ?? 'null'));
    expect(storageAfterCompletedReload).toEqual(storageBeforeReloads);
    expect(pageErrors).toEqual([]);
  });
});
