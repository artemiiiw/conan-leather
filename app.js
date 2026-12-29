// Telegram — имя без @. Телефон — с кодом страны. Пустые поля скрыты.
const MASTER_CONTACTS = {
  phone: '',
  telegram: '',
  address: ''
};

const $ = selector => document.querySelector(selector);
const $$ = selector => Array.from(document.querySelectorAll(selector));
const icon = name => `<svg class="icon" aria-hidden="true"><use href="#${name}"/></svg>`;
const pad = number => String(number).padStart(2,'0');
const wrap = (i,n) => (i+n)%n;

function theme(dark) {
  document.documentElement.classList.toggle('dark',dark);
  $('#theme').setAttribute('aria-pressed',dark);
  $('#theme span').textContent = dark ? 'Вечерний графит' : 'Кремовая эмаль';
  $('#theme use').setAttribute('href',dark ? '#moon' : '#sun');
  $('meta[name=theme-color]').content = dark ? '#292623' : '#ede3cc';
}
$('#theme').onclick = () => theme(!document.documentElement.classList.contains('dark'));
function menu(open) {
  $('#nav').classList.toggle('open',open);
  $('#menu').setAttribute('aria-expanded',open);
}
$('#menu').onclick = () => menu(!$('#nav').classList.contains('open'));
document.addEventListener('click',event => {
  if (!event.target.closest('#menu')) menu(false);
});
document.addEventListener('keydown',e => { if (e.key==='Escape') menu(false) });

// Отсчёт длины начинается внизу, поэтому верхняя надпись не попадает на стык пути.
function cushion(x,y) {
  const u=x*.78,v=y*.78;
  return `M0 ${y} C${-u} ${y} ${-x} ${v} ${-x} 0 S${-u} ${-y} 0 ${-y} ${x} ${-v} ${x} 0 ${u} ${y} 0 ${y}Z`;
}
function printDial(){
  const track=$('#track');
  track.innerHTML = `<path id="letter-line" d="${cushion(203,212)}" fill="none"/>
    <g stroke="currentColor" stroke-width="2.5" fill="none">
      <path id="outside" d="${cushion(195,204)}"/>
      <path id="inside" d="${cushion(183,192)}"/>
    </g>`;
  const outer=$('#outside'), inner=$('#inside');
  const length=outer.getTotalLength();
  const marks=[];
  for(let i=0;i<12;i++){
    const l=length*((i+6)%12)/12;
    const a=outer.getPointAtLength(l);
    const b=inner.getPointAtLength(inner.getTotalLength()*((i+6)%12)/12);
    const theta=Math.atan2(a.y-b.y,a.x-b.x);
    const x=b.x-19*Math.cos(theta),y=b.y-19*Math.sin(theta);
    marks.push(`<path d="M${a.x} ${a.y}L${b.x} ${b.y}" stroke="currentColor" stroke-width="3.2"/>
      <text x="${x}" y="${y+7.5}" class="digit">${pad(5*i)}</text>`);
  }
  const words=['ПОРТМОНЕ','ОБУВЬ','РЕМОНТ','СУМКИ','РУЧНОЙ ШОВ','РЮКЗАКИ','КОЖА','АТЕЛЬЕ','ПОШИВ'];
  const offsets=[15.2,24.75,33.2,41.3,50,58.7,66.8,75.25,84.8];
  words.forEach((word,i) => marks.push(`<text class="dial-word"><textPath href="#letter-line" startOffset="${offsets[i]}%">${word}</textPath></text>`));
  track.insertAdjacentHTML('beforeend',marks.join(''));
}
printDial();
function setTime(){
  const now=new Date();
  const minutes=now.getMinutes()+now.getSeconds()/60+now.getMilliseconds()/60000;
  $('#minute').setAttribute('transform',`rotate(${minutes*6})`);
  $('#hour').setAttribute('transform',`rotate(${(now.getHours()%12+minutes/60)*30})`);
  $('#watch').setAttribute('aria-label',`Местное время ${pad(now.getHours())}:${pad(now.getMinutes())}`);
}
setTime();
setInterval(setTime,250);
document.addEventListener('visibilitychange',setTime);
$$('.rail').forEach(rail=>rail.innerHTML=[0,5,10,15,20].map(n=>`<i>${pad(n)}</i>`).join(''));

// Один и тот же набор фотографий используется в каталоге, на витрине и в просмотрщике.
const works=window.KONAN_WORKS;
const byNumber=new Map(works.map(item=>[item.num,item]));
const showcase=[7,19,6,34,11].map(n=>byNumber.get(n));
const featured=[8,82,34,65,3,23,7,16,40,57,30,11,86,17,5,53,2,77,54,72,37,75,47,87].map(n=>byNumber.get(n));
const groups=new Map();
for(const item of works) {
  if (!groups.has(item.group_key)) groups.set(item.group_key,[]);
  groups.get(item.group_key).push(item);
}
for(const group of groups.values()) group.sort((a,b)=>b.featured_score-a.featured_score);
const anglesFor=work=>groups.get(work.group_key);
const categories={
  featured:'Избранное',bags:'Сумки и шопперы',rugby:'Сумки-мячи',backpacks:'Рюкзаки и кофры',
  wallets:'Кошельки и детали',workshop:'За верстаком',all:'Все'
};
let category='featured', grouped=true;
function collection(key) {
  if (key==='featured') return grouped ? featured : featured.flatMap(anglesFor);
  const items=key==='all' ? works : works.filter(w=>w.category===key);
  if (!grouped) return items;
  const best=new Map();
  for(const work of items) {
    if (!best.has(work.group_key) || best.get(work.group_key).featured_score<work.featured_score) best.set(work.group_key,work);
  }
  return [...best.values()].sort((a,b)=>b.featured_score-a.featured_score);
}
function updateFilters() {
  $$('#mode button').forEach(btn=>btn.setAttribute('aria-pressed',grouped===(btn.dataset.mode==='group')));
  for(const button of $$('#filters button')){
    const key=button.dataset.category;
    button.setAttribute('aria-pressed',key===category);
    button.innerHTML = key==='all' ? `Все ${works.length} фото` : `${categories[key]} <i>${pad(collection(key).length)}</i>`;
  }
}
Object.keys(categories).forEach(key=>{
  const button=document.createElement('button');
  button.dataset.category=key;
  button.onclick=()=>{
    category=key;
    if (key==='all') grouped=false;
    render();
  };
  $('#filters').append(button);
});
$$('#mode button').forEach(button=>button.onclick=()=>{
  grouped=button.dataset.mode==='group';
  render();
});
function angleLabel(n) {
  return n+' '+(n===1?'ракурс':n<=4?'ракурса':'ракурсов');
}
function createCard(list,index){
  const first=list[index], group=anglesFor(first);
  const card=document.createElement('article');
  const multiple=grouped && group.length>1;
  card.className='card';
  card.innerHTML=`<div class="picture">
    <button class="open-photo"><img loading="lazy" decoding="async" alt=""></button>
    ${multiple ? `<span class="count">${icon('stack')}${angleLabel(group.length)}</span>
      <button class="round prev" aria-label="Предыдущий ракурс">${icon('arrow')}</button>
      <button class="round next" aria-label="Следующий ракурс">${icon('arrow')}</button>` : ''}
    </div><div class="card-title"><i>${pad((index+1)*5)}</i><h3></h3></div>`;
  let current=first;
  const photo=card.querySelector('img');
  const open=card.querySelector('.open-photo');
  function display(work) {
    current=work;
    photo.src=work.thumb;
    photo.alt=work.title;
    card.querySelector('h3').textContent=work.title;
    open.setAttribute('aria-label','Открыть — '+work.title);
  }
  display(first);
  open.onclick=()=>openViewer(list,index,current);
  if(multiple){
    const turn=step=>display(group[wrap(group.indexOf(current)+step,group.length)]);
    card.querySelector('.prev').onclick=()=>turn(-1);
    card.querySelector('.next').onclick=()=>turn(1);
  }
  return card;
}
function render() {
  updateFilters();
  const list=collection(category);
  $('#catalog').replaceChildren(...list.map((_,i)=>createCard(list,i)));
  $('#results').textContent=`Показано ${list.length}`;
}
render();
showcase.forEach((work,i)=>{
  const button=document.createElement('button');
  button.innerHTML=`<img src="${work.thumb}" alt="${work.title}"><i>${pad(5*(i+1))}</i><span>${icon('diag')}</span>`;
  button.onclick=()=>openViewer(showcase,i,work);
  $('.showcase').append(button);
});

// Стрелки листают подборку, миниатюры и клавиши вверх/вниз — ракурсы.
const viewer=$('#viewer');
let slides=[], slide=0, activePhoto;
function openViewer(list,index,photo) {
  slides=list;
  slide=index;
  viewer.classList.toggle('charcoal',document.documentElement.classList.contains('dark'));
  viewerTheme();
  showPhoto(photo);
  viewer.showModal();
  document.body.classList.add('viewing');
  $('#close-view').focus({preventScroll:true});
}
function showPhoto(photo) {
  activePhoto=photo;
  $('#photo').src=photo.full;
  $('#photo').alt=photo.title;
  $('#photo-title').textContent=photo.title;
  $('#detail').textContent=photo.detail;
  $('#position').textContent=slides===showcase ? `Витрина  •  ${pad((slide+1)*5)} / 25` : `${pad(slide+1)} / ${pad(slides.length)}`;
  const group=anglesFor(photo);
  $('#angles').hidden=group.length<2;
  $('#angles').replaceChildren();
  if(group.length>1) group.forEach((work,index)=>{
    const btn=document.createElement('button');
    btn.innerHTML=`<img alt="${work.title}" src="${work.thumb}">`;
    btn.setAttribute('aria-label','Ракурс '+(index+1));
    btn.setAttribute('aria-pressed',photo===work);
    btn.onclick=()=>{
      if(!grouped && slides!==showcase && slides.includes(work)) slide=slides.indexOf(work);
      showPhoto(work);
      $('#angles').children[index].focus({preventScroll:true});
    };
    $('#angles').append(btn);
  });
  $$('.stage button').forEach(btn=>btn.hidden=slides.length<2);
}
function move(step) {
  slide=wrap(slide+step,slides.length);
  showPhoto(slides[slide]);
}
$('.stage .prev').onclick=()=>move(-1);
$('.stage .next').onclick=()=>move(1);
$('#close-view').onclick=()=>viewer.close();
viewer.onclose=()=>document.body.classList.remove('viewing');
viewer.onclick=e=>{
  if (e.target!==viewer) return;
  const {left,top,right,bottom}=viewer.getBoundingClientRect();
  if (e.clientX<left || e.clientX>right || e.clientY<top || e.clientY>bottom) viewer.close();
};
function viewerTheme(){
  $('#shade-toggle use').setAttribute('href',viewer.classList.contains('charcoal')?'#sun':'#moon');
}
$('#shade-toggle').onclick=()=>{viewer.classList.toggle('charcoal');viewerTheme()};
viewer.onkeydown=e=>{
  if (!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)) return;
  e.preventDefault();
  if (e.key==='ArrowLeft' || e.key==='ArrowRight') move(e.key==='ArrowLeft'?-1:1);
  else {
    const group=anglesFor(activePhoto);
    if(group.length>1) $('#angles').children[wrap(group.indexOf(activePhoto)+(e.key==='ArrowUp'?-1:1),group.length)].click();
  }
};
let start;
$('.stage').ontouchstart=e=>{start=e.touches.length===1 ? e.touches[0] : null};
$('.stage').ontouchend=e=>{
  if(!start) return;
  const dx=e.changedTouches[0].clientX-start.clientX;
  const dy=e.changedTouches[0].clientY-start.clientY;
  if(Math.abs(dx)>45 && Math.abs(dx)>Math.abs(dy)*1.5) move(dx<0?1:-1);
  start=null;
};

const stamps=[
  ['Кушон Ателье',40,44,'coussin','Двойная дорожка, стрелки и дуга с именем мастера.'],
  ['Овальная шкала',44,24,'chemin','Вытянутый знак для кошельков, бирок и ремней.'],
  ['Малый циферблат',36,36,'cadran','Круглая шкала с двенадцатью делениями.']
];
stamps.forEach(([title,w,h,file,description],index)=>{
  const n=pad(index+1), url=`./cliche/cliche-${n}-${file}.svg`;
  $('.stamps').insertAdjacentHTML('beforeend',`
    <article>
      <div class="sample" style="--w:${w}mm; --h:${h}mm">
        <img loading="lazy" src="${url}" alt="Клише «${title}»">
      </div>
      <h3><i>${n}</i>${title}</h3>
      <p>${description}</p>
      <div><span>${w} × ${h} мм</span><a class="inline" href="${url}" download>Скачать SVG ${icon('download')}</a></div>
    </article>`);
});
const materialNotes={
  cream:'Красная краска на светлой матовой бирке.',
  cognac:'Горячее слепое тиснение на коньячной коже.',
  wine:'Горячее слепое тиснение на тёмно-бордовой коже.',
  plan:'Размеры заданы в миллиметрах. Печатайте SVG в масштабе 100% без подгонки под страницу.'
};
$$('.materials button').forEach(btn=>btn.onclick=()=>{
  const material=btn.dataset.material;
  $$('.materials button').forEach(other=>other.setAttribute('aria-pressed',btn===other));
  $('.stamps').dataset.surface=material;
  $('#material-note').textContent=materialNotes[material];
});
$('.materials button').click();

const {phone,telegram,address}=MASTER_CONTACTS;
function channel(label,url){
  const item=document.createElement(url?'a':'span');
  item.textContent=label;
  if(url) item.href=url;
  $('#channels').append(item);
}
if(phone) channel(phone,'tel:'+phone.replace(/[^+\d]/g,''));
if(telegram) channel('Telegram · @'+telegram.replace(/^@/,''),'https://t.me/'+telegram.replace(/^@/,''));
if(address) channel(address);
if(!phone && !telegram && !address) channel('Контакты мастерской пока не опубликованы.');
$$('[data-service]').forEach(link=>link.onclick=()=>{
  const input=$('#message');
  if (!input.value || input.value===input.dataset.draft){
    input.value=link.dataset.service==='Ремонт'?'Сергей, здравствуйте! Хочу обсудить ремонт. ':'Сергей, здравствуйте! Хочу заказать пошив. ';
    input.dataset.draft=input.value;
  }
});
$('#message').oninput=()=>$('#feedback').textContent='';
$('#copy').onclick=async()=>{
  const message=$('#message');
  if(!message.value.trim()){
    $('#feedback').textContent='Опишите заказ в поле выше.';
    message.focus();
    return;
  }
  try{
    await navigator.clipboard.writeText(message.value);
    $('#feedback').textContent='Заявка скопирована.';
  }catch{
    message.select();
    $('#feedback').textContent='Текст выделен. Выберите «Копировать».';
  }
};
