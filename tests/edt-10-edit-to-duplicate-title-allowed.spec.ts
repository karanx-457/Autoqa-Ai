// spec: specs/todo-test-plan.md
import { test, expect } from '@playwright/test';

test.describe('Editing', () => {
  test('[Edge] Editing a title to match another todo is allowed', async ({ page }) => {
    // Fresh state: clear storage and reload. Precondition: add Alpha, Beta, Gamma.
    await page.goto('https://demo.playwright.dev/todomvc/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    const newTodo = page.locator('input.new-todo');
    for (const title of ['Alpha', 'Beta', 'Gamma']) {
      await newTodo.fill(title);
      await newTodo.press('Enter');
    }
    const rows = page.locator('li[data-testid="todo-item"]');
    await expect(rows).toHaveCount(3);
    const firstRow = rows.nth(0);
    const edit = firstRow.locator('input.edit');

    // 1. Double-click Alpha, replace the value with Beta, and press Enter.
    await firstRow.locator('[data-testid="todo-title"]').dblclick();
    await expect(firstRow).toHaveClass('editing');
    await expect(edit).toHaveValue('Alpha');
    await expect(edit).toBeFocused();
    await edit.fill('Beta');
    await expect(edit).toHaveValue('Beta');
    await edit.press('Enter');

    // 2. Inspect all rows and storage.
    // 1. Titles in order are Beta, Beta, Gamma; both Beta rows remain separate list items.
    await expect(rows).toHaveCount(3);
    await expect(page.locator('ul.todo-list > li')).toHaveCount(3);
    await expect(rows.locator('[data-testid="todo-title"]')).toHaveText(['Beta', 'Beta', 'Gamma']);
    await expect(rows.nth(0).locator('[data-testid="todo-title"]')).toBeVisible();
    await expect(rows.nth(1).locator('[data-testid="todo-title"]')).toBeVisible();
    await expect(rows.nth(2).locator('[data-testid="todo-title"]')).toBeVisible();
    await expect(page.locator('li.editing')).toHaveCount(0);

    // 2. Counter reads 3 items left; storage has three objects with titles Beta, Beta, Gamma
    //    and distinct IDs.
    await expect(page.locator('[data-testid="todo-count"]')).toHaveText('3 items left');
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('react-todos') ?? 'null'));
    expect(stored).toHaveLength(3);
    expect(stored.map((t: { title: string }) => t.title)).toEqual(['Beta', 'Beta', 'Gamma']);
    expect(new Set(stored.map((t: { id: string }) => t.id)).size).toBe(3);
    expect(stored.map((t: { completed: boolean }) => t.completed)).toEqual([false, false, false]);
  });
});
