import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

const archiveMeta = JSON.parse(
  readFileSync(new URL('../public/data/meta.json', import.meta.url), 'utf8'),
) as { total: number; active: number; graveyard: number };
const archiveCreators = JSON.parse(
  readFileSync(new URL('../public/data/creators.json', import.meta.url), 'utf8'),
) as { status: number; verified: boolean }[];
const activeVerified = archiveCreators.filter(
  (item) => item.status === 0 && item.verified,
).length;
const comma = (value: number) => value.toLocaleString('zh-CN');

async function openApp(page: Page) {
  await page.context().route('https://x.com/**', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'text/html; charset=utf-8',
      body: '<!doctype html><title>X fixture</title><h1>X fixture</h1>',
    }),
  );
  await page.goto('/');
  await expect(page.locator('.creator-card').first()).toBeVisible();
}

async function waitForRolledResult(page: Page, mobile = false) {
  const selector = mobile ? '.pick__quick-go' : '.pick__confirm:visible';
  await expect(page.locator(selector)).toBeVisible({ timeout: 6_000 });
  await expect(page.locator('.pick-card--landed')).toBeVisible();
}

test('loads the archive, searches, filters, sorts, loads more, and resets', async ({ page }) => {
  await openApp(page);

  await expect(page).toHaveTitle(/女菩萨 NVPUSA/);
  await expect(page.locator('.creator-card')).toHaveCount(24);
  await expect(page.locator('.hero__facts')).toContainText(comma(archiveMeta.total));
  await expect(page.locator('.site-header__count')).toHaveText(`${comma(archiveMeta.active)} 位在线`);

  const search = page.locator('#archive-search');
  await search.fill('Anaimiya');
  await expect(page.locator('.creator-card')).toHaveCount(1);
  await expect(page.locator('.creator-card')).toHaveAttribute('data-handle', 'Anaimiya');
  await expect(page.locator('.archive__result-copy strong')).toHaveText('翻到 1 位');
  await expect
    .poll(() =>
      page.locator('.creator-card img').first().evaluate((img: HTMLImageElement) => img.naturalWidth),
    )
    .toBeGreaterThan(0);

  await page.getByRole('button', { name: '清空搜索' }).click();
  await expect(search).toHaveValue('');
  await expect(page.locator('.creator-card')).toHaveCount(24);

  await page.locator('.filter-tab').filter({ hasText: '蓝标认证' }).click();
  await expect(page.locator('.archive__result-copy strong')).toHaveText(
    `翻到 ${comma(activeVerified)} 位`,
  );
  const verifiedCards = page.locator('.creator-card');
  await expect(verifiedCards).toHaveCount(24);
  for (let i = 0; i < 6; i += 1) {
    await expect(verifiedCards.nth(i)).toHaveAttribute('data-verified', 'true');
  }

  await page.locator('.filter-tab').filter({ hasText: '赛博坟场' }).click();
  await expect(page.locator('.archive__result-copy strong')).toHaveText(
    `翻到 ${comma(archiveMeta.graveyard)} 位`,
  );
  for (let i = 0; i < 4; i += 1) {
    await expect(verifiedCards.nth(i)).toHaveAttribute('data-status', /[12]/);
  }

  await page.locator('.filter-tab').filter({ hasText: '全部在线' }).click();
  await expect(page.locator('.archive__result-copy strong')).toHaveText(
    `翻到 ${comma(archiveMeta.active)} 位`,
  );
  await page.locator('#archive-sort').selectOption('popular-desc');
  await expect(page.locator('.creator-card').first()).toHaveAttribute('data-handle', 'Anaimiya');

  await page.getByRole('button', { name: /再翻 24 位/ }).click();
  await expect(page.locator('.creator-card')).toHaveCount(48);
  await expect(page.locator('.archive__more')).toContainText(
    `已翻 48 / ${comma(archiveMeta.active)}`,
  );

  await search.fill('zzzz-no-such-creator');
  await expect(page.locator('.archive-empty')).toBeVisible();
  await expect(page.locator('.creator-card')).toHaveCount(0);
  await page.locator('.archive-empty').getByRole('button', { name: '重置筛选' }).click();
  await expect(search).toHaveValue('');
  await expect(page.locator('.creator-card')).toHaveCount(24);
  await expect(page.locator('.archive__result-copy strong')).toHaveText(
    `翻到 ${comma(archiveMeta.active)} 位`,
  );
});

test('creator card opens a detailed profile dialog and Escape closes it', async ({ page }) => {
  await openApp(page);
  await page.locator('.creator-card__hit').first().click();

  const modal = page.locator('.creator-modal[open]');
  await expect(modal).toBeVisible();
  await expect(page.locator('#creator-modal-title')).toHaveText('Naimi奶咪');
  const goLink = page.getByRole('link', { name: '去 X 看她' });
  await expect(goLink).toHaveAttribute('href', 'https://x.com/Anaimiya');
  await expect(page.locator('.creator-modal__stats > div')).toHaveCount(3);
  await expect(page.getByRole('button', { name: '关闭档案' })).toBeFocused();

  await page.keyboard.press('Escape');
  await expect(modal).toHaveCount(0);
});

test('picker rolls, lets the user reroll, go back, filter by pool and keyword, then go to X', async ({
  page,
}) => {
  await openApp(page);
  await page.locator('.btn--hero').click();

  const dialog = page.locator('.pick-dialog[open]');
  await expect(dialog).toBeVisible();
  await expect(page.locator('.pick-card--rolling')).toBeVisible();

  await waitForRolledResult(page);
  const confirm = page.locator('.pick__confirm:visible');
  const handle1 = await page.locator('.pick-card').getAttribute('data-handle');
  expect(handle1).toBeTruthy();
  await expect(confirm).toContainText('就冲她了');
  await expect(confirm).toHaveAttribute('href', `https://x.com/${handle1}`);
  await expect(confirm).toBeFocused();
  await expect(page.locator('.pick__history-item')).toHaveCount(1);

  await page.getByRole('button', { name: '换一个', exact: true }).click();
  await expect(page.locator('.pick-card--rolling')).toBeVisible();
  await waitForRolledResult(page);
  const handle2 = await page.locator('.pick-card').getAttribute('data-handle');
  expect(handle2).toBeTruthy();
  expect(handle2).not.toBe(handle1);
  await expect(page.locator('.pick__history-item')).toHaveCount(2);

  await page.getByRole('button', { name: '回看', exact: true }).click();
  await expect(page.locator('.pick-card')).toHaveAttribute('data-handle', handle1!);
  await expect(page.locator('.pick__confirm:visible')).toHaveAttribute(
    'href',
    `https://x.com/${handle1}`,
  );
  await expect(page.getByRole('button', { name: '往前', exact: true })).toBeVisible();
  await page.getByRole('button', { name: '往前', exact: true }).click();
  await expect(page.locator('.pick-card')).toHaveAttribute('data-handle', handle2!);

  await page.getByRole('radio', { name: /蓝标认证/ }).click();
  await expect(page.locator('.pick__card-wrap .pick-card')).toHaveCount(0);
  await expect(page.locator('.pick__pool-chip')).toContainText(
    `候选池 ${comma(activeVerified)} 位`,
  );
  await expect(page.locator('.pick__actions--result')).toHaveCount(0);
  await page.getByRole('button', { name: /在这个池子里开摇/ }).click();
  await waitForRolledResult(page);
  await expect(page.locator('.pick-card')).toHaveAttribute('data-verified', 'true');

  const keyword = page.locator('#pick-keyword');
  await keyword.fill('zzzz-no-such-keyword');
  await expect(page.locator('.pick__pool-empty')).toBeVisible();
  await expect(page.locator('.pick__pool-chip')).toContainText('候选池 0 位');
  await expect(page.getByRole('button', { name: /池子空了/ })).toBeDisabled();

  await keyword.fill('Anaimiya');
  await expect(page.locator('.pick__pool-chip')).toContainText('候选池 1 位');
  await page.getByRole('button', { name: /在这个池子里开摇/ }).click();
  await waitForRolledResult(page);
  await expect(page.locator('.pick-card')).toHaveAttribute('data-handle', 'Anaimiya');
  await expect(page.locator('.pick__confirm:visible')).toHaveAttribute(
    'href',
    'https://x.com/Anaimiya',
  );

  const popupPromise = page.waitForEvent('popup');
  await page.locator('.pick__confirm:visible').click();
  const popup = await popupPromise;
  await expect(popup).toHaveURL('https://x.com/Anaimiya');
  await popup.close();

  await expect(page.locator('.pick-dialog[open]')).toHaveCount(0);
  await expect(page.locator('.toast.is-visible')).toContainText('@Anaimiya');
});

test('keyboard shortcuts: slash focuses search, R rolls, Escape closes; typing does not hijack keys', async ({
  page,
}) => {
  await openApp(page);
  const search = page.locator('#archive-search');
  await page.keyboard.press('/');
  await expect(search).toBeFocused();
  await page.keyboard.type('Anaimiya');
  await expect(search).toHaveValue('Anaimiya');
  await expect(page.locator('.creator-card')).toHaveCount(1);

  // R while an input is focused must type into the field, not open the picker.
  await page.keyboard.press('r');
  await expect(search).toHaveValue('Anaimiyar');
  await expect(page.locator('.pick-dialog[open]')).toHaveCount(0);

  await search.fill('');
  await page.locator('.hero__title').click();
  await page.keyboard.press('r');
  await expect(page.locator('.pick-dialog[open]')).toBeVisible();
  await waitForRolledResult(page);

  await page.keyboard.press('r');
  await expect(page.locator('.pick-card--rolling')).toBeVisible();
  await waitForRolledResult(page);
  await expect(page.locator('.pick__history-item')).toHaveCount(2);

  await page.keyboard.press('Escape');
  await expect(page.locator('.pick-dialog[open]')).toHaveCount(0);
});

test('picker can open the full profile instead of going to X', async ({ page }) => {
  await openApp(page);
  await page.locator('.btn--hero').click();
  await waitForRolledResult(page);
  const handle = await page.locator('.pick-card').getAttribute('data-handle');

  await page.getByRole('button', { name: /先看看完整档案/ }).click();
  await expect(page.locator('.pick-dialog[open]')).toHaveCount(0);
  await expect(page.locator('.creator-modal[open]')).toBeVisible();

  const expected = await page.evaluate(async (targetHandle) => {
    const response = await fetch('./data/creators.json');
    const list = (await response.json()) as Array<{ handle: string; followers: number }>;
    return list.find((item) => item.handle === targetHandle)?.followers ?? null;
  }, handle);
  expect(expected).not.toBeNull();
  await expect(page.getByRole('button', { name: '关闭档案' })).toBeFocused();
  await page.getByRole('button', { name: '继续翻档案' }).click();
  await expect(page.locator('.creator-modal[open]')).toHaveCount(0);
});

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('stops the ticker and lands the picker without a rolling phase', async ({ page }) => {
    await openApp(page);
    await expect(page.locator('.ticker__track')).toHaveCSS('animation-name', 'none');
    await page.locator('.btn--hero').click();
    await expect(page.locator('.pick-dialog[open]')).toBeVisible();
    await expect(page.locator('.pick__confirm:visible')).toBeVisible({ timeout: 1_500 });
    await expect(page.locator('.pick-card--landed')).toBeVisible();
    await expect(page.locator('.pick-card--rolling')).toHaveCount(0);
    await page.keyboard.press('Escape');
  });
});

test.describe('mobile layout', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test('shows the confirm CTA above the fold and keeps the page inside the viewport', async ({
    page,
  }) => {
    await openApp(page);
    const initial = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    expect(initial.scrollWidth).toBeLessThanOrEqual(initial.clientWidth);
    await expect(page.locator('.btn--hero')).toBeInViewport();

    await page.locator('.btn--hero').click();
    await expect(page.locator('.pick-dialog[open]')).toBeVisible();
    await waitForRolledResult(page, true);

    const quick = page.locator('.pick__quick-go');
    const handle1 = await page.locator('.pick-card').getAttribute('data-handle');
    expect(handle1).toBeTruthy();
    await expect(quick).toBeVisible();
    await expect(quick).toBeInViewport();
    await expect(quick).toHaveAttribute('href', `https://x.com/${handle1}`);
    await expect(page.locator('.pick__confirm')).toBeHidden();
    await expect(page.locator('.pick__actions--result')).toBeHidden();

    await page.getByRole('button', { name: '换一个', exact: true }).click();
    await expect(page.locator('.pick-card--rolling')).toBeVisible();
    await waitForRolledResult(page, true);
    const handle2 = await page.locator('.pick-card').getAttribute('data-handle');
    expect(handle2).not.toBe(handle1);
    await expect(quick).toBeInViewport();

    await page.getByRole('button', { name: '回看', exact: true }).click();
    await expect(page.locator('.pick-card')).toHaveAttribute('data-handle', handle1!);
    await expect(quick).toBeInViewport();
    await expect(page.getByRole('button', { name: '往前', exact: true })).toBeVisible();
    await page.getByRole('button', { name: '往前', exact: true }).click();
    await expect(page.locator('.pick-card')).toHaveAttribute('data-handle', handle2!);
    await page.getByRole('button', { name: '回看', exact: true }).click();
    await expect(page.locator('.pick-card')).toHaveAttribute('data-handle', handle1!);
    await expect(quick).toBeInViewport();

    const pickerDims = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
      dialogScrollWidth: document.querySelector('.pick-dialog')?.scrollWidth ?? 0,
      dialogClientWidth: document.querySelector('.pick-dialog')?.clientWidth ?? 0,
    }));
    expect(pickerDims.scrollWidth).toBeLessThanOrEqual(pickerDims.clientWidth);
    expect(pickerDims.dialogScrollWidth).toBeLessThanOrEqual(pickerDims.dialogClientWidth);

    const popupPromise = page.waitForEvent('popup');
    await quick.click();
    const popup = await popupPromise;
    await expect(popup).toHaveURL(`https://x.com/${handle1}`);
    await popup.close();
    await expect(page.locator('.pick-dialog[open]')).toHaveCount(0);
    await expect(page.locator('.toast.is-visible')).toContainText(`@${handle1}`);

    await page.locator('.creator-card__hit').first().click();
    const modal = page.locator('.creator-modal[open]');
    await expect(modal).toBeVisible();
    const panel = await page.locator('.creator-modal__panel').boundingBox();
    expect(panel).not.toBeNull();
    expect(panel!.x).toBeGreaterThanOrEqual(0);
    expect(panel!.x + panel!.width).toBeLessThanOrEqual(390);
    await page.keyboard.press('Escape');
    await expect(modal).toHaveCount(0);
  });
});
