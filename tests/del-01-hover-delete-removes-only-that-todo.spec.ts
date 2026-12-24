// spec: specs/todo-test-plan.md
import { test, expect } from '@playwright/test';

test.describe('Deletion', () => {
  test('[Positive] Hovering exposes Delete; clicking it removes only that todo with no confirmation', async ({ page }) => {
    // Precondition: fresh state; add One, Two, Three; complete Two.
    await page.goto('https://demo.playwright.dev/todomvc/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    const newTodo = page.locator('input.new-todo');
    const rows = page.locator('li[data-testid="todo-item"]');
    const counter = page.locator('[data-testid="todo-count"]');
    const rowByTitle = (title: string) =>
      rows.filter({ has: page.locator('[data-testid="todo-title"]', { hasText: new RegExp('^' + title + '$') }) });
    for (const title of ['One', 'Two', 'Three']) {
      await newTodo.fill(title);
      await newTodo.press('Enter');
    }
    const rowTwo = rowByTitle('Two');
    await rowTwo.locator('input.toggle').click();
    await expect(rowTwo).toHaveClass('completed');
    const destroyOnTwo = rowTwo.locator('button.destroy');

    // 1. Move the pointer away from the list (e.g., top-left corner); inspect the button.destroy
    //    inside row Two for computed display, bounding box, and presence in the accessibility tree/Tab order.
    await page.mouse.move(5, 5);
    // 1. Before hover (pointer off the row), button.destroy has computed display: none, zero-size box,
    //    and is absent from the accessibility tree and Tab order.
    const hiddenInfo = await destroyOnTwo.evaluate((el) => {
      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return { display: cs.display, width: r.width, height: r.height };
    });
    expect(hiddenInfo.display).toBe('none');
    expect(hiddenInfo.width).toBe(0);
    expect(hiddenInfo.height).toBe(0);
    await expect(page.getByRole('button', { name: 'Delete' })).toHaveCount(0);
    // Tab through the page and confirm no Delete button ever receives focus while hidden.
    await newTodo.focus();
    const focusedButtons: Array<string | null> = [];
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press('Tab');
      focusedButtons.push(
        await page.evaluate(() => {
          const el = document.activeElement as HTMLElement | null;
          return el && el.tagName === 'BUTTON' ? el.getAttribute('aria-label') : null;
        })
      );
    }
    expect(focusedButtons.filter((name) => name === 'Delete')).toHaveLength(0);

    // 2. Hover row Two; inspect the Delete button again.
    await rowTwo.hover();
    // 2. After hover, it has display: block, visible bounding box (approximately 40x40), accessible name Delete.
    const shownInfo = await destroyOnTwo.evaluate((el) => {
      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return { display: cs.display, width: r.width, height: r.height };
    });
    expect(shownInfo.display).toBe('block');
    expect(shownInfo.width).toBeGreaterThanOrEqual(30);
    expect(shownInfo.width).toBeLessThanOrEqual(50);
    expect(shownInfo.height).toBeGreaterThanOrEqual(30);
    expect(shownInfo.height).toBeLessThanOrEqual(50);
    await expect(destroyOnTwo).toBeVisible();
    await expect(page.getByRole('button', { name: 'Delete' })).toHaveCount(1);

    // 3. Move the pointer away from the row again and inspect its computed display.
    await page.mouse.move(5, 5);
    // 3. After the pointer leaves the row, it returns to display: none.
    const rehiddenDisplay = await destroyOnTwo.evaluate((el) => getComputedStyle(el).display);
    expect(rehiddenDisplay).toBe('none');
    await expect(page.getByRole('button', { name: 'Delete' })).toHaveCount(0);

    // 4. Hover row Two again, listen for any browser dialog while clicking the Delete button on row Two.
    let dialogSeen = false;
    page.on('dialog', async (dialog) => {
      dialogSeen = true;
      await dialog.dismiss();
    });
    await rowTwo.hover();
    await destroyOnTwo.click();
    // 4. Clicking it removes Two immediately; no dialog/confirmation appears.
    expect(dialogSeen).toBe(false);

    // 5. Inspect remaining rows, counter, Clear button, and storage.
    // 5. Remaining titles are One, Three (both active); counter 2 items left;
    //    Clear completed absent; #toggle-all present/unchecked; focus is on BODY;
    //    storage contains only One and Three, both completed: false.
    await expect(rows).toHaveCount(2);
    await expect(rows.locator('[data-testid="todo-title"]')).toHaveText(['One', 'Three']);
    await expect(rows).toHaveClass(['', '']);
    for (const n of [0, 1]) {
      await expect(rows.nth(n).locator('input.toggle')).not.toBeChecked();
    }
    await expect(counter).toHaveText('2 items left');
    await expect(page.locator('button.clear-completed')).toHaveCount(0);
    await expect(page.locator('#toggle-all')).toHaveCount(1);
    await expect(page.locator('#toggle-all')).not.toBeChecked();
    await expect.poll(() => page.evaluate(() => document.activeElement === document.body)).toBe(true);
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('react-todos') ?? 'null'));
    expect(stored).toHaveLength(2);
    expect(stored.map((t: { title: string }) => t.title)).toEqual(['One', 'Three']);
    expect(stored.map((t: { completed: boolean }) => t.completed)).toEqual([false, false]);
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('react-todos') ?? 'null').some((t: { title: string }) => t.title === 'Two'))).toBe(false);
  });
});
