import { AU, words as w } from './catalog.js';

const SUN = 1.9885e30;
const EARTH = 5.9722e24;
const R_SUN = 695700;
const R_EARTH = 6371;
const star = (id,name,color,radius,mass,temperature,description,sources,orbit) =>
  ({id,name,type:'star',color,radius:radius*R_SUN,mass:mass*SUN,temperature,description,sources,orbit});
const trappist = [
  [1.510826,.01154,1.116,1.374,.00622,89.728],
  [2.421937,.01580,1.097,1.308,.00654,89.778],
  [4.049219,.02227,.788,.388,.00837,89.896],
  [6.101013,.02925,.920,.692,.00510,89.793],
  [9.20754,.03849,1.045,1.039,.01007,89.740],
  [12.35245,.04683,1.129,1.321,.00208,89.742],
  [18.77287,.06189,.755,.326,.00567,89.805],
].map(([period,a,radius,mass,e,observedInc],i)=>({
  id:'trp-'+String.fromCharCode(98+i), name:w('TRAPPIST-1 '+String.fromCharCode(98+i),'TRAPPIST-1 '+String.fromCharCode(98+i)),
  type:'exoplanet', parent:'trp', color:['#ba8565','#cbb391','#968a74','#78a9ac','#969caa','#a98b7e','#a09aac'][i],
  radius:radius*R_EARTH,mass:mass*EARTH,observedInc, artistic:true,
  orbit:{period,a:a*AU,e,inc:Math.abs(observedInc-89.8),phase:i*67+30},
  description:w('Каменистая экзопланета. Цвет и поверхность — художественная реконструкция.','A rocky exoplanet. Colour and surface are an artistic interpretation.'),
  sources:['trappist','agol'],
}));

const alphaOrbit = {period:79.929*365.25,e:.5208,inc:0,observedInc:79.320,phase:95};
const alphaARadius = 23.544*AU*.9373/(1.1055+.9373);
const alphaBRadius = 23.544*AU-alphaARadius;
const keplerOrbit = {period:41.07922,e:.15944,inc:0,observedInc:90.3401,phase:35};
const keplerARadius = .22431*AU*.20255/(.6897+.20255);
const keplerBRadius = .22431*AU-keplerARadius;
const opposite = {mirror:true};

export default {
  trappist: {
    name:w('TRAPPIST-1','TRAPPIST-1'), title:w('Семь каменистых миров','Seven rocky worlds'),
    intro:w('Красный карлик и семь известных планет. Их периоды обращения — от 1,5 до 18,8 земных суток.','A red dwarf and seven known planets. Their orbital periods range from 1.5 to 18.8 Earth days.'),
    bodies:[star('trp',w('TRAPPIST-1','TRAPPIST-1'),'#ff7443',.1192,.0898,2566,w('Холодный красный карлик.','A cool red dwarf.'),['trappist','agol']),...trappist],
    rate:.7,initial:'trp',
  },
  alpha: {
    name:w('Альфа Центавра','Alpha Centauri'), title:w('Ближайшая кратная система','The nearest multiple star system'),
    intro:w('Альфа Центавра A и B движутся вокруг общего центра масс. Проксима находится гораздо дальше.','Alpha Centauri A and B orbit a shared barycentre. Proxima is much farther out.'),
    bodies:[
      star('alpha-a',w('Альфа Центавра A','Alpha Centauri A'),'#ffbd75',1.2234,1.1055,5790,w('Звезда солнечного типа, более массивная в паре A–B.','A Sun-like star and the more massive member of the A–B pair.'),['alpha'],{...alphaOrbit,a:alphaARadius,...opposite}),
      star('alpha-b',w('Альфа Центавра B','Alpha Centauri B'),'#ff944f',.8632,.9373,5230,w('Оранжевая звезда в паре A–B.','The orange star in the A–B pair.'),['alpha'],{...alphaOrbit,a:alphaBRadius}),
      star('proxima',w('Проксима Центавра','Proxima Centauri'),'#ff593d',.1542,.1221,3042,w('Ближайшая к Солнцу звезда. Её широкая орбита вокруг A и B известна с большой неопределённостью.','The closest star to the Sun. Its wide orbit around A and B is poorly constrained.'),['proxima'],{a:8700*AU,period:547000*365.25,e:.5,inc:30,phase:38,schematicOrientation:true}),
    ],rate:420,initial:'alpha-a',
  },
  kepler: {
    name:w('Кеплер-16','Kepler-16'), title:w('Планета вокруг двух звёзд','A planet orbiting two stars'),
    intro:w('Обе звезды обращаются вокруг барицентра. Планета Kepler-16 b огибает всю двойную систему.','Both stars orbit the barycentre. Kepler-16 b circles the entire binary.'),
    bodies:[
      star('kepler-a',w('Кеплер-16 A','Kepler-16 A'),'#ff9c52',.6489,.6897,4450,w('Более массивная звезда двойной системы.','The more massive member of the binary.'),['kepler'],{...keplerOrbit,a:keplerARadius,...opposite}),
      star('kepler-b',w('Кеплер-16 B','Kepler-16 B'),'#ff6141',.2262,.20255,undefined,w('Маломассивный красный карлик.','A low-mass red dwarf.'),['kepler'],{...keplerOrbit,a:keplerBRadius}),
      {id:'kepler-planet',name:w('Кеплер-16 b','Kepler-16 b'),type:'exoplanet',radius:8.4493*R_EARTH,mass:105.833*EARTH,observedInc:90.0322,color:'#b5a385',artistic:true,gas:true,orbit:{a:.7048*AU,period:228.776,e:.0069,inc:.31,phase:138},description:w('Планета размером примерно с Сатурн. Цвет и облачные полосы показаны условно.','A roughly Saturn-sized planet. Its colour and cloud bands are illustrative.'),sources:['kepler']},
    ],rate:10,initial:'kepler-a',
  },
  black: {
    name:w('Чёрная дыра','Black Hole'),title:w('Свет вокруг чёрной дыры','Light around a black hole'),
    intro:w('Учебная визуализация без расчёта ОТО. Тень, условный горизонт и фотонное кольцо показаны отдельно.','An educational visualisation without a general-relativity solver. The shadow, schematic horizon and photon ring are shown separately.'),
    bodies:[{id:'black-hole',name:w('Чёрная дыра','Black hole'),type:'black',color:'#ff7541',description:w('Яркость диска зависит от направления движения горячего вещества. Изогнутый свет от дальней части диска может быть виден над и под тенью.','Disc brightness depends on how the hot gas moves. Bent light from the far side of the disc can appear above and below the shadow.'),sources:['black']}],
    effect:'black',rate:1,initial:'black-hole',
  },
  pulsar: {
    name:w('Нейтронная звезда и пульсар','Neutron Star and Pulsar'),title:w('Космический маяк','A cosmic lighthouse'),
    intro:w('Магнитная ось наклонена к оси вращения. Если луч пересекает направление на наблюдателя, виден импульс.','The magnetic axis is tilted to the spin axis. A pulse is visible when a beam sweeps across the observer.'),
    bodies:[{id:'neutron',name:w('Модель пульсара','Pulsar model'),type:'pulsar',color:'#79d2ff',radius:12,mass:1.4*SUN,spin:.10/86400,demoSpin:true,
      description:w('Условный пример нейтронной звезды: масса 1,4 массы Солнца, радиус 12 км, оборот за 0,10 с. Для наблюдения вращение визуально замедлено.','An illustrative neutron star: 1.4 solar masses, a 12 km radius and a 0.10 s spin period. The display slows down the rotation so it can be observed.'),sources:['pulsar']}],
    effect:'pulsar',rate:.000001,initial:'neutron',
  },
};
