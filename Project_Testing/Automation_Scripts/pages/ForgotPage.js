// "Unable to Log in?" paths: Keycloak reset-credentials, /bhaskar-login?view=enable, /bhaskar-login?view=forgot-login-id.
const BasePage = require('./BasePage');
const LoginPage = require('./LoginPage');

class ForgotPage extends BasePage {
  get resetUser() { return this.page.locator('#username, input[name="username"]').first(); }
  get resetSubmit() { return this.page.locator('#kc-form-buttons input[type=submit], #kc-form-buttons button, input[type=submit], button[type=submit]').first(); }
  get mobile() { return this.page.locator('#forgot-id-mobile'); }
  get captcha() { return this.page.getByLabel(/Captcha/i).first(); }
  get captchaImg() { return this.page.locator('main img, main canvas, main svg').filter({ hasNot: this.page.locator('path[d=""]') }).first(); }
  get newCaptcha() { return this.page.getByRole('button', { name: /Get a new captcha/i }); }
  get sendOtp() { return this.page.getByRole('button', { name: /Send OTP/i }); }
  get backToLogin() { return this.page.getByRole('button', { name: /Back to Login/i }).or(this.page.getByRole('link', { name: /Back to Login/i })).first(); }
  async openOptions() { const l = new LoginPage(this.page); await l.open(); await l.unable.click(); await this.page.waitForTimeout(700); return l; }
  async openReset() { await this.openOptions(); await this.page.locator('a[href*="reset-credentials"]').first().click(); await this.settle(); }
  async notice() { return (await this.page.locator('.alert, .pf-c-alert, .kc-feedback-text, [class*="alert" i]').first().innerText().catch(() => '')).replace(/\s+/g, ' ').trim(); }
  async openEnable() { await this.goto('/bhaskar-login?view=enable'); }
  async openForgotId() { await this.goto('/bhaskar-login?view=forgot-login-id'); await this.mobile.waitFor(); }
}
module.exports = ForgotPage;
