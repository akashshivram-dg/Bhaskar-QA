// @ts-check
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const dataFile = path.join(__dirname, '..', 'data', 'identity_doc_addresses.json');
const hasDataFile = fs.existsSync(dataFile);
const { allRows, rowsWithAddress } = hasDataFile
  ? require('./addresses')
  : { allRows: [], rowsWithAddress: [] };

// Sanity check on the data file - runs without opening a browser.
test('data file has all 52 applications', () => {
  test.skip(!hasDataFile, 'Add the private data file at data/identity_doc_addresses.json to run data tests');
  expect(allRows).toHaveLength(52);
  for (const row of rowsWithAddress) {
    expect(row.pincode === '' || /^\d{6}$/.test(row.pincode)).toBeTruthy();
  }
});

// One test per application that has an address.
// TODO: change the URL and the selectors below to match your application's page.
for (const row of rowsWithAddress) {
  test(`fill address for ${row.applicationId}`, async ({ page }) => {
    test.skip(!process.env.BASE_URL, 'Set BASE_URL to your application URL to run the form-fill tests');

    // Example: open the application page by its ID
    await page.goto(`/applications/${row.applicationId}`);

    await page.getByLabel('State').fill(row.state);
    await page.getByLabel('District').fill(row.district);
    await page.getByLabel('Town/City').fill(row.townCity);
    await page.getByLabel('Pincode').fill(row.pincode);
    await page.getByLabel('Remark').fill(row.remark);

    // Uncomment once the selectors are correct:
    // await page.getByRole('button', { name: 'Save' }).click();
    // await expect(page.getByText('Saved')).toBeVisible();
  });
}
