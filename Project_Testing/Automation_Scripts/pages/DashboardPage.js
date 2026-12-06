// Signed-in dashboard (/profile/dashboard): greeting, profile card, My personas, cards, account menu, search, bell.
const BasePage = require('./BasePage');

class DashboardPage extends BasePage {
  get greeting() { return this.page.locator('main h1').first(); }
  get profileCard() { return this.page.locator('aside').first(); }
  get personasHeading() { return this.page.getByText(/^My personas$/).first(); }
  get getNewPersona() { return this.page.getByRole('link', { name: /Get a new persona/ }).first(); }
  get search() { return this.page.locator('header input[placeholder]').first(); }
  get accountButton() { return this.page.locator('header button').filter({ hasText: /\w/ }).last(); }
  get bell() { return this.page.locator('header button').filter({ has: this.page.locator('svg') }).nth(1); }
  menuItem(name) { return this.page.getByText(name, { exact: true }).first(); }
  async open() { await this.goto('/profile/dashboard'); await this.greeting.waitFor({ timeout: 30000 }); }
  /** Startup India ID shown in the signed-in frame (profile card in the sidebar, or the account button in the header). */
  async shownId() {
    const t = `${await this.profileCard.innerText().catch(() => '')}\n${await this.accountButton.innerText().catch(() => '')}`;
    return (t.match(/((?:IN|OI)-\d{4}-\d{4}[A-Z]{2})/) || [])[1] || '';
  }
  async personaCards() { const t = await this.page.locator('main').innerText(); const i = t.indexOf('My personas'); const j = t.indexOf('Your Worklist'); return i >= 0 ? t.slice(i, j > i ? j : i + 1500) : ''; }
  async openMenu() { await this.accountButton.click(); await this.page.waitForTimeout(700); }
  async menuItems() { return (await this.page.locator('[role=menuitem], [role=menu] a, [role=menu] button').allInnerTexts().catch(() => [])).map((s) => s.trim()).filter(Boolean); }
  async logout() {
    await this.openMenu(); await this.menuItem('Log out').click(); await this.page.waitForTimeout(1000);
    const dlg = this.page.getByRole('dialog'); const confirm = (await dlg.count()) > 0;
    if (confirm) await dlg.getByRole('button', { name: /^Log out$/ }).click();
    await this.page.waitForTimeout(3500); await this.settle(); return { confirm };
  }
}
module.exports = DashboardPage;
