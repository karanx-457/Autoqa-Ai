// spec: specs/todo-test-plan.md
import { test, expect } from '@playwright/test';

test.describe('Filters and Hash Routing', () => {
  test('[Edge] Toggle-all works from an empty filtered list and can reveal todos', async ({ page }) => {
    // Precondition: fresh state; add Active A, Done B, Active C; complete Done B;
    // click Active (shows Active A and Active C).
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

    // 1. Click the checkbox on Active A and then on Active C so all three todos are completed.
    await rowByTitle('Active A').locator('input.toggle').click();
    await expect(rows).toHaveCount(1);
    await expect(rows.locator('[data-testid="todo-title"]')).toHaveText(['Active C']);
    await rowByTitle('Active C').locator('input.toggle').click();

    // 2. Inspect the empty Active view, toggle-all, counter, and Clear button.
    // 1. After step 1: zero rows visible; #toggle-all is checked; counter reads 0 items left;
    //    Clear completed is visible; URL still #/active, Active selected.
    await expect(rows).toHaveCount(0);
    await expect(page.locator('.todo-list li')).toHaveCount(0);
    await expect(toggleAll).toBeChecked();
    await expect(counter).toHaveText('0 items left');
    await expect(clear).toBeVisible();
    await expect(page).toHaveURL('https://demo.playwright.dev/todomvc/#/active');
    await expect(selectedLink).toHaveCount(1);
    await expect(selectedLink).toHaveText('Active');
    await expect(page.locator('.main')).toBeVisible();
    await expect(page.locator('.footer')).toBeVisible();

    // 3. Click #toggle-all.
    await toggleAll.click();

    // 4. Inspect visible rows, counter, Clear button, toggle-all, URL, and selected link.
    // 2. After clicking #toggle-all: all three todos become active and all three appear in order
    //    Active A, Done B, Active C with empty classes.
    await expect(rows).toHaveCount(3);
    await expect(rows.locator('[data-testid="todo-title"]')).toHaveText(['Active A', 'Done B', 'Active C']);
    for (let i = 0; i < 3; i++) {
      await expect(rows.nth(i)).toHaveClass('');
      await expect(rows.nth(i).locator('input.toggle')).not.toBeChecked();
    }

    // 3. Counter reads 3 items left; Clear completed disappears; #toggle-all is unchecked;
    //    URL stays #/active; Active stays selected.
    await expect(counter).toHaveText('3 items left');
    await expect(clear).toHaveCount(0);
    await expect(toggleAll).not.toBeChecked();
    await expect(page).toHaveURL('https://demo.playwright.dev/todomvc/#/active');
    await expect(selectedLink).toHaveCount(1);
    await expect(selectedLink).toHaveText('Active');

    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('react-todos') ?? 'null'));
    expect(stored.map((t: { title: string }) => t.title)).toEqual(['Active A', 'Done B', 'Active C']);
    expect(stored.map((t: { completed: boolean }) => t.completed)).toEqual([false, false, false]);
    expect(pageErrors).toEqual([]);
  });
});
