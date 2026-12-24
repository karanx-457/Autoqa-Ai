import { test, expect } from '@playwright/test';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

test('Counter increments by exactly one', async ({ page }) => {

    const demoPath = resolve(
        process.cwd(),
        'demo',
        'retest-demo.html'
    );

    await page.goto(pathToFileURL(demoPath).href);

    await expect(page.locator('#count')).toHaveText('0');

    await page.getByRole('button', {
        name: 'Increment'
    }).click();

    await expect(page.locator('#count')).toHaveText('1', {
        timeout: 2000
    });

});