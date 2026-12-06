// Keycloak log-in page (auth-sit): #username, #password, #kc-login; log-in OTP #otp; "Unable to Log in?" options.
const BasePage = require('./BasePage');
const env = require('../support/env');
const session = require('../support/session');

class LoginPage extends BasePage {
  get email() { return this.page.locator('#username'); }
  get password() { return this.page.locator('#password'); }
  get submit() { return this.page.locator('#kc-login'); }
  get otp() { return this.page.locator('input#otp'); }
  get unable() { return this.page.getByText('Unable to Log in?').first(); }
  get showPassword() { return this.page.getByRole('button', { name: /Show password/i }).first(); }
  get registerNow() { return this.page.getByRole('link', { name: /Register Now/ }).first(); }
  get google() { return this.page.getByRole('link', { name: /Login with Google/ }).first(); }
  link(re) { return this.page.locator('a', { hasText: re }); }
  async open() { await this.goto('/api/v1/auth/login'); await this.email.waitFor({ timeout: 30000 }); }
  async error() { return (await this.page.locator('#input-error, .kc-feedback-text, .alert-error, [class*="alert" i], [id*="error" i]').allInnerTexts().catch(() => [])).map((t) => t.replace(/\s+/g, ' ').trim()).filter(Boolean).join(' / '); }
  /** e-mail + password, then OTP (otp=null stops at the OTP step). */
  async login(email, password, otp = env.OTP) { return session.submitLogin(this.page, { email, password, otp }); }
}
module.exports = LoginPage;
