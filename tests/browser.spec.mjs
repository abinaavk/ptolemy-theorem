import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
const routes=['/','/playground','/proof','/quiz','/cheatsheet'];
for(const theme of ['dark','light']){
  test(`${theme}: every page is accessible and fits desktop and 360px`,async({page})=>{
    const errors=[];page.on('pageerror',error=>errors.push(error.message));
    for(const route of routes){
      await page.goto(route);await page.evaluate(t=>{document.documentElement.dataset.theme=t;},theme);
      await expect(page.locator('main')).toBeVisible();
      for(const width of [1440,360]){
        await page.setViewportSize({width,height:900});
        await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),{message:`${route} at ${width}px`}).toBe(true);
        const results=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
        expect(results.violations,`${route}, ${theme}, ${width}px`).toEqual([]);
      }
    }expect(errors).toEqual([]);
  });
}
test('keyboard, off-circle condition, presets, and seven proof steps',async({page})=>{
  await page.goto('/');const value=page.locator('#hero-diagram [data-value=left]');const before=await value.textContent();await page.locator('#hero-diagram [data-point=A]').focus();await page.keyboard.press('ArrowRight');await expect(value).not.toHaveText(before);
  await page.locator('.unlock-d').check();await expect(page.locator('#condition-diagram .equals')).toHaveText('≤');await page.locator('.unlock-d').uncheck();await expect(page.locator('#condition-diagram .equals')).toHaveText('=');
  await page.locator('[data-target=preset-diagram] [data-preset=rectangle]').click();await expect(page.locator('.preset-caption')).toContainText('Pythagoras');
  for(let i=0;i<6;i++)await page.locator('.next').click();await expect(page.locator('.proof-step:visible h3')).toHaveText('Two pieces. One theorem.');await expect(page.locator('.next')).toBeDisabled();await page.locator('.prev').click();await expect(page.locator('.step-count')).toHaveText('06 / 07');
});
test('six quiz answers, helpful hints, and regenerated numbers',async({page})=>{
  await page.goto('/quiz');const cards=page.locator('.question');await expect(cards).toHaveCount(6);
  await page.locator('#answer-0').fill('0');await cards.nth(0).locator('button').click();await expect(cards.nth(0)).toContainText('Try again.');
  const rectangle=(await cards.nth(0).locator('h2').textContent()).match(/lengths (\d+) and (\d+)/);const square=(await cards.nth(1).locator('h2').textContent()).match(/length (\d+)/);const lengths=(await cards.nth(2).locator('p').first().textContent()).match(/= (\d+(?:\.\d+)?)/g).map(s=>Number(s.slice(2)));const converse=(await cards.nth(3).locator('p').first().textContent()).match(/= (\d+(?:\.\d+)?)/g).map(s=>s.slice(2));const arc=(await cards.nth(4).locator('p').first().textContent()).match(/= (\d+)/g).map(s=>Number(s.slice(2)));
  const answers=[Number(rectangle[1])**2+Number(rectangle[2])**2,Number(square[1])*Math.sqrt(2),(lengths[0]*lengths[1]+lengths[2]*lengths[3])/lengths[4],converse[0]===converse[1]?'yes':'no',arc[0]+arc[1],'AC, BD'];
  for(let i=0;i<6;i++){const input=page.locator(`#answer-${i}`);if(i===3||i===5)await input.selectOption(answers[i]);else await input.fill(String(answers[i]));await cards.nth(i).locator('button').click();await expect(cards.nth(i)).toHaveClass(/correct/);}
  await expect(page.locator('#score')).toHaveText('6 / 6');await page.locator('#new-quiz').click();await expect(page.locator('#score')).toHaveText('0 / 6');
});
test('touch dragging has 44px targets',async({browser})=>{
  const context=await browser.newContext({viewport:{width:360,height:800},isMobile:true,hasTouch:true});const page=await context.newPage();
  try{await page.goto('http://127.0.0.1:5128/playground');const box=await page.locator('[data-point=B] .hit').boundingBox();expect(box.width).toBeGreaterThanOrEqual(43.9);const old=await page.locator('[data-value=left]').textContent();const client=await context.newCDPSession(page),x=box.x+box.width/2,y=box.y+box.height/2;await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});await client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x-20,y:y+30}]});await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await expect(page.locator('[data-value=left]')).not.toHaveText(old);}finally{await context.close();}
});
test('all routes work offline after the initial cache',async({page,context})=>{
  await page.goto('/');await page.evaluate(()=>navigator.serviceWorker.ready);await page.waitForFunction(()=>navigator.serviceWorker.controller!==null);await context.setOffline(true);
  try{for(const route of routes){await page.goto(route);await expect(page.locator('h1')).toBeVisible();if(route!=='/quiz')await expect(page.locator('[data-value=left]').first()).not.toHaveText('—');}}finally{await context.setOffline(false);}
});
