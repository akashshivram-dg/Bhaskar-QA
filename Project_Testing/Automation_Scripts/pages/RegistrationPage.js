// /register – sign-up form (inspected 04-12-2026: ids reg-first-name … reg-confirm-password, signup-terms, 6 OTP boxes).
// The e-mail / mobile "Send OTP" buttons only enable for text typed key by key (not pasted), so fields are typed.
const BasePage = require('./BasePage');
const env = require('../support/env');

class RegistrationPage extends BasePage {
  get first() { return this.page.locator('#reg-first-name'); }
  get middle() { return this.page.locator('#reg-middle-name'); }
  get last() { return this.page.locator('#reg-last-name'); }
  get email() { return this.page.locator('#reg-email'); }
  get mobile() { return this.page.locator('#reg-mobile'); }
  get password() { return this.page.locator('#reg-password'); }
  get confirm() { return this.page.locator('#reg-confirm-password'); }
  get terms() { return this.page.locator('#signup-terms'); }
  get submit() { return this.page.locator('form').getByRole('button', { name: /^Submit$/ }); }
  get submitRule() { return this.page.locator('#signup-submit-rule'); }
  get otpBoxes() { return this.page.locator('input[autocomplete="one-time-code"]'); }
  /** The button right after a field (Send OTP / Code sent / Resend). */
  sendFor(field) { return field.locator('xpath=following::button[1]'); }
  fieldBox(field) { return field.locator('xpath=ancestor::div[.//label][1]'); }
  accountType(name) { return this.page.locator('form button', { hasText: name }).first(); }
  termsLink() { return this.page.getByRole('link', { name: /Terms & Conditions/ }).first(); }
  privacyLink() { return this.page.getByRole('link', { name: /Privacy Policy/ }).first(); }
  loginButton() { return this.page.locator('form').getByRole('button', { name: /^Log in$/ }); }
  showPassword() { return this.fieldBox(this.password).getByRole('button').first(); }

  async open() { await this.goto('/register'); await this.first.waitFor(); }
  async chooseIndividual() { await this.accountType('Individual').click(); await this.page.waitForTimeout(300); }
  async type(field, value) { await field.fill(''); await field.pressSequentially(String(value), { delay: 25 }); }
  async leave(field) { await field.blur(); await this.page.waitForTimeout(500); }
  async names(first = 'Ravi', last = 'Tester') { await this.type(this.first, first); await this.type(this.last, last); }
  /** Click Send OTP for e-mail or mobile; returns the OTP request {status} (or null if none was made). */
  async sendOtp(field) {
    const kind = field === this.mobile ? 'mobile' : 'email';
    const [r] = await Promise.all([this.page.waitForResponse((x) => new RegExp(`/registration/${kind}/otp$`).test(new URL(x.url()).pathname) && x.request().method() === 'POST', { timeout: 20000 }).catch(() => null), this.sendFor(field).click()]);
    await this.page.waitForTimeout(1500);
    let body = ''; if (r) { try { body = (await r.text()).slice(0, 300); } catch {} }
    return r ? { status: r.status(), body } : null;
  }
  /** Type an OTP into the boxes (keyboard, like a user); returns the verify call made, if any. */
  async enterOtp(value, kind = 'email') {
    const n = await this.otpBoxes.count(); for (let i = 0; i < n; i++) await this.otpBoxes.nth(i).fill('');
    const wait = this.page.waitForResponse((x) => new RegExp(`/registration/${kind}/otp/verify$`).test(new URL(x.url()).pathname), { timeout: 6000 }).catch(() => null);
    await this.otpBoxes.first().click(); await this.page.keyboard.type(String(value), { delay: 60 });
    const r = await wait; await this.page.waitForTimeout(1500);
    let body = ''; if (r) { try { body = (await r.text()).slice(0, 300); } catch {} }
    return r ? { status: r.status(), body } : null;
  }
  async otpValues() { return this.otpBoxes.evaluateAll((x) => x.map((i) => i.value).join('')); }
  /** Text of the field's own block (label, hint, message) – the smallest ancestor holding its label and only this input. */
  async fieldText(field) {
    return field.evaluate((el) => {
      let c = el.parentElement;
      while (c && !(c.querySelector('label') && [...c.querySelectorAll('input:not([type=hidden])')].filter((i) => i.type !== 'checkbox').length === 1)) c = c.parentElement;
      while (c && c.parentElement && [...c.parentElement.querySelectorAll('input:not([type=hidden])')].filter((i) => i.type !== 'checkbox').length === 1) c = c.parentElement;
      return (c ? c.innerText : '').replace(/\s+/g, ' ').trim();
    }).catch(() => '');
  }
  async buttons() { return this.page.locator('form button').evaluateAll((bs) => bs.map((b) => b.innerText.replace(/\s+/g, ' ').trim() + (b.disabled ? ' (disabled)' : ''))); }
  async verifiedShown(field) { return /verified/i.test(await this.fieldText(field)); }
  /** Full valid registration (needs a safe test mobile). Returns { email, mobile, id }. */
  async registerNew({ first, last, email, mobile, password = env.PASSWORD }) {
    await this.open(); await this.chooseIndividual(); await this.names(first, last);
    await this.type(this.email, email); const e = await this.sendOtp(this.email); if (!e || e.status >= 300) throw new Error(`e-mail OTP request failed (${e && e.status})`);
    const ev = await this.enterOtp(env.OTP, 'email'); if (!ev || ev.status >= 300) throw new Error('e-mail OTP verify failed');
    await this.type(this.mobile, mobile); const m = await this.sendOtp(this.mobile); if (!m || m.status >= 300) throw new Error(`mobile OTP request failed (${m && m.status}) ${m && m.body}`);
    const mv = await this.enterOtp(env.OTP, 'mobile'); if (!mv || mv.status >= 300) throw new Error('mobile OTP verify failed');
    await this.password.fill(password); await this.confirm.fill(password); await this.terms.check({ force: true });
    await this.submit.click();
    const idText = this.page.getByText(/BHASKAR ID\s*:|Startup India ID\s*:/).first(); await idText.waitFor({ timeout: 30000 });
    const id = (await idText.innerText()).replace(/.*:\s*/, '').trim();
    return { email, mobile, id };
  }
}
module.exports = RegistrationPage;
