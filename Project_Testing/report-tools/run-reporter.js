// Playwright reporter: notes which tests ran in this execution and how Playwright ended them
// (<run folder>/playwright-tests.json) – used to tell "Not Executed" apart from tests that ran.
const fs = require('fs');
const path = require('path');
class RunReporter {
  constructor() { this.rows = []; }
  onTestEnd(test, result) { const id = (test.title.match(/^(TC_[A-Z0-9]+_\d+)/) || [])[1]; this.rows.push({ id, title: test.title, file: path.basename(test.location.file), status: result.status, duration: result.duration }); }
  onEnd(result) {
    const dir = process.env.RUN_DIR; if (!dir) return;
    fs.writeFileSync(path.join(dir, 'playwright-tests.json'), JSON.stringify({ status: result.status, endedAt: new Date().toISOString(), suite: process.env.RUN_SUITE || '', tests: this.rows }, null, 1));
  }
}
module.exports = RunReporter;
