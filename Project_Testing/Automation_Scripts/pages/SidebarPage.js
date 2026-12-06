// Left sidebar of the signed-in area. Items with href "#" are groups that expand a submenu.
const BasePage = require('./BasePage');

class SidebarPage extends BasePage {
  get root() { return this.page.locator('aside').first(); }
  item(name) { return this.page.locator('aside a, aside button').filter({ hasText: new RegExp('^\\s*' + name.replace(/[()]/g, '.') + '\\s*(\\d+)?\\s*$') }).first(); }
  async items() { return this.page.locator('aside a[href]').evaluateAll((as) => as.map((a) => ({ text: a.innerText.replace(/\s+/g, ' ').trim(), href: a.getAttribute('href') })).filter((x) => x.text)); }
  /** Text of the highlighted (active) sidebar item. */
  async active() {
    return this.page.evaluate(() => {
      const as = [...document.querySelectorAll('aside a[href]')];
      const cur = as.find((a) => a.getAttribute('aria-current') === 'page') || as.find((a) => /active|bg-orange|text-\[#C4400D\]|font-semibold/.test(a.className) && a.getAttribute('href') === location.pathname);
      return cur ? cur.innerText.replace(/\s+/g, ' ').trim() : '';
    });
  }
  async heading() { return (await this.page.locator('main h1, main h2').first().innerText({ timeout: 8000 }).catch(() => '')).trim(); }
  /** Error lines / toasts shown on the page (e.g. "Service Unavailable", "Your tasks could not be loaded."). */
  async errorText() {
    const t = await this.page.locator('body').innerText().catch(() => '');
    return [...new Set(t.split('\n').map((x) => x.trim()).filter((x) => x.length < 160 && /something went wrong|page not found|could not be loaded|error occurred|service unavailable|try again/i.test(x)))].join(' / ');
  }
  async errorShown() { return /something went wrong|page not found|404|could not be loaded|error occurred/i.test(await this.page.locator('main').innerText().catch(() => '')); }
}
module.exports = SidebarPage;
