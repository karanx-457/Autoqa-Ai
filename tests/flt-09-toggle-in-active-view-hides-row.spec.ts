// spec: specs/todo-test-plan.md
import { test, expect } from '@playwright/test';

test.describe('Filters and Hash Routing', () => {
  test('[Edge] Toggling a todo in Active view makes it disappear while keeping route and selection', async ({ page }) => {
    // Precondition: fresh state; add Active A, Done B, Active C; complete Done B;
    // click Active (shows Active A, Active C).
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
    const rowByTitle = (title: string) =>
      rows.filter({ has: page.locator('[data-testid="todo-title"]', { hasText: new RegExp('^' + title + '$') }) });
    for (const title of ['Active A', 'Done B', 'Active C']) {
      await newTodo.fill(title);
      await newTodo.press('Enter');
    }
    await rowByTitle('Done B').locator('input.toggle').click();
    await page.getByRole('link', { name: 'Active', exact: true }).click();
    await expect(page).toHaveURL('https://demo.playwright.dev/todomvc/#/active');
    await expect(selectedLink).toHaveText('Active');
    await expect(rows).toHaveCount(2);
    await expect(rows.locator('[data-testid="todo-title"]')).toHaveText(['Active A', 'Active C']);

    // 1. Click the checkbox on Active A.
    await rowByTitle('Active A').locator('input.toggle').click();

    // 2. Inspect URL, visible rows, selected link, counter, toggle-all, Clear button, and storage.
    // 1. Active A disappears from the Active list; only Active C remains visible.
    await expect(rows).toHaveCount(1);
    await expect(rows.locator('[data-testid="todo-title"]')).toHaveText(['Active C']);
    await expect(rows.nth(0)).toBeVisible();
    await expect(rows.nth(0)).toHaveClass('');
    await expect(rows.nth(0).locator('input.toggle')).not.toBeChecked();

    // 2. URL stays #/active; Active stays selected.
    await expect(page).toHaveURL('https://demo.playwright.dev/todomvc/#/active');
    await expect(selectedLink).toHaveCount(1);
    await expect(selectedLink).toHaveText('Active');

    // 3. Counter reads 1 item left; #toggle-all stays unchecked; Clear completed is visible;
    //    .main/.footer remain.
    await expect(counter).toHaveText('1 item left');
    await expect(toggleAll).toBeVisible();
    await expect(toggleAll).not.toBeChecked();
    await expect(clear).toBeVisible();
    await expect(page.locator('.main')).toBeVisible();
    await expect(page.locator('.footer')).toBeVisible();

    // 4. Storage shows Active A completed: true, Active C false, Done B true.
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('react-todos') ?? 'null'));
    expect(stored).toHaveLength(3);
    const completedByTitle = Object.fromEntries(
      stored.map((t: { title: string; completed: boolean }) => [t.title, t.completed]),
    );
    expect(completedByTitle).toEqual({ 'Active A': true, 'Done B': true, 'Active C': false });
    expect(pageErrors).toEqual([]);
  });
});
