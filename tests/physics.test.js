import test from 'node:test';
import assert from 'node:assert/strict';
import { TAU, eccentricAnomaly, orbitAt, spinAngle, eclipseState, lunarPhase, lunarNodeDays } from '../src/physics.js';
import solar from '../src/data/solar.js';
import extra from '../src/data/extras.js';

const approx=(actual,expect,tolerance=1e-9)=>assert.ok(Math.abs(actual-expect)<tolerance,`${actual} ≠ ${expect}`);

test('Kepler solver satisfies M = E − e sin E for circular to highly eccentric orbits',()=>{
  for(const e of [0,.0167,.524,.751,.97,.999]) for(const m of [-3,-1,-.001,0,.001,1,3]) {
    const eccentric=eccentricAnomaly(m,e);
    approx(eccentric-e*Math.sin(eccentric),m);
  }
});

test('ellipse radii, inclined plane and repeatability through reverse time',()=>{
  const orbit={a:30,period:80,e:.35,inc:25};
  approx(Math.hypot(...orbitAt(orbit,0)),19.5);
  approx(Math.hypot(...orbitAt(orbit,40)),40.5);
  assert.ok(orbitAt(orbit,10)[1]>0);
  orbitAt(orbit,-13).forEach((p,i)=>approx(p,orbitAt(orbit,67)[i]));
  approx(spinAngle(-.25,1),TAU*.75);
  approx(spinAngle(.25,1,2),TAU*.50);
});

test('two stars orbit opposite sides of the mass-weighted barycentre',()=>{
  for(const system of [extra.alpha,extra.kepler]) {
    const [a,b]=system.bodies;
    for(const days of [-551,0,30,3753]) {
      const left=orbitAt(a.orbit,days),right=orbitAt(b.orbit,days);
      left.forEach((position,i)=>approx((position*a.mass+right[i]*b.mass)/(a.mass+b.mass)/a.orbit.a,0));
    }
  }
});

test('Moon phases and eclipse presets distinguish illuminated fraction and shadow',()=>{
  approx(lunarPhase([384400,0,0]),0);
  approx(lunarPhase([0,0,384400]),.5);
  approx(lunarPhase([-384400,0,0]),1);
  assert.deepEqual(eclipseState([350000,0,0]),{type:'solar',total:true});
  assert.deepEqual(eclipseState([-405000,0,0]),{type:'lunar',total:true});
  assert.equal(eclipseState([384000,34400,0]),null);
  const orbit=solar.earth.bodies[1].orbit;
  assert.equal(eclipseState(orbitAt(orbit,lunarNodeDays(orbit,false))).type,'solar');
  assert.equal(eclipseState(orbitAt(orbit,lunarNodeDays(orbit,true))).type,'lunar');
});

test('all 11 systems have unique IDs, valid orbits, sources and parent order',()=>{
  const systems={...solar,...extra};
  assert.equal(Object.keys(systems).length,11);
  assert.equal(solar.solar.bodies.filter(b=>b.type==='planet').length,8);
  assert.equal(extra.trappist.bodies.filter(b=>b.type==='exoplanet').length,7);
  for(const {initial,bodies} of Object.values(systems)){
    const ids=new Set();
    for(const b of bodies){
      assert.ok(!ids.has(b.id));
      assert.ok(b.name.ru && b.name.en && b.sources.length);
      if(b.parent) assert.ok(ids.has(b.parent));
      if(b.orbit) assert.ok(b.orbit.a>0 && b.orbit.period>0 && b.orbit.e>=0 && b.orbit.e<1);
      if(b.type==='exoplanet') assert.equal(b.spin,undefined);
      ids.add(b.id);
    }
    assert.ok(ids.has(initial));
  }
});
