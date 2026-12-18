// Builds the chart report (pie charts per feature and scenario) from the Cucumber JSON of the last run
import fs from 'fs'
import { generate } from 'multiple-cucumber-html-reporter'

const jsonDir = 'reports/cucumber-json'
if (!fs.existsSync(`${jsonDir}/report.json`)) {
  console.log('No Cucumber JSON found. Run the tests first.')
  process.exit(0)
}

generate({
  jsonDir,
  reportPath: 'reports/cucumber-chart',
  reportName: 'LS Trust Portal - Test Report',
  pageTitle: 'LS Trust Test Report',
  displayDuration: true,
  displayReportTime: true,
  openReportInBrowser: !process.env.GITHUB_ACTIONS,
  metadata: {
    browser: { name: 'chrome', version: 'Playwright Chromium' },
    device: process.env.GITHUB_ACTIONS ? 'GitHub runner' : 'Local machine',
    platform: { name: process.platform === 'win32' ? 'windows' : 'linux', version: '' },
  },
  customData: {
    projectName: 'LS Trust Portal',
    environment: process.env.LSTRUST_ENV || 'dev',
    buildNumber: process.env.GITHUB_RUN_NUMBER ? `#${process.env.GITHUB_RUN_NUMBER}` : 'Local',
    ciPipeline: process.env.GITHUB_ACTIONS ? 'GitHub Actions' : 'Local',
    username: process.env.GITHUB_ACTOR || 'Local',
    hostname: process.env.GITHUB_ACTIONS ? 'GitHub runner' : 'Local machine',
  },
})
