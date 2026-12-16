const {
  scenario,
  expect,
  identity,
  owner,
  photos,
  model,
  listing,
  api,
  state,
  room,
  visit,
  fav,
  hide,
  book,
  date,
} = require('./helpers')

const submit = (p) => p.locator('form button[type=submit]').click()
async function signIn(p, u) {
  await p.getByPlaceholder('Tên đăng nhập hoặc email').fill(u.email)
  await p.getByPlaceholder('Nhập mật khẩu của bạn').fill(u.password)
  await submit(p)
  await expect(p).not.toHaveURL(/dang-nhap/)
}
scenario(2, '', async ({ page, guest }) => {
  const p = await page(guest),
    u = identity(owner)
  await p.goto('/dang-ky')
  await p.locator('form select').selectOption(owner)
  for (const [hint, value] of [
    ['Tên của bạn', u.name],
    ['09xx xxx xxx', u.phone],
    ['ban@example.com', u.email],
    ['Ít nhất 8 ký tự', u.password],
    ['Nhập lại mật khẩu', u.password],
  ])
    await p.getByPlaceholder(hint).fill(value)
  await submit(p)
  await signIn(p, u)
  expect((await state(p.request)).account.role).toBe(owner)
  await p.goto('/chu-tro/tin-dang/them')
  await expect(p.locator('.owner-form')).toBeVisible()
})
async function saved(p, rooms) {
  await p.goto('/yeu-thich')
  await p.reload()
  await expect(p.locator('.room-card')).toHaveCount(rooms.length)
  for (const r of rooms)
    await expect(
      p.locator('.room-card h3 a', { hasText: r.title }),
    ).toHaveAttribute('href', '/phong/' + r.id)
}
scenario(8, 'ak', async ({ page, k, a, q }) => {
  const v = await listing(a, q)
  await fav(k, v.id)
  const p = await page(k)
  await saved(p, [v])
  await p.locator('.account-button').click()
  await Promise.all([
    p.waitForResponse((r) => r.url().endsWith('/api/logout')),
    p.getByText('Đăng xuất', { exact: true }).click(),
  ])
  await p.reload()
  await expect(p.locator('header a[href="/dang-nhap"]').first()).toBeVisible()
  await p.goto('/dang-nhap')
  await signIn(p, k.info)
  await saved(p, [v])
})
async function search(p, text) {
  const field = p.getByPlaceholder('Tên trường, khu vực', { exact: false })
  await field.fill(text)
  await field.press('Enter')
}
async function allPages(p) {
  const result = []
  const next = p.getByLabel('Trang sau', { exact: true })
  await expect(p.locator('.room-card').first()).toBeVisible()
  do {
    const cards = await p.locator('.room-card').evaluateAll((cards) =>
      cards.map((c) => ({
        id: c.querySelector('h3 a').pathname.split('/').pop(),
        district: c
          .querySelector('.room-location')
          .textContent.split(',')[0]
          .trim(),
        price: parseFloat(
          c.querySelector('.price').textContent.replace(',', '.'),
        ),
      })),
    )
    result.push(...cards)
    if (!(await next.count()) || (await next.isDisabled())) break
    const first = p.locator('.room-card h3 a').first()
    const href = await first.getAttribute('href')
    await next.click()
    await expect(first).not.toHaveAttribute('href', href)
  } while (true)
  return result
}
for (const n of [10, 11, 12, 13])
  scenario(n, 'a', async ({ page, guest, a, q }) => {
    const v = await listing(a, q)
    let w
    if (n === 10) {
      w = await listing(a, q, { price: 4 })
      await listing(a, q, {
        district: 'Ba Đình',
        ward: 'Kim Mã',
        address: '12 Kim Mã',
      })
    }
    const p = await page(guest)
    await p.goto('/tim-phong')
    if (n === 10) {
      await p.getByLabel('Khu vực', { exact: true }).selectOption(v.district)
      await p.getByText('Đến 3 triệu', { exact: true }).first().click()
      const rows = await allPages(p)
      expect(rows.map((r) => r.id)).toContain(v.id)
      expect(rows.map((r) => r.id)).not.toContain(w.id)
      for (const r of rows) {
        expect(r.district).toBe(v.district)
        expect(r.price).toBeLessThanOrEqual(3)
      }
    } else if (n === 13) {
      await search(p, v.title)
      await p.locator('.room-card h3 a', { hasText: v.title }).click()
      for (let i = 0; i < 2; i++) {
        if (i) await p.reload()
        await expect(p).toHaveURL('/phong/' + v.id)
        await expect(p.locator('h1')).toContainText(v.title)
        for (const text of ['25 m²', '3 triệu', v.address])
          await expect(p.locator('body')).toContainText(text)
        const image = p
          .locator('img[src="' + (await room(guest, v.id)).image + '"]')
          .first()
        await expect(image).toBeVisible()
        await expect
          .poll(() => image.evaluate((img) => img.naturalWidth))
          .toBeGreaterThan(0)
      }
    } else {
      if (n === 11) {
        await search(p, 'zzTROHN987')
        await expect(
          p.getByText('Chưa tìm thấy căn phòng phù hợp'),
        ).toBeVisible()
        await expect(p.locator('.room-card')).toHaveCount(0)
        await p.locator('.clear-filters').click()
      } else await search(p, 'cau giay')
      expect((await allPages(p)).map((r) => r.id)).toContain(v.id)
    }
  })
for (const n of [18, 20, 21])
  scenario(n, 'akj', async ({ page, q, a, k, j, guest }) => {
    const v = await listing(a, q),
      w = await listing(a, q, { price: 4 })
    await fav(k, v.id)
    if (n !== 20) await fav(k, w.id)
    if (n !== 21) await fav(j, n === 18 ? v.id : w.id)
    const p = await page(k)
    if (n === 18) {
      await saved(p, [v, w])
      await p.getByLabel('Bỏ lưu ' + v.title, { exact: true }).click()
      await expect(p.locator('.room-card')).toHaveCount(1)
      await saved(p, [w])
      await saved(await page(j), [v])
      expect(await room(guest, v.id)).toBeDefined()
    } else if (n === 20) {
      await saved(p, [v])
      await saved(await page(j), [w])
    } else {
      await saved(p, [v, w])
      await hide(a, v.id)
      await saved(p, [w])
      await p.locator('.room-card h3 a').click()
      await expect(p.locator('h1')).toContainText(w.title)
    }
  })
for (const n of [31, 32])
  scenario(n, n === 31 ? 'akj' : 'abkj', async ({ a, b, k, j, page, q }) => {
    const v = await listing(a, q),
      w = await listing(b || a, q, { price: 4 })
    const h = await book(k, v.id),
      other = await book(j, w.id, '11:00')
    for (const [u, r, id, t, customer] of [
      [a, v, h, '10:00', k],
      [b, w, other, '11:00', j],
    ]) {
      const p = await page(n === 31 ? customer : u)
      const path = n === 31 ? '/lich-hen' : '/chu-tro/lich-hen'
      await p.goto(path)
      const card = p.locator(
        n === 31 ? '.appointment-card' : '.owner-visit-card',
      )
      await expect(card).toHaveCount(1)
      await expect(
        n === 31
          ? card.locator('a[href="' + path + '/' + id + '"]').first()
          : card,
      ).toHaveAttribute('href', path + '/' + id)
      for (const value of [
        t,
        r.title,
        date().split('-').reverse().join('/'),
        'Chờ xác nhận',
      ])
        await expect(card).toContainText(value)
      if (n === 32) await expect(card).toContainText(customer.info.name)
    }
  })
scenario(33, 'a', async ({ page, a, guest }) => {
  const p = await page(a),
    data = model()
  await p.goto('/chu-tro/tin-dang/them')
  await p.locator('[name=type]').selectOption(data.type)
  for (const name of [
    'title',
    'district',
    'ward',
    'address',
    'price',
    'area',
    'description',
  ])
    await p.locator('form [name=' + name + ']').fill(String(data[name]))
  await p.locator('[type=file]').setInputFiles({
    name: 'room.png',
    mimeType: 'image/png',
    buffer: photos[0],
  })
  await expect(p.locator('.owner-upload-previews img')).toHaveCount(1)
  await submit(p)
  await expect(p).toHaveURL(/tin-dang\/\d+$/)
  await p.goto('/chu-tro/tin-dang')
  await expect(
    p.locator('.owner-listing', { hasText: data.title }),
  ).toContainText('Chờ duyệt')
  const rooms = (await state(a)).listings.filter((r) => r.title === data.title)
  expect(rooms).toHaveLength(1)
  expect(rooms[0]).toMatchObject({ version: 0, code: 'CHO_DUYET', price: 3 })
  expect(rooms[0].images).toHaveLength(1)
  const publicPage = await page(guest)
  await publicPage.goto('/tim-phong')
  await search(publicPage, data.title)
  await expect(
    publicPage.getByText('Chưa tìm thấy căn phòng phù hợp'),
  ).toBeVisible()
})
