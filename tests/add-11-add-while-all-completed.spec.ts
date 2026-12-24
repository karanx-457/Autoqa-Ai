// spec: specs/todo-test-plan.md
import { test, expect } from '@playwright/test';

test.describe('Initial State and Adding Todos', () => {
  test('[Edge] Adding a todo while all existing todos are completed creates an active todo and unchecks toggle-all', async ({ page }) => {
    // Precondition: fresh state at the Base URL.
    await page.goto('https://demo.playwright.dev/todomvc/');

    const newTodo = page.locator('input.new-todo');
    const rows = page.locator('li[data-testid="todo-item"]');
    const rowByTitle = (title: string) =>
      rows.filter({ has: page.locator('[data-testid="todo-title"]', { hasText: new RegExp('^' + title + '$') }) });

    // 1. Add "Task A" and "Task B".
    await newTodo.fill('Task A');
    await newTodo.press('Enter');
    await newTodo.fill('Task B');
    await newTodo.press('Enter');

    // 2. Click #toggle-all so both become completed.
    await page.locator('#toggle-all').click();
    await expect(page.locator('#toggle-all')).toBeChecked();
    await expect(rowByTitle('Task A')).toHaveClass('completed');
    await expect(rowByTitle('Task B')).toHaveClass('completed');

    // 3. Add "Task C".
    await newTodo.fill('Task C');
    await newTodo.press('Enter');

    // 4. Inspect rows, classes, counter, toggle-all, Clear button, and storage.
    // 1. Three rows exist: Task A and Task B have class completed with checked toggles;
    //    Task C has empty class with unchecked toggle.
    await expect(rows).toHaveCount(3);
    await expect(rows.locator('[data-testid="todo-title"]')).toHaveText(['Task A', 'Task B', 'Task C']);
    const taskA = rowByTitle('Task A');
    const taskB = rowByTitle('Task B');
    const taskC = rowByTitle('Task C');
    await expect(taskA).toHaveClass('completed');
    await expect(taskA.locator('input.toggle')).toBeChecked();
    await expect(taskB).toHaveClass('completed');
    await expect(taskB.locator('input.toggle')).toBeChecked();
    await expect(taskC).toHaveClass('');
    await expect(taskC.locator('input.toggle')).not.toBeChecked();

    // 2. Counter reads "1 item left"; #toggle-all is unchecked.
    await expect(page.locator('[data-testid="todo-count"]')).toHaveText('1 item left');
    await expect(page.locator('#toggle-all')).not.toBeChecked();

    // 3. "Clear completed" is still present.
    await expect(page.locator('button.clear-completed')).toBeVisible();
    await expect(page.locator('button.clear-completed')).toHaveText('Clear completed');

    // 4. Storage shows A/B completed: true, C completed: false.
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('react-todos') ?? 'null'));
    expect(Array.isArray(stored)).toBe(true);
    expect(stored.map((t: { title: string }) => t.title)).toEqual(['Task A', 'Task B', 'Task C']);
    expect(stored.map((t: { completed: boolean }) => t.completed)).toEqual([true, true, false]);
  });
});
