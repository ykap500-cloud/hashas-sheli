import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';

test('מסלול מלא: סימון, ביטול עם אישור, השלמה, רענון, גיבוי', async ({ page }, info) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'ההתקדמות שלי בש״ס' })).toBeVisible();
  await expect(page.getByText('מתוך 2,713 דפים')).toBeVisible();

  // מסך מסכתות: 40 כרטיסיות בששה סדרים
  await page.goto('/#/masechtot');
  await expect(page.locator('.m-card')).toHaveCount(40);
  await expect(page.locator('.seder')).toHaveCount(6);
  await page.getByLabel('חיפוש מסכת').fill('הוריות');
  await expect(page.locator('.m-card')).toHaveCount(1);
  await page.getByTestId('card-horayot').click();
  await expect(page.getByRole('heading', { name: 'מסכת הוריות' })).toBeVisible();
  await expect(page.locator('.daf-row')).toHaveCount(13);

  // סימון בלחיצה אחת
  const row2 = page.getByTestId('daf-2');
  await row2.locator('.daf-toggle').click();
  await expect(row2).toHaveClass(/learned/);
  await expect(row2.locator('.daf-date')).toBeVisible();

  // ביטול: חלון אישור; "לא" / Esc / לחיצה בחוץ משאירים את הסימון
  await row2.locator('.daf-toggle').click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('האם אתה בטוח שברצונך לבטל את סימון הדף?');
  await dialog.getByRole('button', { name: 'לא, השאר מסומן' }).click();
  await expect(dialog).toBeHidden();
  await expect(row2).toHaveClass(/learned/);
  await row2.locator('.daf-toggle').click();
  await page.keyboard.press('Escape');
  await expect(row2).toHaveClass(/learned/);
  await row2.locator('.daf-toggle').click();
  await page.keyboard.press('Enter'); // הפוקוס על "ביטול" – Enter לא מבטל סימון
  await expect(row2).toHaveClass(/learned/);
  await row2.locator('.daf-toggle').click();
  await page.mouse.click(5, 5);
  await expect(row2).toHaveClass(/learned/);
  // אישור מפורש מבטל
  await row2.locator('.daf-toggle').click();
  await page.getByRole('button', { name: 'כן, בטל את הסימון' }).click();
  await expect(row2).not.toHaveClass(/learned/);

  // הערה אישית
  await row2.getByRole('button', { name: /הערה לדף/ }).click();
  await page.locator('.note-input').fill('לחזור על התוספות');
  await page.getByRole('button', { name: 'שמירה' }).click();
  await expect(row2.locator('.daf-note')).toHaveText('לחזור על התוספות');

  // השלמת המסכת: 12 דפים – עדיין לא מושלמת
  for (let d = 2; d <= 13; d++) await page.getByTestId(`daf-${d}`).locator('.daf-toggle').click();
  await expect(page.locator('.mazal-tov')).toHaveCount(0);
  await page.getByTestId('daf-14').locator('.daf-toggle').click();
  await expect(page.getByRole('dialog')).toContainText('סיימת את מסכת הוריות');
  await page.getByRole('button', { name: 'אמן, תודה' }).click();
  await expect(page.locator('.mazal-tov')).toContainText('מזל טוב! סיימת את מסכת הוריות');

  // רענון – הנתונים נשמרים
  await page.reload();
  await expect(page.locator('.mazal-tov')).toBeVisible();
  await expect(page.locator('.daf-row.learned')).toHaveCount(13);

  // לוח בקרה מעודכן
  await page.goto('/#/');
  await expect(page.locator('.stat-card').filter({ hasText: 'מסכתות שהושלמו' })).toContainText('1');
  await expect(page.locator('.stat-card').filter({ hasText: 'דפים שלמדתי' })).toContainText('13');
  await expect(page.locator('.completed-list')).toContainText('הוריות');

  // גיבוי
  await page.goto('/#/settings');
  const dl = page.waitForEvent('download');
  await page.getByRole('button', { name: /הורדת גיבוי/ }).click();
  const file = await (await dl).path();
  const backup = readFileSync(file, 'utf8');
  expect(JSON.parse(backup).pages.filter((p: { learnedAt: string | null }) => p.learnedAt)).toHaveLength(13);

  // מחיקת הנתונים במכשיר וייבוא הגיבוי
  await page.evaluate(() => new Promise<void>((res) => { const r = indexedDB.deleteDatabase('hashas-sheli'); r.onsuccess = r.onblocked = () => res(); }));
  await page.reload();
  await page.goto('/#/');
  await expect(page.locator('.stat-card').filter({ hasText: 'דפים שלמדתי' })).toContainText('0');
  await page.goto('/#/settings');
  await page.getByTestId('import-input').setInputFiles(file);
  await expect(page.locator('.msg.ok')).toContainText('יובא בהצלחה');
  await page.goto('/#/');
  await expect(page.locator('.stat-card').filter({ hasText: 'דפים שלמדתי' })).toContainText('13');

  await page.goto('/#/m/horayot');
  await page.screenshot({ path: `test-results/${info.project.name === 'טלפון' ? 'mobile' : 'desktop'}-masechet.png`, fullPage: false });
  await page.goto('/#/');
  await page.screenshot({ path: `test-results/${info.project.name === 'טלפון' ? 'mobile' : 'desktop'}-dashboard.png`, fullPage: true });
  await page.goto('/#/masechtot');
  await page.screenshot({ path: `test-results/${info.project.name === 'טלפון' ? 'mobile' : 'desktop'}-masechtot.png`, fullPage: false });
});

test('סימון מסכת שלמה וביטול כל הסימונים', async ({ page }) => {
  await page.goto('/#/m/makkot');
  await expect(page.locator('.daf-row')).toHaveCount(23);
  await page.getByRole('button', { name: /סמן את כל המסכת/ }).first().click();
  // ביטול – לא קורה כלום
  await page.getByRole('dialog').getByRole('button', { name: 'ביטול' }).click();
  await expect(page.locator('.daf-row.learned')).toHaveCount(0);
  // אישור
  await page.getByRole('button', { name: /סמן את כל המסכת/ }).first().click();
  await page.getByRole('dialog').getByRole('button', { name: /סמן את כל המסכת/ }).click();
  await expect(page.getByRole('dialog')).toContainText('סיימת את מסכת מכות');
  await page.getByRole('button', { name: 'אמן, תודה' }).click();
  await expect(page.locator('.daf-row.learned')).toHaveCount(23);
  await expect(page.locator('.mazal-tov')).toBeVisible();
  // ביטול הכל – הכפתור נעול עד שמקלידים את שם המסכת
  await page.getByRole('button', { name: 'ביטול כל הסימונים במסכת' }).click();
  const confirm = page.getByRole('dialog').getByRole('button', { name: 'בטל את כל הסימונים' });
  await expect(confirm).toBeDisabled();
  await page.getByTestId('unmark-all-name').fill('מכות');
  await confirm.click();
  await expect(page.locator('.daf-row.learned')).toHaveCount(0);
  await page.reload();
  await expect(page.locator('.daf-row.learned')).toHaveCount(0);
});

test('כרטיסי לוח הבקרה פותחים פירוט', async ({ page }, info) => {
  await page.goto('/#/m/sukkah');
  for (const d of [2, 3, 4]) await page.getByTestId(`daf-${d}`).locator('.daf-toggle').click();
  await page.goto('/#/');
  await page.locator('.stat-card').filter({ hasText: 'מסכתות בתהליך' }).click();
  const dlg = page.getByRole('dialog');
  await expect(dlg).toContainText('מסכתות בתהליך');
  await expect(dlg.locator('.detail-row')).toHaveCount(1);
  await expect(dlg).toContainText('סוכה');
  await expect(dlg).toContainText('נותרו 52');
  await expect(dlg).toContainText('הבא: דף ה׳');
  await page.screenshot({ path: `test-results/${info.project.name === 'טלפון' ? 'mobile' : 'desktop'}-detail.png` });
  await dlg.getByRole('button', { name: 'סגירה' }).click();
  await expect(dlg).toBeHidden();

  await page.locator('.stat-card').filter({ hasText: 'דפים שנותרו' }).click();
  await expect(page.getByRole('dialog').locator('.detail-row')).toHaveCount(40);
  await expect(page.getByRole('dialog')).toContainText('סה״כ נותרו 2,710 דפים');
  await page.keyboard.press('Escape');

  await page.locator('.stat-card').filter({ hasText: 'טרם התחלתי' }).click();
  await expect(page.getByRole('dialog').locator('.detail-row')).toHaveCount(39);
  // לחיצה על מסכת עוברת אליה וסוגרת את החלון
  await page.getByRole('dialog').getByRole('link', { name: /ברכות/ }).click();
  await expect(page.getByRole('heading', { name: 'מסכת ברכות' })).toBeVisible();
  await expect(page.getByRole('dialog')).toBeHidden();

  await page.goto('/#/');
  await page.locator('button.hero-percent').click();
  await expect(page.getByRole('dialog')).toContainText('אחוז התקדמות');
  await expect(page.getByRole('dialog').locator('.detail-seder')).toHaveCount(6);
});
