const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright');
const assert = require('node:assert/strict');
(async()=>{
 const browser = await chromium.launch({ executablePath:process.env.BROWSER_PATH, headless:true });
 try {
 const page = await browser.newPage(); page.setDefaultTimeout(9000);
 if (process.env.SHOTS) require('node:fs').mkdirSync(process.env.SHOTS, { recursive: true });
 const base = process.env.DEMO_URL || 'http://localhost:3000';
 for(const width of [1440,1024,768,390]){
  await page.setViewportSize({width,height:900});
  for(const route of (width===1024 || width===768?['overview']:['overview','assistant','prompts','knowledge','personas','facts','settings','style-preview'])){
   await page.goto(`${base}/${route}`);
   await page.locator('main').waitFor();
   const geometry = () => page.evaluate(()=>{ const m=document.querySelector('main');const nav=document.querySelector('[aria-label="主导航"]');return {scroll:document.documentElement.scrollWidth, main:m.getBoundingClientRect().left, nav:nav?.getBoundingClientRect().right, gradient:getComputedStyle(m).backgroundImage}; });
   const check = async label => {const g=await geometry(); assert(g.scroll<=width+1,`${label} page overflow ${JSON.stringify(g)}`); if(route!=='style-preview') assert(g.nav>0&&g.main>=g.nav-1,`${label} left navigation`);assert.notEqual(g.gradient,'none',`${label} blue canvas gradient`);};
   await check(`${width} ${route}`);
   if(route==='overview') for(const tab of ['引用','情感','准确性','可见度']) {await page.getByRole('button',{name:tab,exact:true}).click();await check(`${width} ${tab}`);}
   if(route==='overview') {
    await page.getByRole('button',{name:'准确性',exact:true}).click();
    await page.getByText('声明明细',{exact:true}).waitFor();
    await page.getByText('AI 原文',{exact:true}).waitFor();
    const evidence = page.getByRole('heading',{name:/核对依据/});
    await evidence.waitFor();
    const bounds = await evidence.boundingBox();
    assert(bounds && bounds.x >= 0 && bounds.x + bounds.width <= width + 1, '核对依据无需横向滚动');
    await page.getByRole('button',{name:/无法判定 2/}).click();
    await page.getByText('保修与售后因市场而异',{exact:true}).waitFor();
    if(process.env.SHOTS) { await page.evaluate(()=>window.scrollTo(0,0)); await page.waitForTimeout(800); await page.screenshot({path:`${process.env.SHOTS}/accuracy-${width}.png`}); }
    await page.getByRole('button',{name:'可见度',exact:true}).click();
    const switcher=page.getByRole('button',{name:/切换项目/});
    await switcher.focus(); await page.keyboard.press('Enter');
    await page.getByRole('menuitem',{name:/新建项目/}).click();
    await page.getByRole('dialog',{name:'新建项目'}).getByRole('button',{name:'关闭',exact:true}).click();
   }
   if(route==='facts'||route==='personas'||route==='knowledge') {
    if(route==='knowledge'){await page.getByText('产品手册与规格',{exact:true}).click();await page.getByRole('heading',{name:'产品手册与规格'}).waitFor();}
    const button={facts:'添加事实',personas:'新建',knowledge:'添加文件'}[route];
    await page.getByRole('button',{name:button,exact:true}).first().click();
    await page.getByRole('dialog').getByRole('button',{name:'关闭',exact:true}).click();
   }
   if(route==='prompts') {
    await page.getByRole("button",{name:/条提示词/}).first().click();
    await page.getByRole('button',{name:'查看',exact:true}).first().click();
    await page.getByRole('dialog',{name:'提示词详情'}).getByRole('button',{name:'关闭',exact:true}).click();
   }
   if(route==='settings'){
    await page.getByRole('button',{name:'编辑',exact:true}).first().click();
    await page.getByRole('button',{name:'取消',exact:true}).first().click();
   }
   if(route==='assistant') await page.locator('textarea').fill('核对概览指标');
   if(width!==1024 && ['overview','facts','assistant'].includes(route) && process.env.SHOTS) { await page.evaluate(()=>window.scrollTo(0,0)); await page.waitForTimeout(800); await page.screenshot({path:`${process.env.SHOTS}/${route}-${width}.png`}); }
   console.log('PASS',width,route);
  }
 }
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
