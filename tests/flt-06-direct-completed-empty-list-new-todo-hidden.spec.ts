// spec: specs/todo-test-plan.md
import { test, expect } from '@playwright/test';

test.describe('Filters and Hash Routing', () => {
  test('[Edge] Direct load of `#/completed` with an empty list: newly added active todos are saved but hidden', async ({ page }) => {
    // Precondition: fresh state; no todos.
    // Clear storage for the origin, then navigate directly to the #/completed URL.
    const pageErrors: Error[] = [];
    page.on('pageerror', (error) => pageErrors.push(error));
    await page.goto('https://demo.playwright.dev/todomvc/');
    await page.evaluate(() => localStorage.clear());

    // 1. Navigate directly to https://demo.playwright.dev/todomvc/#/completed.
    await page.goto('https://demo.playwright.dev/todomvc/#/completed');

    // 2. Observe the initial shell.
    // 1. Initially there are no .main, .footer, rows, or filter links.
    const rows = page.locator('li[data-testid="todo-item"]');
    const counter = page.locator('[data-testid="todo-count"]');
    const selectedLink = page.locator('ul.filters a.selected');
    const clear = page.locator('button.clear-completed');
    await expect(page).toHaveURL('https://demo.playwright.dev/todomvc/#/completed');
    await expect(page.locator('input.new-todo')).toBeVisible();
    await expect(page.locator('.main')).toHaveCount(0);
    await expect(page.locator('.footer')).toHaveCount(0);
    await expect(rows).toHaveCount(0);
    await expect(page.locator('ul.filters a')).toHaveCount(0);
    expect(pageErrors).toEqual([]);

    // 3. Add `Hidden in completed`.
    const newTodo = page.locator('input.new-todo');
    await newTodo.fill('Hidden in completed');
    await newTodo.press('Enter');

    // 4. Inspect URL, rows, main/footer, selected link, counter, toggle-all, Clear button, and storage.
    // 2. After adding `Hidden in completed`: storage has one active todo; .main and .footer now appear;
    //    Completed is selected; counter reads '1 item left'; zero .todo-list li rows are rendered;
    //    Clear completed is absent; #toggle-all is unchecked.
    await expect(page).toHaveURL('https://demo.playwright.dev/todomvc/#/completed');
    await expect(page.locator('.main')).toBeVisible();
    await expect(page.locator('.footer')).toBeVisible();
    await expect(selectedLink).toHaveCount(1);
    await expect(selectedLink).toHaveText('Completed');
    await expect(counter).toHaveText('1 item left');
    await expect(rows).toHaveCount(0);
    await expect(page.locator('.todo-list li')).toHaveCount(0);
    await expect(clear).toHaveCount(0);
    await expect(page.locator('#toggle-all')).toBeVisible();
    await expect(page.locator('#toggle-all')).not.toBeChecked();
    const storedAfterFirst = await page.evaluate(() => JSON.parse(localStorage.getItem('react-todos') ?? 'null'));
    expect(storedAfterFirst).toHaveLength(1);
    expect(storedAfterFirst[0].title).toBe('Hidden in completed');
    expect(storedAfterFirst[0].completed).toBe(false);

    // 5. Add `Also hidden`; inspect again.
    // 3. After adding `Also hidden`: storage has two active todos; counter reads '2 items left';
    //    still zero rows rendered.
    await newTodo.fill('Also hidden');
    await newTodo.press('Enter');
    await expect(page).toHaveURL('https://demo.playwright.dev/todomvc/#/completed');
    await expect(counter).toHaveText('2 items left');
    await expect(rows).toHaveCount(0);
    await expect(clear).toHaveCount(0);
    await expect(page.locator('#toggle-all')).not.toBeChecked();
    const storedAfterSecond = await page.evaluate(() => JSON.parse(localStorage.getItem('react-todos') ?? 'null'));
    expect(storedAfterSecond).toHaveLength(2);
    expect(storedAfterSecond.map((t: { title: string }) => t.title)).toEqual(['Hidden in completed', 'Also hidden']);
    expect(storedAfterSecond.map((t: { completed: boolean }) => t.completed)).toEqual([false, false]);

    // 6. Click `Active`; inspect visible titles and URL.
    // 4. After clicking `Active`, URL becomes #/active, Active is selected, and both titles appear
    //    in order (`Hidden in completed`, `Also hidden`) with counter `2 items left`.
    await page.getByRole('link', { name: 'Active', exact: true }).click();
    await expect(page).toHaveURL('https://demo.playwright.dev/todomvc/#/active');
    await expect(selectedLink).toHaveCount(1);
    await expect(selectedLink).toHaveText('Active');
    await expect(rows).toHaveCount(2);
    await expect(rows.locator('[data-testid="todo-title"]')).toHaveText(['Hidden in completed', 'Also hidden']);
    await expect(counter).toHaveText('2 items left');
    expect(pageErrors).toEqual([]);
  });
});
