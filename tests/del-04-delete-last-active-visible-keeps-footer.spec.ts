// spec: specs/todo-test-plan.md
import { test, expect } from '@playwright/test';

test.describe('Deletion', () => {
  test('[Edge] Deleting the last visible Active todo when hidden completed todos exist leaves the footer and controls', async ({ page }) => {
    // Precondition: fresh state; add Only Active, Hidden Done; complete Hidden Done; click Active.
    await page.goto('https://demo.playwright.dev/todomvc/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    const newTodo = page.locator('input.new-todo');
    const rows = page.locator('li[data-testid="todo-item"]');
    const counter = page.locator('[data-testid="todo-count"]');
    const rowByTitle = (title: string) =>
      rows.filter({ has: page.locator('[data-testid="todo-title"]', { hasText: new RegExp('^' + title + '$') }) });
    for (const title of ['Only Active', 'Hidden Done']) {
      await newTodo.fill(title);
      await newTodo.press('Enter');
    }
    await rowByTitle('Hidden Done').locator('input.toggle').click();
    await page.getByRole('link', { name: 'Active', exact: true }).click();
    await expect(page).toHaveURL('https://demo.playwright.dev/todomvc/#/active');
    await expect(rows).toHaveCount(1);
    await expect(rows.locator('[data-testid="todo-title"]')).toHaveText(['Only Active']);
    await expect(page.locator('ul.filters a.selected')).toHaveText('Active');

    // 1. Hover the visible Only Active row and click its Delete button.
    const onlyActive = rowByTitle('Only Active');
    await onlyActive.hover();
    const destroy = onlyActive.locator('button.destroy');
    await expect(destroy).toBeVisible();
    await expect(destroy).toHaveAccessibleName('Delete');
    await destroy.click();

    // 2. Inspect URL, rows, main/footer, selected filter, counter, toggle-all, Clear button, and storage.
    // 1. URL stays #/active; Active remains selected; zero rows are rendered.
    await expect(page).toHaveURL('https://demo.playwright.dev/todomvc/#/active');
    expect(new URL(page.url()).hash).toBe('#/active');
    await expect(page.locator('ul.filters a.selected')).toHaveCount(1);
    await expect(page.locator('ul.filters a.selected')).toHaveText('Active');
    await expect(rows).toHaveCount(0);

    // 2. .main and .footer remain present; no empty-state message.
    await expect(page.locator('.main')).toHaveCount(1);
    await expect(page.locator('.footer')).toHaveCount(1);
    await expect(page.locator('.main')).toBeVisible();
    await expect(page.locator('.footer')).toBeVisible();
    const appText = await page.locator('.todoapp').innerText();
    expect(appText).not.toMatch(/no todos|nothing to do|no active|empty/i);

    // 3. Counter reads 0 items left; #toggle-all is checked; Clear completed is visible.
    await expect(counter).toHaveText('0 items left');
    await expect(counter.locator('strong')).toHaveText('0');
    await expect(page.locator('#toggle-all')).toBeChecked();
    const clear = page.locator('button.clear-completed');
    await expect(clear).toHaveCount(1);
    await expect(clear).toBeVisible();
    await expect(clear).toHaveText('Clear completed');

    // 4. Storage contains only Hidden Done, completed: true.
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('react-todos') ?? 'null'));
    expect(stored).toHaveLength(1);
    expect(stored[0].title).toBe('Hidden Done');
    expect(stored[0].completed).toBe(true);
  });
});
