import { test, expect, loginAdmin } from './fixtures';

test.describe('Admin - kiểm tra các màn hình và dữ liệu seed', () => {
  test('dashboard hiển thị số liệu hệ thống', async ({ page }) => {
    await loginAdmin(page);

    await expect(page.getByText('Tổng số ga')).toBeVisible();
    await expect(page.getByText('Tổng số tàu')).toBeVisible();
    await expect(page.getByText('Tổng số vé')).toBeVisible();
    await expect(page.getByText('Danh sách Ga (4)')).toBeVisible();
    await expect(page.getByText('Danh sách Tàu (3)')).toBeVisible();
    await expect(page.getByText('Hà Nội', { exact: true }).first()).toBeVisible();
    await expect(page.getByText('SE1', { exact: true }).first()).toBeVisible();
  });

  test('các màn hình quản trị đều đọc được dữ liệu seed', async ({ page }) => {
    await loginAdmin(page);

    const pages = [
      { path: '/stations', heading: 'Quản lý Ga tàu', text: 'Hà Nội' },
      { path: '/trains', heading: 'Quản lý Tàu', text: 'Thống Nhất 1' },
      { path: '/schedules', heading: 'Quản lý Lịch trình', text: 'SE1' },
      { path: '/tickets', heading: 'Quản lý Vé tàu', text: 'Vé tiêu chuẩn SE1' },
      { path: '/analys', heading: 'Thống kê & Phân tích', text: 'Tổng đơn hàng' },
    ];

    for (const item of pages) {
      await page.goto(item.path);
      await expect(page.getByRole('heading', { name: item.heading, exact: true })).toBeVisible();
      await expect(page.getByText(item.text, { exact: true }).first()).toBeVisible();
    }
  });

  test('quản trị viên tạo, sửa và xóa một ga tàu', async ({ page }) => {
    await loginAdmin(page);
    await page.goto('/stations');

    const stationName = `E2E Ga ${Date.now()}`;
    await page.getByRole('button', { name: /Thêm Ga/ }).click();
    await page.getByLabel('Tên ga *').fill(stationName);
    await page.getByLabel('Địa chỉ').fill('Địa chỉ tạo bởi Playwright');
    await page.getByRole('button', { name: 'Tạo ga mới' }).click();

    const row = page.locator('tr').filter({ hasText: stationName });
    await expect(row).toBeVisible();
    await expect(row).toContainText('Địa chỉ tạo bởi Playwright');

    await row.getByTitle('Chỉnh sửa').click();
    await page.getByLabel('Địa chỉ').fill('Địa chỉ đã cập nhật bởi Playwright');
    await page.getByRole('button', { name: 'Cập nhật ga' }).click();
    await expect(page.locator('tr').filter({ hasText: stationName })).toContainText(
      'Địa chỉ đã cập nhật bởi Playwright',
    );

    page.once('dialog', (dialog) => dialog.accept());
    await page.locator('tr').filter({ hasText: stationName }).getByTitle('Xóa').click();
    await expect(page.locator('tr').filter({ hasText: stationName })).toHaveCount(0);
  });

  test('quản trị viên tạo, đổi trạng thái và xóa một tàu', async ({ page }) => {
    await loginAdmin(page);
    await page.goto('/trains');

    const trainName = `E2E Train ${Date.now()}`;
    const trainNumber = `E${Date.now().toString().slice(-5)}`;
    await page.getByRole('button', { name: /Thêm Tàu/ }).click();
    await page.getByLabel('Tên tàu *').fill(trainName);
    await page.getByLabel('Số hiệu tàu *').fill(trainNumber);
    await page.getByRole('button', { name: 'Tạo tàu' }).click();

    const row = page.locator('tr').filter({ hasText: trainName });
    await expect(row).toBeVisible();
    await expect(row).toContainText('Active');

    await row.getByTitle('Toggle Status').click();
    await expect(page.locator('tr').filter({ hasText: trainName })).toContainText('Inactive');

    page.once('dialog', (dialog) => dialog.accept());
    await page.locator('tr').filter({ hasText: trainName }).getByTitle('Delete').click();
    await expect(page.locator('tr').filter({ hasText: trainName })).toHaveCount(0);
  });
});
