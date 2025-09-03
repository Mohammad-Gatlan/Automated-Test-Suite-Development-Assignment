import { test, expect } from '@playwright/test';

test('Complete checkout flow with 3 random items', async ({ page }) => {
  // Step 1: Navigate & login
  await page.goto('https://www.saucedemo.com/');
  await page.fill('#user-name', 'standard_user');
  await page.fill('#password', 'secret_sauce');
  await page.click('#login-button');

  // Verify login landed on Products page
  await expect(page.locator('.title')).toHaveText('Products');
  await expect(page).toHaveURL(/.*inventory\.html/);

  // Step 2: Get all products and randomly select 3, store names
  const items = await page.locator('.inventory_item').all();
  const totalItems = items.length;
  expect(totalItems).toBeGreaterThanOrEqual(3);

  const chosenIndexes = new Set<number>();
  while (chosenIndexes.size < 3) {
    chosenIndexes.add(Math.floor(Math.random() * totalItems));
  }

  const chosenNames: string[] = [];
  for (const idx of chosenIndexes) {
    const name = (await items[idx].locator('.inventory_item_name').textContent())?.trim() || '';
    chosenNames.push(name);
    await items[idx].locator('button:has-text("Add to cart")').click();
  }

  // Step 3: Go to cart and verify 3 items are present and names match (order-insensitive)
  await page.click('.shopping_cart_link');
  const cartItems = page.locator('.cart_item');
  await expect(cartItems).toHaveCount(3);

  const cartNames = (await page.locator('.cart_item .inventory_item_name').allTextContents()).map(t => t.trim());
  expect(cartNames.length).toBe(3);

  // Compare as sets (order-insensitive)
  const setA = new Set(chosenNames);
  const setB = new Set(cartNames);
  expect(setA).toEqual(setB);

  // Step 4: Checkout info
  await page.click('#checkout');
  await page.fill('#first-name', 'John');
  await page.fill('#last-name', 'Doe');
  await page.fill('#postal-code', '12345');
  await page.click('#continue');

  // Verify items carried forward
  await expect(page.locator('.cart_item')).toHaveCount(3);

  // Step 5: Finish checkout and confirm
  await page.click('#finish');
  await expect(page.locator('.complete-header')).toHaveText('Thank you for your order!');
  await expect(page.locator('.complete-text')).toContainText('dispatched');
});