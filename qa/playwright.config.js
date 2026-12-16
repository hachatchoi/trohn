const { defineConfig } = require('@playwright/test')
const project = process.env.COMPOSE_PROJECT_NAME
const port = process.env.TROHN_WEB_PORT
if (!['trohn-ci', 'trohn-qa69'].includes(project) || port !== '15179')
  throw Error('Use the isolated Compose project on port 15179 (see README)')
module.exports = defineConfig({
  workers: 1,
  retries: 0,
  forbidOnly: true,
  timeout: 60000,
  use: {
    baseURL: 'http://127.0.0.1:15179',
    timezoneId: 'Asia/Ho_Chi_Minh',
    actionTimeout: 7000,
  },
  reporter: [
    ['list'],
    ['html', { open: 'never' }],
    ['junit', { outputFile: 'results.xml' }],
  ],
})
