import { test, expect } from '@playwright/test';

test('screening is opt-in and resumes only trusted player messages', async ({page}) => {
  const requests: string[] = [];
  await page.route('https://embed.vidrift.net/**', route => {
    requests.push(route.request().url());
    return route.fulfill({contentType:'text/html',body:`<button onclick="parent.postMessage({type:'vidrift:progress',tmdbId:1396,currentTime:75,season:2,episode:3},'*')">Progress</button>
      <button onclick="parent.postMessage({type:'vidrift:exit'},'*')">Exit</button>
      <script>onmessage=e=>document.body.dataset.time=e.data.currentTime</script>`});
  });
  await page.goto('/title/tv/1396');
  const watch=page.getByRole('button',{name:'Watch',exact:true});
  await watch.click();
  const room=page.getByRole('dialog',{name:/Watch Breaking Bad/});
  await room.getByLabel('Season').fill('2');
  await room.getByLabel('Episode').fill('3');
  expect(requests).toHaveLength(0);
  await room.getByRole('button',{name:'Open Vidrift player'}).click();
  const frame=page.frameLocator('iframe[title^="Vidrift"]');
  await frame.getByText('Progress').click();
  expect(requests[0]).toContain('/embed/tv/1396/2/3?');
  await frame.getByText('Exit').click();
  await expect(room).toBeHidden();
  await watch.click();
  await room.getByRole('button',{name:'Resume S2 E3 at 1:15'}).click();
  await expect(frame.locator('body')).toHaveAttribute('data-time','75');
  await room.getByRole('button',{name:'Close player'}).click();
  await expect(page.locator('iframe[title^="Vidrift"]')).toHaveCount(0);
});

test('flat masthead, cinema lights and watch dialog fit mobile and desktop', async ({page})=>{
  await page.goto('/title/movie/157336');
  const toggle=page.getByRole('switch',{name:'Cinema lights'});
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-checked','false');
  await page.reload();
  await expect(toggle).toHaveAttribute('aria-checked','false');
  await toggle.click();
  for(const width of [320,390,651,768,1103,1440]){
    await page.setViewportSize({width,height:800});
    const bar=page.locator('.studio-bar');
    expect(await bar.evaluate(el=>el.scrollWidth-el.clientWidth), String(width)).toBeLessThanOrEqual(1);
    await expect(bar.getByRole('button',{name:'Search'})).toBeVisible();
    await page.getByRole('button',{name:'Watch',exact:true}).click();
    const room=page.getByRole('dialog',{name:/Watch Interstellar/});
    await expect(room).toBeVisible();
    expect(await room.evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
    await page.keyboard.press('Escape');
    await expect(room).toBeHidden();
  }
  if (process.env.JOURNAL_SNAPSHOTS) {
    await page.setViewportSize({width:1103,height:650});
    await page.goto('/');
    await page.evaluate(()=>document.fonts.ready);
    await page.screenshot({path:'coverage/header-preview.png', animations:'disabled'});
    await page.setViewportSize({width:390,height:760});
    await page.goto('/title/tv/1396');
    await page.getByRole('button',{name:'Watch',exact:true}).click();
    await page.screenshot({path:'coverage/episode-preview.png', animations:'disabled'});
  }
});
