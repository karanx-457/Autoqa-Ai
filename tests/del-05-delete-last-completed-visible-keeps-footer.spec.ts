// spec: specs/todo-test-plan.md
import { test, expect } from '@playwright/test';

test.describe('Deletion', () => {
  test('[Edge] Deleting the last visible Completed todo when hidden active todos exist leaves the footer and counter', async ({ page }) => {
    // Precondition: fresh state; add Hidden Active, Only Done; complete Only Done; click Completed.
    await page.goto('https://demo.playwright.dev/todomvc/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    const newTodo = page.locator('input.new-todo');
    const rows = page.locator('li[data-testid="todo-item"]');
    const counter = page.locator('[data-testid="todo-count"]');
    const rowByTitle = (title: string) =>
      rows.filter({ has: page.locator('[data-testid="todo-title"]', { hasText: new RegExp('^' + title + '$') }) });
    for (const title of ['Hidden Active', 'Only Done']) {
      await newTodo.fill(title);
      await newTodo.press('Enter');
    }
    await rowByTitle('Only Done').locator('input.toggle').click();
    await page.getByRole('link', { name: 'Completed', exact: true }).click();
    await expect(page).toHaveURL('https://demo.playwright.dev/todomvc/#/completed');
    await expect(rows).toHaveCount(1);
    await expect(rows.locator('[data-testid="todo-title"]')).toHaveText(['Only Done']);
    await expect(page.locator('ul.filters a.selected')).toHaveText('Completed');

    // 1. Hover the visible Only Done row and click its Delete button.
    const onlyDone = rowByTitle('Only Done');
    await onlyDone.hover();
    const destroy = onlyDone.locator('button.destroy');
    await expect(destroy).toBeVisible();
    await expect(destroy).toHaveAccessibleName('Delete');
    await destroy.click();

    // 2. Inspect URL, rows, main/footer, selected filter, counter, toggle-all, Clear button, and storage.
    // 1. URL stays #/completed; Completed remains selected; zero rows are rendered.
    await expect(page).toHaveURL('https://demo.playwright.dev/todomvc/#/completed');
    expect(new URL(page.url()).hash).toBe('#/completed');
    await expect(page.locator('ul.filters a.selected')).toHaveCount(1);
    await expect(page.locator('ul.filters a.selected')).toHaveText('Completed');
    await expect(rows).toHaveCount(0);

    // 2. .main and .footer remain present; no empty-state message.
    await expect(page.locator('.main')).toHaveCount(1);
    await expect(page.locator('.footer')).toHaveCount(1);
    await expect(page.locator('.main')).toBeVisible();
    await expect(page.locator('.footer')).toBeVisible();
    const appText = await page.locator('.todoapp').innerText();
    expect(appText).not.toMatch(/no todos|nothing to do|no completed|empty/i);

    // 3. Counter reads 1 item left; #toggle-all is unchecked; Clear completed is absent.
    await expect(counter).toHaveText('1 item left');
    await expect(counter.locator('strong')).toHaveText('1');
    await expect(page.locator('#toggle-all')).toHaveCount(1);
    await expect(page.locator('#toggle-all')).not.toBeChecked();
    await expect(page.locator('button.clear-completed')).toHaveCount(0);

    // 4. Storage contains only Hidden Active, completed: false.
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('react-todos') ?? 'null'));
    expect(stored).toHaveLength(1);
    expect(stored[0].title).toBe('Hidden Active');
    expect(stored[0].completed).toBe(false);
  });
});
