// spec: specs/todo-test-plan.md
import { test, expect } from '@playwright/test';

test.describe('Editing', () => {
  test('[Edge] Very long and HTML-like replacement text is saved literally during editing', async ({ page }) => {
    // Fresh state: clear storage and reload.
    // Precondition: add Editable Task.
    await page.goto('https://demo.playwright.dev/todomvc/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    const newTodo = page.locator('input.new-todo');
    await newTodo.fill('Editable Task');
    await newTodo.press('Enter');
    const rows = page.locator('li[data-testid="todo-item"]');
    await expect(rows).toHaveCount(1);
    const row = rows.first();
    const titleLabel = row.locator('[data-testid="todo-title"]');
    await expect(titleLabel).toHaveText('Editable Task');

    // 1. Double-click Editable Task.
    await titleLabel.dblclick();
    const edit = row.locator('input.edit');
    await expect(row).toHaveClass('editing');
    await expect(edit).toBeFocused();
    await expect(edit).toHaveValue('Editable Task');

    // 2. Replace value with 500 E characters and press Enter.
    const longText = 'E'.repeat(500);
    await edit.fill(longText);
    await expect(edit).toHaveValue(longText);
    await edit.press('Enter');

    // 3. Inspect title length and storage.
    // 1. After step 2, the title is exactly 500 E characters; stored title length is 500.
    await expect(row).not.toHaveClass(/editing/);
    await expect(titleLabel).toHaveText(longText);
    await expect(rows).toHaveCount(1);
    await expect(page.locator('[data-testid="todo-count"]')).toHaveText('1 item left');
    const longTitleInfo = await titleLabel.evaluate((el) => ({
      length: (el.textContent ?? '').length,
      allE: /^E{500}$/.test(el.textContent ?? ''),
    }));
    expect(longTitleInfo).toEqual({ length: 500, allE: true });
    let stored = await page.evaluate(() =>
      JSON.parse(localStorage.getItem('react-todos') ?? 'null')
    );
    expect(stored).toHaveLength(1);
    expect(stored[0].title.length).toBe(500);
    expect(stored[0].title).toBe(longText);

    // 4. Double-click the row again, replace value with Special <b>&</b> 😀 text, and press Enter.
    const specialText = 'Special <b>&</b> 😀 text';
    await titleLabel.dblclick();
    await expect(row).toHaveClass('editing');
    await expect(edit).toBeFocused();
    await expect(edit).toHaveValue(longText);
    await edit.fill(specialText);
    await expect(edit).toHaveValue(specialText);
    await edit.press('Enter');

    // 5. Inspect displayed title, nested b elements in the label, and storage.
    // 2. After step 4, the title displays literally as Special <b>&</b> 😀 text.
    await expect(row).not.toHaveClass(/editing/);
    await expect(titleLabel).toHaveText(specialText);

    // 3. No nested b element exists inside the title label; stored title matches the literal input.
    await expect(titleLabel.locator('b')).toHaveCount(0);
    await expect(titleLabel.locator('*')).toHaveCount(0);
    await expect(page.locator('.todo-list b')).toHaveCount(0);
    await expect(page.locator('[data-testid="todo-count"]')).toHaveText('1 item left');
    stored = await page.evaluate(() => JSON.parse(localStorage.getItem('react-todos') ?? 'null'));
    expect(stored).toHaveLength(1);
    expect(stored[0].title).toBe(specialText);
    expect(stored[0].completed).toBe(false);
  });
});
