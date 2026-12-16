const { test, expect } = require('@playwright/test')
const { randomInt } = require('node:crypto')
const { execFileSync } = require('node:child_process')
const { PNG } = require('pngjs')
const cases = require('./cases.json')
const tenant = 'KHACH_THUE',
  owner = 'CHU_TRO',
  live = 'Đang hiển thị',
  hidden = 'Đã ẩn',
  rejected = 'Bị từ chối',
  confirmed = 'Đã xác nhận',
  locked = 'Đã khóa',
  active = 'Hoạt động'
const reason = 'Đã cho thuê'
const date = (offset = 1) =>
  new Date(Date.now() + (offset * 24 + 7) * 3600000).toISOString().slice(0, 10)
function identity(role = tenant) {
  const phone = '0' + randomInt(100000000, 1000000000)
  return {
    name: 'Lan ' + phone,
    email: 'qa' + phone + '@example.invalid',
    phone,
    password: 'Test123!',
    role,
  }
}
const photos = Array.from({ length: 9 }, (_, i) => {
  const png = new PNG({ width: 8, height: 8 })
  for (let j = 0; j < png.data.length; j += 4)
    png.data.set([20 * i, 120, 50, 255], j)
  return PNG.sync.write(png)
})
const model = (count = 1) => ({
  title: 'Phòng thử ' + randomInt(1e8),
  type: 'Phòng trọ',
  district: 'Cầu Giấy',
  ward: 'Dịch Vọng',
  address: '12 Cầu Giấy',
  description: 'Phòng có ban công',
  price: 3,
  area: 25,
  amenities: [],
  images: photos
    .slice(0, count)
    .map((b) => 'data:image/png;base64,' + b.toString('base64')),
})
// Read-only checks for fields that /state does not return (audit actor, appointment version).
function sql(query) {
  return execFileSync(
    'docker',
    [
      'compose',
      'exec',
      '-T',
      'db',
      'sh',
      '-c',
      'MYSQL_PWD="$MYSQL_PASSWORD" exec mysql --default-character-set=utf8mb4 -N -B -u "$MYSQL_USER" trohn',
    ],
    {
      cwd: require('node:path').resolve(__dirname, '..'),
      input: 'SELECT ' + query,
      encoding: 'utf8',
    },
  ).trim()
}
const audit = (id, action, user = false) =>
  Number(
    sql(
      'COUNT(*) FROM NhatKyXuLy WHERE ' +
        (user ? 'taiKhoan' : 'tinDang') +
        'MucTieuId=' +
        Number(id) +
        " AND hanhDong='" +
        action +
        "'",
    ),
  )
async function api(ctx, path, data, code = 200, method = 'POST') {
  const res = await ctx.fetch('/api/' + path, { method, data, maxRedirects: 0 })
  const body = await res.text()
  // Keep checking persisted state after a decision returns an unexpected status.
  // A soft assertion still fails the case. Setup failures should stop immediately.
  const check = /^(listings\/\d+\/hide|admin\/(listings|users)\/\d+)$/.test(
    path,
  )
    ? expect.soft
    : expect
  check(
    res.status(),
    method + ' ' + path + ' ' + (res.ok() ? '' : body.slice(0, 140)),
  ).toBe(code)
  return body ? JSON.parse(body) : null
}
const state = (c) => api(c, 'state', undefined, 200, 'GET')
const login = (c, u, code) =>
  api(c, 'login', { email: u.email, password: u.password }, code)
const fav = (c, id, code = 200, method = 'PUT') =>
  api(c, 'favorites/' + id, undefined, code, method)
const room = async (c, id) => (await state(c)).listings.find((r) => r.id == id)
const user = async (q, u) =>
  (await state(q)).users.find((r) => r.email === u.email)
const visit = async (c, id) =>
  (await state(c)).appointments.find((r) => r.id == id)
const getId = (r) => {
  expect(String(r.id)).toMatch(/^[1-9]\d*$/)
  return String(r.id)
}
const moderate = (q, id, status = live, version = 0, reason = '', code) =>
  api(q, 'admin/listings/' + id, { status, version, reason }, code)
const hide = (a, id, version = 1, why = reason, code) =>
  api(a, 'listings/' + id + '/hide', { version, reason: why }, code)
const change = (q, u, status, reason = 'Vi phạm', code) =>
  api(q, 'admin/users/' + u.id, { version: u.version, status, reason }, code)
const decide = (c, h, status = confirmed, reason = '', code) =>
  api(c, 'appointments/' + h, { status, reason }, code)
const book = async (k, id, time = '10:00') =>
  getId(
    await api(k, 'appointments', {
      roomId: id,
      date: date(),
      time,
      phone: k.info.phone,
      note: 'Xem phòng',
    }),
  )
async function listing(a, q, overrides = {}, publish = true) {
  const data = { ...model(), ...overrides }
  const id = getId(await api(a, 'listings', data))
  if (publish) await moderate(q, id)
  return { ...data, id, version: publish ? 1 : 0 }
}
// a/b = owners A/B, k/j = tenants K1/K2, q = administrator.
// Fresh accounts keep the cases independent even when rerunning one case.
function scenario(n, roles, run) {
  const row = cases[n - 1]
  expect(row.id).toBe('TC' + String(n).padStart(3, '0'))
  test(
    [row.id, row.uc, row.channel, row.title].join(' '),
    async ({ playwright, baseURL, browser }, info) => {
      info.annotations.push({ type: 'Kỳ vọng', description: row.expected })
      const contexts = []
      async function session() {
        const c = await playwright.request.newContext({ baseURL })
        contexts.push(c)
        return c
      }
      async function page(c) {
        const p = await browser.newPage({
          baseURL,
          timezoneId: 'Asia/Ho_Chi_Minh',
          storageState: await c.storageState(),
        })
        contexts.push({ dispose: () => p.context().close() })
        await p.route('**/*', (r) =>
          r
            .request()
            .url()
            .startsWith(baseURL + '/')
            ? r.continue()
            : r.abort(),
        )
        return p
      }
      try {
        const q = await session(),
          guest = await session()
        await login(q, {
          email: 'admin@example.invalid',
          password: 'TrohnDemo-Admin!',
        })
        const env = { q, guest, page, session }
        for (const role of roles) {
          const c = await session()
          c.info = identity('ab'.includes(role) ? owner : tenant)
          await api(c, 'register', c.info)
          await login(c, c.info)
          env[role] = c
        }
        await run(env)
      } finally {
        await Promise.all(contexts.map((c) => c.dispose()))
      }
    },
  )
}
module.exports = {
  scenario,
  expect,
  sql,
  identity,
  owner,
  tenant,
  photos,
  model,
  listing,
  api,
  login,
  state,
  room,
  user,
  visit,
  fav,
  moderate,
  hide,
  change,
  decide,
  book,
  date,
  getId,
  audit,
  live,
  hidden,
  rejected,
  confirmed,
  locked,
  active,
}
