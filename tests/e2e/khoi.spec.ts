import {test,expect} from '@playwright/test';
for(const width of [390,1280]) test('Khoi '+width,async({page})=>{
  await page.setViewportSize({width,height:820});
  const errors:string[]=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(4000);
  await page.goto('/');
  await expect(page.getByRole('heading',{name:'Khởi Nguyên Lục'})).toBeVisible();
  await page.screenshot({path:'.backup/title'+width+'.png'});
  await page.getByTestId('btn-new-journey').click();
  for(let i=0;i<4;i++)await page.getByTestId('btn-create-next').click();
  await expect(page.getByText('Chưa định đạo',{exact:true})).toBeVisible();
  await page.locator('.realm-trigger').click();
  await expect(page.locator('.realm-map section')).toHaveCount(9);
  await page.getByRole('button',{name:'Đóng',exact:true}).click();
  await page.getByText('Tĩnh Thất',{exact:false}).first().click();
  await page.getByText('Bế Quan 1 Năm',{exact:false}).click();
  await page.getByText('Tự lực xung quan').click();
  await page.getByRole('button',{name:'+2 khí'}).click();
  await page.getByText('Bắt đầu kết ấn').click();
  for(const t of ['Hít','Giữ','Thở'])await page.locator('.tokens').getByText(t,{exact:true}).click();
  await page.getByText('Đối diện ·',{exact:false}).click();
  await page.screenshot({path:'.backup/ritual'+width+'.png'});
  await page.getByRole('button',{name:'Tăng 1'}).click();
  await page.getByRole('button',{name:/Độ kiếp ·/}).click();
  await page.evaluate(()=>{
    const k='pham_nhan_tu_tien_lo.v2',s=JSON.parse(localStorage.getItem(k)!);
    s.run.stage=2;s.run.subLayer=1;s.run.tuViMax=140;
    localStorage.setItem(k,JSON.stringify(s));
  });
  await page.reload();
  for(const label of ['Pháp Tu','Thể Tu','Kiếm Tu','Ma Tu','Cổ Tu','Quỷ Tu','Đan / Phù Tu','Ngự Thú Tu']){
    await page.getByRole('button',{name:label,exact:true}).click();
    await expect(page.locator('.recollection button:enabled').first()).toBeVisible();
  }
  await page.getByRole('button',{name:'Kiếm Tu',exact:true}).click();
  await page.locator('.recollection button').first().click();
  await page.getByRole('button',{name:/Nhận truyền thừa/}).click();
  await page.getByTestId('btn-event-close').click();
  await page.reload();
  await page.locator('.lineage-open').click();
  const order=(await page.locator('.lesson-help').first().innerText()).split('thứ tự ')[1].split('.')[0].split(' → ');
  for(const t of order)await page.locator('.tokens').getByText(t,{exact:true}).click();
  await expect(page.locator('.lineage-open')).toContainText('+3');
  await page.screenshot({path:'.backup/play'+width+'.png'});
  expect(await page.evaluate(()=>document.body.scrollWidth)).toBeLessThanOrEqual(width);
  expect(errors).toEqual([]);
});
