// spec: specs/todo-test-plan.md
import { test, expect } from '@playwright/test';

test.describe('Filters and Hash Routing', () => {
  test('[Edge] Toggling the only visible completed todo in Completed view hides it and updates the global count', async ({ page }) => {
    // Precondition: fresh state; add Active A, Done B, Active C; complete Done B;
    // click Completed (shows only Done B).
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
    await page.getByRole('link', { name: 'Completed', exact: true }).click();
    await expect(page).toHaveURL('https://demo.playwright.dev/todomvc/#/completed');
    await expect(selectedLink).toHaveText('Completed');
    await expect(rows).toHaveCount(1);
    await expect(rows.locator('[data-testid="todo-title"]')).toHaveText(['Done B']);
    await expect(rows.nth(0)).toHaveClass('completed');
    await expect(rows.nth(0).locator('input.toggle')).toBeChecked();
    await expect(clear).toBeVisible();

    // 1. Click the checkbox on Done B.
    await rowByTitle('Done B').locator('input.toggle').click();

    // 2. Inspect URL, rows, selected link, counter, toggle-all, Clear button, main/footer, and storage.
    // 1. Zero rows are rendered in the Completed view (all three todos are now active).
    await expect(rows).toHaveCount(0);
    await expect(page.locator('.todo-list li')).toHaveCount(0);

    // 2. URL stays #/completed; Completed remains selected; .main and .footer remain;
    //    no empty-state message.
    await expect(page).toHaveURL('https://demo.playwright.dev/todomvc/#/completed');
    await expect(selectedLink).toHaveCount(1);
    await expect(selectedLink).toHaveText('Completed');
    await expect(page.locator('.main')).toHaveCount(1);
    await expect(page.locator('.footer')).toHaveCount(1);
    await expect(page.locator('.main')).toBeVisible();
    await expect(page.locator('.footer')).toBeVisible();
    const appText = await page.locator('.todoapp').innerText();
    expect(appText).not.toMatch(/no todos|nothing to do|no completed|empty/i);

    // 3. Counter reads 3 items left; #toggle-all is unchecked; Clear completed is absent.
    await expect(counter).toHaveText('3 items left');
    await expect(toggleAll).toBeVisible();
    await expect(toggleAll).not.toBeChecked();
    await expect(clear).toHaveCount(0);

    // 4. Storage shows all three todos completed: false.
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('react-todos') ?? 'null'));
    expect(stored).toHaveLength(3);
    expect(stored.map((t: { title: string }) => t.title)).toEqual(['Active A', 'Done B', 'Active C']);
    expect(stored.map((t: { completed: boolean }) => t.completed)).toEqual([false, false, false]);
    expect(pageErrors).toEqual([]);
  });
});
