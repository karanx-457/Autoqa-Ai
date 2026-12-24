// spec: specs/todo-test-plan.md
import { test, expect } from '@playwright/test';

test.describe('Counter and Clear Completed', () => {
  test('[Edge] Clear completed from Active view removes hidden completed todos only', async ({ page }) => {
    // Precondition: fresh state; add Active A, Done B, Active C, Done D;
    // complete Done B and Done D; click Active.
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
    await page.getByRole('link', { name: 'Active', exact: true }).click();
    await expect(page).toHaveURL('https://demo.playwright.dev/todomvc/#/active');

    // 1. Confirm only Active A and Active C are visible and Clear completed is present.
    const clear = page.locator('button.clear-completed');
    await expect(rows).toHaveCount(2);
    await expect(rows.locator('[data-testid="todo-title"]')).toHaveText(['Active A', 'Active C']);
    await expect(clear).toBeVisible();

    // 2. Click Clear completed.
    await clear.click();

    // 3. Inspect visible rows, counter, Clear button, selected filter, and storage.
    // 1. Visible rows remain Active A, Active C in that order; no new row disappears.
    await expect(rows).toHaveCount(2);
    await expect(rows.locator('[data-testid="todo-title"]')).toHaveText(['Active A', 'Active C']);
    for (let i = 0; i < 2; i++) {
      await expect(rows.nth(i)).toHaveClass('');
      await expect(rows.nth(i).locator('input.toggle')).not.toBeChecked();
    }

    // 2. URL stays #/active; Active remains selected.
    await expect(page).toHaveURL('https://demo.playwright.dev/todomvc/#/active');
    await expect(page.locator('ul.filters a.selected')).toHaveCount(1);
    await expect(page.locator('ul.filters a.selected')).toHaveText('Active');

    // 3. Counter remains 2 items left; Clear completed disappears.
    await expect(counter).toHaveText('2 items left');
    await expect(clear).toHaveCount(0);

    // 4. Storage contains only Active A and Active C, both completed: false;
    //    hidden completed items are gone.
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('react-todos') ?? 'null'));
    expect(stored).toHaveLength(2);
    expect(stored.map((t: { title: string }) => t.title)).toEqual(['Active A', 'Active C']);
    expect(stored.map((t: { completed: boolean }) => t.completed)).toEqual([false, false]);
  });
});
