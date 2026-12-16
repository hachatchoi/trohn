const {
  scenario,
  expect,
  sql,
  photos,
  model,
  listing,
  api,
  state,
  room,
  user,
  visit,
  fav,
  moderate,
  hide,
  decide,
  book,
  getId,
  audit,
  live,
  hidden,
  rejected,
  active,
} = require('./helpers')

scenario(14, 'a', async ({ guest, a, q }) => {
  const p = await listing(a, q, {}, false)
  const path = (await room(a, p.id)).image
  expect(path).toMatch(/^\/api\/photos\/\d+$/)
  const response = await guest.get(path, { maxRedirects: 0 })
  expect(response.status()).toBe(404)
  expect(response.headers()['content-type'] || '').not.toMatch(/^image\//)
})
for (const n of [15, 16, 17, 19])
  scenario(n, 'ak', async ({ k, a, q }) => {
    const v = await listing(a, q)
    if (n === 16) await fav(k, v.id)
    if (n === 17) {
      expect(await room(k, v.id)).toBeDefined()
      await hide(a, v.id)
    }
    let expected = [v.id]
    if (n === 19) {
      const w = await listing(a, q, { price: 4 })
      await fav(k, w.id)
      expected = [w.id]
    }
    await fav(k, v.id, n === 17 ? 404 : 200, n === 19 ? 'DELETE' : 'PUT')
    expect((await state(k)).favorites).toEqual(n === 17 ? [] : expected)
  })
const counts = () =>
  sql(
    '(SELECT COUNT(*) FROM TinDang),(SELECT COUNT(*) FROM AnhPhong),(SELECT COUNT(*) FROM NoiDungAnh)',
  )
for (const n of [34, 35, 36, 37, 38])
  scenario(n, n === 38 ? 'k' : 'a', async ({ a, k, q }) => {
    const data = model({ 34: 0, 35: 8, 36: 9 }[n])
    if (n === 37) data.price = 0
    const before = counts()
    const result = await api(
      a || k,
      'listings',
      data,
      n === 35 ? 200 : n === 38 ? 403 : 400,
    )
    if (n !== 35) {
      expect(counts()).toBe(before)
      expect(
        (await state(q)).listings.some((r) => r.title === data.title),
      ).toBe(false)
      return
    }
    const created = await room(a, getId(result))
    expect(created.code).toBe('CHO_DUYET')
    expect(created.images).toHaveLength(8)
    for (const [index, path] of created.images.entries()) {
      const response = await a.get(path)
      expect(response.status()).toBe(200)
      expect(await response.body()).toEqual(photos[index])
    }
  })
for (const n of [39, 40, 41, 42])
  scenario(n, n === 41 ? 'ab' : 'a', async ({ a, b, q, guest }) => {
    const v = await listing(a, q, {}, n !== 40)
    if (n === 42) await moderate(q, v.id, hidden, v.version, 'Sai địa chỉ')
    const before = await room(a, v.id)
    const path = 'listings/' + v.id
    const data = {
      ...model(),
      images: before.images,
      version: before.version,
      title: 'Phòng 1',
    }
    if (n === 40) await api(a, path, data)
    await api(
      b || a,
      path,
      { ...data, title: n === 40 ? 'Phòng 2' : 'Tiêu đề mới' },
      n === 39 ? 200 : 409,
    )
    const after = await room(a, v.id)
    if (n >= 41) expect(after).toEqual(before)
    else {
      expect(after).toMatchObject({
        id: v.id,
        title: n === 40 ? 'Phòng 1' : 'Tiêu đề mới',
        code: 'CHO_DUYET',
        version: v.version + 1,
      })
      expect(await room(guest, v.id)).toBeUndefined()
    }
  })
for (const n of [43, 44, 45, 46, 61, 62, 63])
  scenario(n, [45, 63].includes(n) ? 'a' : 'ak', async ({ q, a, k }) => {
    const v = await listing(a, q, {}, n !== 45)
    if (n === 63) await hide(a, v.id)
    const before = await room(a, v.id)
    const ids = []
    if (k) ids.push(await book(k, v.id))
    if (n === 43 || n === 61) {
      ids.push(await book(k, v.id, '11:00'))
      await decide(a, ids[1])
    }
    if (n <= 46)
      await hide(
        a,
        v.id,
        before.version - Number(n === 44),
        n === 46 ? '' : n === 45 ? 'Tạm ngừng' : 'Đã cho thuê',
        n === 44 ? 409 : n === 46 ? 400 : 200,
      )
    else
      await moderate(
        q,
        v.id,
        hidden,
        before.version,
        n === 62 ? '' : 'Sai địa chỉ',
        n === 62 ? 400 : 200,
      )
    const after = await room(a, v.id)
    const unchanged = [44, 46, 62].includes(n)
    if (unchanged) expect(after).toEqual(before)
    else
      expect(after).toMatchObject({
        code: n >= 61 ? 'ADMIN_AN' : 'CHU_TRO_AN',
        version: before.version + 1,
      })
    if (n >= 61) {
      expect(audit(v.id, 'AN_TIN')).toBe(Number(!unchanged))
      if (!unchanged) expect(after.reason).toBe('Sai địa chỉ')
      if (n === 61) expect((await user(q, a.info)).status).toBe(active)
      if (n === 63)
        await api(
          a,
          'listings/' + v.id,
          { ...model(), version: after.version },
          409,
        )
    }
    for (const id of ids) {
      expect((await visit(k, id)).status).toBe(
        unchanged ? 'pending' : 'cancelled',
      )
      if (!unchanged)
        expect(sql('nguonHuy FROM LichHen WHERE id=' + Number(id))).toBe(
          'HE_THONG',
        )
    }
  })
for (const n of [53, 54, 55, 56, 57, 58, 59, 60])
  scenario(n, n === 55 ? 'ak' : 'a', async ({ a, k, q, guest }) => {
    const v = await listing(a, q, {}, n === 57 || n === 60)
    const actor = { 53: guest, 54: a, 55: k }[n] || q
    const status = n >= 58 ? rejected : live
    await moderate(
      actor,
      v.id,
      status,
      n === 60 ? 1 : 0,
      n >= 58 && n !== 59 ? 'Ảnh mờ' : '',
      { 53: 401, 54: 403, 55: 403, 57: 409, 59: 400, 60: 409 }[n] || 200,
    )
    const published = [56, 57, 60].includes(n)
    const current = await room(a, v.id)
    expect(current).toMatchObject({
      version: Number(published || n === 58),
      code: published ? 'DANG_HIEN_THI' : n === 58 ? 'BI_TU_CHOI' : 'CHO_DUYET',
    })
    if (n === 58) expect(current.reason).toBe('Ảnh mờ')
    expect(Boolean(await room(guest, v.id))).toBe(published)
    expect(audit(v.id, n >= 58 ? 'TU_CHOI_TIN' : 'DUYET_TIN')).toBe(
      Number([56, 57, 58].includes(n)),
    )
    if (n === 56)
      expect(
        sql(
          'nguoiThucHienId,phienBanDuocXuLy FROM NhatKyXuLy WHERE tinDangMucTieuId=' +
            Number(v.id) +
            " AND hanhDong='DUYET_TIN'",
        ),
      ).toBe((await state(q)).account.id + '\t0')
  })
