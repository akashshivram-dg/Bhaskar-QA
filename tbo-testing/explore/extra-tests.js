  test('TC_TBO_062 non-square picture', async ({ page }) => {
    await openTBO(page);
    const box = S4.fieldBox(S4.file(page));
    const help = await page.getByText(/Upload Profile Picture/).first().innerText();
    const before = await bodyText(page);
    await S4.file(page).setInputFiles({ name: 'wide-profile.png', mimeType: 'image/png', buffer: WIDE });
    await page.waitForTimeout(2500);
    const nl = newLines(before, await bodyText(page));
    const helpSaysSquare = /square/i.test(help);
    await record(page, {
      id: 'TC_TBO_062', area: 'Persona Details – Contact', title: 'Non-square profile picture: square-image rule is told to the user up front', type: 'Negative', priority: 'Low', pre: PRE_S4,
      data: 'wide-profile.png (1366×900 PNG, ~' + Math.round(WIDE.length / 1024) + ' KB – valid type and size)',
      steps: ['Read the upload help text', 'Choose a valid PNG under 2 MB that is not square'],
      expected: 'Help text states the square-image rule; for a non-square image a clear field message is shown (no generic server text).',
      actual: `Help text: "${help}". Message after upload: "${nl.join(' ') || 'none'}".`,
      pass: helpSaysSquare && nl.length > 0 && !/request has invalid fields/i.test(nl.join(' ')), severity: 'Minor',
      mark: [box], markLabel: helpSaysSquare ? 'square rule shown' : 'square rule not in help text; generic server message',
    });
  });

  test('TC_TBO_063 professional no shows student fields', async ({ page }) => {
    await openTBO(page);
    await S4.profNo(page).click(); await page.waitForTimeout(800);
    const course = page.getByText('Current Course', { exact: true });
    const edu = page.getByText('EDUCATIONAL BACKGROUND', { exact: true });
    const c = await course.count(), e = await edu.count();
    const courseBox = course.locator('xpath=ancestor::div[.//select][1]');
    let opts = '';
    if (c) { opts = (await courseBox.locator('option').allInnerTexts()).join(', '); await course.evaluate((n) => n.scrollIntoView({ block: 'center' })); }
    await record(page, {
      id: 'TC_TBO_063', area: 'Persona Details', title: 'Professional = "No" must not show Student fields (Current Course / Educational Background) on the TBO form',
      type: 'Negative', priority: 'High', pre: PRE_S4, data: 'Are you a professional? = No',
      steps: ['Open Step 4 for a Traditional Business Owner', 'Click "No" for "Are you a professional?"', 'Fill the rest and click Save & Publish'],
      expected: 'Only TBO fields are shown; no mandatory "Current Course" / "Educational Background" (Student persona fields) on the TBO profile.',
      actual: c || e
        ? `"Current Course *" (mandatory; options: ${opts}) and ${e ? '"EDUCATIONAL BACKGROUND" (Doctorate / Post Graduate / Under Graduate / School)' : ''} appear. Save & Publish is then blocked with "Current course is required".`
        : 'No student fields shown.',
      pass: !c && !e, severity: 'Major', mark: [courseBox, edu], markLabel: c ? 'Student field "Current Course" on TBO form' : 'ok',
      remarks: 'Confirm against SRS whether education fields are intended for non-professional TBO users; "Current Course" is the Student persona field.',
    });
  });
