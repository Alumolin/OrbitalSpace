export const TAU = Math.PI * 2;
const RAD = Math.PI / 180;
export const mod = (value, size) => ((value % size) + size) % size;

export function eccentricAnomaly(mean, eccentricity) {
  const m = mod(mean + Math.PI, TAU) - Math.PI;
  let eccentric = eccentricity < .8 ? m : Math.sign(m || 1) * Math.PI;
  for (let step = 0; step < 24; step++) {
    const correction = (eccentric - eccentricity * Math.sin(eccentric) - m) / (1 - eccentricity * Math.cos(eccentric));
    eccentric -= correction;
    if (Math.abs(correction) < 1e-12) break;
  }
  return eccentric;
}

export function orbitAt(orbit, days, semimajor = orbit.a) {
  const { period, e = 0, inc = 0, node = 0, arg = 0, phase = 0, mirror = false } = orbit;
  const eccentric = eccentricAnomaly(mod(days, period) / period * TAU + phase * RAD, e);
  const x = semimajor * (Math.cos(eccentric) - e);
  const z = -semimajor * Math.sqrt(1 - e * e) * Math.sin(eccentric);
  const periapsis = arg * RAD;
  const ascendingNode = node * RAD;
  const xx = x * Math.cos(periapsis) + z * Math.sin(periapsis);
  const zz = z * Math.cos(periapsis) - x * Math.sin(periapsis);
  const vertical = -zz * Math.sin(inc * RAD);
  const flat = zz * Math.cos(inc * RAD);
  const sign = mirror ? -1 : 1;
  return [
    sign * (xx * Math.cos(ascendingNode) + flat * Math.sin(ascendingNode)),
    sign * vertical,
    sign * (flat * Math.cos(ascendingNode) - xx * Math.sin(ascendingNode)),
  ];
}

export function spinAngle(days, period, rate = 1) {
  return period ? mod(days * rate, period) / period * TAU : 0;
}

// For a distant light source, elongation at the observer gives the illuminated fraction.
export function lunarPhase(position, sun = [1,0,0]) {
  const distance = Math.hypot(...position);
  const direction = position.reduce((sum, component, i) => sum + component * sun[i], 0) / (distance * Math.hypot(...sun));
  return Math.min(1, Math.max(0, (1 - direction) / 2));
}

// Finite penumbra and umbra behind a spherical occluder lit by a spherical star.
export function shadowAt(receiver, occluder, radius, sun, lightRadius) {
  const axis = occluder.map((value,i)=>value-sun[i]);
  const lightDistance = Math.hypot(...axis);
  const unit = axis.map(value=>value/lightDistance);
  const offset = receiver.map((value,i)=>value-occluder[i]);
  const depth = offset.reduce((sum,value,i)=>sum+value*unit[i],0);
  const distance = Math.hypot(...offset.map((value,i)=>value-depth*unit[i]));
  return {
    depth, distance,
    umbra: Math.max(0, radius - depth * (lightRadius - radius) / lightDistance),
    penumbra: radius + depth * (lightRadius + radius) / lightDistance,
  };
}

export function eclipseState(moon, earthRadius = 6371, moonRadius = 1737.4, sun = [149597870.7,0,0], sunRadius = 695700) {
  const lunar = shadowAt(moon, [0,0,0], earthRadius, sun, sunRadius);
  const solar = shadowAt([0,0,0], moon, moonRadius, sun, sunRadius);
  if (lunar.depth > 0 && lunar.distance < lunar.penumbra + moonRadius) {
    return {type:'lunar', total:lunar.distance + moonRadius <= lunar.umbra};
  }
  if (solar.depth > 0 && solar.distance < solar.penumbra + earthRadius) {
    return {type:'solar', total:solar.umbra > 0 && solar.distance < earthRadius + solar.umbra};
  }
  return null;
}

export function lunarNodeDays(orbit, farSide) {
  return orbit.period * mod((farSide ? 180 : 0) - orbit.phase,360) / 360;
}
