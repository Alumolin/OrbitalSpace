import { sun, planets, moons, words as w } from './catalog.js';

export default {
  solar: {
    name:w('Солнечная система','Solar System'), title:w('Солнце и восемь планет','The Sun and eight planets'),
    intro:w('Сравни орбиты планет и их спутников. Между Марсом и Юпитером виден пояс астероидов.','Compare the orbits of planets and moons. The asteroid belt sits between Mars and Jupiter.'),
    bodies:[sun,...planets,...Object.values(moons).flat()], rate:24, belt:true, colors:['#ffd688','#b8d3ee'], initial:'sun',
  },
  earth: {
    name:w('Земля и Луна','Earth and Moon'), title:w('Земля, Луна и солнечный свет','Earth, Moon and sunlight'),
    intro:w('Фаза Луны зависит от положения относительно Солнца. В опытах можно поставить Луну в узел орбиты и увидеть затмение.','Lunar phase depends on the Moon’s position relative to the Sun. Use the experiments to put the Moon at a node and see an eclipse.'),
    bodies:[{...planets[2],referenceOrbit:planets[2].orbit,orbit:null,parent:null},{...moons.earth[0],orbit:{...moons.earth[0].orbit,phase:110}}], rate:1, initial:'earth', solarLight:true, eclipses:true,
  },
  ...Object.fromEntries(planets.slice(4).map((p,i)=>[p.id,{
    name:[w('Система Юпитера','Jupiter System'),w('Система Сатурна','Saturn System'),w('Система Урана','Uranus System'),w('Система Нептуна','Neptune System')][i],
    title:[w('Галилеевы спутники','Galilean moons'),w('Кольца и ледяные миры','Rings and icy worlds'),w('Планета на боку','A planet on its side'),w('Обратная орбита Тритона','Triton’s retrograde orbit')][i],
    intro:p.description, bodies:[{...p,referenceOrbit:p.orbit,orbit:null,parent:null},...moons[p.id]], rate:[.6,.55,.8,1][i], initial:p.id, solarLight:true,
  }])),
};
