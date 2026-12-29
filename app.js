// Укажите ник без @ и номер с кодом страны. Пустой whatsapp использует phone.
const MASTER_CONTACTS = {
  telegram: '',
  phone: '',
  whatsapp: ''
};

const works = window.KONAN_WORKS;
const byNumber = new Map(works.map(work => [work.num, work]));
const $ = selector => document.querySelector(selector);
const $$ = selector => Array.from(document.querySelectorAll(selector));
const pad = (n, size=2) => String(n).padStart(size,'0');
const icon = name => `<svg class="icon" aria-hidden="true"><use href="#${name}"/></svg>`;
const wrap = (i, length) => (i + length) % length;

function setTheme(light) {
  document.documentElement.classList.toggle('light', light);
  $('#theme').setAttribute('aria-checked', light);
  $('#mode').textContent = light ? 'Светлая шкала' : 'Ночной визир';
  $('meta[name="theme-color"]').content = light ? '#efece4' : '#0e0f12';
  try {localStorage.setItem('konan-scale', light ? 'light' : 'dark')} catch {}
}
try {if (localStorage.getItem('konan-scale') === 'light') setTheme(true)} catch {}
$('#theme').onclick = () => setTheme(!document.documentElement.classList.contains('light'));
function toggleMenu(open) {
  $('#menu').setAttribute('aria-expanded', open);
  $('#nav').classList.toggle('open', open);
}
$('#menu').onclick = () => toggleMenu(!$('#nav').classList.contains('open'));
document.addEventListener('click', e => { if (!e.target.closest('#menu')) toggleMenu(false) });

// Деления лимба и неподвижные риски на стекле
const dial = $('#dial');
let ticks = '', degrees = '';
for (let i=0; i<180; i++) {
  const angle = 2*i;
  const major = i%15===0, mid = i%5===0;
  const color = i%45===0 ? 'var(--red)' : mid ? 'var(--ink)' : 'var(--metal)';
  ticks += `<path transform="rotate(${angle})" d="M0 -220v-${major?(i%90===45?14:20):mid?15:7}" stroke="${color}" stroke-width="${major?2.2:mid?1.6:1}"/>`;
  if (major) {
    const rad = angle*Math.PI/180;
    degrees += `<text text-anchor="middle" x="${252*Math.sin(rad)}" y="${4-249*Math.cos(rad)}">${pad(angle,3)}°</text>`;
  }
}
dial.innerHTML = `<circle r="267" opacity=".61"/><circle r="218"/><g id="ticks">${ticks}</g>${degrees}`;
let axis = '<path d="M0 -200v50" stroke="#ef3831" stroke-width="1.6"/>';
for (let n=0; n<5; n++) {
  const width=n%2?4:8;
  axis+=`<path d="M-${width} -${188-n*7}h${2*width}" stroke="#fff" opacity=".83"/>`;
}
$('#reticle').innerHTML = [0,90,180,270].map(angle=>`<g transform="rotate(${angle})">${axis}</g>`).join('');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const tickRing = $('#ticks');
let lastAngle = 0, animating = false;
function trackScroll(){
  const target = reduced.matches ? 0 : Math.min(scrollY,950)*.023;
  lastAngle += (target-lastAngle)*.092;
  animating = Math.abs(lastAngle-target) > .005;
  if (!animating) lastAngle=target;
  tickRing.setAttribute('transform',`rotate(${lastAngle})`);
  if (animating) requestAnimationFrame(trackScroll);
}
window.addEventListener('scroll',()=>{if(!animating)trackScroll()}, {passive:true});
for (const ruler of $$('.ruler')) {
  ruler.innerHTML=Array.from({length:21},(_,i)=>`<span>${i*5}</span>`).join('');
}

// Один жест — один переход. Вертикальная прокрутка остаётся у браузера.
function swipe(area, move) {
  let origin;
  area.addEventListener('touchstart',e=>{
    origin = e.touches.length===1 ? e.touches[0] : null;
  }, {passive:true});
  area.addEventListener('touchend',e=>{
    if(!origin) return;
    const dx=e.changedTouches[0].clientX-origin.clientX;
    const dy=e.changedTouches[0].clientY-origin.clientY;
    if(Math.abs(dx)>42 && Math.abs(dx)>1.3*Math.abs(dy)){
      if(e.cancelable) e.preventDefault();
      move(dx<0?1:-1);
    }
    origin=null;
  }, {passive:false});
}

const showcase = [
  [34,'Бордовый рюкзак SCRUPUL'],
  [82,'Сумка-мяч № 13'],
  [7,'Оливковая сумка'],
  [65,'Портмоне с патиной'],
  [8,'Зелёная сумка'],
  [23,'Сумка-мяч № 80']
];
let slide = 0;
const positions = $('#positions');
positions.innerHTML=showcase.map(([num,title],i)=>`<button aria-label="Кадр ${i+1}. ${title}"></button>`).join('');
function showSlide(i){
  slide=wrap(i,showcase.length);
  const [num,title]=showcase[slide], work=byNumber.get(num);
  const img=$('#lens img');
  img.src=work.full;
  img.alt=work.title;
  $('#lens').setAttribute('aria-label','Открыть фото. '+work.title);
  $('#caption').innerHTML=`<b>Кадр ${pad(slide+1)}</b><em>/</em>${title}`;
  $$('#positions button').forEach((btn,j)=>btn.setAttribute('aria-current',slide===j));
}
showSlide(0);
$$('#positions button').forEach((btn,i)=>btn.onclick=()=>showSlide(i));
$('.frame-controls .prev').onclick=()=>showSlide(slide-1);
$('.frame-controls .next').onclick=()=>showSlide(slide+1);
$('#lens').onclick=()=>openViewer(byNumber.get(showcase[slide][0]),false);
swipe($('#lens'),dir=>showSlide(slide+dir));

// В избранном порядок задан вручную. Для остальных групп обложкой служит лучший кадр.
const favorites = [82,8,34,65,7,17,3,30,23,40,86,57,16,53,75,2,81,11,76,87,77,47];
const categories = [
  ['favorite','Избранное'],['bags','Сумки и шопперы'],['rugby','Сумки-мячи (регби)'],
  ['backpacks','Рюкзаки и кофры'],['wallets','Кошельки и детали'],['workshop','За верстаком'],['all','Все 89 фото']
];
function groupByItem(list) {
  const map = new Map();
  for (const work of list) {
    if (!map.has(work.group_key)) map.set(work.group_key,[]);
    map.get(work.group_key).push(work);
  }
  return map;
}
const groups=groupByItem(works);
const groupOf=work=>groups.get(work.group_key);
let filter='favorite', grouped=true;
const catalog=$('#catalog');
const photosIn=key=>key==='all' ? works : works.filter(w=>w.category===key);
$('#filters').innerHTML=categories.map(([key,label])=>{
  const count=key==='favorite'?favorites.length:photosIn(key).length;
  const countMarkup=key==='all'?'':`<span>${count}</span>`;
  return `<button data-filter="${key}" title="${count} ${key==='favorite'?'изделия':'фото'}">${key==='favorite'?'<b>★</b>':''}${label}${countMarkup}</button>`;
}).join('');
function getCards(){
  if (filter==='favorite') {
    const selected=favorites.map(num=>byNumber.get(num));
    return selected.map(cover=>grouped ? [cover,...groupOf(cover).filter(w=>w!==cover)] : [cover]);
  }
  const photos=photosIn(filter);
  if (!grouped) return photos.map(w=>[w]);
  return Array.from(groupByItem(photos).values(), list=>list.sort((a,b)=>b.featured_score-a.featured_score));
}
function makeCard(list){
  const card=document.createElement('article');
  card.className='card';
  const n=list.length;
  card.innerHTML=`<div class="card-window">
    <button class="photo"><img loading="lazy" decoding="async" alt=""><span class="corners"></span></button>
    ${n>1?`<span class="badge">${icon('stack')}${n} ${n<5?'ракурса':'ракурсов'}</span>
      <div class="angles">
        <button aria-label="Предыдущий ракурс" class="prev">${icon('arrow')}</button>
        ${list.map((_,i)=>`<button class="dot" aria-label="Ракурс ${i+1}"></button>`).join('')}
        <button aria-label="Следующий ракурс" class="next">${icon('arrow')}</button>
      </div>`:''}
  </div><div class="card-line"><span class="mono"></span><h3></h3></div>`;
  const img=card.querySelector('img');
  const dots=card.querySelectorAll('.dot');
  let index=0;
  function showAngle(i){
    index=wrap(i,n);
    const work=list[index];
    img.src=work.thumb;
    img.alt=work.title;
    card.querySelector('h3').textContent=work.title;
    card.querySelector('.mono').textContent=pad(work.num,3);
    dots.forEach((btn,j)=>btn.setAttribute('aria-current',index===j));
  }
  showAngle(0);
  card.querySelector('.photo').onclick=()=>openViewer(list[index],n>1,n>1?list:null);
  if(n>1) {
    card.querySelector('.next').onclick=()=>showAngle(index+1);
    card.querySelector('.prev').onclick=()=>showAngle(index-1);
    dots.forEach((btn,i)=>btn.onclick=()=>showAngle(i));
    swipe(card.querySelector('.photo'),dir=>showAngle(index+dir));
  }
  return card;
}
function render(){
  $$('[data-filter]').forEach(btn=>btn.setAttribute('aria-pressed',btn.dataset.filter===filter));
  $$('[data-view]').forEach(btn=>btn.setAttribute('aria-pressed',(btn.dataset.view==='groups')===grouped));
  catalog.replaceChildren(...getCards().map(makeCard));
}
function chooseFilter(key){
  filter=key;
  if(key==='all') grouped=false;
  if(key==='favorite') grouped=true;
  render();
}
$$('[data-filter]').forEach(btn=>btn.onclick=()=>chooseFilter(btn.dataset.filter));
$$('[data-view]').forEach(btn=>btn.onclick=()=>{
  grouped=btn.dataset.view==='groups';
  if (!grouped && filter==='favorite') filter='all';
  render();
});
render();
$('#bench-link').onclick=()=>{grouped=false;chooseFilter('workshop')};
$('[data-photo]').onclick=()=>openViewer(byNumber.get(52),false);

// Лайтбокс. Номер кадра всегда относится к общему архиву.
const viewer=$('#viewer');
let current, anglesOnly, cardAngles;
function availableAngles(){
  return cardAngles?.includes(current) ? cardAngles : groupOf(current);
}
function paintViewer(){
  const angles=availableAngles();
  const inGroup=angles.indexOf(current)+1;
  $('#full').src=current.full;
  $('#full').alt=current.title;
  $('#frame-title').textContent=current.title;
  $('#detail').textContent=current.detail;
  $('#counter').innerHTML=`<b>Кадр ${pad(current.num,3)}</b><em>/</em>${pad(works.length,3)}`;
  $('[data-sequence="group"]').textContent=`Ракурсы ${inGroup} / ${angles.length}`;
  $('.view-top .switch').hidden=angles.length===1;
  $$('[data-sequence]').forEach(btn=>btn.setAttribute('aria-pressed',(btn.dataset.sequence==='group')===anglesOnly));
}
function openViewer(work, groupedView, angles){
  cardAngles=angles;
  current=work;
  anglesOnly=groupedView;
  paintViewer();
  viewer.showModal();
}
function go(dir){
  const list=anglesOnly ? availableAngles() : works;
  current=list[wrap(list.indexOf(current)+dir,list.length)];
  paintViewer();
}
$$('[data-sequence]').forEach(btn=>btn.onclick=()=>{
  anglesOnly=btn.dataset.sequence==='group';
  paintViewer();
});
$('#exit').onclick=()=>viewer.close();
$('.view-stage .prev').onclick=()=>go(-1);
$('.view-stage .next').onclick=()=>go(1);
swipe($('.view-stage'),go);
document.addEventListener('keydown',e=>{
  if(e.key==='Escape') toggleMenu(false);
  if(e.key!=='ArrowRight' && e.key!=='ArrowLeft') return;
  const dir=e.key==='ArrowRight'?1:-1;
  if(viewer.open) go(dir);
  else if(e.target.closest('.instrument')) showSlide(slide+dir);
});

// Варианты оттиска меняют только предпросмотр. Ссылка ведёт на исходник 1:1.
const stamps = [
  ['01-periscope','Лимб перископа','38 × 38','Круговая шкала на 72 деления с перекрестием визира.'],
  ['02-vernier','Шкала нониуса','44 × 20','Узкая линейка для тиснения на кошельках и ремнях.'],
  ['03-plate','Приборный шильдик','42 × 26','Восьмиугольный шильдик со стрелкой и дуговой шкалой.']
];
$('#stamp-list').innerHTML=stamps.map(([slug,name,size,detail],i)=>{
  const url='./cliche/cliche-'+slug+'.svg';
  return `<article><div class="imprint"><img loading="lazy" src="${url}" alt="${name}"></div>
  <h3><span class="mono">0${i+1} /</span> ${name}</h3><p>${detail}</p>
  <div class="file"><span class="mono">${size} мм</span><a class="inline" href="${url}" download>${icon('download')} SVG 1:1</a></div></article>`;
}).join('');
if (location.protocol === 'file:') {
  const offline = document.createElement('script');
  offline.src = './cliche/offline.js';
  document.head.append(offline);
}
$$('[data-tone]').forEach(btn=>btn.onclick=()=>{
  $('#stamps').dataset.material=btn.dataset.tone;
  $$('[data-tone]').forEach(option=>option.setAttribute('aria-pressed',option===btn));
});

const number = MASTER_CONTACTS.phone.replace(/\D/g,'');
const whatsapp = MASTER_CONTACTS.whatsapp.replace(/\D/g,'') || number;
const handle = MASTER_CONTACTS.telegram.trim().replace(/^@/,'');
const channels = [
  ['Telegram',handle && 'https://t.me/'+encodeURIComponent(handle)],
  ['WhatsApp',whatsapp && 'https://wa.me/'+whatsapp],
  ['Телефон',number && 'tel:+'+number]
];
for (const [name,href] of channels){
  const button=document.createElement(href?'a':'button');
  button.className='btn';
  button.textContent=name;
  if(href) button.href=href;
  else button.onclick=()=>$('#feedback').textContent=name+' пока не подключён к сайту.';
  $('#channels').append(button);
}
$('#send').onclick=()=>{
  const message=encodeURIComponent('Здравствуйте, Сергей! Хочу обсудить заказ. Прикладываю фото или эскиз.');
  const [telegram,wa]=channels;
  if (telegram[1]||wa[1]) location.href=(telegram[1]||wa[1])+'?text='+message;
  else $('#feedback').textContent='Приём фотографий пока недоступен. Контакты мастера ещё не указаны.';
};
