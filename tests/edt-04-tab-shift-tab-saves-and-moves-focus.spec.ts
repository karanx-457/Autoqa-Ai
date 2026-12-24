// spec: specs/todo-test-plan.md
import { test, expect } from '@playwright/test';

test.describe('Editing', () => {
  test('[Positive] Tab and Shift+Tab save an edit and move focus forward/backward', async ({ page }) => {
    // Precondition: fresh state; add One, Two, Three.
    await page.goto('https://demo.playwright.dev/todomvc/');
    const newTodo = page.locator('input.new-todo');
    for (const title of ['One', 'Two', 'Three']) {
      await newTodo.fill(title);
      await newTodo.press('Enter');
    }
    const rows = page.locator('li[data-testid="todo-item"]');
    const oneRow = rows.nth(0);
    const twoRow = rows.nth(1);
    const threeRow = rows.nth(2);

    // 1. Double-click Two, replace value with Two Edited, and press Tab.
    await twoRow.locator('[data-testid="todo-title"]').dblclick();
    const twoEdit = twoRow.locator('input.edit');
    await expect(twoRow).toHaveClass('editing');
    await twoEdit.fill('Two Edited');
    await page.keyboard.press('Tab');

    // 2. Inspect titles and active element.
    // 1. Two becomes Two Edited, edit mode exits, and focus moves to the Toggle Todo checkbox of the third row (Three).
    await expect(twoRow.locator('[data-testid="todo-title"]')).toHaveText('Two Edited');
    await expect(twoRow).not.toHaveClass(/editing/);
    await expect(twoRow.locator('.view')).toBeVisible();
    await expect(twoEdit).toBeHidden();
    await expect(threeRow.locator('input.toggle')).toBeFocused();
    await expect(threeRow.locator('[data-testid="todo-title"]')).toHaveText('Three');

    // 3. Double-click One, replace value with One Edited, and press Shift+Tab.
    await oneRow.locator('[data-testid="todo-title"]').dblclick();
    const oneEdit = oneRow.locator('input.edit');
    await expect(oneRow).toHaveClass('editing');
    await oneEdit.fill('One Edited');
    await page.keyboard.press('Shift+Tab');

    // 4. Inspect titles and active element.
    // 2. One then becomes One Edited, edit mode exits, and focus moves backward to #toggle-all.
    await expect(oneRow.locator('[data-testid="todo-title"]')).toHaveText('One Edited');
    await expect(oneRow).not.toHaveClass(/editing/);
    await expect(oneEdit).toBeHidden();
    await expect(page.locator('#toggle-all')).toBeFocused();

    // 3. Both edits persist in storage; remaining title Three is unchanged.
    await expect(rows.locator('[data-testid="todo-title"]')).toHaveText(['One Edited', 'Two Edited', 'Three']);
    await expect(rows).toHaveCount(3);
    await expect(page.locator('[data-testid="todo-count"]')).toHaveText('3 items left');
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('react-todos') ?? 'null'));
    expect(stored.map((t: { title: string }) => t.title)).toEqual(['One Edited', 'Two Edited', 'Three']);
    expect(stored.map((t: { completed: boolean }) => t.completed)).toEqual([false, false, false]);
  });
});
