import { test, expect } from '@playwright/test';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const demoUrl = pathToFileURL(
    resolve(process.cwd(), 'demo', 'retest-demo.html')
).href;

test('Counter initially starts at zero', async ({ page }) => {

    await page.goto(demoUrl);

    await expect(
        page.locator('#count')
    ).toHaveText('0');

});

test('Counter supports multiple increments', async ({ page }) => {

    await page.goto(demoUrl);

    const button = page.getByRole('button', {
        name: 'Increment'
    });

    await button.click();
    await button.click();
    await button.click();

    await expect(
        page.locator('#count')
    ).toHaveText('3');

});