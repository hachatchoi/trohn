const {
  scenario,
  expect,
  identity,
  tenant,
  listing,
  api,
  login,
  state,
  room,
  user,
  visit,
  change,
  book,
  audit,
  locked,
  active,
} = require('./helpers')

const matching = async (q, u) =>
  (await state(q)).users.filter((r) => r.email === u.email)
scenario(1, '', async ({ guest, q }) => {
  const data = { ...identity(), name: 'Lan' }
  await api(guest, 'register', data)
  expect(await login(guest, data)).toMatchObject({ role: tenant })
  expect(await matching(q, data)).toHaveLength(1)
})
scenario(3, 'k', async ({ k, q, guest }) => {
  const before = await user(q, k.info)
  await api(
    guest,
    'register',
    { ...identity(), email: k.info.email, name: 'Khác' },
    409,
  )
  expect(await matching(q, k.info)).toEqual([before])
  expect((await state(k)).account.phone).toBe(k.info.phone)
})
scenario(4, '', async ({ guest, q }) => {
  const data = { ...identity(), password: 'Test123' }
  await api(guest, 'register', data, 400)
  expect(await matching(q, data)).toHaveLength(0)
})
for (const n of [5, 6, 7])
  scenario(n, 'k', async ({ guest, q, k }) => {
    if (n === 7) await change(q, await user(q, k.info), locked)
    const result = await login(
      guest,
      n === 6 ? { ...k.info, password: 'incorrect' } : k.info,
      n === 5 ? 200 : 401,
    )
    if (n === 5) expect(result.role).toBe(tenant)
    expect((await state(guest)).account).toEqual(
      n === 5 ? (await state(k)).account : null,
    )
  })
scenario(9, 'k', async ({ k }) => {
  await api(k, 'logout')
  await api(k, 'logout')
  expect((await state(k)).account).toBeNull()
})
for (const n of [64, 65, 66, 67, 68, 69])
  scenario(
    n,
    n === 65 ? '' : [66, 69].includes(n) ? 'k' : 'ak',
    async ({ q, a, k, guest, session }) => {
      const subject = a || k || q
      const initial = await user(q, (await state(subject)).account)
      const count = () =>
        audit(
          initial.id,
          n >= 67 ? 'MO_KHOA_TAI_KHOAN' : 'KHOA_TAI_KHOAN',
          true,
        )
      const before = count()
      let v, p, h
      if (a) {
        v = await listing(a, q)
        p = await listing(a, q, {}, false)
        h = await book(k, v.id)
      }
      if (n === 65 || n === 66) {
        await change(
          q,
          initial,
          locked,
          n === 65 ? 'Kiểm tra' : '',
          n === 65 ? 409 : 400,
        )
        expect(await user(q, initial)).toEqual(initial)
        if (k) await login(guest, k.info)
        expect(count()).toBe(before)
        return
      }
      await change(q, initial, locked)
      const after = await user(q, initial)
      expect(after).toMatchObject({
        status: locked,
        version: initial.version + 1,
      })
      if (n === 64) {
        expect((await state(a)).account).toBeNull()
        expect((await room(q, p.id)).code).toBe('CHO_DUYET')
        expect(count()).toBe(before + 1)
      } else {
        await change(
          q,
          n === 68 ? initial : after,
          active,
          n === 69 ? '' : 'Đã xác minh',
          n === 67 ? 200 : n === 68 ? 409 : 400,
        )
        expect((await user(q, initial)).status).toBe(n === 67 ? active : locked)
        expect(count()).toBe(before + Number(n === 67))
        if (n !== 67) return
        expect((await state(a)).account).toBeNull()
        await login(await session(), a.info)
      }
      expect((await room(q, v.id)).code).toBe('AN_DO_KHOA_TAI_KHOAN')
      expect((await visit(k, h)).status).toBe('cancelled')
      expect(await room(guest, v.id)).toBeUndefined()
    },
  )
