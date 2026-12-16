const {
  scenario,
  expect,
  sql,
  listing,
  api,
  state,
  visit,
  decide,
  book,
  date,
  getId,
  rejected,
  confirmed,
} = require('./helpers')

for (const n of [22, 23, 24, 25, 26, 27])
  scenario(n, 'ak', async ({ k, a, q }) => {
    const v = await listing(a, q)
    const data = {
      roomId: v.id,
      date: date(n === 24 ? -1 : 1),
      time: '10:00',
      phone: n === 25 ? '090000001' : k.info.phone,
      note: n >= 26 ? 'a'.repeat(n === 26 ? 1000 : 1001) : 'Xem phòng',
    }
    const existing = n === 23 ? await book(k, v.id) : null
    const ok = n === 22 || n === 26
    const res = await api(
      k,
      'appointments',
      data,
      ok ? 200 : n === 23 ? 409 : 400,
    )
    const id = ok ? getId(res) : existing
    for (const c of [k, a]) {
      const appointments = (await state(c)).appointments
      expect(appointments).toHaveLength(id ? 1 : 0)
      if (id)
        expect(appointments[0]).toMatchObject({
          ...data,
          id,
          status: 'pending',
        })
    }
  })
const meta = (id) =>
  sql('version,COALESCE(nguonHuy,"-") FROM LichHen WHERE id=' + Number(id))
for (const n of [28, 29, 30, 47, 48, 49, 50, 51, 52])
  scenario(n, n === 49 ? 'akb' : 'ak', async ({ q, a, b, k }) => {
    const v = await listing(a, q)
    let other
    if (n === 48) {
      const w = await listing(a, q, { price: 4 })
      other = await book(k, w.id)
      await decide(a, other)
    }
    const h = await book(k, v.id)
    if (n === 28 || n === 52) await decide(a, h)
    if (n === 30) await decide(k, h, 'cancelled', 'Bận học')
    const before = meta(h)
    const code =
      { 29: 400, 30: 409, 48: 409, 49: 409, 51: 400, 52: 409 }[n] || 200
    if (n <= 30)
      await decide(
        k,
        h,
        'cancelled',
        n === 28 ? 'Bận học' : n === 29 ? '   ' : 'Đổi giờ',
        code,
      )
    else if (n >= 50)
      await decide(
        a,
        h,
        'Đã từ chối',
        n === 50 ? 'Bận lúc 10 giờ' : n === 51 ? '' : 'Bận đột xuất',
        code,
      )
    else await decide(b || a, h, confirmed, '', code)
    const status =
      {
        28: 'cancelled',
        30: 'cancelled',
        47: 'confirmed',
        50: 'rejected',
        52: 'confirmed',
      }[n] || 'pending'
    const cancelReason =
      status === 'cancelled' ? 'Bận học' : n === 50 ? 'Bận lúc 10 giờ' : null
    for (const c of [k, a]) {
      expect(await visit(c, h)).toMatchObject({
        status,
        cancelReason,
        date: date(),
        time: '10:00',
        roomId: v.id,
      })
      if (other) expect((await visit(c, other)).status).toBe('confirmed')
    }
    if (code !== 200) expect(meta(h)).toBe(before)
    if (n === 28) expect(meta(h)).toBe('2\tKHACH_THUE')
    if (n === 47) expect(meta(h)).toBe('1\t-')
  })
