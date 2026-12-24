// spec: specs/todo-test-plan.md
import { test, expect } from '@playwright/test';

test.describe('Editing', () => {
  test('[Edge] Starting to edit another row saves the first row\'s pending edit', async ({ page }) => {
    // Fresh state: clear storage and reload.
    // Precondition: add Alpha, Beta, Gamma.
    await page.goto('https://demo.playwright.dev/todomvc/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    const newTodo = page.locator('input.new-todo');
    for (const title of ['Alpha', 'Beta', 'Gamma']) {
      await newTodo.fill(title);
      await newTodo.press('Enter');
    }
    const rows = page.locator('li[data-testid="todo-item"]');
    const alphaRow = rows.nth(0);
    const betaRow = rows.nth(1);
    const gammaRow = rows.nth(2);
    await expect(rows).toHaveCount(3);
    await expect(rows.locator('[data-testid="todo-title"]')).toHaveText(['Alpha', 'Beta', 'Gamma']);

    // 1. Double-click Alpha, replace value with Alpha changed before switch (do not press Enter).
    await alphaRow.locator('[data-testid="todo-title"]').dblclick();
    const alphaEdit = alphaRow.locator('input.edit');
    await expect(alphaRow).toHaveClass('editing');
    await expect(alphaEdit).toBeFocused();
    await alphaEdit.fill('Alpha changed before switch');
    await expect(alphaEdit).toHaveValue('Alpha changed before switch');
    await expect(alphaRow.locator('[data-testid="todo-title"]')).toHaveText('Alpha');

    // 2. Double-click the title of Gamma.
    await gammaRow.locator('[data-testid="todo-title"]').dblclick();

    // 3. Inspect rows, editing class, storage.
    // 1. Alpha is saved as Alpha changed before switch and exits editing.
    await expect(alphaRow.locator('[data-testid="todo-title"]')).toHaveText('Alpha changed before switch');
    await expect(alphaRow).not.toHaveClass(/editing/);
    await expect(alphaRow.locator('.view')).toBeVisible();
    await expect(alphaEdit).toBeHidden();

    // 2. Gamma gains class editing; only Gamma is editing at that moment; Beta is untouched.
    await expect(gammaRow).toHaveClass('editing');
    const gammaEdit = gammaRow.locator('input.edit');
    await expect(gammaEdit).toBeVisible();
    await expect(gammaEdit).toBeFocused();
    await expect(gammaEdit).toHaveValue('Gamma');
    await expect(page.locator('li[data-testid="todo-item"].editing')).toHaveCount(1);
    await expect(alphaRow).toHaveClass('');
    await expect(betaRow).toHaveClass('');
    await expect(betaRow.locator('[data-testid="todo-title"]')).toHaveText('Beta');
    const storedAfterSwitch = await page.evaluate(() =>
      JSON.parse(localStorage.getItem('react-todos') ?? 'null')
    );
    expect(storedAfterSwitch.map((t: { title: string }) => t.title)).toEqual([
      'Alpha changed before switch',
      'Beta',
      'Gamma',
    ]);

    // 4. Replace Gamma’s edit value with Gamma changed and press Enter.
    await gammaEdit.fill('Gamma changed');
    await gammaEdit.press('Enter');

    // 3. After saving Gamma, titles are Alpha changed before switch, Beta, Gamma changed; storage matches.
    await expect(rows.locator('[data-testid="todo-title"]')).toHaveText([
      'Alpha changed before switch',
      'Beta',
      'Gamma changed',
    ]);
    await expect(page.locator('li[data-testid="todo-item"].editing')).toHaveCount(0);
    await expect(rows).toHaveCount(3);
    await expect(page.locator('[data-testid="todo-count"]')).toHaveText('3 items left');
    const stored = await page.evaluate(() =>
      JSON.parse(localStorage.getItem('react-todos') ?? 'null')
    );
    expect(stored).toHaveLength(3);
    expect(stored.map((t: { title: string }) => t.title)).toEqual([
      'Alpha changed before switch',
      'Beta',
      'Gamma changed',
    ]);
    expect(stored.map((t: { completed: boolean }) => t.completed)).toEqual([false, false, false]);
  });
});
