import assert from 'node:assert/strict'
import { before, after, afterEach, test } from 'node:test'
import { URL } from 'node:url'
import { env } from 'node:process'
import { chromium } from 'playwright'
import { preview } from 'vite'

let server, browser, page
let problems = []
const date = '2035-09-10'
before(async () => {
  server = await preview({ preview: { host: 'localhost', port: 0, open: false } })
  browser = await chromium.launch({ channel: env.BROWSER_CHANNEL || 'chrome' })
})
after(async () => {
  await browser?.close()
  await server?.close()
})
afterEach(async () => {
  await page?.close()
  assert.deepEqual(problems, [])
})

async function open(path, width = 1366) {
  problems = []
  const origin = 'http://localhost:' + server.httpServer.address().port
  page = await browser.newPage({
    baseURL: origin,
    viewport: { width, height: 840 },
    timezoneId: 'Asia/Kolkata',
    hasTouch: width < 600,
    isMobile: width < 600,
    reducedMotion: env.TEST_MOTION === 'on' ? 'no-preference' : 'reduce',
  })
  page.setDefaultTimeout(5000)
  page.on('pageerror', (error) => problems.push(error.name))
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push('Console error')
  })
  page.on('request', (r) => {
    const url = new URL(r.url())
    if (
      url.origin !== origin ||
      url.search ||
      r.postData() ||
      r.method() !== 'GET' ||
      ['xhr', 'fetch', 'websocket'].includes(r.resourceType()) ||
      /alex|206-555|4242/i.test(url.pathname)
    )
      problems.push('Unexpected request')
  })
  // Keep document bytes identical to the build even when local software injects scripts into HTTP pages.
  await page.route(origin + '/**', (route) =>
    route.request().resourceType() === 'document'
      ? route.fulfill({ path: 'dist/index.html', contentType: 'text/html' })
      : route.continue(),
  )
  await page.goto(path)
  await page.waitForSelector('h1')
}

async function chooseDate(page, id, iso) {
  const [year, month] = iso.split('-').map(Number)
  await page.click('#' + id)
  const picker = page.locator('.calendar[open]')
  await picker.locator('.month-nav button:nth-child(2)').click()
  const current = Number(await picker.locator('.month-nav button:nth-child(2)').innerText())
  for (let i = 0; i < Math.abs(year - current); i++)
    await picker
      .getByRole('button', { name: year > current ? 'Next year' : 'Previous year' })
      .click()
  await picker
    .locator('.year-grid button')
    .nth(month - 1)
    .click()
  await picker.locator('[data-day="' + iso + '"]').click()
}
async function chooseTime(page, id, time) {
  const [hour, minute] = time.split(':')
  await page.click('#' + id)
  const clock = page.locator('.clock[open]')
  await clock.getByLabel('Hour', { exact: true }).fill(String(+hour % 12 || 12))
  await clock.getByLabel('Minute', { exact: true }).fill(minute)
  await clock.getByRole('button', { name: +hour >= 12 ? 'PM' : 'AM', exact: true }).click()
  await clock.locator('.apply-time').click()
}
async function chooseOption(page, id, label) {
  await page.click('#' + id)
  await page.locator('.choices[open]').getByRole('button', { name: label, exact: true }).click()
}
const click = (selector) => page.locator(selector).first().click()
const button = (name) => page.getByRole('button', { name, exact: true }).click()
const fill = (id, v) => page.fill('#' + id, v)
const value = (id) => page.locator('#' + id).evaluate((el) => el.value)
const submit = () => click('.stage form .btn')
async function schedule() {
  await chooseDate(page, 'date', date)
  await chooseTime(page, 'time', '10:15')
}
async function route() {
  await fill('pickup', 'Downtown Seattle')
  await fill('destination', 'Bellevue')
  await page.keyboard.press('Escape')
  await schedule()
}
async function vehicle(id) {
  await click('[name=vehicle][value=' + id + ']')
  await submit()
}
async function review() {
  await submit()
  await button('Use sample details')
  await submit()
  await page.waitForSelector('.review')
}
async function pay(total) {
  assert.ok((await page.innerText('.bill')).includes(total))
  await button('Continue to Payment')
  await page.waitForSelector('.payment')
  assert.equal(await page.locator('.payment input').count(), 0)
  const action = page.getByRole('button', { name: 'Complete itinerary — ' + total })
  await action.dblclick()
  assert.ok(await page.isDisabled('.payment .btn'))
  await page.waitForSelector('.confirmed')
  assert.ok((await page.innerText('.receipt-fare')).includes(total))
  const reference = await page.innerText('.ref')
  assert.match(reference, /HL-[A-F0-9]{6}/)
  assert.doesNotMatch(await page.innerText('.confirmed'), /demo|simulated|illustrative/i)
  assert.equal(await page.getAttribute('.assistance a', 'href'), 'tel:+12065550123')
  await button('View itinerary')
  assert.ok(await page.locator('#itinerary').evaluate((el) => el.matches(':focus')))
  await page.evaluate(() => {
    globalThis.print = () => {
      globalThis.printRequested = true
    }
  })
  await button('Print Summary')
  assert.ok(await page.evaluate(() => globalThis.printRequested))
  await page.emulateMedia({ media: 'print' })
  assert.ok(await page.isVisible('.receipt-fare .total-line'))
  assert.ok(await page.isHidden('.success .actions'))
  await page.emulateMedia({ media: 'screen' })
  assert.equal(await page.innerText('.ref'), reference)
  assert.equal(
    await page.evaluate(() =>
      [globalThis.localStorage.length, globalThis.sessionStorage.length].join(','),
    ),
    '0,0',
  )
}

test('Home planner, one-way checkout, duplicate click protection and reset', async () => {
  await open('/')
  await route()
  await click('.planner .btn')
  await page.waitForSelector('.journey')
  assert.equal(await value('pickup'), 'Downtown Seattle')
  assert.equal(await value('date'), date)
  await submit()
  await vehicle('sedan')
  await review()
  await pay('$95.00')
  await button('Book Another Ride')
  assert.equal(await value('pickup'), '')
  await route()
  await submit()
  assert.equal(await page.locator('.option :checked').count(), 0)
  await vehicle('suv')
  await submit()
  assert.equal(await value('email'), '')
})

test('Airport service, meet and greet, optional stop, child seats and review edits on mobile', async () => {
  await open('/services/airport-transfers', 390)
  await click('.detail .btn')
  assert.equal(await value('service'), 'airport-transfers')
  await fill('destination', 'Bellevue')
  await page.keyboard.press('Escape')
  await fill('flight', 'HL 047')
  await schedule()
  await fill('passengers', '5')
  await submit()
  assert.ok(await page.isDisabled('[value=sedan]'))
  assert.equal(await page.locator('.option input').first().getAttribute('value'), 'suv')
  assert.equal(await page.locator('.recommended').innerText(), 'Recommended')
  await vehicle('suv')
  await click('[type=checkbox]')
  await button('Add child seat')
  await button('Add extra stop')
  await submit()
  assert.ok(await page.isVisible('#stop0-error'))
  await button('Remove extra stop')
  await button('Remove child seat')
  await review()
  await button('Edit journey')
  await fill('passengers', '7')
  await submit()
  assert.ok(await page.isDisabled('[value=suv]'))
  assert.match(await page.innerText('.booking > [role=alert]'), /7 passengers/)
  assert.equal(await page.locator('.option :checked').count(), 0)
  await vehicle('van')
  await page.waitForSelector('.review')
  assert.match(await page.innerText('.itinerary'), /HL 047/)
  await button('Edit passenger')
  assert.equal(await value('first'), 'Alex')
  await submit()
  await pay('$238.00')
  assert.match(await page.innerText('.itinerary'), /HL 047/)
  assert.match(await page.getAttribute('.success img', 'src'), /van-/)
})

test('Fleet preselection, hourly service, validation and custom tip', async () => {
  await open('/fleet')
  await click('.fleet-panel .btn')
  await button('Hourly')
  await fill('pickup', 'Hotel')
  await page.keyboard.press('Escape')
  await schedule()
  await fill('duration', '-2')
  await submit()
  assert.ok(await page.isVisible('#duration-error'))
  await fill('duration', '2.5')
  await submit()
  assert.ok(await page.isChecked('[value=sedan]'))
  await submit()
  assert.equal(await page.locator('[type=checkbox]').count(), 0)
  await click('[value=custom]')
  await fill('customTip', '3.05')
  await review()
  await button('Edit additional services')
  assert.equal(await value('customTip'), '3.05')
  await submit()
  await pay('$278.05')
  assert.match(await page.innerText('.itinerary'), /2.5 hr/)
  assert.equal(await page.locator('.ride li').count(), 1)
})

test('Cruise drop-off and separate return stop with return pickup greeting', async () => {
  await open('/services/cruise-transfers')
  await click('.detail .btn')
  await button('Round trip')
  await chooseOption(page, 'direction', 'Drop-off')
  assert.equal(await value('destination'), 'Pier 66')
  await fill('pickup', 'Downtown Seattle')
  await page.keyboard.press('Escape')
  await fill('ship', 'Sample Ship')
  await schedule()
  await chooseDate(page, 'returnDate', date)
  await chooseTime(page, 'returnTime', '09:00')
  await page.waitForSelector('.clock [role=alert]')
  await page.keyboard.press('Escape')
  await chooseTime(page, 'returnTime', '20:15')
  await submit()
  await vehicle('sedan')
  await click('[type=checkbox]')
  await button('Add return stop')
  await fill('returnStop0', 'Space Needle')
  await review()
  assert.match(await page.innerText('.itinerary'), /Sample Ship/)
  await pay('$235.00')
  assert.match(await page.locator('.ride').last().innerText(), /Space Needle/)
})

test('History, expired entry guards and safe refresh', async () => {
  await open('/reservation/payment')
  await page.waitForSelector('.journey')
  await page.goto('/reservation/confirmation')
  await page.waitForSelector('.journey')
  await route()
  await submit()
  await vehicle('sedan')
  await page.goBack()
  await page.waitForSelector('.option')
  assert.ok(await page.isChecked('[value=sedan]'))
  await page.goForward()
  await review()
  await button('Continue to Payment')
  await page.waitForSelector('.payment')
  await page.reload()
  await page.waitForSelector('.journey')
  assert.equal(await value('pickup'), '')
})

test('Keyboard location search, free text, swapping and excess luggage', async () => {
  await open('/reservation')
  await fill('pickup', 'sea tac')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await fill('destination', 'Sample Address')
  assert.ok(await page.isVisible('.place-list [role=status]'))
  await page.keyboard.press('Escape')
  await button('Swap pickup and destination')
  assert.equal(await value('pickup'), 'Sample Address')
  assert.match(await page.innerText('.breakdown'), /Unlisted route/)
  await schedule()
  await fill('bags', '11')
  await submit()
  await page.waitForSelector('.option')
  assert.equal(await page.locator('.option :disabled').count(), 3)
  await button('Edit journey')
  assert.equal(await value('bags'), '11')
})

test('Navigation, service directory, menu, FAQ and contact form', async () => {
  await open('/', 375)
  await button('Open menu')
  await click('dialog .btn')
  await page.waitForSelector('.journey')
  await click('footer a[href="/services"]')
  await click('.rows a[href*="hourly"]')
  await click('.detail .btn')
  await page.waitForSelector('#duration')
  await click('footer a[href="/about"]')
  await page.waitForSelector('.story')
  await click('footer a[href="/services"]')
  await click('summary')
  await page.waitForSelector('details[open] p')
  const answer = page.locator('.faq details').first()
  await answer.evaluate((el) =>
    Promise.all(el.getAnimations({ subtree: true }).map((animation) => animation.finished)),
  )
  assert.ok(await answer.locator('p').isVisible())
  await click('summary')
  await answer.locator('p').waitFor({ state: 'hidden' })
  await click('.closing .btn')
  await page.waitForSelector('.journey')
  await click('footer a[href="/contact"]')
  for (const selector of ['.bar', '.menu-content', '.footer-brand', '.contact']) {
    assert.equal(await page.getAttribute(selector + ' .call-highline', 'href'), 'tel:+12065550123')
  }
  await fill('name', 'Sample')
  await fill('email', 'sample@example.org')
  await chooseOption(page, 'inquiry', 'General inquiry')
  await fill('message', 'Sample inquiry')
  await button('Review inquiry')
  await button('Submit inquiry')
  await button('New inquiry')
  assert.equal(await value('name'), '')
})

test('Keyboard-only checkout from the header', async () => {
  await open('/')
  const press = (key) => page.keyboard.press(key)
  async function tabTo(selector) {
    await page.waitForSelector(selector, { state: 'attached' })
    for (let i = 0; i < 60; i++) {
      if (await page.locator(selector + ':focus').count()) return
      await press('Tab')
    }
    assert.fail('Unreachable by Tab ' + selector)
  }
  async function activate(selector) {
    await tabTo(selector)
    await press('Enter')
  }
  await activate('header a.btn')
  await page.waitForSelector('.stage .journey')
  await tabTo('#pickup')
  await page.keyboard.type('downtown')
  await press('ArrowDown')
  await press('Enter')
  await tabTo('#destination')
  await page.keyboard.type('Bellevue')
  await press('Escape')
  await activate('#date')
  await page.waitForSelector('.calendar[open] [data-start]:focus')
  await press('ArrowRight')
  await press('Enter')
  await activate('#time')
  await page.waitForSelector('.clock[open] [data-start]:focus')
  await press('Enter')
  await activate('.journey .btn')
  await tabTo('[value=sedan]')
  await press('Space')
  await activate('.stage form .btn')
  await page.waitForSelector('.extras')
  await activate('.extras .btn')
  await activate('.sample button')
  await activate('.traveller .btn')
  await activate('.review .btn')
  await activate('.payment .btn')
  await page.waitForSelector('.confirmed')
  assert.match(await page.innerText('.receipt-fare'), /\$95\.00/)
})
test('Custom pickers, keyboard navigation, counters and terminal overrides', async () => {
  await open('/reservation', 390)
  assert.equal(
    await page.locator('select,input[type=date],input[type=time],input[type=number]').count(),
    0,
  )
  assert.equal(await page.locator('.bill strong').count(), 0)
  await fill('pickup', 'Bellevue')
  await fill('destination', 'pier 91')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await page.waitForSelector('#ship')
  assert.equal(await value('direction'), 'destination')
  await chooseOption(page, 'service', 'Private transfer')
  assert.equal(await value('destination'), 'Pier 91')
  await fill('pickup', 'SEA')
  await page.keyboard.press('Tab')
  assert.equal(await value('service'), 'private-transfer')
  await click('#date')
  await page.keyboard.press('Escape')
  await page.waitForSelector('#date:focus')
  assert.equal(await value('date'), '')
  await chooseDate(page, 'date', date)
  await chooseTime(page, 'time', '00:07')
  assert.equal(await value('time'), '00:07')
  await click('#time')
  await button('PM')
  await button(':45')
  await click('.apply-time')
  assert.equal(await value('time'), '12:45')
  await button('Increase passengers')
  await button('Increase bags')
  assert.equal(await value('passengers'), '2')
  assert.equal(await value('bags'), '1')
  await button('Decrease bags')
  assert.ok(await page.isDisabled('[aria-label="Decrease bags"]'))
  await submit()
  await page.waitForSelector('.option')
  const bounds = await page.locator('.continue-action').boundingBox()
  assert.ok(bounds.y + bounds.height <= 841)
})

test('Popular routes, reverse journey, estimate and booking handoff', async () => {
  await open('/service-areas', 390)
  await click('#map-bellevue')
  assert.match(await page.innerText('.route-stats'), /105\.50/)
  const path = page.locator('.route-map .trace')
  const endpoints = () =>
    path.evaluate((line) => {
      const start = line.getPointAtLength(0)
      const end = line.getPointAtLength(line.getTotalLength())
      return [start, end].map((p) => [Math.round(p.x), Math.round(p.y)])
    })
  const outward = await endpoints()
  await button('Reverse route')
  assert.deepEqual(await endpoints(), outward.reverse())
  await page.emulateMedia({ reducedMotion: 'reduce' })
  assert.equal(await path.evaluate((el) => globalThis.getComputedStyle(el).animationName), 'none')
  await page.emulateMedia({ reducedMotion: env.TEST_MOTION === 'on' ? 'no-preference' : 'reduce' })
  await click('.map-copy a[href="/rates"]')
  assert.equal(await value('pickup'), 'Bellevue')
  await button('Round trip')
  await fill('passengers', '4')
  assert.equal(await page.locator('.quote-row').count(), 2)
  assert.match(await page.innerText('.quote-row'), /297\.00/)
  await click('.quote-row')
  assert.equal(await value('service'), 'airport-transfers')
  assert.equal(await value('direction'), 'destination')
  assert.equal(await value('passengers'), '4')
  assert.ok(await page.isVisible('#returnDate'))
  await click('footer a[href="/rates"]')
  await button('Hourly')
  await fill('duration', '2.5')
  assert.match(await page.innerText('.quote-row'), /362\.50/)
  await fill('passengers', '23')
  await click('.quote aside a[href="/contact"]')
  assert.match(await value('message'), /23 passengers/)
  assert.equal(await value('inquiry'), 'Events and groups')
})
test('Menus, comparison, galleries and capacity preselection', async () => {
  await open('/')
  await button('Services menu')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Escape')
  assert.ok(await page.locator('[aria-label="Services menu"]:focus').count())
  await button('Fleet menu')
  await click('header .bar a[href="/fleet/compare"]')
  await button('Executive Van')
  assert.equal(await page.locator('.compare thead th').count(), 2)
  await click('thead a[href="/fleet/suv"]')
  await button('Interior')
  assert.match(await page.locator('.gallery>img').getAttribute('src'), /suv-inside/)
  await button('Next photo')
  assert.match(await page.locator('.gallery>img').getAttribute('src'), /suv-756/)
  await click('.vehicle-view .btn')
  await route()
  await submit()
  assert.ok(await page.isChecked('[value=suv]'))
  await page.setViewportSize({ width: 390, height: 844 })
  await button('Open menu')
  await button('Services menu')
  await click('dialog a[href="/services/cruise-transfers"]')
  assert.match(await page.innerText('.steps'), /Pier 66/)
})
test('Multi-city timing, added ride removal, advanced luggage and printable review', async () => {
  await open('/reservation', 390)
  await button('Multi-city')
  await route()
  assert.equal(await value('leg0-pickup'), 'Bellevue')
  await fill('leg0-destination', 'Downtown Seattle')
  await page.keyboard.press('Escape')
  await chooseDate(page, 'leg0-date', date)
  await chooseTime(page, 'leg0-time', '11:15')
  await button('Add another ride')
  await submit()
  assert.ok(await page.isVisible('#leg1-destination-error'))
  await button('Remove ride 3')
  await click('.luggage summary')
  await button('Increase carry-ons')
  await button('Increase personal items')
  await button('Stroller')
  await submit()
  assert.ok(await page.isDisabled('[value=sedan]'))
  await vehicle('suv')
  await review()
  assert.match(await page.innerText('.itinerary'), /Ride 2/)
  assert.match(await page.innerText('.itinerary'), /Stroller/)
  await pay('$270.00')
  assert.match(await page.innerText('.itinerary'), /Ride 2/)
})

test('Compare photos, align mobile fares and reserve the selected vehicle', async () => {
  await open('/fleet/compare', 320)
  await button('Interior')
  assert.equal(await page.locator('.compare-images img[src*="-inside-"]').count(), 3)
  for (const count of [3, 2]) {
    const aligned = await page.locator('.vehicle-matrix').evaluate((matrix) => {
      const pictures = [...matrix.querySelectorAll('.compare-images img')]
      const amounts = matrix.querySelectorAll('.base-rate td')
      const middle = (el) => {
        const r = el.getBoundingClientRect()
        return r.left + r.width / 2
      }
      return pictures.map((img, i) => Math.abs(middle(img) - middle(amounts[i])) < 1)
    })
    assert.deepEqual(aligned, Array(count).fill(true))
    await button('Executive Sedan')
  }
  await click('.compare-images a[href="/fleet/van"]')
  assert.match(await page.locator('.gallery>img').getAttribute('src'), /van-inside/)
  await page.goBack()
  await click('.compare [aria-label="Select Luxury SUV"]')
  await route()
  await submit()
  assert.ok(await page.isChecked('[value=suv]'))
})

test('Service areas stays on one line and long fare summaries scroll with the page', async () => {
  await open('/services/airport-transfers', 1536)
  const link = page.locator('.bar a[href="/service-areas"]')
  await page.evaluate(() => globalThis.document.fonts.ready)
  for (const width of [1051, 1281, 1536, 1920]) {
    await page.setViewportSize({ width, height: 728 })
    const lines = await link.evaluate((el) => {
      const range = el.ownerDocument.createRange()
      range.selectNodeContents(el)
      return range.getClientRects().length
    })
    assert.equal(lines, 1)
    assert.ok(await page.locator('.bar').evaluate((el) => el.scrollWidth <= el.clientWidth + 1))
  }
  await click('.detail .btn')
  await fill('destination', 'Downtown Seattle')
  await page.keyboard.press('Escape')
  await schedule()
  await fill('passengers', '5')
  await fill('bags', '4')
  await submit()
  await vehicle('suv')
  await click('[type=checkbox]')
  for (const [i, stop] of [
    'Pike Place Market',
    'Fairmont Olympic Hotel',
    'Seattle Art Museum',
  ].entries()) {
    await button('Add child seat')
    await button('Add extra stop')
    await fill('stop' + i, stop)
  }
  assert.match(await page.innerText('.bill'), /\$265\.00/)
  assert.equal(await page.locator('.breakdown dl dd').count(), 4)
  for (const [width, height] of [
    [1536, 728],
    [1280, 440],
    [320, 640],
  ]) {
    await page.setViewportSize({ width, height })
    if (width === 320) {
      assert.ok(await page.isHidden('.breakdown'))
      await click('.bill')
      await page.waitForSelector('.breakdown')
    }
    const panel = page.locator('.estimate')
    await panel.evaluate((el) =>
      Promise.all(el.getAnimations({ subtree: true }).map((animation) => animation.finished)),
    )
    assert.ok(
      await panel.evaluate((el) =>
        [el, ...el.querySelectorAll('.breakdown')].every(
          (part) =>
            part.scrollHeight <= part.clientHeight + 1 && part.scrollWidth <= part.clientWidth + 1,
        ),
      ),
      'The summary should fit its content at ' + width + 'px',
    )
    if (width === 1280) {
      await page.locator('.extras .btn').scrollIntoViewIfNeeded()
      const total = await page.locator('.bill').boundingBox()
      assert.ok(total.y >= 100 && total.y + total.height <= height)
    }
  }
  await button('Hide journey summary')
  assert.ok(await page.isHidden('.breakdown'))
})

test('Home trip details follow the terminal and only offer vehicles that fit', async () => {
  await open('/', 390)
  await fill('pickup', 'SEA')
  await fill('destination', 'Bellevue')
  await page.keyboard.press('Escape')
  await click('.trip-options summary')
  await fill('flight', 'AS 212')
  await chooseOption(page, 'vehicle', 'Executive Sedan')
  await fill('bags', '3')
  assert.equal(await value('vehicle'), '')
  await click('#vehicle')
  assert.equal(await page.locator('.choices[open]').getByText('Executive Sedan').count(), 0)
  await button('Luxury SUV')
  await schedule()
  await fill('bags', '-1')
  await click('.trip-options summary')
  await click('.planner .btn')
  await page.waitForSelector('#bags-error')
  assert.ok(await page.isVisible('#bags'))
  await fill('bags', '3')
  await click('.planner .btn')
  await page.waitForSelector('.journey')
  assert.equal(await value('flight'), 'AS 212')
  assert.equal(await value('bags'), '3')
  await submit()
  assert.ok(await page.isChecked('[value=suv]'))
  await click('.brand')
  await click('.trip-options summary')
  await fill('pickup', 'Pier 66')
  await page.keyboard.press('Tab')
  assert.ok(await page.isVisible('#ship'))
  assert.ok(await page.isHidden('#flight'))
  await fill('ship', 'Pacific')
  await button('Hourly')
  assert.ok(await page.isHidden('#ship'))
  await button('One-way')
  assert.equal(await value('ship'), '')
})

test('A new quote or map route clears old trip details while resume keeps them', async () => {
  await open('/services/airport-transfers')
  await click('.detail .btn')
  await fill('destination', 'Downtown Seattle')
  await page.keyboard.press('Escape')
  await fill('flight', 'AS 212')
  await schedule()
  await submit()
  await vehicle('sedan')
  await click('[type=checkbox]')
  await button('Add extra stop')
  await fill('stop0', 'Pike Place Market')
  await click('[value="15"]')
  await submit()
  await button('Use sample details')
  await click('.bar a[href="/rates"]')
  await page.getByRole('link', { name: 'Resume your current trip' }).click()
  assert.match(await page.innerText('.bill'), /161\.00/)
  assert.equal(await value('flight'), 'AS 212')
  await click('.bar a[href="/rates"]')
  await fill('destination', 'Tacoma')
  await page.keyboard.press('Escape')
  assert.match(await page.innerText('.quote-row'), /119\.50/)
  await click('.quote-row')
  assert.match(await page.innerText('.bill'), /119\.50/)
  assert.doesNotMatch(
    await page.innerText('.estimate'),
    /Alex Morgan|Gratuity|Extra stop|Meet & greet/,
  )
  assert.equal(await value('flight'), '')
  assert.equal(await value('date'), '')
  await fill('flight', 'AS 560')
  await click('.bar a[href="/service-areas"]')
  await click('#map-bellevue')
  await click('.map-copy .btn')
  assert.equal(await value('destination'), 'Bellevue')
  assert.equal(await value('flight'), '')
})

test('Every visible map label selects its own destination', async () => {
  await open('/service-areas')
  await page.evaluate(() => globalThis.document.fonts.ready)
  for (const width of [320, 390, 430, 1024, 1366]) {
    await page.setViewportSize({ width, height: 800 })
    await page.locator('.route-map').evaluate((el) => el.scrollIntoView({ block: 'center' }))
    const missed = await page.locator('.route-map button span').evaluateAll((labels) =>
      labels
        .filter((label) => {
          const rect = label.getBoundingClientRect()
          for (let x = rect.left + 2; x < rect.right; x += 4) {
            for (let y = rect.top + 2; y < rect.bottom; y += 4) {
              const hit = label.ownerDocument.elementFromPoint(x, y)
              if (!label.parentElement.contains(hit)) return true
            }
          }
          return false
        })
        .map((label) => label.textContent),
    )
    assert.deepEqual(missed, [], 'Overlapping label at ' + width)
    await click('#map-bellevue')
    const label = await page.locator('#map-downtown span').boundingBox()
    await page.mouse.click(label.x + label.width * 0.79, label.y + label.height * 0.33)
    assert.match(await page.innerText('.endpoints'), /Downtown Seattle/)
  }
})

test('Mobile Tab and Shift+Tab keep the luggage control above Continue', async () => {
  await open('/reservation')
  for (const width of [320, 390, 844]) {
    await page.setViewportSize({ width, height: width === 844 ? 390 : 720 })
    await page.evaluate(() => globalThis.scrollTo(0, 0))
    await page.focus('#service')
    const summary = page.locator('.luggage summary')
    const visible = () =>
      summary.evaluate((el) => {
        const rect = el.getBoundingClientRect()
        const bar = el.ownerDocument.querySelector('.continue-action').getBoundingClientRect()
        return (
          el.matches(':focus') &&
          rect.bottom < Math.min(bar.top, globalThis.innerHeight) &&
          rect.top > el.ownerDocument.querySelector('header').getBoundingClientRect().bottom
        )
      })
    for (let i = 0; i < 16; i++) {
      await page.keyboard.press('Tab')
      assert.equal(await page.locator('body:focus').count(), 0)
      if (await summary.evaluate((el) => el.matches(':focus'))) break
    }
    assert.ok(await visible(), 'Forward at ' + width)
    await page.keyboard.press('Tab')
    await page.keyboard.press('Shift+Tab')
    assert.ok(await visible(), 'Backward at ' + width)
  }
})

test('Footer keeps both actions outside the logo clear space', async () => {
  await open('/')
  await page.evaluate(() => globalThis.document.fonts.ready)
  for (const width of [320, 390, 440, 450, 580, 600, 620, 650, 651, 768, 980, 981, 1366]) {
    await page.setViewportSize({ width, height: 820 })
    const logo = await page.locator('.footer-brand img').boundingBox()
    assert.ok(logo.width >= 240)
    for (const selector of ['.text-link', '.call-highline']) {
      const action = await page.locator('.footer-brand ' + selector).boundingBox()
      const gap = Math.max(action.x - logo.x - logo.width, action.y - logo.y - logo.height)
      assert.ok(gap >= logo.height / 4, selector + ' at ' + width + 'px')
      assert.ok(action.x + action.width <= width)
    }
  }
})

test('Compact branding and fleet action placement survive viewport changes', async () => {
  await open('/fleet')
  await page.evaluate(() => globalThis.document.fonts.ready)
  for (const width of [320, 390, 580, 581, 768, 1051, 1366]) {
    await page.setViewportSize({ width, height: 820 })
    const logo = page.locator('.brand img')
    await logo.evaluate((img) => img.decode())
    const src = await logo.evaluate((img) => img.currentSrc)
    assert.match(src, width <= 580 ? /emblem-/ : /highline/)
    assert.ok((await logo.boundingBox()).width >= (width <= 580 ? 32 : 240))
    const positions = []
    for (const id of ['sedan', 'suv', 'van']) {
      await click('.tabs #' + id)
      positions.push(
        await page
          .locator('.fleet-panel')
          .evaluate((el) => el.querySelector('.btn').offsetTop - el.offsetTop),
      )
    }
    assert.equal(new Set(positions).size, 1, 'Fleet position at ' + width)
  }
})

test('Account access, password controls and sample-only remember option', async () => {
  await open('/')
  await click('.account-link')
  await button('Sign in')
  assert.ok(await page.isVisible('#email-error'))
  await fill('email', 'alex@example.com')
  await fill('password', 'sample')
  await button('Show password')
  assert.equal(await page.getAttribute('#password', 'type'), 'text')
  await button('Hide password')
  await button('Sign in')
  assert.ok(await page.isVisible('#password-error'))
  await click('a[href="/account/forgot"]')
  await page.getByRole('heading', { name: 'Reset password' }).waitFor()
  await fill('email', 'alex@example.com')
  await button('Preview reset link')
  assert.match(await page.innerText('main'), /No email was sent/)
  await button('Change email')
  await click('.access-links a')
  await page.getByRole('heading', { name: 'Welcome back' }).waitFor()
  await fill('email', 'alex@example.com')
  await fill('password', 'Highline1')
  await click('[type=checkbox]')
  await button('Sign in')
  await page.waitForSelector('.featured')
  assert.equal(
    await page.evaluate(() => JSON.stringify(globalThis.localStorage)),
    '{"highline.sample":"yes"}',
  )
  await page.reload()
  await page.waitForSelector('.featured')
  await button('Sign out')
  await page.waitForSelector('#password')
  assert.equal(await page.evaluate(() => globalThis.localStorage.length), 0)
})

test('Create a temporary account from the mobile menu and leave without saving credentials', async () => {
  await open('/', 320)
  await button('Open menu')
  await click('.menu-content a[href="/account/sign-in"]')
  await click('.access-links a')
  await fill('first', 'Avery')
  await fill('last', 'Jones')
  await fill('phone', '206-555-0142')
  await fill('email', 'avery@example.com')
  await fill('password', 'short')
  await button('Create account')
  assert.ok(await page.isVisible('#password-error'))
  await fill('password', 'Temporary-123')
  assert.match(await page.innerText('.strength'), /Strong/)
  await button('Create account')
  await page.waitForSelector('.empty-rides')
  assert.match(await page.innerText('h1'), /Avery/)
  assert.equal(await page.evaluate(() => globalThis.document.documentElement.scrollWidth), 320)
  await page.reload()
  await page.waitForSelector('#password')
  assert.equal(await value('email'), '')
  assert.equal(
    await page.evaluate(() => globalThis.localStorage.length + globalThis.sessionStorage.length),
    0,
  )
  await click('.access-links a[href="/reservation"]')
  await page.waitForSelector('.journey')
})

test('Manage bookings, reschedule and confirm cancellation before booking again', async () => {
  await open('/account/sign-in', 390)
  await button('Use sample account')
  await click('.ride-bottom a')
  await button('Reschedule')
  await schedule()
  await button('Save schedule')
  await page.waitForSelector('.manage-ride [role=status]')
  assert.match(await page.innerText('#itinerary'), /Sep 10, 2035/)
  await button('Cancel ride')
  await button('Keep ride')
  await button('Cancel ride')
  await button('Confirm cancellation')
  assert.match(await page.innerText('.manage-ride'), /Cancelled/)
  await click('.member-tabs a[href="/account/bookings"]')
  await button('Completed')
  assert.match(await page.innerText('.ride-list'), /HL-7234AE/)
  await button('Cancelled')
  assert.equal(await page.locator('.ride-card').count(), 2)
  await click('.ride-bottom a')
  await button('Book again')
  await page.waitForSelector('.journey')
  assert.equal(await value('date'), '')
  assert.equal(await value('destination'), 'Downtown Seattle')
  await button('Open menu')
  await click('.menu-content a[href="/account"]')
  await button('Sign out')
  await click('.access-links a[href="/reservation"]')
  assert.equal(await value('destination'), '')
})

test('Saved places and preferences feed checkout and the receipt appears under My bookings', async () => {
  await open('/account/sign-in')
  await button('Use sample account')
  await click('.member-tabs a[href="/account/places"]')
  await button('Add a place')
  await fill('name', 'Home')
  await fill('pickup', 'Bellevue')
  await button('Save place')
  assert.ok(await page.isVisible('#name-error'))
  await fill('name', 'Hotel')
  await button('Save place')
  await button('Edit Hotel')
  await fill('pickup', 'Downtown Seattle')
  await button('Save place')
  await button('Edit Work')
  await button('Remove place')
  await button('Confirm removal')
  await click('.member-tabs a[href="/account/profile"]')
  await fill('notes', 'Quiet ride')
  await button('Save changes')
  await click('.bar a.btn')
  await fill('pickup', 'Hotel')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  assert.equal(await value('pickup'), 'Downtown Seattle')
  await fill('destination', 'Home')
  await click('#destination-places0')
  assert.equal(await value('destination'), 'Bellevue')
  await schedule()
  await submit()
  await vehicle('sedan')
  await submit()
  await button('Use my details')
  assert.equal(await value('notes'), 'Quiet ride')
  await submit()
  await pay('$95.00')
  const reference = (await page.innerText('.ref')).match(/HL-[A-F0-9]{6}/)[0]
  await click('.confirmed a[href="/account/bookings"]')
  await page.waitForSelector('.ride-list')
  assert.ok((await page.innerText('.ride-list')).includes(reference))
})

for (const width of [390, 1366]) {
  test(`Airport and address menus stay aligned and keyboard accessible at ${width}px`, async () => {
    await open('/services/airport-transfers', width)
    await click('.detail .btn')
    await page.waitForSelector('#direction')
    const menu = page.locator('.field-menu')
    async function checkAlignment(id) {
      await menu.waitFor()
      const field = await page.locator('#' + id).boundingBox()
      const panel = await menu.boundingBox()
      assert.ok(Math.abs(field.x - panel.x) < 1 && Math.abs(field.width - panel.width) < 1)
      assert.equal(await page.locator('dialog:modal').count(), 0)
    }
    await click('#pickup')
    await checkAlignment('pickup')
    await page.keyboard.press('Escape')
    assert.equal(await page.locator('#pickup:focus').count(), 1)
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    assert.equal(await value('pickup'), 'Paine Field Airport')
    await page.setViewportSize({ width, height: 620 })
    await page.locator('#destination').evaluate((input) => {
      globalThis.scrollBy(0, input.getBoundingClientRect().top - 465)
    })
    await click('#destination')
    await checkAlignment('destination')
    const label = await page.locator('label[for="destination"]').boundingBox()
    const panel = await menu.boundingBox()
    assert.ok(panel.y + panel.height <= label.y)
    await fill('destination', 'Belle')
    assert.equal(await page.locator('.field-menu.above').count(), 1)
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    assert.equal(await value('destination'), 'Bellevue')
    assert.equal(await menu.count(), 0)
  })
}
