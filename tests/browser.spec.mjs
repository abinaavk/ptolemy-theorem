import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
test.beforeEach(async({page})=>{await page.route('https://cdn.jsdelivr.net/**',r=>r.abort());});
const routes=['/','/story','/playground','/proof','/quiz','/cheatsheet'];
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
test('story keyboard, link cards, presets, and seven proof steps',async({page})=>{
  await page.goto('/story');const value=page.locator('#hero-diagram [data-value=left]');const before=await value.textContent();await page.locator('#hero-diagram [data-point=A]').focus();await page.keyboard.press('ArrowRight');await expect(value).not.toHaveText(before);
  await expect(page.locator('#the-circle')).toHaveCount(0);await expect(page.locator('.story-link[href="/proof"]')).toBeVisible();
  await page.locator('[data-target=preset-diagram] [data-preset=rectangle]').click();await expect(page.locator('.preset-caption')).toContainText('Pythagoras');
  await page.goto('/proof');for(let i=0;i<6;i++)await page.locator('.next').click();await expect(page.locator('.proof-step:visible h3')).toHaveText('Two pieces. One theorem.');await expect(page.locator('.next')).toBeDisabled();await page.locator('.prev').click();await expect(page.locator('.step-count')).toHaveText('06 / 07');
});
test('six quiz answers, helpful hints, and regenerated numbers',async({page})=>{
  await page.goto('/quiz');const cards=page.locator('.question');await expect(cards).toHaveCount(6);
  await page.locator('#answer-0').fill('0');await cards.nth(0).locator('button').click();await expect(cards.nth(0)).toContainText('Try again.');
  const rectangle=(await cards.nth(0).locator('h2').textContent()).match(/lengths (\d+) and (\d+)/);const square=(await cards.nth(1).locator('h2').textContent()).match(/length (\d+)/);const lengths=(await cards.nth(2).locator('p').first().textContent()).match(/= (\d+(?:\.\d+)?)/g).map(s=>Number(s.slice(2)));const converse=(await cards.nth(3).locator('p').first().textContent()).match(/= (\d+(?:\.\d+)?)/g).map(s=>s.slice(2));const arc=(await cards.nth(4).locator('p').first().textContent()).match(/= (\d+)/g).map(s=>Number(s.slice(2)));const trap=(await cards.nth(5).locator('h2').textContent()).match(/\d+/g).map(Number);
  const answers=[Number(rectangle[1])**2+Number(rectangle[2])**2,Number(square[1])*Math.sqrt(2),(lengths[0]*lengths[1]+lengths[2]*lengths[3])/lengths[4],converse[0]===converse[1]?'yes':'no',arc[0]+arc[1],Math.sqrt(trap[0]*trap[1]+trap[2]*trap[2])];
  for(let i=0;i<6;i++){const input=page.locator(`#answer-${i}`);if(i===3)await input.selectOption(answers[i]);else await input.fill(String(answers[i]));await cards.nth(i).locator('button').click();await expect(cards.nth(i)).toHaveClass(/correct/);}
  await expect(page.locator('#score')).toHaveText('6 / 6');await page.locator('#new-quiz').click();await expect(page.locator('#score')).toHaveText('0 / 6');
});
test('touch dragging has 44px targets',async({browser})=>{
  const context=await browser.newContext({viewport:{width:360,height:800},isMobile:true,hasTouch:true});const page=await context.newPage();
  try{await page.goto('http://127.0.0.1:5128/playground');const box=await page.locator('[data-point=B] .hit').boundingBox();expect(box.width).toBeGreaterThanOrEqual(43.9);const old=await page.locator('[data-value=left]').textContent();const client=await context.newCDPSession(page),x=box.x+box.width/2,y=box.y+box.height/2;await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});await client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x-20,y:y+30}]});await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await expect(page.locator('[data-value=left]')).not.toHaveText(old);}finally{await context.close();}
});
test('all routes work offline after the initial cache',async({page,context})=>{
  await page.goto('/');await page.evaluate(()=>navigator.serviceWorker.ready);await page.waitForFunction(()=>navigator.serviceWorker.controller!==null);await context.setOffline(true);
  try{for(const route of routes){await page.goto(route);await expect(page.locator('h1')).toBeVisible();if(!['/quiz','/cheatsheet'].includes(route))await expect(page.locator('[data-value=left]').first()).not.toHaveText('—');}}finally{await context.setOffline(false);}
});

test('precision inputs, label stability, history and free-mode presets',async({page})=>{
  await page.goto('/playground');const value=page.locator('[data-value=left]');const start=await value.textContent();
  await page.locator('[name=point]').selectOption('0');await page.locator('[name=angle]').fill('210');await page.locator('#precision-form button').click();
  await expect(value).not.toHaveText(start);await expect(page.locator('[data-point=A]')).toHaveAttribute('aria-label',/point A/);
  await page.locator('#undo').click();await expect(value).toHaveText(start);await page.locator('#redo').click();await expect(value).not.toHaveText(start);
  // A request across B clamps A before B; it never swaps A and B.
  await page.locator('[name=angle]').fill('359');await page.locator('#precision-form button').click();await expect(page.locator('.equals')).toHaveText('=');
  await page.locator('.unlock-all').check();await expect(page.locator('[name=angle]')).toBeDisabled();await page.locator('[data-preset=square]').click();await expect(page.locator('.unlock-all')).not.toBeChecked();await expect(page.locator('[name=angle]')).toBeEnabled();
  await page.locator('#snap-angle').check();await page.locator('[name=angle]').fill('230.12');await page.locator('#precision-form button').click();await expect(page.locator('[name=angle]')).toHaveValue('230.12');
  await page.locator('[data-point=A]').focus();await page.keyboard.press('Alt+ArrowRight');await expect(page.locator('[name=angle]')).toHaveValue('230.22');
  await page.locator('#precision-digits').selectOption('8');await expect(value).toHaveText(/^\d+\.\d{8}$/);
});
test('rectangle bridge, video playback, seeking and motion preference',async({page})=>{
  await page.goto('/story');await page.locator('[data-area-step="2"]').click();await expect(page.locator('.area-model')).toHaveAttribute('data-stage','2');await expect(page.locator('#area-explanation')).toContainText('AK + KC = AC');
  const left=Number(await page.locator('[data-area=first]').textContent()),right=Number(await page.locator('[data-area=second]').textContent()),total=Number(await page.locator('[data-area=total]').textContent());expect(Math.abs(left+right-total)).toBeLessThan(.0002);
  const video=page.locator('#explainer-video');await video.scrollIntoViewIfNeeded();
  await expect.poll(()=>video.evaluate(v=>v.readyState)).toBeGreaterThanOrEqual(1);expect(await video.evaluate(v=>v.duration)).toBeCloseTo(60,1);
  await page.locator('[data-video-time="24"]').click();await expect.poll(()=>video.evaluate(v=>v.currentTime)).toBeGreaterThan(24);await expect.poll(()=>video.evaluate(v=>v.paused)).toBe(false);
  await page.locator('#video-speed').selectOption('1.5');expect(await video.evaluate(v=>v.playbackRate)).toBe(1.5);
  await video.evaluate(v=>v.pause());await expect(page.locator('#motion-toggle')).toHaveCount(0);await expect(page.locator('html')).toHaveClass(/motion-paused/);
});


test('motion stays on: reveals content and morphs presets',async({page})=>{
  await page.emulateMedia({reducedMotion:'no-preference'});await page.goto('/story');
  await expect(page.locator('html')).not.toHaveClass(/motion-paused/);
  await page.locator('#area-story').scrollIntoViewIfNeeded();await expect(page.locator('#area-story')).not.toHaveClass(/reveal-pending/);
  await page.locator('[data-area-step="2"]').click();await expect(page.locator('.area-model')).toHaveAttribute('data-stage','2');
  await page.locator('[data-target=preset-diagram] [data-preset=rectangle]').click();await page.waitForTimeout(1000);await expect(page.locator('#preset-diagram .equals')).toHaveText('=');
  await expect(page.locator('#motion-toggle')).toHaveCount(0);
});

test('discover prediction, shared views, depth and exact examples',async({page})=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('/');
  await expect(page.locator('#product-reveal')).toBeHidden();await expect(page.locator('#lengths-panel')).toBeHidden();
  await page.locator('#reveal-products').click();await expect(page.locator('#prediction-feedback')).toContainText('Choose a prediction');
  await page.locator('[data-connect=A]').click();await page.locator('[data-connect=C]').click();await expect(page.locator('#connect-feedback')).toContainText('diagonal');
  await page.locator('#prediction-choice').selectOption('products');await page.locator('#reveal-products').click();await expect(page.locator('#product-reveal')).toBeVisible();
  await page.locator('[data-lab-preset=template25]').click();await expect(page.locator('#diagonal-total')).toHaveText('500.000000 cm²');await expect(page.locator('[data-segment=BD]')).toContainText('20.0000 cm');
  const total=await page.locator('#diagonal-total').textContent();await page.locator('#view-3d').click();await page.locator('#camera-yaw').fill('50');await page.locator('#camera-tilt').fill('65');await expect(page.locator('#diagonal-total')).toHaveText(total);
  await page.locator('[data-space-point=A]').focus();await page.keyboard.press('ArrowRight');await expect(page.locator('#diagonal-total')).not.toHaveText(total);
  const changed=await page.locator('#diagonal-total').textContent();await page.locator('#learning-mode').selectOption('mathematician');await expect(page.locator('#diagonal-total')).toHaveText(changed);
  await expect(page.locator('.object-card')).toHaveCount(0);
  await page.locator('#view-2d').click();
  await page.locator('[data-lab-preset=rectangle]').click();await expect(page.locator('#diagonal-total')).toHaveText('25.000000 cm²');await expect(page.locator('#side-total')).toHaveText('25.000000 cm²');expect(errors).toEqual([]);
});

test('museum off-circle challenge and the beyond-the-circle construction',async({page})=>{
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.goto('/');await page.locator('#condition-unlock').check();await expect(page.locator('#condition-feedback')).toContainText('off the circle');await expect(page.locator('.proof-player')).toHaveCount(0);
  await expect(page.locator('#beyond-result')).toContainText('Equality holds');
  await page.locator('#beyond-off').click();await expect(page.locator('#beyond-note')).toContainText('off segment AC');await expect(page.locator('#beyond-result')).not.toContainText('Equality holds');
  await page.locator('circle.beyond-d').focus();await page.keyboard.press('ArrowDown');await expect(page.locator('#beyond-note')).toContainText('off segment AC');
  await page.locator('#beyond-reset').click();await expect(page.locator('#beyond-result')).toContainText('Equality holds');
  const drag=await page.locator('circle.beyond-d').boundingBox();
  await page.mouse.move(drag.x+drag.width/2,drag.y+drag.height/2);await page.mouse.down();await page.mouse.move(drag.x+drag.width/2+30,drag.y+drag.height/2-42,{steps:5});await page.mouse.up();
  await expect(page.locator('#beyond-note')).toContainText('off segment AC');
  await page.locator('#beyond-reset').click();await expect(page.locator('#beyond-result')).toContainText('Equality holds');
  await page.locator('#condition-unlock').uncheck();await expect(page.locator('#condition-feedback')).toContainText('agree');
  expect(errors).toEqual([]);
});

test('playground notebook persistence and five experiments',async({page})=>{
  await page.goto('/playground');
  await page.locator('#experiment-prediction').fill('The off-circle totals differ.');await page.locator('#record-shape').click();await expect(page.locator('#notebook-body tr')).toHaveCount(1);await page.reload();await expect(page.locator('#notebook-body')).toContainText('The off-circle totals differ.');
  for(let i=0;i<5;i++){await page.locator('#experiment-stage').selectOption(String(i));await expect(page.locator('#experiment-prompt')).not.toBeEmpty();await page.locator('#experiment-replay').click();}
  await page.locator('#clear-notebook').click();await expect(page.locator('#notebook-body tr')).toHaveCount(0);
});

test('home film card stays above the fold and offers Watch, Prove and Try',async({page})=>{
  for(const [width,height] of [[1920,1080],[1920,950],[1536,864],[1440,900],[1366,768],[1280,800],[1280,720]]){
    await page.setViewportSize({width,height});await page.goto('/');
    const card=await page.locator('.film-card').boundingBox();
    expect(card.y+card.height,`film card at ${width} × ${height}`).toBeLessThanOrEqual(height);
    await expect(page.locator('.arrival-actions a')).toHaveCount(3);
    await expect(page.locator('.arrival-actions a').nth(0)).toContainText('Watch');
    await expect(page.locator('.arrival-actions a').nth(1)).toContainText('Prove');
    await expect(page.locator('.arrival-actions a').nth(2)).toContainText('Try');
  }
});

test('print preview keeps the memory card on one A4 page',async({page})=>{
  await page.setViewportSize({width:794,height:1123});await page.goto('/cheatsheet');await page.emulateMedia({media:'print'});
  const card=await page.locator('.mcard').boundingBox();
  expect(card.height,`memory card height ${card.height}px`).toBeLessThanOrEqual(1123-2*34+2);
  const pdf=await page.pdf({format:'A4',printBackground:true});
  const pages=(pdf.toString('latin1').match(/\/Type\s*\/Page(?![s])/g)||[]).length;
  expect(pages,`printed pages: ${pages}`).toBe(1);
});

test('proof stations, practice skills and the formula-hidden final',async({page})=>{
  await page.goto('/proof');await expect(page.locator('#angle-result')).toContainText('70.0°');await page.locator('#angle-cross').check();await expect(page.locator('#angle-result')).toContainText('110.0°');
  await page.locator('#similarity-match').click();await expect(page.locator('#similarity-result')).toContainText('Matched');
  await page.goto('/quiz');
  await expect(page.locator('.skill-card')).toHaveCount(8);const answers=['rectangle','AC BD','equal','BAC BDC','ABK DBC','pieces','20 cm','off'];for(let i=0;i<8;i++){const input=page.locator(`#skill-${i}`);if(i===6)await input.fill(answers[i]);else await input.selectOption(answers[i]);await page.locator('.skill-card').nth(i).locator('button').first().click();await expect(page.locator('.skill-card').nth(i)).toHaveClass(/correct/);}
  await page.locator('#final-start').click();await expect(page.locator('.practice')).toHaveClass(/formula-hidden/);await page.locator('#final-construct').click();await expect(page.locator('#practice-diagram svg text').filter({hasText:/^K$/})).toBeVisible();
  for(const [name,value]of Object.entries({condition:'Four distinct points on a circle in order.',triangles:'ABK matches DBC, KBC matches ABD.',products:'AB × CD and AD × BC',addition:'Add AK and KC to get the whole AC.'}))await page.locator(`#final-form [name=${name}]`).fill(value);
  await page.locator('#final-form button').click();await expect(page.locator('#final-feedback')).toContainText('All four key ideas');
});
