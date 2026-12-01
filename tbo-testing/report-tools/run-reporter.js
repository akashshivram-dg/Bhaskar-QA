// Playwright reporter (registered in tbo-testing/playwright.config.js).
// After EVERY test run it saves the test case sheet, bug sheet and bug document with screenshots into ONE FOLDER PER
// DATE, tbo-testing/execution-reports/<YYYY-MM-DD>/ (that day's documents, screenshots, and runs/<time>_<suite>/ for
// each run), then refreshes the reports in tbo-testing/deliverables/ (see save-run-reports.js).
// To skip it:  .\bhaskar <suite> --no-reports   or   $env:AUTO_REPORTS='0'   (back on: Remove-Item Env:AUTO_REPORTS)
// Note: a --reporter option on the command line replaces the config reporters, so this one must then be named too:
//   --reporter=list,./tbo-testing/report-tools/run-reporter.js
const path = require('path');

class RunReporter {
  onBegin(config, suite) {
    this.start = Date.now();
    this.tests = [];
    this.planned = suite.allTests().length;
  }

  onTestEnd(test, result) {
    const err = result.error ? String(result.error.message || result.error).replace(/\x1b\[[0-9;]*m/g, '').split('\n')[0].slice(0, 300) : '';
    this.tests.push({ title: test.title, file: path.basename(test.location.file), status: result.status, error: err });
  }

  async onEnd(result) {
    if (process.env.AUTO_REPORTS === '0' || !this.start) return;
    try {
      const { saveRunReports } = require('./save-run-reports');
      const cmd = process.env.BHASKAR_CMD || `npx playwright ${process.argv.slice(2).map((a) => (/[\s|&<>^"]/.test(a) ? `"${a.replace(/"/g, '\\"')}"` : a)).join(' ')}`;
      const r = saveRunReports({ since: this.start, until: Date.now(), status: result.status, tests: this.tests, command: cmd });
      console.log(`\n${r.lines.join('\n')}`);
    } catch (e) {
      console.log(`\nAuto-save of the run reports failed: ${e.message}\nBuild them by hand: node tbo-testing/report-tools/save-run-reports.js --since "<start time>"`);
    }
  }

  printsToStdio() { return false; }
}

module.exports = RunReporter;
