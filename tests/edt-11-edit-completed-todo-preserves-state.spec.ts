// spec: specs/todo-test-plan.md
import { test, expect } from '@playwright/test';

test.describe('Editing', () => {
  test('[Edge] Editing a completed todo preserves its completed state', async ({ page }) => {
    // Fresh state: clear storage and reload.
    // Precondition: add Active Task, Completed Task; complete Completed Task.
    await page.goto('https://demo.playwright.dev/todomvc/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    const newTodo = page.locator('input.new-todo');
    for (const title of ['Active Task', 'Completed Task']) {
      await newTodo.fill(title);
      await newTodo.press('Enter');
    }
    const rows = page.locator('li[data-testid="todo-item"]');
    await expect(rows).toHaveCount(2);
    const activeRow = rows.nth(0);
    const completedRow = rows.nth(1);
    const completedToggle = completedRow.locator('input.toggle');
    await completedToggle.click();
    await expect(completedRow).toHaveClass('completed');
    await expect(completedToggle).toBeChecked();
    await expect(page.locator('[data-testid="todo-count"]')).toHaveText('1 item left');

    // 1. Double-click Completed Task.
    const edit = completedRow.locator('input.edit');
    await completedRow.locator('[data-testid="todo-title"]').dblclick();
    await expect(completedRow).toHaveClass('completed editing');
    await expect(edit).toHaveValue('Completed Task');
    await expect(edit).toBeFocused();

    // 2. Replace its value with Completed & <edited> (padded with spaces) and press Enter.
    await edit.fill('  Completed & <edited>  ');
    await expect(edit).toHaveValue('  Completed & <edited>  ');
    await edit.press('Enter');

    // 3. Inspect title, row classes, checkbox, counter, and storage.
    // 1. Title is Completed & <edited>; no <edited> markup element is created.
    const titleLabel = completedRow.locator('[data-testid="todo-title"]');
    await expect(titleLabel).toHaveText('Completed & <edited>');
    await expect(page.locator('edited')).toHaveCount(0);
    await expect(titleLabel.locator('edited')).toHaveCount(0);
    await expect(titleLabel.locator('*')).toHaveCount(0);

    // 2. Row has class completed (and not editing); its checkbox remains checked.
    await expect(completedRow).toHaveCount(1);
    await expect(completedRow).not.toHaveClass(/editing/);
    await expect(completedRow).toHaveClass('completed');
    await expect(completedToggle).toBeChecked();
    await expect(activeRow).toHaveClass('');
    await expect(activeRow.locator('[data-testid="todo-title"]')).toHaveText('Active Task');

    // 3. Counter remains 1 item left; storage shows that item completed: true
    //    with the updated title.
    await expect(page.locator('[data-testid="todo-count"]')).toHaveText('1 item left');
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('react-todos') ?? 'null'));
    expect(stored).toHaveLength(2);
    expect(stored.map((t: { title: string }) => t.title)).toEqual(['Active Task', 'Completed & <edited>']);
    expect(stored.map((t: { completed: boolean }) => t.completed)).toEqual([false, true]);
  });
});
