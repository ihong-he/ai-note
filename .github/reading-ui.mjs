import { chromium } from 'playwright-core'
import { mkdirSync, readFileSync } from 'node:fs'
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
  page.on('pageerror', e=>errors.push(page.url()+' '+e.message))
  page.on('console', e=>{if(/hydration/i.test(e.text()))errors.push(page.url()+' '+e.text())})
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
    const historyLink = mobile ? '.history-button' : '.VPNavBarMenu a[href$="history.html"]'
    assert.equal(await page.locator('.VPNavBar a:has-text("飞书总目录")').count(),0)
    const activityLink = mobile ? '.VPNavBar a[aria-label="打卡与统计"]' : '.VPNavBarMenu a[href$="activity.html"]'
    await click(activityLink)
    await page.waitForSelector('.goal-dial')
    await capture(name+'-activity')
    assert.equal(await page.inputValue('.goal-setting select'),'30')
    await click(historyLink)
    await page.waitForSelector('.records-empty')
    await page.waitForSelector('.record-tabs a[aria-current]')
    assert.match(page.url(), /history\.html$/)
    await page.goto(home)
    await page.waitForSelector('.stage-panel.current .lesson')
    if(compact){
      await click('.start')
      await page.waitForSelector('.reading-tools')
      await capture(name+'-reader')
      await click('.export-trigger')
      await capture(name+'-export')
      const rect=await find('.export-panel').boundingBox()
      assert(rect.x>=0 && rect.x+rect.width<=width+1)
      await click('.reading-tools .stage-tag')
      assert.equal(await page.locator('.export-panel').count(),0)
      await click(historyLink)
      await page.waitForSelector('.resume-link')
      await capture(name+'-records')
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
    await click('.saved-link')
    await page.waitForSelector('.record-tabs a[href$="#saved"][aria-current]')
    await page.reload()
    await page.waitForSelector('.record-tabs a[href$="#saved"][aria-current]')
    await click('.record-link')
    await page.waitForSelector('.reading-tools')
    await capture(name+'-reader')
    await click('.export-trigger')
    await capture(name+'-export')
    const rect=await find('.export-panel').boundingBox()
    assert(rect.x>=0 && rect.x+rect.width<=width+1)
    await click('.reading-tools .stage-tag')
    assert.equal(await page.locator('.export-panel').count(),0)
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
    await click(historyLink)
    await page.waitForSelector('.resume-link')
    assert.equal(await find('.resume-link').getAttribute('href'),resume)
    await capture(name+'-records')
    await page.fill('.record-tools input','没有这个标题')
    await page.waitForSelector('.records-empty')
    await click('.records-empty button')
    await page.selectOption('.record-select select','2')
    await page.waitForSelector('.records-empty')
    await click('.records-empty button')
    await click('.resume-link')
    await page.waitForSelector('.read-dock a')
    assert.equal(await find('.vp-doc').evaluate(el=>getComputedStyle(el).fontSize),'18px')
    await page.waitForTimeout(350)
    await page.goto(home+'lectures/chap02.html')
    await page.waitForSelector('.reading-tools')
    await click(historyLink)
    await page.waitForSelector('.record-row')
    assert.equal(await page.locator('.record-row').count(),2)
    await capture(name+'-two-records')
    await click('.remove-record')
    assert.equal(await page.locator('.record-row').count(),1)
    await click('.clear-records')
    await page.keyboard.press('Escape')
    assert.equal(await page.locator('.record-row').count(),1)
    await click('.clear-records')
    await click('.clear-dialog .danger')
    await page.waitForSelector('.records-empty')
    await page.reload()
    await page.waitForSelector('.records-empty')
    await click('.record-tabs a[href$="#saved"]')
    await page.waitForSelector('.record-row')
    await capture(name+'-saved')
    await click('.record-row .bookmark')
    await page.waitForSelector('.records-empty')
    await page.evaluate(()=>{
      localStorage.setItem('ai-note.history',JSON.stringify([{slug:'chap01',id:'',percent:34}]))
    })
    await page.goto(home+'history.html')
    await page.reload()
    await page.waitForSelector('.record-group')
    assert.match(await find('.record-group').innerText(),/更早/)
    assert.match(await find('.record-progress').innerText(),/34%/)
    console.log('Passed',width,'stage selection, filtering, bookmarks, reading, preview, history')
  } catch(e){
    await page.screenshot({path:'screens/'+name+'-error.png'})
    errors.push(page.url()+' '+e.stack)
  } finally {
    await page.close()
  }
}
async function checkActivity() {
  const page = await browser.newPage({timezoneId:'Asia/Shanghai',viewport:{width:1440,height:1080}})
  page.setDefaultTimeout(9000)
  page.on('pageerror', error=>errors.push(error.message))
  const read = ()=>page.evaluate(()=>JSON.parse(localStorage.getItem('ai-note.activity.v1')))
  const clock = page.clock
  const link = '.VPNavBarMenu a[href$="activity.html"]'
  try {
    await clock.install({time:new Date('2026-12-25T23:42:00+08:00')})
    await page.goto(home+'activity.html')
    await page.waitForSelector('.goal-dial')
    await page.selectOption('.goal-setting select','15')
    await page.click('.activity-start')
    await page.waitForSelector('.daily-link')
    await clock.runFor(20000)
    const first = '2026-12-25'
    assert.equal((await read()).days[first].articles.chap01.reads,0)
    await clock.runFor(130000)
    const paused = (await read()).days[first].articles.chap01
    assert.equal(paused.reads,1)
    assert(paused.ms>=120000 && paused.ms<125000)
    await clock.runFor(15000)
    assert.equal((await read()).days[first].articles.chap01.ms,paused.ms)
    for(let i=0; i<13; i++){
      await page.keyboard.press('Shift')
      await clock.runFor(65000)
    }
    assert.equal((await read()).days[first].goal,15)
    await page.click(link)
    await page.waitForSelector('.goal-dial svg')
    await page.selectOption('.goal-setting select','120')
    assert.equal((await read()).days[first].goal,15)
    await page.selectOption('.goal-setting select','15')
    await page.click('.activity-start')
    await page.waitForSelector('.daily-link')
    for(let i=0; i<17; i++){
      await page.keyboard.press('Shift')
      await clock.runFor(65000)
    }
    await page.click(link)
    await page.waitForSelector('.goal-dial svg')
    const stats = await read()
    assert.equal(stats.days[first].articles.chap01.reads,2)
    assert.equal(stats.days['2026-12-26'].goal,15)
    assert.equal(await page.locator('.activity-grid .done').count(),2)
    assert.match(await page.locator('.activity-summary dd').first().innerText(),/2/)
    await page.screenshot({path:'screens/activity-populated.png'})
    await page.locator('.trend-switch button').last().click()
    assert.equal(await page.locator('.trend-plot button').count(),30)
    await page.locator('.activity-grid .done').first().click()
    assert.match(await page.locator('.activity-table tbody').innerText(),/2 次/)
    await page.locator('.month-controls button').first().click()
    assert.equal(await page.locator('.activity-grid .done').count(),0)
    await page.reload()
    await page.waitForSelector('.goal-dial svg')
    assert.equal(await page.locator('.activity-grid .done').count(),2)
    console.log('Passed reading timer, inactivity, repeat reads, goal changes, midnight, streaks and daily totals')
  } catch(error) {
    await page.screenshot({path:'screens/activity-error.png'})
    errors.push(error.stack)
  } finally {
    await page.close()
  }
}

async function checkBackup() {
  const source = await browser.newPage()
  const target = await browser.newPage({viewport:{width:390,height:844},isMobile:true})
  const url = home+'activity.html'
  const storageKey = 'ai-note.activity.v1'
  const read = page => page.evaluate(() => [
    'ai-note.history','ai-note.bookmarks','ai-note.activity.v1','ai-note.last'
  ].map(key=>localStorage.getItem(key)))
  const importFile = file => target.locator('.transfer-actions input').setInputFiles(file)
  const preview = target.locator('.transfer-dialog[open]')
  for (const page of [source,target]) {
    page.setDefaultTimeout(8000)
    page.on('pageerror', e=>errors.push(e.message))
  }
  try {
    await source.goto(url)
    await source.waitForSelector('.goal-dial')
    await source.evaluate(key=>{
      localStorage.setItem(key, JSON.stringify({goal:10,days:{
        '2026-10-01':{goal:5,articles:{chap01:{ms:400000,reads:2}}}
      }}))
      localStorage.setItem('ai-note.bookmarks','["chap01"]')
      localStorage.setItem('ai-note.history',JSON.stringify([{slug:'chap01',percent:34,id:'目标',visitedAt:1777000000000}]))
    },storageKey)
    await source.reload()
    await source.waitForSelector('.goal-dial')
    assert.equal(await source.inputValue('.goal-setting select'),'30')
    const options = await source.locator('.goal-setting option').evaluateAll(nodes=>nodes.map(n=>Number(n.value)))
    assert.deepEqual(options,[15,30,45,60,120])
    await source.selectOption('.goal-setting select','120')
    const download = source.waitForEvent('download')
    await source.click('.export-data')
    const backup = await download
    assert.match(backup.suggestedFilename(),/ai-note-.*\.json$/)
    const path = await backup.path()
    const file = {name:'ai-note.json',mimeType:'application/json',buffer:readFileSync(path)}
    await target.goto(url)
    await target.waitForSelector('.goal-dial')
    const before = await read(target)
    await importFile({...file,buffer:Buffer.from('{"format":"other"}')})
    await target.waitForSelector('.transfer-notice.warning')
    assert.deepEqual(await read(target),before)
    await importFile(file)
    await preview.waitFor()
    await target.keyboard.press('Escape')
    await preview.waitFor({state:'hidden'})
    assert.deepEqual(await read(target),before)
    await importFile(file)
    await preview.locator('.confirm-import').click()
    await target.reload()
    await target.waitForSelector('.goal-dial')
    const first = await read(target)
    assert.equal(JSON.parse(first[0])[0].percent,34)
    assert.deepEqual(JSON.parse(first[1]),['chap01'])
    assert.equal(JSON.parse(first[2]).days['2026-10-01'].goal,5)
    assert.equal(first[3],'chap01')
    assert.equal(await target.inputValue('.goal-setting select'),'120')
    assert.match(await target.getAttribute('.activity-start','href'),/chap01.html#/)
    await importFile(file)
    await preview.locator('.confirm-import').click()
    assert.deepEqual(await read(target),first)
    await target.evaluate(()=>{
      localStorage.setItem('ai-note.bookmarks','["chap02"]')
      localStorage.setItem('ai-note.activity.v1',JSON.stringify({goal:20,days:{
        '2026-10-01':{articles:{chap01:{ms:450000,reads:1},chap02:{ms:50000,reads:1}}}
      }}))
    })
    await target.reload()
    await target.waitForSelector('.goal-dial')
    await importFile(file)
    await preview.waitFor()
    await target.screenshot({path:'screens/backup-preview.png'})
    await preview.locator('.confirm-import').click()
    const merged = await read(target)
    assert.deepEqual(JSON.parse(merged[1]),['chap02','chap01'])
    const day = JSON.parse(merged[2]).days['2026-10-01']
    assert.deepEqual(day.articles.chap01,{ms:450000,reads:2})
    assert.equal(day.articles.chap02.reads,1)
    await importFile(file)
    await preview.locator('input[value="replace"]').check()
    await preview.locator('.confirm-import').click()
    assert.deepEqual(await read(target),first)
    await target.goto(home+'history.html#saved')
    await target.waitForSelector('.record-row')
    assert.equal(await target.locator('.record-row').count(),1)
    console.log('Passed legacy goal, JSON export, empty device restore, cancellation, invalid input, repeat merge and replacement')
  } catch (e) {
    await target.screenshot({path:'screens/backup-error.png'})
    errors.push(e.stack)
  } finally {
    await source.close()
    await target.close()
  }
}

async function checkExport(){
  const page=await browser.newPage({locale:'zh-CN',viewport:{width:1280,height:900}})
  page.on('pageerror',e=>errors.push(e.message))
  try{
    await page.goto(home+'lectures/chap01.html')
    await page.waitForSelector('.export-trigger')
    await page.evaluate(()=>document.fonts.ready)
    const trigger=page.locator('.export-trigger')
    await trigger.click()
    await page.waitForSelector('[data-export=md]')
    await page.screenshot({path:'screens/export-menu.png'})
    await page.keyboard.press('Escape')
    assert.equal(await trigger.getAttribute('aria-expanded'),'false')
    for(const type of ['md','zip']){
      await trigger.click()
      const event=page.waitForEvent('download',{timeout:90000})
      await page.click('[data-export='+type+']')
      const file=await event
      assert(file.suggestedFilename().endsWith('.'+type))
      const data=readFileSync(await file.path())
      if(type==='md'){
        assert(data.equals(readFileSync('docs/public/exports/chap01.md')))
      }else{
        const {createRequire}=await import('node:module')
        const JSZip=createRequire(process.cwd()+'/package.json')('jszip')
        const zip=await JSZip.loadAsync(data,{checkCRC32:true})
        const md=await zip.file(/\.md$/)[0].async('string')
        const refs=Array.from(md.matchAll(/\((images\/image-\d+\.\w+)\)/g),m=>m[1])
        assert.equal(refs.length,await page.locator('.vp-doc img.lecture-image').count())
        for(const path of refs)assert(zip.file(path))
      }
    }
    await page.evaluate(()=>{
      window.print=()=>{
        const copy=document.querySelector('#lecture-print').cloneNode(true)
        copy.id='print-test'
        copy.hidden=true
        document.body.append(copy)
      }
    })
    await trigger.click()
    await page.click('[data-export=pdf]')
    await page.waitForSelector('#print-test',{state:'attached',timeout:70000})
    await page.evaluate(()=>{
      const paper=document.querySelector('#print-test')
      paper.id='lecture-print'
      paper.hidden=false
    })
    await page.emulateMedia({media:'print'})
    assert(await page.locator('#lecture-print h1').first().isVisible())
    assert.equal(await page.locator('.reading-tools:visible,.VPNav:visible,#lecture-print button').count(),0)
    assert.equal(await page.locator('#lecture-print img').count(),await page.locator('.vp-doc img.lecture-image').count())
    const pdf=await page.pdf({preferCSSPageSize:true,printBackground:true})
    assert(pdf.length>100000)
    console.log('Passed Markdown download, offline ZIP and PDF layout',pdf.length)
  }finally{await page.close()}
}

try{
  await checkExport()
  await checkBackup()
  await checkActivity()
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
