import { test, expect, CLIENT_URL, loginClient } from './fixtures';

test.describe('Client - các luồng người dùng', () => {
  test('trang chủ tải được danh sách ga khi chưa đăng nhập', async ({ page }) => {
    await page.goto(`${CLIENT_URL}/`);
    await expect(page.locator('select[name="departure"] option', { hasText: 'Hà Nội' })).toHaveCount(1);
    await expect(page.locator('select[name="destination"] option', { hasText: 'Sài Gòn' })).toHaveCount(1);
  });

  test('đăng nhập, tìm chuyến, đặt vé và xem Vé của tôi', async ({ page }) => {
    await loginClient(page);

    await page.locator('select[name="departure"]').selectOption({ label: 'Hà Nội' });
    await page.locator('select[name="destination"]').selectOption({ label: 'Sài Gòn' });
    await page.locator('input[name="date"]').fill('2027-01-10');
    await page.locator('select[name="hour"]').selectOption('8');
    await page.getByRole('button', { name: 'Tìm tàu' }).click();

    await expect(page).toHaveURL(`${CLIENT_URL}/booking`);
    await expect(page.getByRole('heading', { name: 'Danh sách chuyến tàu' })).toBeVisible();
    const scheduleCard = page.locator('.schedule-card').filter({ hasText: 'SE1' });
    await expect(scheduleCard).toBeVisible();
    await scheduleCard.click();

    await expect(page.getByRole('heading', { name: 'Xác nhận đặt vé' })).toBeVisible();
    await expect(page.getByText('Tổng tiền:', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Xác nhận đặt vé' }).click();

    await expect(page).toHaveURL(`${CLIENT_URL}/my-tickets`, { timeout: 20_000 });
    await expect(page.getByRole('heading', { name: 'Vé của tôi' })).toBeVisible();
    await expect(page.getByText('SE1', { exact: true }).first()).toBeVisible();
    await expect(page.getByText('Đã đặt vé').first()).toBeVisible();
  });

  test('xem chi tiết vé seed và màn hình tài khoản', async ({ page }) => {
    await loginClient(page);

    await page.goto(`${CLIENT_URL}/my-tickets`);
    await expect(page.getByRole('heading', { name: 'Vé của tôi' })).toBeVisible();
    await expect(page.getByText('SE1', { exact: true }).first()).toBeVisible();
    await page.getByRole('button', { name: 'Xem chi tiết' }).first().click();
    await expect(page.getByRole('heading', { name: 'Chi tiết vé' })).toBeVisible();
    await expect(page.getByText('Test User', { exact: true }).last()).toBeVisible();
    await page.getByRole('button', { name: 'Đóng' }).click();

    await page.goto(`${CLIENT_URL}/account`);
    await expect(page.getByRole('heading', { name: 'Quản lý tài khoản' })).toBeVisible();
    await expect(page.locator('input[name="fullName"]')).toHaveValue('Test User');
    await expect(page.locator('input[name="email"]')).toHaveValue('testuser@example.com');
  });

  test('đăng xuất đưa người dùng về trang chủ', async ({ page }) => {
    await loginClient(page);
    await page.getByRole('button', { name: 'Đăng xuất' }).click();
    await expect(page).toHaveURL(`${CLIENT_URL}/`);
    await expect(page.getByRole('link', { name: 'Đăng nhập' })).toBeVisible();
  });
});
