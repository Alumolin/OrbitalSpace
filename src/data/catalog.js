export const AU = 149_597_870.7;
export const sources = {
  planets: ['NASA NSSDC', 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/'],
  solar: ['NASA Solar System', 'https://science.nasa.gov/solar-system/'],
  moons: ['JPL Satellite Physical Parameters', 'https://ssd.jpl.nasa.gov/sats/phys_par/'],
  orbits: ['JPL Satellite Mean Elements', 'https://ssd.jpl.nasa.gov/sats/elem/'],
  trappist: ['NASA Exoplanet Archive · TRAPPIST-1', 'https://exoplanetarchive.ipac.caltech.edu/overview/TRAPPIST-1'],
  agol: ['Agol et al. (2021)', 'https://doi.org/10.3847/PSJ/abd022'],
  alpha: ['Kervella et al. (2016)', 'https://doi.org/10.1051/0004-6361/201629201'],
  proxima: ['Kervella et al. (2017)', 'https://doi.org/10.1051/0004-6361/201629930'],
  kepler: ['NASA Exoplanet Archive · Kepler-16', 'https://exoplanetarchive.ipac.caltech.edu/overview/Kepler-16b'],
  black: ['NASA SVS · Black Hole Accretion Disk Visualization', 'https://science.nasa.gov/svs/black-hole-accretion-disk-visualization/'],
  pulsar: ['NASA · Neutron Stars', 'https://science.nasa.gov/universe/neutron-stars/'],
  eclipses: ['NASA · Eclipses', 'https://science.nasa.gov/eclipses/'],
};
export const words = (ru, en) => ({ ru, en });
const w = words;
const fact = (ru, en) => w(ru, en);

function planet(id, ru, en, color, texture, values, description, extras = {}) {
  const [radius, mass, spin, a, period, e, inc, tilt, temperature, node, arg] = values;
  return {
    id, name: w(ru, en), type: 'planet', color, texture, radius, mass, spin, tilt, temperature,
    orbit: { a: a * AU, period, e, inc, node, arg, phase: node ?? 0 }, parent: 'sun',
    description, sources: ['planets', 'solar'], ...extras,
  };
}

export const sun = {
  id: 'sun', name: w('Солнце', 'Sun'), type: 'star', radius: 695700, mass: 1.9885e30,
  spin: 25.38, tilt: 7.25, temperature: 5772, color: '#ffac57', texture: 'sun',
  description: fact('На Солнце приходится около 99,86 % массы Солнечной системы. У экватора оно вращается быстрее, чем у полюсов.', 'The Sun contains about 99.86% of the Solar System’s mass. Its equator rotates faster than its poles.'),
  sources: ['solar', 'planets'],
};

export const planets = [
  planet('mercury','Меркурий','Mercury','#aba1a1','mercury',[2439.7,3.3011e23,58.646,.3871,87.969,.2056,7.005,.034,440,48.33,29.13],fact('За два оборота вокруг Солнца Меркурий трижды поворачивается вокруг оси.','Mercury spins three times for every two orbits.')),
  planet('venus','Венера','Venus','#e1b277','venus_atmosphere',[6051.8,4.8675e24,243.025,.7233,224.701,.0068,3.395,177.36,737,76.68,54.89],fact('Плотная атмосфера создаёт сильный парниковый эффект. Венера вращается в обратном направлении.','A dense atmosphere drives a strong greenhouse effect. Venus rotates retrograde.'),{ atmosphere: '#e5ad75' }),
  planet('earth','Земля','Earth','#59a6e7','earth',[6371,5.9722e24,.9972697,1,365.256,.01671,.0001,23.439,288,0,102.94],fact('Наклон оси Земли меняет высоту Солнца и длину дня в течение года. Так возникают времена года.','Earth’s axial tilt changes the Sun’s height and the length of daylight over the year, producing seasons.'),{ atmosphere: '#459bff', clouds: true }),
  planet('mars','Марс','Mars','#d97550','mars',[3389.5,6.4171e23,1.025957,1.5237,686.98,.0934,1.85,25.19,210,49.56,286.5],fact('Оксиды железа придают поверхности Марса рыжий оттенок.','Iron oxides give the Martian surface its reddish colour.'),{ atmosphere: '#ef9972' }),
  planet('jupiter','Юпитер','Jupiter','#d0a583','jupiter',[69911,1.8982e27,.41354,5.2044,4332.59,.0489,1.303,3.13,165,100.46,273.87],fact('Большое Красное Пятно — гигантский вихрь.','The Great Red Spot is a giant storm.')),
  planet('saturn','Сатурн','Saturn','#dcc18a','saturn',[58232,5.6834e26,.444,9.5826,10759.22,.0565,2.485,26.73,134,113.67,339.39],fact('Кольца состоят преимущественно из частиц водяного льда.','The rings consist mainly of water ice particles.'),{ rings: [1.28,2.40,'#d5b88c'] }),
  planet('uranus','Уран','Uranus','#99dce0','uranus',[25362,8.681e25,.71833,19.2184,30688.5,.0463,.773,97.77,76,74.01,96.99],fact('Ось вращения Урана наклонена почти на 98°, поэтому планета словно катится по орбите.','Uranus has an axial tilt of nearly 98°, so it appears to roll along its orbit.'),{ rings: [1.64,2.01,'#aab6bc'], atmosphere: '#77bcda' }),
  planet('neptune','Нептун','Neptune','#719cc9','neptune',[24622,1.02413e26,.67125,30.11,60182,.009,1.77,28.32,72,131.78,273.19],fact('На Нептуне наблюдаются одни из самых быстрых ветров в Солнечной системе.','Neptune has some of the fastest winds in the Solar System.'),{ atmosphere: '#6eabff', artistic: true }),
];

function moon(parent,id,ru,en,color,values,description,extras={}) {
  const [radius,mass,a,period,e,inc,spin,tilt,temperature] = values;
  return {
    id, name:w(ru,en), parent, type:'moon', color, radius, mass, spin, tilt, temperature,
    orbit:{a,period,e,inc,phase:Object.keys(id).reduce((sum,i)=>sum+id.charCodeAt(i)*97,0)%360},
    description, sources:['moons','orbits','solar'], ...extras,
  };
}

export const moons = {
  earth: [
    moon('earth','moon','Луна','Moon','#b9b3ad',[1737.4,7.342e22,384400,27.321661,.0549,5.145,27.321661,6.68,250],fact('Луна вращается вокруг оси за то же время, за которое обходит Землю. Поэтому мы обычно видим одну и ту же сторону.','The Moon spins once per orbit. This synchronous rotation keeps nearly the same side turned towards Earth.'),{ texture:'moon' }),
  ],
  mars: [
    moon('mars','phobos','Фобос','Phobos','#9b877a',[11.08,1.066e16,9376,.31891,.0151,1.075,.31891],fact('Фобос обходит Марс быстрее, чем Марс вращается вокруг оси.','Phobos orbits faster than Mars spins.')),
    moon('mars','deimos','Деймос','Deimos','#a59183',[6.2,1.476e15,23463,1.26244,.0003,1.788,1.26244],fact('Деймос меньше и дальше от Марса, чем Фобос.','Deimos is smaller and farther out than Phobos.')),
  ],
  jupiter: [
    moon('jupiter','io','Ио','Io','#e3b763',[1821.6,8.932e22,421800,1.76914,.0041,.04,1.76914],fact('Приливные деформации питают вулканическую активность Ио.','Tidal deformation powers Io’s volcanic activity.')),
    moon('jupiter','europa','Европа','Europa','#cab69e',[1560.8,4.800e22,671100,3.55118,.0094,.47,3.55118],fact('Под ледяной корой Европы, вероятно, скрыт океан.','A global ocean probably lies beneath Europa’s icy crust.')),
    moon('jupiter','ganymede','Ганимед','Ganymede','#a9967f',[2634.1,1.482e23,1070400,7.15455,.0013,.20,7.15455],fact('Ганимед крупнее Меркурия по диаметру.','Ganymede is larger than Mercury in diameter.')),
    moon('jupiter','callisto','Каллисто','Callisto','#8f7d70',[2410.3,1.076e23,1882700,16.689,.0074,.28,16.689],fact('На древней поверхности Каллисто много кратеров.','Callisto’s ancient surface is heavily cratered.')),
  ],
  saturn: [
    moon('saturn','mimas','Мимас','Mimas','#a7a9ae',[198.2,3.75e19,185539,.94242,.0196,1.57,.94242],fact('Кратер Гершель занимает значительную часть видимого диска Мимаса.','Herschel crater spans a large part of Mimas’s visible disc.')),
    moon('saturn','enceladus','Энцелад','Enceladus','#e1edfa',[252.1,1.08e20,238042,1.37022,.0047,.009,1.37022],fact('У южного полюса Энцелада видны выбросы водяного пара и льда.','Water vapour and ice erupt near Enceladus’s south pole.')),
    moon('saturn','tethys','Тефия','Tethys','#c3c3bb',[531.1,6.17e20,294672,1.88780,.0001,1.09,1.88780],fact('На Тефии есть гигантский кратер Одиссей.','Tethys has a giant crater named Odysseus.')),
    moon('saturn','dione','Диона','Dione','#b4aca9',[561.4,1.095e21,377415,2.73692,.0022,.028,2.73692],fact('На Дионе видны светлые ледяные уступы.','Bright icy cliffs mark Dione’s surface.')),
    moon('saturn','rhea','Рея','Rhea','#b9bbc0',[763.8,2.307e21,527068,4.51821,.001,.345,4.51821],fact('Рея — второй по размеру спутник Сатурна.','Rhea is Saturn’s second-largest moon.')),
    moon('saturn','titan','Титан','Titan','#e2a75d',[2574.7,1.3452e23,1221870,15.9454,.0288,.33,15.9454,undefined,94],fact('Титан окружён плотной атмосферой, а на поверхности есть озёра жидких углеводородов.','Titan has a dense atmosphere and lakes of liquid hydrocarbons.'),{atmosphere:'#e5a367'}),
    moon('saturn','iapetus','Япет','Iapetus','#94827c',[734.5,1.806e21,3560820,79.3215,.0283,15.47,79.3215],fact('Одно полушарие Япета значительно темнее другого.','One hemisphere of Iapetus is much darker than the other.')),
  ],
  uranus: [
    moon('uranus','miranda','Миранда','Miranda','#b2aaa8',[235.8,6.59e19,129390,1.41348,.0013,4.34,1.41348],fact('Миранда известна сложным и резко меняющимся рельефом.','Miranda is known for its complex, abrupt terrain.')),
    moon('uranus','ariel','Ариэль','Ariel','#c2bfc0',[578.9,1.35e21,190900,2.52038,.0012,.04,2.52038],fact('Поверхность Ариэля пересекают длинные долины.','Long valleys cross Ariel’s surface.')),
    moon('uranus','umbriel','Умбриэль','Umbriel','#7f828c',[584.7,1.17e21,266000,4.14418,.0039,.13,4.14418],fact('Умбриэль — один из самых тёмных крупных спутников Урана.','Umbriel is among Uranus’s darkest large moons.')),
    moon('uranus','titania','Титания','Titania','#b0a4a2',[788.9,3.53e21,436300,8.70587,.0011,.08,8.70587],fact('Титания — крупнейший спутник Урана.','Titania is Uranus’s largest moon.')),
    moon('uranus','oberon','Оберон','Oberon','#999297',[761.4,3.01e21,583500,13.4632,.0014,.07,13.4632],fact('Оберон — самый далёкий из пяти крупных спутников Урана.','Oberon is the outermost of Uranus’s five major moons.')),
  ],
  neptune: [
    moon('neptune','proteus','Протей','Proteus','#868389',[210,undefined,117647,1.12232,.0005,.075,1.12232],fact('Протей имеет неправильную форму.','Proteus has an irregular shape.')),
    moon('neptune','triton','Тритон','Triton','#baadab',[1353.4,2.14e22,354759,5.87685,.000016,156.8,5.87685,undefined,38],fact('Тритон движется в обратном направлении относительно вращения Нептуна.','Triton orbits in the opposite direction to Neptune’s spin.')),
    moon('neptune','nereid','Нереида','Nereid','#88858b',[170,undefined,5513818,360.136,.7512,7.23],fact('Орбита Нереиды сильно вытянута.','Nereid follows a highly eccentric orbit.')),
  ],
};
