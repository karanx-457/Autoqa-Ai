// spec: specs/todo-test-plan.md
import { test, expect } from '@playwright/test';

test.describe('Filters and Hash Routing', () => {
  test('[Negative] Unknown, wrong-case, and trailing-slash hashes on fresh load fall back to All without changing the hash', async ({ page, context }) => {
    // Precondition: fresh state; add Active A, Done B; complete Done B
    // (this browser context now has two saved todos shared via localStorage).
    const pageErrors: Error[] = [];
    const tabErrors: Error[] = [];
    page.on('pageerror', (error) => pageErrors.push(error));
    await page.goto('https://demo.playwright.dev/todomvc/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();

    const newTodo = page.locator('input.new-todo');
    for (const title of ['Active A', 'Done B']) {
      await newTodo.fill(title);
      await newTodo.press('Enter');
    }
    const seedRowByTitle = (title: string) =>
      page
        .locator('li[data-testid="todo-item"]')
        .filter({ has: page.locator('[data-testid="todo-title"]', { hasText: new RegExp('^' + title + '$') }) });
    await seedRowByTitle('Done B').locator('input.toggle').click();
    await expect(page).toHaveURL('https://demo.playwright.dev/todomvc/#/');
    await expect(page.locator('[data-testid="todo-count"]')).toHaveText('1 item left');
    const seededStorage = await page.evaluate(() => localStorage.getItem('react-todos'));
    expect(seededStorage).not.toBeNull();

    const verifyTab = async (tab: typeof page, expectedHash: string) => {
      // 1. The hash remains exactly the requested unknown/wrong-case/trailing-slash hash (no redirect to #/).
      await expect(tab).toHaveURL('https://demo.playwright.dev/todomvc/' + expectedHash);
      expect(await tab.evaluate(() => location.hash)).toBe(expectedHash);
      expect(await tab.evaluate(() => location.href)).toBe('https://demo.playwright.dev/todomvc/' + expectedHash);

      // 2. Both todos are shown (Active A active, Done B completed/checked), All selected, counter 1 item left.
      const rows = tab.locator('li[data-testid="todo-item"]');
      const selectedLink = tab.locator('ul.filters a.selected');
      await expect(tab.locator('input.new-todo')).toBeVisible();
      await expect(rows).toHaveCount(2);
      await expect(rows.locator('[data-testid="todo-title"]')).toHaveText(['Active A', 'Done B']);
      await expect(rows.nth(0)).toHaveClass('');
      await expect(rows.nth(0).locator('input.toggle')).not.toBeChecked();
      await expect(rows.nth(1)).toHaveClass('completed');
      await expect(rows.nth(1).locator('input.toggle')).toBeChecked();
      await expect(selectedLink).toHaveCount(1);
      await expect(selectedLink).toHaveText('All');
      await expect(tab.locator('ul.filters a')).toHaveText(['All', 'Active', 'Completed']);
      await expect(tab.locator('[data-testid="todo-count"]')).toHaveText('1 item left');
      await expect(tab.locator('#toggle-all')).not.toBeChecked();
      await expect(tab.locator('button.clear-completed')).toBeVisible();

      // 3. No todo data is lost: shared storage still matches the seeded array.
      expect(await tab.evaluate(() => localStorage.getItem('react-todos'))).toBe(seededStorage);
      const stored = await tab.evaluate(() => JSON.parse(localStorage.getItem('react-todos') ?? 'null'));
      expect(stored).toHaveLength(2);
      expect(stored.map((t: { title: string }) => t.title)).toEqual(['Active A', 'Done B']);
      expect(stored.map((t: { completed: boolean }) => t.completed)).toEqual([false, true]);
    };

    // 1. Open a new tab in the same browser context directly at #/bogus.
    const tabBogus = await context.newPage();
    tabBogus.on('pageerror', (error) => tabErrors.push(error));
    await tabBogus.goto('https://demo.playwright.dev/todomvc/#/bogus');
    // 2. Inspect URL, visible rows, selected link, counter, and errors.
    await verifyTab(tabBogus, '#/bogus');
    expect(tabErrors).toEqual([]);

    // 3. Open another tab at #/ACTIVE; inspect the same.
    const tabUpper = await context.newPage();
    tabUpper.on('pageerror', (error) => tabErrors.push(error));
    await tabUpper.goto('https://demo.playwright.dev/todomvc/#/ACTIVE');
    await verifyTab(tabUpper, '#/ACTIVE');

    // 4. Open another tab at #/active/; inspect the same.
    const tabTrailing = await context.newPage();
    tabTrailing.on('pageerror', (error) => tabErrors.push(error));
    await tabTrailing.goto('https://demo.playwright.dev/todomvc/#/active/');
    await verifyTab(tabTrailing, '#/active/');

    // 3. No uncaught errors occur and no todo data is lost.
    // (The benign favicon.ico 404 console entry is ignored; only uncaught page errors count.)
    expect(tabErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
    expect(await page.evaluate(() => localStorage.getItem('react-todos'))).toBe(seededStorage);

    await tabBogus.close();
    await tabUpper.close();
    await tabTrailing.close();
  });
});
