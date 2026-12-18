import { expect, test as base } from '@playwright/test';

export const ADMIN_URL = process.env.ADMIN_URL || 'http://127.0.0.1:5173';
export const CLIENT_URL = process.env.CLIENT_URL || 'http://127.0.0.1:5174';

export async function loginAdmin(page) {
  await page.goto('/signin');
  await page.locator('#username').fill('admin');
  await page.locator('#password').fill('admin123');
  await page.getByRole('button', { name: 'Login' }).click();
  await expect(page).toHaveURL(/admin-dashboard/, { timeout: 15_000 });
  await expect(page.getByRole('heading', { name: 'Tổng quan' })).toBeVisible();
}

export async function loginClient(page) {
  await page.goto(`${CLIENT_URL}/login`);
  await page.getByLabel('Tên người dùng').fill('testuser');
  await page.getByLabel('Mật khẩu').fill('admin123');
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
  await expect(page).toHaveURL(`${CLIENT_URL}/`, { timeout: 15_000 });
  await expect(page.getByText('Test User', { exact: true })).toBeVisible();
}

export const test = base;
export { expect };
