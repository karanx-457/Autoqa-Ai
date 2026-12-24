// spec: specs/todo-test-plan.md
import { test, expect } from '@playwright/test';

test.describe('Empty States and Clear-All Lifecycle', () => {
  test('[Edge] Clearing all completed from All view leaves the bare shell; adding afterward restores the app', async ({ page }) => {
    // Precondition: fresh state; add A, B; click #toggle-all so both are completed.
    await page.goto('https://demo.playwright.dev/todomvc/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    const newTodo = page.locator('input.new-todo');
    const rows = page.locator('li[data-testid="todo-item"]');
    const counter = page.locator('[data-testid="todo-count"]');
    const selectedLink = page.locator('ul.filters a.selected');
    const clear = page.locator('button.clear-completed');
    for (const title of ['A', 'B']) {
      await newTodo.fill(title);
      await newTodo.press('Enter');
    }
    await page.locator('#toggle-all').click();
    await expect(rows).toHaveCount(2);
    await expect(clear).toBeVisible();

    // 1. Click Clear completed.
    await clear.click();

    // 2. Inspect hash, rows, main/footer, page text, focus, and storage.
    // 1. After clearing: zero rows; .main and .footer absent; no empty-state text;
    //    hash stays #/; focus on BODY; storage is [].
    await expect(rows).toHaveCount(0);
    await expect(page.locator('.todo-list li')).toHaveCount(0);
    await expect(page.locator('.main')).toHaveCount(0);
    await expect(page.locator('.footer')).toHaveCount(0);
    await expect(page.locator('ul.filters')).toHaveCount(0);
    await expect(clear).toHaveCount(0);
    await expect(counter).toHaveCount(0);
    const appText = await page.locator('.todoapp').innerText();
    expect(appText).not.toMatch(/no todos|nothing to do|no completed|empty/i);
    await expect(page).toHaveURL('https://demo.playwright.dev/todomvc/#/');
    await expect.poll(() => page.evaluate(() => document.activeElement === document.body)).toBe(true);
    expect(await page.evaluate(() => localStorage.getItem('react-todos'))).toBe('[]');

    // 3. Type Fresh Start in the new-todo field and press Enter.
    await newTodo.fill('Fresh Start');
    await newTodo.press('Enter');

    // 4. Inspect rows, class, counter, selected link, toggle-all, and Clear button.
    // 2. After adding: one active row Fresh Start with empty class and unchecked toggle;
    //    counter 1 item left; .main/.footer return; All selected; #toggle-all unchecked;
    //    Clear completed absent.
    await expect(rows).toHaveCount(1);
    await expect(rows.locator('[data-testid="todo-title"]')).toHaveText(['Fresh Start']);
    await expect(rows.nth(0)).toHaveClass('');
    await expect(rows.nth(0).locator('input.toggle')).not.toBeChecked();
    await expect(counter).toHaveText('1 item left');
    await expect(page.locator('.main')).toHaveCount(1);
    await expect(page.locator('.footer')).toHaveCount(1);
    await expect(page.locator('.main')).toBeVisible();
    await expect(page.locator('.footer')).toBeVisible();
    await expect(selectedLink).toHaveCount(1);
    await expect(selectedLink).toHaveText('All');
    await expect(page.locator('#toggle-all')).not.toBeChecked();
    await expect(clear).toHaveCount(0);
    await expect(page).toHaveURL('https://demo.playwright.dev/todomvc/#/');
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('react-todos') ?? 'null'));
    expect(stored).toHaveLength(1);
    expect(stored[0].title).toBe('Fresh Start');
    expect(stored[0].completed).toBe(false);
  });
});
