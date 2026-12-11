import * as T from 'three';

export function generator(seed = 9) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state,1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function glow(color, radius, opacity = .85) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const context = canvas.getContext('2d');
  const c = new T.Color(color).getStyle().match(/\d+/g).slice(0,3).join(',');
  const gradient = context.createRadialGradient(64,64,0,64,64,64);
  const stops = [[0,.95],[.22,.75],[.39,.27],[.56,.085],[.77,.023],[1,0]];
  for (const [step,alpha] of stops) gradient.addColorStop(step,`rgba(${c},${alpha})`);
  context.fillStyle = gradient;
  context.fillRect(0,0,128,128);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const sprite = new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity}));
  sprite.scale.setScalar(radius*5.6);
  sprite.renderOrder = 1;
  return sprite;
}

export function paintedSurface(body) {
  const width = 384, height = 192;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  const image = context.createImageData(width,height);
  const random = generator([...body.id].reduce((a,c)=>a*31+c.charCodeAt(0),7));
  const base = new T.Color(body.color).getStyle().match(/\d+/g).slice(0,3).map(Number);
  const phases = Array.from({length:9},()=>random()*Math.PI*2);
  const craters = Array.from({length:29},()=>[random()*width,random()*height,random()*11+2]);
  for (let y=0;y<height;y++) for (let x=0;x<width;x++) {
    const lon = x/width*6.2831853;
    const lat = y/height*Math.PI;
    const bands = Math.sin(lat*34+.44*Math.sin(lon*3+lat*11))*.17+Math.sin(lat*68+.66*Math.sin(lon*6))*.07;
    let grain = (random()-.5)*.15;
    for (let i=0;i<6;i++) grain += Math.sin(lon*(2**i)+phases[i]+4*Math.sin(lat*(2+i)+phases[i+1]))*.23/(i+1);
    if (!body.gas && body.type !== 'star') for (const [cx,cy,r] of craters) {
      if (Math.abs(y-cy)>r*1.45) continue;
      const dx = Math.min(Math.abs(x-cx),width-Math.abs(x-cx));
      if (dx>r*1.45) continue;
      const d = Math.hypot(dx,y-cy)/r;
      if (d<1.27) grain += Math.exp(-((d-1)**2)*43)*.20 - Math.max(0,1-d*d)*.21;
    }
    const shift = 1+grain+(body.gas?bands:0);
    const index = (x+y*width)*4;
    for (let j=0;j<3;j++) image.data[index+j] = Math.round(base[j]*shift);
    image.data[index+3] = 255;
  }
  context.putImageData(image,0,0);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}

export function atmosphere(radius, tint) {
  const material = new T.ShaderMaterial({
    uniforms:{ tint:{value:new T.Color(tint)}, sun:{value:new T.Vector3(1,.1,0)} },
    vertexShader:`varying vec3 p; varying vec3 n;
      void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;n=normalize(mat3(modelMatrix)*normal);
      gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader:`uniform vec3 tint;uniform vec3 sun; varying vec3 p; varying vec3 n;
      void main(){vec3 normal=normalize(n);float f=pow(1.-abs(dot(normalize(cameraPosition-p),normal)),3.4);
      float day=.18+.82*smoothstep(-.26,.58,dot(normal,sun));gl_FragColor=vec4(tint,f*day*.68);}`,
    transparent:true, depthWrite:false, blending:T.AdditiveBlending,
  });
  const shell = new T.Mesh(new T.SphereGeometry(radius*1.035,40,24),material);
  shell.renderOrder = 3;
  return shell;
}

export function ring(radius, [inner,outer,color], dense) {
  const pixels = new Uint8Array(512*4);
  const random = generator(17);
  const c = new T.Color(color).getStyle().match(/\d+/g).slice(0,3).map(Number);
  for (let i=0;i<512;i++) {
    const p = i/511;
    let a;
    if (dense) {
      const gap = Math.abs(p-.67)<.035 || Math.abs(p-.91)<.006;
      a = gap ? .06 : ((p<.24?.32:p<.65?.93:.65)+.12*Math.sin(i*.29)+.12*Math.sin(i*1.53)+random()*.1);
    } else {
      a = .60 * Math.exp(-((p-.79)**2)*1250) + .28 * Math.exp(-((p-.48)**2)*1050)
        + .34 * Math.exp(-((p-.19)**2)*1800) + .08 * Math.sin(i*.8)**8;
    }
    for (let j=0;j<3;j++) pixels[i*4+j] = Math.min(255,c[j]*(.84+.21*Math.sin(i*.14)+.13*random()));
    pixels[i*4+3] = Math.min(255,255*a)*Math.min(1,i/8,(511-i)/8);
  }
  const map = new T.DataTexture(pixels,512,1);
  map.colorSpace = T.SRGBColorSpace;
  map.minFilter = map.magFilter = T.LinearFilter;
  map.needsUpdate = true;
  const geometry = new T.RingGeometry(radius*inner,radius*outer,144,9);
  const uv = geometry.attributes.uv;
  const pos = geometry.attributes.position;
  for (let i=0;i<uv.count;i++) uv.setXY(i,(Math.hypot(pos.getX(i),pos.getY(i))/radius-inner)/(outer-inner),.5);
  geometry.rotateX(-Math.PI/2);
  return new T.Mesh(geometry,new T.MeshStandardMaterial({map, side:T.DoubleSide,transparent:true,depthWrite:false,roughness:.87,emissive:0x231b16,emissiveIntensity:.4}));
}
