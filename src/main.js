import './style.css';
import { systems } from './data/index.js';
import { AU, sources } from './data/catalog.js';
import { dictionary } from './i18n.js';
import { lessons } from './lessons.js';
import { eclipseState, lunarNodeDays, lunarPhase, orbitAt } from './physics.js';
import { Universe } from './universe.js';
import { connectTelegram, toggleFullscreen, sharePlanetarium } from './telegram.js';

const $ = id=>document.getElementById(id);
const query=new URLSearchParams(location.search);
let lang=query.get('lang')==='en'?'en':'ru';
let activeScene=Object.hasOwn(systems,query.get('scene'))?query.get('scene'):'solar';
let selected, universe, quality='medium', direction=1, running=true, days=0, spinDays=0, lessonIndex=0, lastTime=0, lastStatus=0, frameId=0, telegramActive=true;
const copy=key=>dictionary[lang][key];
const localized=item=>item?.[lang]??'';
const checked=key=>$(key).checked;
const multiplier=id=>10**Number($(id).value);
const format=(value,digits=2)=>new Intl.NumberFormat(lang,{maximumFractionDigits:digits}).format(value);
const data=()=>systems[activeScene];
const body=()=>data().bodies.find(b=>b.id===selected);
const hasSpin=()=>Boolean(body()?.spin) && !body().demoSpin;
const periodText=period=>period<.002?`${format(period*86400,2)} ${copy('seconds')}`:
  period<1.5?`${format(period*24,2)} ${copy('hours')}`:`${format(period,3)} ${copy('day')}`;
const setOptions=(select,items,value)=>{
  select.replaceChildren(...items.map(([id,name])=>new Option(name,id)));
  select.value=value;
};

function link(name,url){
  const anchor=document.createElement('a');
  anchor.textContent=name;
  anchor.href=url;
  anchor.target='_blank';
  anchor.rel='noopener noreferrer';
  return anchor;
}

function labels(){
  document.documentElement.lang=lang;
  document.title=lang==='ru'?'Orbital Space — Орбитальный космос':'Orbital Space — Interactive Planetarium';
  for(const node of document.querySelectorAll('[data-i18n]')) node.textContent=copy(node.dataset.i18n);
  const hint=matchMedia('(pointer:coarse)').matches?'deviceHint':'hint';
  document.querySelector('.view-hint').textContent=copy(hint);
  for(const node of document.querySelectorAll('[data-label]')){
    const label=copy(node.dataset.label);
    node.title=label;
    node.setAttribute('aria-label',label);
  }
  $('system').setAttribute('aria-label',copy('system'));
  $('language').textContent=lang==='ru'?'EN':'RU';
  $('language').setAttribute('aria-label',lang==='ru'?'Switch to English':'Переключить на русский');
  setOptions($('system'),Object.entries(systems).map(([key,system])=>[key,localized(system.name)]),activeScene);
  setOptions($('lesson'),lessons.map((lesson,i)=>[i,localized(lesson.name)]),lessonIndex);
  refreshBadges();
}

function refreshBadges(){
  const mode=$('scale').value;
  $('scale').disabled=Boolean(data().effect);
  $('scaleBadge').textContent=copy(mode==='real'&&!data().effect?'realBadge':'studyBadge');
  $('scaleBadge').hidden=Boolean(data().effect);
  $('modelNote').textContent=copy(data().effect?'modelCompact':mode==='real'?'modelReal':'modelStudy');
  $('qualityBadge').textContent=copy(quality);
  $('speedValue').textContent=format(multiplier('speed'))+'×';
  $('spinValue').textContent=format(multiplier('spin'))+'×';
  $('pause').textContent=running?'Ⅱ':'▶';
  $('pause').title=copy(running?'pause':'resume');
  $('pause').setAttribute('aria-label',$('pause').title);
  $('pause').setAttribute('aria-pressed',String(!running));
  $('reverse').setAttribute('aria-pressed',String(direction<0));
  renderStatus();
}

function renderObjectList(){
  setOptions($('object'),data().bodies.filter(b=>checked('moons')||b.type!=='moon').map(b=>[b.id,localized(b.name)]),selected);
}

function selectObject(id){
  if(!data().bodies.some(b=>b.id===id)) return;
  if(id!==selected){
    selected=id;
    $('experiment').checked=false;
    $('spin').value='0';
    spinDays=days;
  }
  $('object').value=id;
  showCard();
}

function showCard(){
  const b=body();
  if(!b) return;
  const container=$('objectCard');
  const head=document.createElement('div');
  head.className='object-head';
  const orb=document.createElement('div');
  orb.className='object-orb';
  orb.style.setProperty('--orb',b.color);
  if(b.type==='black') orb.style.background='radial-gradient(circle,#03050a 41%,#e76b36 45%,#eb9941 48%,#492139 60%,#131a2a 79%)';
  const title=document.createElement('div');
  const h=document.createElement('h2');
  h.textContent=localized(b.name);
  const type=document.createElement('small');
  type.textContent=copy(b.type);
  title.append(h,type);
  head.append(orb,title);
  const description=document.createElement('p');
  description.className='object-description';
  description.textContent=localized(b.description)+(b.artistic && b.type!=='exoplanet'?' '+copy('artistic'):'');
  const stats=document.createElement('dl');
  stats.className='object-stats';
  const o=b.orbit??b.referenceOrbit;
  const unit=o?.a>=AU*.01?'au':'km';
  const rows=[
    ['diameter',b.radius && format(2*b.radius)+' '+(lang==='ru'?'км':'km')],
    ['mass',b.mass && b.mass.toExponential(3).replace(/e\+?(-?\d+)/,' × 10$1')+(lang==='ru'?' кг':' kg')],
    ['orbital',o && periodText(o.period)],
    ['spin',b.spin && periodText(b.spin)],
    ['distance',o && (unit==='au'?format(o.a/AU,5)+' '+(lang==='ru'?'а.е.':'au'):format(o.a,0)+' '+(lang==='ru'?'км':'km'))],
    ['temperature',b.temperature && format(b.temperature,0)+' K'],
    ['inclination',o && (b.observedInc ?? o.observedInc ?? o.inc)!=null?format(b.observedInc ?? o.observedInc ?? o.inc,3)+'°':null],
    ['tilt',b.tilt==null?null:format(b.tilt,3)+'°'],
    ['eccentricity',o?.e==null?null:format(o.e,6)],
  ];
  for(const [label,value] of rows){
    const row=document.createElement('div');
    const term=document.createElement('dt'), entry=document.createElement('dd');
    term.textContent=copy(label);
    if(label==='mass' && value){
      const [,coefficient,exponent,unitName]=value.match(/^(.*?) × 10(-?\d+) (.+)$/);
      const power=document.createElement('sup');
      power.textContent=exponent;
      entry.append(coefficient+' × 10',power,' '+unitName);
    } else entry.textContent=value??copy('missing');
    row.append(term,entry);
    stats.append(row);
  }
  const refs=document.createElement('div');
  refs.className='sources';
  for(const ref of b.sources??[]) refs.append(link(...sources[ref]));
  container.replaceChildren(head,description,stats,refs);
  refreshSpin();
}

function refreshSpin(){
  const available=hasSpin();
  $('experiment').disabled=!available;
  $('spin').disabled=!available||!checked('experiment');
  $('spinValue').textContent=format(multiplier('spin'))+'×';
  const hint=available?copy('experimentHint'):copy('unknownSpin');
  $('spinHint').textContent=available&&checked('experiment')?`${copy('experimentLabel')} — ${periodText(body().spin/multiplier('spin'))}. ${hint}`:hint;
}

function renderScene(rebuild=true){
  const scene=data();
  $('sceneKind').textContent=localized(scene.name);
  $('sceneTitle').textContent=localized(scene.title);
  $('sceneIntro').textContent=localized(scene.intro);
  $('phaseWidget').hidden=!scene.eclipses;
  $('eclipseOptions').hidden=!scene.eclipses;
  $('blackOptions').hidden=scene.effect!=='black';
  if(rebuild) universe?.system(scene,activeScene,$('scale').value,lang);
  renderObjectList();
  showCard();
  refreshBadges();
}

function activate(key){
  activeScene=key;
  $('system').value=key;
  selected=data().initial;
  resetTime();
  renderScene();
}

function resetTime(){
  days=0;
  spinDays=0;
  lastTime=0;
  direction=1;
  running=true;
  $('speed').value='0';
  $('spin').value='0';
  $('experiment').checked=false;
}

function reset(){
  resetTime();
  $('scale').value='study';
  $('quality').value='auto';
  for(const key of ['names','moons','orbits','axes','lens']) $(key).checked=true;
  for(const key of ['jets','horizon']) $(key).checked=false;
  universe?.setQuality('auto');
  selected=data().initial;
  renderScene();
}

function phaseDisplay(){
  const orbit=data().bodies[1].orbit;
  const position=orbitAt(orbit,days);
  const fraction=lunarPhase(position);
  const eclipse=eclipseState(position);
  const context=$('phaseCanvas').getContext('2d');
  const image=context.createImageData(72,72);
  const viewingLight=2*fraction-1;
  const side=Math.sqrt(Math.max(0,1-viewingLight**2))*Math.sign(-position[2]||1);
  for(let y=0;y<72;y++) for(let x=0;x<72;x++){
    const u=(x-35.5)/32,v=(y-35.5)/32;
    const r=u*u+v*v;
    if(r>1) continue;
    const shade=side*u+viewingLight*Math.sqrt(1-r);
    const surface=shade>0?(158+35*Math.sin(19*u+Math.sin(v*31))*Math.cos(25*v)+40*Math.sqrt(1-r)):24;
    const pos=(y*72+x)*4;
    const tone=eclipse?.type==='lunar'?(eclipse.total?[.66,.31,.22]:[.80,.63,.55]):[.95,1,1.08];
    tone.forEach((color,i)=>{image.data[pos+i]=surface*color;});
    image.data[pos+3]=Math.min(255,(1-r)*4300);
  }
  context.putImageData(image,0,0);
  $('phaseStatus').textContent=`${format(100*fraction,0)} % ${copy('lit')}`;
  $('eclipseStatus').textContent=eclipse?`${copy(eclipse.type+'Eclipse')}${eclipse.total?' · '+copy('total'):''}`:copy('noEclipse');
}

function renderStatus(){
  $('clock').textContent=data().effect==='pulsar'?`${format(days*86400,3)} ${copy('seconds')}`:`${format(days,1)} ${copy('day')}`;
  if (data().eclipses) phaseDisplay();
}

function eclipsePreset(kind){
  const far=kind==='lunar';
  const orbit=data().bodies[1].orbit;
  days=lunarNodeDays(orbit,far);
  spinDays=days;
  running=false;
  $('moons').checked=true;
  selectObject(far?'moon':'earth');
  renderObjectList();
  const id=far?'moon':'earth';
  if(!far) universe?.overview(true);
  universe?.seek(id);
  refreshBadges();
}

function tabs(id){
  for(const tab of document.querySelectorAll('[data-tab]')){
    const active=tab.dataset.tab===id;
    tab.setAttribute('aria-selected',String(active));
    tab.tabIndex=active?0:-1;
    $(tab.dataset.tab+'Panel').hidden=!active;
  }
}

function showLesson(){
  const lesson=lessons[lessonIndex];
  const h=document.createElement('h2'),p=document.createElement('p');
  h.className='lesson-title';
  h.textContent=localized(lesson.name);
  p.textContent=localized(lesson.body);
  $('lessonCard').replaceChildren(h,p);
  const question=document.createElement('h3'),feedback=document.createElement('p');
  question.textContent=localized(lesson.task);
  feedback.setAttribute('role','status');
  const buttons=lesson.answers.map((answer,index)=>{
    const button=document.createElement('button');
    button.type='button';
    button.textContent=localized(answer);
    button.onclick=()=>{
      const correct=index===lesson.correct;
      for (const choice of buttons) choice.classList.remove('correct','incorrect');
      button.classList.add(correct?'correct':'incorrect');
      feedback.textContent=correct?copy('right')+localized(lesson.explanation):copy('tryAgain');
    };
    return button;
  });
  $('quiz').replaceChildren(question,...buttons,feedback);
}

function showDemo(){
  const {scene,options}=lessons[lessonIndex];
  $('scale').value='study';
  $('moons').checked=true;
  activate(scene);
  if(options.selected) selectObject(options.selected);
  if(options.eclipse) eclipsePreset(options.eclipse);
  else if(options.focus) universe?.seek(selected);
  if(options.speed!=null) $('speed').value=options.speed;
  for(const option of ['horizon','jets','lens']) if(options[option]!=null) $(option).checked=options[option];
  refreshBadges();
  if(matchMedia('(max-width: 780px)').matches) $('viewport').scrollIntoView({block:'start'});
}

function configureCredits(){
  const list=document.createElement('ul');
  const entries=[
    [copy('footerAsset'),[['Solar System Scope / INOVE','https://www.solarsystemscope.com/textures/'],['CC BY 4.0','https://creativecommons.org/licenses/by/4.0/']]],
    [copy('footerNASA'),[['NASA SVS / Ernie Wright','https://svs.gsfc.nasa.gov/4720/'],['NASA media guidelines','https://www.nasa.gov/nasa-brand-center/images-and-media/']]],
    [copy('footerCode'),[['Three.js · MIT','https://github.com/mrdoob/three.js/blob/dev/LICENSE']]],
    [copy('system'),Object.values(sources)],
  ];
  for(const [title,refs] of entries){
    const item=document.createElement('li');
    const name=document.createElement('strong');
    name.textContent=title;
    item.append(name,' — ');
    refs.forEach((ref,index)=>{if(index) item.append(' · ');item.append(link(...ref));});
    list.append(item);
  }
  $('creditsBody').replaceChildren(list);
}

function tick(now){
  const delta=lastTime?Math.min((now-lastTime)/1000,.12):0;
  lastTime=now;
  if(running){
    const step=delta*data().rate*multiplier('speed')*direction;
    days+=step;
    spinDays+=step*multiplier('spin');
  }
  universe?.render(days,delta,{
    selected, orbits:checked('orbits'), labels:checked('names'), moons:checked('moons'), axes:checked('axes'),
    jets:checked('jets'),horizon:checked('horizon'),lens:checked('lens'),experimental:checked('experiment'),
    spinRate:multiplier('spin'),spinDays,
  });
  if(now-lastStatus>150){renderStatus();lastStatus=now;}
  frameId=requestAnimationFrame(tick);
}

function activity(){
  const active=telegramActive&&!document.hidden;
  if(!active) {
    if(frameId) cancelAnimationFrame(frameId);
    frameId=0;
    lastTime=0;
  } else if(!frameId) frameId=requestAnimationFrame(tick);
}

$('system').onchange=e=>activate(e.target.value);
$('object').onchange=e=>selectObject(e.target.value);
$('language').onclick=()=>{
  lang=lang==='ru'?'en':'ru';
  labels();
  if(universe) for(const item of universe.items) universe.labels.get(item.body.id).textContent=localized(item.body.name);
  renderScene(false);
  showLesson();
};
$('share').onclick=()=>sharePlanetarium(copy('shareText'));
$('lesson').onchange=e=>{lessonIndex=Number(e.target.value);showLesson();};
$('lessonDemo').onclick=showDemo;
$('focus').onclick=()=>universe?.seek(selected);
$('overview').onclick=()=>universe?.overview();
$('pause').onclick=()=>{running=!running;refreshBadges();};
$('reverse').onclick=()=>{direction*=-1;refreshBadges();};
$('reset').onclick=reset;
$('top').onclick=()=>universe?.viewTop();
$('zoomIn').onclick=()=>universe?.zoom(.75);
$('zoomOut').onclick=()=>universe?.zoom(1.33);
$('full').onclick=()=>toggleFullscreen().catch(()=>{window.alert(copy('fullscreenUnavailable'));});
$('speed').oninput=refreshBadges;
$('spin').oninput=refreshSpin;
$('experiment').onchange=()=>{spinDays=days;refreshSpin();};
$('moons').onchange=()=>{
  if(!checked('moons')&&body()?.type==='moon'){
    selectObject(body().parent??data().initial);
    universe?.overview();
  }
  renderObjectList();
};
$('scale').onchange=()=>renderScene();
$('quality').onchange=()=>universe?.setQuality($('quality').value);
$('solarEclipse').onclick=()=>eclipsePreset('solar');
$('lunarEclipse').onclick=()=>eclipsePreset('lunar');
$('credits').onclick=()=>{configureCredits();$('creditsDialog').showModal();};
for(const tab of document.querySelectorAll('[data-tab]')){
  tab.onclick=()=>tabs(tab.dataset.tab);
  tab.addEventListener('keydown',event=>{
    if (!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
    event.preventDefault();
    const all=[...document.querySelectorAll('[data-tab]')];
    const pos=all.indexOf(tab);
    const index=event.key==='Home'?0:event.key==='End'?all.length-1:(pos+(event.key==='ArrowRight'?1:-1)+all.length)%all.length;
    tabs(all[index].dataset.tab);
    all[index].focus();
  });
}
document.addEventListener('visibilitychange',activity);
connectTelegram(active=>{telegramActive=active;activity();});
labels();
try {
  universe=new Universe($('viewport'),$('labelsLayer'),selectObject,level=>{quality=level;refreshBadges();});
  universe.renderer.domElement.addEventListener('webglcontextlost',()=>{
    $('renderError').hidden=false;
  });
  universe.renderer.domElement.addEventListener('webglcontextrestored',()=>{
    $('renderError').hidden=true;
    renderScene();
  });
} catch(error) {
  console.warn('WebGL 2 unavailable',error);
  $('renderError').hidden=false;
  for (const button of ['zoomIn','zoomOut','top','focus','overview']) $(button).disabled=true;
}
activate(activeScene);
tabs('objects');
showLesson();
activity();
