// 80-IAC admin: messages of the negative paths (read-only: every non-GET request to SIT is aborted and listed).
//   node tbo-testing/explore/sch-adm-5.js
const U = require('./sch-adm-util');

const Q = '/admin/operations/tax-exemptions?tab=queue';
const REC = Q + '&ref=P041226000009&id=845fd397-63e2-40f6-9ad0-dbb9d5cea4ee';
const lines = async (loc) => (await loc.innerText().catch(() => '')).split('\n').map((s) => s.trim()).filter(Boolean);
const diff = (a, b) => b.filter((x) => !a.includes(x));

(async () => {
  const { browser, ctx, page, log, blocked: _b } = await U.open({ allowWrites: true });
  console.log('admin:', await U.ensureAdmin(page));
  const blocked = [];
  await page.route('**/*', (route) => { const q = route.request(); if (['GET', 'HEAD', 'OPTIONS'].includes(q.method())) return route.fallback(); blocked.push(q.method() + ' ' + q.url().replace(/^https?:\/\/[^/]+/, '').slice(0, 160) + ' ' + String(q.postData() || '').slice(0, 300)); return route.abort(); });
  const out = {};
  const main = page.locator('main');
  try {
    const q = async () => { await page.goto(U.BASE + Q); await page.locator('main tbody tr').first().waitFor({ timeout: 60000 }); await page.waitForTimeout(1200); };
    // 1 search no match
    await q();
    let b = await lines(main);
    await page.getByRole('searchbox', { name: 'Search applications' }).fill('ZZQ-NO-MATCH-4711');
    await page.getByRole('button', { name: 'Apply filters' }).click();
    await page.waitForTimeout(2500);
    out.noMatch = { shows: diff(b, await lines(main)), rows: await page.locator('main tbody tr').count(), url: page.url(), exportHref: await page.getByRole('link', { name: 'Export (CSV)' }).getAttribute('href') };
    await page.screenshot({ path: U.OUTDIR + '/nomatch.png' });
    // 1b search by enter key and by entity part, case
    await page.getByRole('searchbox', { name: 'Search applications' }).fill('kaveri');
    await page.getByRole('searchbox', { name: 'Search applications' }).press('Enter');
    await page.waitForTimeout(2500);
    out.kaveriEnter = { rows: await page.locator('main tbody tr').allInnerTexts(), url: page.url() };
    // 1c 120 characters
    await page.getByRole('searchbox', { name: 'Search applications' }).fill('A'.repeat(120));
    out.len = { value: (await page.getByRole('searchbox', { name: 'Search applications' }).inputValue()).length };
    b = await lines(main);
    await page.getByRole('button', { name: 'Apply filters' }).click();
    await page.waitForTimeout(2000);
    out.len.shows = diff(b, await lines(main));
    // 2 bulk action with nothing selected
    await q();
    b = await lines(main);
    const nb = blocked.length;
    await page.getByRole('button', { name: 'Apply', exact: true }).click();
    await page.waitForTimeout(1500);
    out.bulkNoActionNoSel = { shows: diff(b, await lines(main)), blocked: blocked.slice(nb), dialogs: (await U.dump(page)).dialogs };
    await page.getByRole('combobox', { name: 'Bulk action' }).selectOption('ASSIGN_AGENCY');
    await page.waitForTimeout(800);
    out.bulkAfterPick = { shows: diff(b, await lines(main)), fields: (await U.dump(page)).fields.filter((f) => !/^Select|Search|Bulk|Submitted|Under|Incomplete|Observation|Deferred|On hold|Approved|Rejected|Expired|Cancelled|Archived|date|Response/.test(f.label)).slice(0, 20) };
    const nb2 = blocked.length;
    await page.getByRole('button', { name: 'Apply', exact: true }).click();
    await page.waitForTimeout(1500);
    out.bulkAgencyNoSel = { shows: diff(b, await lines(main)), blocked: blocked.slice(nb2), dialogs: (await U.dump(page)).dialogs };
    await page.screenshot({ path: U.OUTDIR + '/bulk.png' });
    // 3 filter panel buttons
    await q();
    await page.locator('main').getByRole('button', { name: 'Filters' }).first().click();
    await page.waitForTimeout(800);
    const chk = async () => page.evaluate(() => [...document.querySelectorAll('main input[type=checkbox]')].filter((c) => c.checked).map((c) => (c.closest('label') || c.parentElement).innerText.trim()));
    out.filterDefaultChecked = await chk();
    await page.getByRole('button', { name: 'All', exact: true }).click(); await page.waitForTimeout(500);
    out.filterAllChecked = await chk();
    await page.getByRole('button', { name: 'Clear filters' }).click(); await page.waitForTimeout(1500);
    out.filterClearChecked = await chk();
    out.afterClearRows = await page.locator('main tbody tr').count();
    // only Incomplete
    await page.locator('main').getByRole('button', { name: 'Filters' }).first().click().catch(() => {});
    await page.waitForTimeout(600);
    out.panelOpen = await page.getByRole('checkbox', { name: 'Incomplete', exact: true }).isVisible().catch(() => false);
    // 4 date from > to
    await q();
    await page.locator('main').getByRole('button', { name: 'Filters' }).first().click(); await page.waitForTimeout(600);
    await page.getByLabel('Application date from').fill('2026-12-07');
    await page.getByLabel('Application date to').fill('2026-12-01');
    b = await lines(main);
    await page.getByRole('button', { name: 'Apply filters' }).click(); await page.waitForTimeout(2500);
    out.dateFromAfterTo = { shows: diff(b, await lines(main)), rows: await page.locator('main tbody tr').count(), url: page.url() };
    await page.screenshot({ path: U.OUTDIR + '/dates.png' });
    // 5 reassign empty
    await page.goto(U.BASE + '/admin/operations/tax-exemptions?tab=reassign'); await page.getByRole('heading', { name: 'Reassign 80-IAC cases' }).waitFor({ timeout: 30000 }); await page.waitForTimeout(1200);
    b = await lines(main); const nb3 = blocked.length;
    await page.locator('main').getByRole('button', { name: 'Reassign', exact: true }).click(); await page.waitForTimeout(1500);
    out.reassignEmpty = { shows: diff(b, await lines(main)), blocked: blocked.slice(nb3), disabled: await page.locator('main').getByRole('button', { name: 'Reassign', exact: true }).isDisabled() };
    // 6 certificate search
    await page.goto(U.BASE + '/admin/operations/tax-exemptions?tab=cancel'); await page.getByRole('heading', { name: 'Cancel a Certificate of Eligibility' }).waitFor({ timeout: 30000 }); await page.waitForTimeout(1200);
    b = await lines(main);
    await page.getByPlaceholder('Recognition number or entity name').fill('Kaveri');
    await page.getByRole('button', { name: 'Search', exact: true }).click(); await page.waitForTimeout(2000);
    out.certKaveri = { shows: diff(b, await lines(main)), rows: await page.locator('main tbody tr').allInnerTexts() };
    await page.getByPlaceholder('Recognition number or entity name').fill('DPIIT1');
    await page.getByRole('button', { name: 'Search', exact: true }).click(); await page.waitForTimeout(2000);
    out.certDpiit1 = { rows: await page.locator('main tbody tr').allInnerTexts() };
    const nb4 = blocked.length;
    await page.locator('main tbody tr').first().getByRole('button', { name: 'Open' }).click().catch((e) => { out.certOpenErr = e.message.split('\n')[0]; });
    await page.waitForTimeout(2500);
    out.certOpen = await U.dump(page, 'cert open'); out.certOpen.blocked = blocked.slice(nb4);
    await page.screenshot({ path: U.OUTDIR + '/cert-open.png', fullPage: true });
    // 7 reports negative: from > to, no column
    await page.goto(U.BASE + '/admin/operations/tax-exemptions?tab=reports'); await page.getByRole('heading', { name: '80-IAC and Section 56 reports' }).waitFor({ timeout: 30000 }); await page.waitForTimeout(1200);
    b = await lines(main);
    await page.getByLabel('From date').fill('2026-12-07'); await page.getByLabel('To date').fill('2026-12-01');
    const nb5 = blocked.length;
    await page.locator('main').getByRole('button', { name: 'Download', exact: true }).click(); await page.waitForTimeout(2000);
    out.reportFromAfterTo = { shows: diff(b, await lines(main)), blocked: blocked.slice(nb5) };
    await page.reload(); await page.getByRole('heading', { name: '80-IAC and Section 56 reports' }).waitFor({ timeout: 30000 }); await page.waitForTimeout(1200);
    b = await lines(main);
    for (const c of await page.locator('main input[type=checkbox]').all()) await c.uncheck().catch(() => {});
    const nb6 = blocked.length;
    await page.locator('main').getByRole('button', { name: 'Download', exact: true }).click(); await page.waitForTimeout(2000);
    out.reportNoColumns = { shows: diff(b, await lines(main)), blocked: blocked.slice(nb6) };
    out.reportOptions = (await (await page.context().request.get(U.BASE + '/admin/api/v1/scm/admin/80iac/reports/options')).json().catch(() => null));
    // 8 dashboard API + date filter UI
    await page.goto(U.BASE + '/admin/operations/tax-exemptions?tab=dashboard'); await page.getByRole('heading', { name: 'Applications by status' }).waitFor({ timeout: 30000 }); await page.waitForTimeout(1200);
    out.dashApi = await (await page.context().request.get(U.BASE + '/admin/api/v1/scm/admin/80iac/dashboard')).json().catch(() => null);
    await page.getByRole('button', { name: 'Date filter' }).click(); await page.waitForTimeout(800);
    out.dashFilter = (await U.dump(page)).fields;
    // 9 screening Submit without an action, comment empty
    await page.goto(U.BASE + REC); await page.getByRole('heading', { name: 'Screening', exact: true }).waitFor({ timeout: 30000 }); await page.waitForTimeout(1200);
    const scr = page.locator('[data-testid=screening]');
    b = await lines(scr); const nb7 = blocked.length;
    await scr.getByRole('button', { name: 'Submit', exact: true }).click(); await page.waitForTimeout(1500);
    out.screenNoAction = { shows: diff(b, await lines(scr)), blocked: blocked.slice(nb7) };
    await scr.getByRole('radio', { name: 'Incomplete', exact: true }).check();
    await scr.getByRole('checkbox', { name: 'Other' }).check(); await page.waitForTimeout(700);
    out.otherFields = (await U.dump(page)).fields.filter((f) => f.tag === 'textarea').map((f) => ({ label: f.label, max: f.maxlength }));
    b = await lines(scr);
    await scr.getByRole('button', { name: 'Submit', exact: true }).click(); await page.waitForTimeout(1500);
    out.otherEmpty = { shows: diff(b, await lines(scr)) };
    const thread = page.locator('section, div').filter({ has: page.getByRole('heading', { name: /^Case thread/ }) }).last();
    b = await lines(thread); const nb8 = blocked.length;
    await page.getByRole('button', { name: 'Add comment' }).click(); await page.waitForTimeout(1500);
    out.commentEmpty = { shows: diff(b, await lines(thread)), blocked: blocked.slice(nb8), disabled: await page.getByRole('button', { name: 'Add comment' }).isDisabled() };
    await page.getByLabel('Comment', { exact: true }).fill('x'.repeat(1100));
    out.commentLen = (await page.getByLabel('Comment', { exact: true }).inputValue()).length;
    out.counter = (await lines(thread)).filter((l) => /\/ 1000/.test(l));
    // agency section in Submitted state
    out.agency = await page.locator('[data-testid]').evaluateAll((a) => a.map((e) => e.getAttribute('data-testid')));
    out.log = log.filter((l) => /api/.test(l)); out.blocked = blocked;
    U.save('adm5.json', U.mask(JSON.stringify(out, null, 1)));
    console.log('saved');
  } catch (e) { out.FAILED = e.message.split('\n')[0]; out.failedAt = page.url(); await page.screenshot({ path: U.OUTDIR + '/fail5.png' }).catch(() => {}); } finally { out.log = log.filter((l) => /api/.test(l)); out.blocked = blocked; U.save('adm5.json', U.mask(JSON.stringify(out, null, 1))); await ctx.storageState({ path: U.AUTH }).catch(() => {}); await browser.close(); }
})().catch((e) => { console.error('FAILED', e.message.split('\n')[0]); process.exit(1); });
