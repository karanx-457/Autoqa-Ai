// spec: specs/todo-test-plan.md
import { test, expect } from '@playwright/test';

test.describe('Editing', () => {
  test('[Positive] Blurring the edit field saves and trims whitespace', async ({ page }) => {
    // Precondition: fresh state; add First Task and Second Task; double-click First Task.
    await page.goto('https://demo.playwright.dev/todomvc/');
    const newTodo = page.locator('input.new-todo');
    for (const title of ['First Task', 'Second Task']) {
      await newTodo.fill(title);
      await newTodo.press('Enter');
    }
    const rows = page.locator('li[data-testid="todo-item"]');
    const firstRow = rows.nth(0);
    await firstRow.locator('[data-testid="todo-title"]').dblclick();
    const edit = firstRow.locator('input.edit');
    await expect(firstRow).toHaveClass('editing');

    // 1. Replace the edit field value with "  Blur Save With Spaces  ".
    await edit.fill('  Blur Save With Spaces  ');
    await expect(edit).toHaveValue('  Blur Save With Spaces  ');

    // 2. Click the todos heading to blur the field.
    await page.locator('.todoapp header h1').click();

    // 3. Inspect rows, focus, and storage.
    // 1. Title becomes Blur Save With Spaces (leading/trailing spaces removed).
    await expect(firstRow.locator('[data-testid="todo-title"]')).toHaveText('Blur Save With Spaces');
    await expect(rows.nth(1).locator('[data-testid="todo-title"]')).toHaveText('Second Task');

    // 2. Row exits editing; view visible; edit hidden; counter stays 2 items left.
    await expect(firstRow).not.toHaveClass(/editing/);
    await expect(firstRow).toHaveClass('');
    await expect(firstRow.locator('.view')).toBeVisible();
    await expect(edit).toBeHidden();
    await expect(page.locator('[data-testid="todo-count"]')).toHaveText('2 items left');

    // 3. Storage title is trimmed; focus is on BODY.
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('react-todos') ?? 'null'));
    expect(stored).toHaveLength(2);
    expect(stored.map((t: { title: string }) => t.title)).toEqual(['Blur Save With Spaces', 'Second Task']);
    await expect(page.locator('body')).toBeFocused();
    expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true);
  });
});
