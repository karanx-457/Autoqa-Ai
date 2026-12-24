// spec: specs/todo-test-plan.md
import { test, expect } from '@playwright/test';

test.describe('Counter and Clear Completed', () => {
  test('[Edge] Clear completed from Completed view leaves an empty filtered list while active todos remain', async ({ page }) => {
    // Precondition: fresh state; add Active A, Done B, Active C, Done D;
    // complete Done B and Done D; click Completed.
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
    await page.getByRole('link', { name: 'Completed', exact: true }).click();
    await expect(page).toHaveURL('https://demo.playwright.dev/todomvc/#/completed');

    // 1. Confirm only Done B and Done D are visible.
    const clear = page.locator('button.clear-completed');
    await expect(rows).toHaveCount(2);
    await expect(rows.locator('[data-testid="todo-title"]')).toHaveText(['Done B', 'Done D']);
    await expect(clear).toBeVisible();

    // 2. Click Clear completed.
    await clear.click();

    // 3. Inspect rows, main/footer, selected filter, counter, toggle-all, Clear button, and storage.
    // 1. Zero todo rows are rendered.
    await expect(rows).toHaveCount(0);

    // 2. URL stays #/completed; Completed remains selected;
    //    .main and .footer remain present with no empty-state text.
    await expect(page).toHaveURL('https://demo.playwright.dev/todomvc/#/completed');
    await expect(page.locator('ul.filters a.selected')).toHaveCount(1);
    await expect(page.locator('ul.filters a.selected')).toHaveText('Completed');
    await expect(page.locator('.main')).toHaveCount(1);
    await expect(page.locator('.footer')).toHaveCount(1);
    await expect(page.locator('.main')).toBeVisible();
    await expect(page.locator('.footer')).toBeVisible();
    const appText = await page.locator('.todoapp').innerText();
    expect(appText).not.toMatch(/no todos|nothing to do|no completed|empty/i);

    // 3. Counter reads 2 items left; Clear completed disappears; #toggle-all is unchecked.
    await expect(counter).toHaveText('2 items left');
    await expect(clear).toHaveCount(0);
    await expect(page.locator('#toggle-all')).not.toBeChecked();

    // 4. Storage contains only Active A and Active C, both active.
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('react-todos') ?? 'null'));
    expect(stored).toHaveLength(2);
    expect(stored.map((t: { title: string }) => t.title)).toEqual(['Active A', 'Active C']);
    expect(stored.map((t: { completed: boolean }) => t.completed)).toEqual([false, false]);
  });
});
