import { chromium } from 'playwright-core'
import { mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'

mkdirSync('screens', {recursive:true})
const browser = await chromium.launch({executablePath:'/usr/bin/google-chrome'})
const home = 'http://127.0.0.1:4173/ai-note/'
const errors = []

async function test(width, height, dark=false) {
  const mobile = width < 760
  const page = await browser.newPage({
    viewport:{width,height}, isMobile:mobile, hasTouch:mobile,
    colorScheme:dark?'dark':'light', locale:'zh-CN'
  })
  page.setDefaultTimeout(9000)
  page.on('pageerror', e=>errors.push(e.message))
  page.on('console', e=>{if(/hydration/i.test(e.text()))errors.push(e.text())})
  const find = selector=>page.locator(selector).first()
  const click = selector=>find(selector).click()
  const capture = async name=>{
    await page.waitForTimeout(350)
    await page.screenshot({path:'screens/'+name+'.png',animations:'disabled'})
    const overflow = await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)
    assert(overflow<=1,name+' overflow '+overflow)
  }
  const compact = ![390,1440].includes(width)
  const name = dark?'dark':compact?'width-'+width:mobile?'mobile':'homepage'
  try {
    await page.goto(home)
    await page.waitForSelector('.stage-panel.current .lesson')
    await page.evaluate(()=>document.fonts.ready)
    await capture(name)
    if(compact){
      await click('.start')
      await page.waitForSelector('.reading-tools')
      await capture(name+'-reader')
      return
    }
    for(const id of [2,3,4,5,1]){
      await page.locator('.stage-choice').nth(id-1).click()
      await page.waitForSelector('#panel-'+id+'.current .lesson')
      if(id===4){
        await page.evaluate(()=>window.scrollTo(0,document.body.scrollHeight/2))
        await page.waitForTimeout(250)
        const top = (await find('.stage-nav').boundingBox()).y
        assert(top>=60 && top<150, 'stage controls not reachable '+top)
      }
    }
    await page.fill('.title-filter input','作业')
    assert.equal(await page.locator('.current .lesson:visible').count(),2)
    await click('.title-filter button')
    await click('.current .fold')
    assert.equal(await page.locator('.current .nested:visible').count(),0)
    await click('.current .fold')
    await click('.current .bookmark')
    await page.reload()
    await click('.hero-actions button')
    await click('.library[open] li a')
    await page.waitForSelector('.reading-tools')
    await capture(name+'-reader')
    await click('[aria-label="增大字号"]')
    assert.equal(await find('.vp-doc').evaluate(el=>getComputedStyle(el).fontSize),'18px')
    await click('.focus-toggle')
    await page.waitForSelector('.is-reading .read-dock button')
    await page.keyboard.press('Escape')
    await page.waitForSelector('.VPNav')
    await click('img.lecture-image')
    await page.waitForSelector('.viewer[open] img')
    await page.waitForFunction(()=>document.querySelector('.viewer img').naturalWidth>0)
    await click('.viewer img')
    await page.waitForSelector('.viewer img.enlarged')
    await page.keyboard.press('ArrowRight')
    await page.waitForFunction(()=>document.querySelector('.controls span').textContent.startsWith('2 /'))
    await page.keyboard.press('Escape')
    await page.waitForSelector('.viewer',{state:'hidden'})
    await page.evaluate(()=>window.scrollTo(0,document.body.scrollHeight/2))
    await page.waitForSelector('.read-dock a')
    await page.waitForTimeout(600)
    await page.goto(home)
    await page.waitForSelector('.recent-line')
    const resume = await find('.start').getAttribute('href')
    assert(resume.includes('chap01.html#'), 'missing saved section')
    await click('.history-button')
    await page.waitForSelector('.library[open] li')
    await page.keyboard.press('Escape')
    await click('.start')
    await page.waitForSelector('.read-dock a')
    assert.equal(await find('.vp-doc').evaluate(el=>getComputedStyle(el).fontSize),'18px')
    console.log('Passed',width,'stage selection, filtering, bookmarks, reading, preview, history')
  } catch(e){
    await page.screenshot({path:'screens/'+name+'-error.png'})
    errors.push(e.message)
  } finally {
    await page.close()
  }
}
try{
  await test(1440,1080)
  await test(390,844)
  await test(1024,860,true)
  await test(320,680)
  await test(768,980)
  await test(960,880)
}finally{
  await browser.close()
}
assert.deepEqual(errors,[])
