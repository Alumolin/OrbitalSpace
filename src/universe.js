import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { AU } from './data/catalog.js';
import { TAU, orbitAt, spinAngle, eclipseState, shadowAt } from './physics.js';
import { atmosphere, generator, glow, paintedSurface, ring } from './appearance.js';
import { blackHole, pulsarBeams } from './compact.js';

const DEG = Math.PI / 180;
const UP = new T.Vector3(0,1,0);
const SUN_AT = [AU,0,0];
const QUALITY = {
  low:{pixels:.82,stars:700,details:false}, medium:{pixels:1.25,stars:1500,details:true}, high:{pixels:1.65,stars:3000,details:true},
};

function starfield() {
  const random = generator(1725);
  const coords=[], sizes=[], shades=[];
  for (let i=0;i<3000;i++) {
    const y = 2*random()-1, angle = random()*TAU;
    const radius = Math.sqrt(1-y*y)*1000;
    const brightness = random();
    coords.push(Math.cos(angle)*radius,y*1000,Math.sin(angle)*radius);
    sizes.push(.55+2.6*brightness**10);
    shades.push(.16+brightness**2*.74);
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(coords,3));
  geometry.setAttribute('size',new T.Float32BufferAttribute(sizes,1));
  geometry.setAttribute('shade',new T.Float32BufferAttribute(shades,1));
  const material = new T.ShaderMaterial({
    uniforms:{ pixel:{value:1} },transparent:true,depthTest:false,depthWrite:false,
    vertexShader:`attribute float size,shade; uniform float pixel; varying float light;
      void main(){ light=shade;gl_PointSize=size*pixel;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader:`varying float light; void main(){float r=length(gl_PointCoord-.5);
      gl_FragColor=vec4(mix(vec3(.60,.75,1.),vec3(.99,.85,.65),light*.7),light*(1.-smoothstep(.12,.50,r)));}`,
  });
  const stars = new T.Points(geometry,material);
  stars.renderOrder = -20;
  stars.frustumCulled = false;
  return stars;
}

function orbitLine(orbit, axisLength, color) {
  const positions = [];
  for (let i=0;i<=256;i++) positions.push(new T.Vector3(...orbitAt(orbit,orbit.period*i/256,axisLength)));
  return new T.Line(new T.BufferGeometry().setFromPoints(positions),new T.LineBasicMaterial({color,transparent:true,opacity:.42,depthWrite:false}));
}

function solarShadow(material) {
  const shadow = {value:0}, position = {value:new T.Vector3()}, spot = {value:.075};
  material.onBeforeCompile = shader => {
    shader.uniforms.eclipseStrength=shadow;
    shader.uniforms.eclipsePosition=position;
    shader.uniforms.eclipseRadius=spot;
    shader.vertexShader='varying vec3 globePosition;\n'+shader.vertexShader.replace('#include <worldpos_vertex>',
      '#include <worldpos_vertex>\nglobePosition=(modelMatrix*vec4(transformed,1.)).xyz;');
    shader.fragmentShader='uniform float eclipseStrength,eclipseRadius; uniform vec3 eclipsePosition; varying vec3 globePosition;\n'+
      shader.fragmentShader.replace('#include <opaque_fragment>',`
        float eclipsed = eclipseStrength*(1.-smoothstep(eclipseRadius*.1,eclipseRadius,distance(globePosition,eclipsePosition)));
        outgoingLight *= 1. - eclipsed*.94;
        #include <opaque_fragment>`);
  };
  material.customProgramCacheKey=()=> 'solar-shadow';
  return {shadow,position,spot};
}

export class Universe {
  constructor(element, labelLayer, onPick, onQuality) {
    this.element = element;
    this.labelLayer = labelLayer;
    this.onPick = onPick;
    this.onQuality = onQuality;
    this.renderer = new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance',logarithmicDepthBuffer:true});
    this.renderer.setClearColor(0,0);
    this.renderer.outputColorSpace = T.SRGBColorSpace;
    this.renderer.toneMapping = T.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.22;
    this.renderer.domElement.setAttribute('aria-label','3D planetarium');
    element.prepend(this.renderer.domElement);
    this.camera = new T.PerspectiveCamera(42,1,.00000001,3500);
    this.controls = new OrbitControls(this.camera,this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.enablePan = false;
    this.controls.rotateSpeed = .66;
    this.controls.zoomSpeed = .92;
    this.scene = new T.Scene();
    this.background = starfield();
    this.scene.add(this.background);
    this.content = new T.Group();
    this.scene.add(this.content);
    this.textureLoader = new T.TextureLoader();
    this.textures = new Map();
    this.labels = new Map();
    this.lightAxis = new T.Vector3();
    this.projection = new T.Vector3();
    this.origin = new T.Vector3();
    this.raycaster = new T.Raycaster();
    this.quality = 'medium';
    this.auto = true;
    this.samples = [];
    this.ignoreSamplesUntil = performance.now()+5000;
    this.resize = () => {
      this.width = element.clientWidth;
      this.height = element.clientHeight;
      if (!this.width || !this.height) return;
      this.camera.aspect = this.width/this.height;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(this.width,this.height,false);
    };
    new ResizeObserver(this.resize).observe(element);
    this.setQuality('auto');
    let start;
    this.renderer.domElement.addEventListener('pointerdown',e=>{start=[e.clientX,e.clientY];});
    this.renderer.domElement.addEventListener('pointerup',e=>{
      if (start && Math.hypot(e.clientX-start[0],e.clientY-start[1])<7) this.pick(e);
      start=null;
    });
  }

  setQuality(mode) {
    this.auto = mode==='auto';
    this.quality = this.auto?'medium':mode;
    this.samples.length=0;
    this.ignoreSamplesUntil=performance.now()+4500;
    this.applyQuality();
  }

  applyQuality() {
    const settings = QUALITY[this.quality];
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1,settings.pixels));
    this.background.geometry.setDrawRange(0,settings.stars);
    this.background.material.uniforms.pixel.value=this.renderer.getPixelRatio();
    this.resize();
    this.onQuality(this.quality);
  }

  tune(delta) {
    if (!this.auto || this.quality==='low' || performance.now()<this.ignoreSamplesUntil || !delta) return;
    this.samples.push(delta);
    if (this.samples.length < 75) return;
    const average=this.samples.reduce((sum,d)=>sum+d,0)/this.samples.length;
    this.samples.length=0;
    if (average>.036) {
      this.quality='low';
      this.applyQuality();
    }
  }

  texture(name, alpha=false) {
    if (!this.textures.has(name)) {
      const file=name==='earth'?'earth_daymap':name;
      const texture=this.textureLoader.load(window.orbitalTextures?.[file] ?? `${import.meta.env.BASE_URL}textures/${file}.jpg`);
      if (!alpha) texture.colorSpace=T.SRGBColorSpace;
      texture.anisotropy=Math.min(4,this.renderer.capabilities.getMaxAnisotropy());
      this.textures.set(name,texture);
    }
    return this.textures.get(name);
  }

  clearSystem() {
    this.content.traverse(object=>{
      object.geometry?.dispose();
      if (!object.material) return;
      for (const slot of ['map','alphaMap']) {
        const texture=object.material[slot];
        if (texture && ![...this.textures.values()].includes(texture)) texture.dispose();
      }
      object.material.dispose();
    });
    this.content.clear();
    this.labelLayer.replaceChildren();
    this.labels.clear();
    this.effect=null;
    this.followId=null;
    this.focus=null;
    this.lastFollow=null;
  }

  system(data, key, scale, lang) {
    this.clearSystem();
    this.data=data;
    this.key=key;
    this.lang=lang;
    this.scale=scale;
    this.samples.length=0;
    this.ignoreSamplesUntil=performance.now()+4500;
    this.items=[];
    const maxDistance=Math.max(1,...data.bodies.filter(b=>b.type!=='moon'||key!=='solar').map(b=>b.orbit?.a ?? 0));
    const maxRadius=Math.max(1,...data.bodies.map(b=>b.radius ?? 0));
    const mapLength=length=>length/maxDistance*47;
    const mapAxis=(body,radius,parent)=>{
      const a=body.orbit.a;
      if (scale==='real') return mapLength(a);
      if (body.type==='moon' && key==='solar') {
        return parent.radius*(parent.body.rings?2.75:1.65)+2.8*(a/384400)**.35;
      }
      if (key==='solar') return 7.0+37.5*(a/maxDistance)**.46;
      if (key==='alpha' && body.id!=='proxima') return mapLength(a)*157;
      if (key==='trappist') return 10+33*(a/maxDistance)**1.0;
      if (body.type==='moon') {
        const minimum=parent.body.rings?parent.radius*2.65:parent.radius*1.65;
        return minimum+(44-minimum)*(a/maxDistance)**(key==='neptune'?.47:.66);
      }
      return mapLength(a);
    };
    const lighting = new T.HemisphereLight(0x98acc2,0x352735,data.eclipses?.14:.49);
    this.content.add(lighting);
    this.guideAxes = key==='uranus' || key==='earth';
    for(const body of data.bodies){
      const parent=this.items.find(item=>item.body.id===body.parent);
      const radius=body.type==='black'?3.25:body.type==='pulsar'?3.4:scale==='real'?(maxDistance<=1?5:mapLength(body.radius)):
        body.type==='star'?(key==='solar'?4.15:key==='trappist'?4.65:1+4.0*(body.radius/maxRadius)**.8):
        body.type==='moon'?(key==='solar'?.105+.24*(body.radius/2634)**.46:key==='earth'?2.55:.50+1.25*(body.radius/2634)**.55):
        body.orbit?(body.type==='exoplanet'?1.3+1.15*(body.radius/8000)**.38:.60+1.82*(body.radius/69911)**.53):
        (key==='earth'?6.5:7.25);
      const group=new T.Group(), axis=new T.Group(), spin=new T.Group();
      axis.rotation.z=(body.tilt||0)*DEG;
      group.add(axis);
      axis.add(spin);
      this.content.add(group);
      const item={body,parent,radius,group,axis,spin,major:0};
      this.items.push(item);
      if(body.orbit) {
        item.major=mapAxis(body,radius,parent);
        item.orbit=orbitLine(body.orbit,item.major,body.type==='moon'?0x477e9e:0x5f85a1);
        this.content.add(item.orbit);
        if (parent && parent.body.id!=='earth' && parent.body.tilt) item.orbit.rotation.z=parent.axis.rotation.z;
      }
      if (body.type==='black') {
        this.effect=blackHole();
        group.add(this.effect);
        continue;
      }
      const star=body.type==='star' || body.type==='pulsar';
      const map=body.texture?this.texture(body.texture):paintedSurface(body);
      const material=star?new T.MeshBasicMaterial({map,color:key==='solar'?0xffd490:body.color,toneMapped:false}):
        new T.MeshStandardMaterial({map,roughness:.93,metalness:0});
      const sphere=new T.Mesh(new T.SphereGeometry(radius,48,32),material);
      spin.add(sphere);
      item.sphere=sphere;
      if (star) {
        group.add(glow(body.color,radius,body.type==='pulsar'?.58:.82));
        if (body.type==='star') {
          const light=new T.PointLight(body.id==='sun'?0xffedcf:body.color,key==='solar'?510:key==='trappist'?980:110,0,1.52);
          if (scale==='real') light.intensity=key==='solar'?680:1400;
          group.add(light);
        }
      }
      if (body.atmosphere) {
        item.atmosphere=atmosphere(radius,body.atmosphere);
        group.add(item.atmosphere);
      }
      if (body.clouds) {
        item.clouds=new T.Mesh(new T.SphereGeometry(radius*1.008,40,28),new T.MeshStandardMaterial({
          alphaMap:this.texture('earth_clouds',true),color:0xf8fcff,opacity:.74,transparent:true,depthWrite:false,roughness:1,
        }));
        item.clouds.renderOrder=2;
        axis.add(item.clouds);
      }
      if (body.rings) axis.add(ring(radius,body.rings,body.id==='saturn'));
      if (data.eclipses && body.id==='earth') item.shadow=solarShadow(material);
      if (body.type==='pulsar') {
        item.beams=pulsarBeams(radius);
        spin.add(item.beams);
      }
      if (this.guideAxes && !body.orbit) {
        const points=[new T.Vector3(0,-radius*1.45,0),new T.Vector3(0,radius*1.45,0)];
        item.axisGuide=new T.Line(new T.BufferGeometry().setFromPoints(points),
          new T.LineDashedMaterial({color:0x87dbed,dashSize:radius*.095,gapSize:radius*.055,opacity:.8,transparent:true}));
        item.axisGuide.computeLineDistances();
        axis.add(item.axisGuide);
      }
    }
    if (data.solarLight) {
      const light = new T.DirectionalLight(0xfff2dd,data.eclipses?2.9:3);
      light.position.set(40,0,0);
      this.content.add(light);
    }
    if (data.belt) {
      const random=generator(654);
      const positions=[];
      for(let i=0;i<2000;i++){
        const distance=2.16+random()*1.15, angle=random()*TAU;
        const r=mapAxis({orbit:{a:distance*AU}});
        positions.push(r*Math.cos(angle),(random()-.5)*2.05,r*Math.sin(angle));
      }
      const geometry=new T.BufferGeometry();
      geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
      this.belt=new T.Points(geometry,new T.PointsMaterial({color:0x8d907e,size:.17,transparent:true,opacity:.46,depthWrite:false}));
      this.content.add(this.belt);
    } else this.belt=null;
    for(const item of this.items){
      const label=document.createElement('button');
      label.className='planet-label';
      label.type='button';
      label.textContent=item.body.name[lang];
      label.addEventListener('click',()=>this.onPick(item.body.id));
      this.labelLayer.append(label);
      this.labels.set(item.body.id,label);
    }
    this.overview(true);
  }

  lightingFor(item) {
    if (this.data.solarLight) return this.lightAxis.set(1,0,0);
    const star=this.items.find(i=>i.body.type==='star');
    return star?this.lightAxis.subVectors(star.group.position,item.group.position).normalize():this.lightAxis.set(1,0,0);
  }

  overview(immediate=false) {
    const angle=this.key==='black'?.20:this.key==='earth'?.41:.61;
    const mobileScale=this.camera.aspect<1?1.08/this.camera.aspect:1;
    const distance=(this.key==='black'?32:this.key==='pulsar'?44:this.key==='alpha'&&this.scale==='real'?132:127)*mobileScale;
    const view=new T.Vector3(Math.sin(.62)*Math.cos(angle),Math.sin(angle),Math.cos(.62)*Math.cos(angle)).multiplyScalar(distance);
    this.followId=null;
    this.lastFollow=null;
    if (immediate) {
      this.focus=null;
      this.camera.position.copy(view);
      this.controls.target.set(0,0,0);
      this.controls.minDistance=.00000002;
      this.controls.maxDistance=distance*4;
      this.controls.update();
    } else this.focus={target:new T.Vector3(),view};
  }

  seek(id, close=true) {
    const item=this.items.find(i=>i.body.id===id);
    if (!item) return;
    this.followId=id;
    this.lastFollow=null;
    const relative=this.camera.position.clone().sub(this.controls.target).normalize();
    const distance=close?(item.body.type==='black'?30:item.body.type==='pulsar'?38:item.radius*(item.body.rings?7.6:5.4)):
      this.camera.position.distanceTo(this.controls.target);
    this.focus={item,relative,distance};
  }

  viewTop() {
    const distance=this.camera.position.distanceTo(this.controls.target);
    this.followId=null;
    this.lastFollow=null;
    this.focus={target:this.controls.target.clone(),view:this.controls.target.clone().add(new T.Vector3(0,distance,.001))};
  }

  zoom(direction) {
    const offset=this.camera.position.clone().sub(this.controls.target);
    const length=T.MathUtils.clamp(offset.length()*direction,this.controls.minDistance,this.controls.maxDistance);
    this.camera.position.copy(this.controls.target).add(offset.setLength(length));
  }

  moveCamera(delta) {
    if (this.focus) {
      const {item,relative,distance}=this.focus;
      const target=item?item.group.position:this.focus.target;
      const view=item?target.clone().addScaledVector(relative,distance):this.focus.view;
      const ratio=delta ? 1-Math.exp(-delta*7.5) : .12;
      this.camera.position.lerp(view,ratio);
      this.controls.target.lerp(target,ratio);
      if(this.camera.position.distanceTo(view)<Math.max(.0000000001,(distance||1)*.002)){
        this.camera.position.copy(view);
        this.controls.target.copy(target);
        this.focus=null;
      }
    } else if (this.followId) {
      const item=this.items.find(entry=>entry.body.id===this.followId);
      if (item && this.lastFollow) this.camera.position.add(this.projection.subVectors(item.group.position,this.lastFollow));
      if (item) {
        this.controls.target.copy(item.group.position);
        this.lastFollow=item.group.position.clone();
      }
    }
    this.controls.update();
    this.background.position.copy(this.camera.position);
  }

  updateLabels(options) {
    const mobile=this.width<550;
    const taken=[];
    const byPriority=[...this.items].sort((a,b)=>Number(b.body.id===options.selected)-Number(a.body.id===options.selected)||
      Number(a.body.type==='moon')-Number(b.body.type==='moon'));
    for(const item of byPriority){
      const label=this.labels.get(item.body.id);
      const selected=item.body.id===options.selected;
      const at=item.group.position;
      const v=this.projection.copy(at).project(this.camera);
      const x=(v.x*.5+.5)*this.width;
      const y=(.5-v.y*.5)*this.height;
      const distance=this.camera.position.distanceTo(at);
      const apparent=item.radius/(distance*Math.tan(this.camera.fov*.5*DEG))*this.height/2;
      const bottom=y+Math.min(apparent,90)+9;
      const above=y-Math.min(apparent,90)-23;
      const fit=row=>row>101 && row<this.height-56 &&
        (selected || !taken.some(([a,b])=>Math.abs(x-a)<(mobile?68:80)&&Math.abs(row-b)<22));
      const labelY=fit(bottom)?bottom:fit(above)?above:null;
      const eligible=options.labels && item.group.visible && v.z<=1 && v.z>=-1 && x>24 && x<this.width-24 && labelY!==null &&
        (selected || item.body.type!=='moon' || this.key!=='solar' || distance<16);
      label.hidden=!eligible;
      if (!eligible) continue;
      taken.push([x,labelY]);
      label.classList.toggle('selected',selected);
      label.style.transform=`translate(${Math.round(x)}px,${Math.round(labelY)}px) translateX(-50%)`;
    }
  }

  pick(event) {
    const rect=this.renderer.domElement.getBoundingClientRect();
    const pointer=new T.Vector2((event.clientX-rect.left)/rect.width*2-1,1-(event.clientY-rect.top)/rect.height*2);
    this.raycaster.setFromCamera(pointer,this.camera);
    const surfaces=this.items.filter(i=>i.group.visible && i.sphere);
    const hit=this.raycaster.intersectObjects(surfaces.map(item=>item.sphere),false)[0];
    if (hit) this.onPick(surfaces.find(i=>i.sphere===hit.object).body.id);
    else if (this.effect && this.raycaster.intersectObject(this.effect).length) this.onPick(this.items[0].body.id);
  }

  render(days, delta, options) {
    this.tune(delta);
    const details=QUALITY[this.quality].details;
    for(const item of this.items){
      const {body,parent,group}=item;
      group.visible=body.type!=='moon' || options.moons;
      if (item.orbit) {
        item.orbit.visible=options.orbits && group.visible;
        if(parent) item.orbit.position.copy(parent.group.position);
        group.position.set(...orbitAt(body.orbit,days,item.major));
        if(parent) {
          if (parent.body.id!=='earth') group.position.applyAxisAngle(this.lightAxis.set(0,0,1),parent.axis.rotation.z);
          group.position.add(parent.group.position);
        }
      }
      const experiment=options.experimental && options.selected===body.id;
      const rate=experiment?options.spinRate:1;
      const rotation=experiment && options.spinDays!=null ? options.spinDays : days*rate;
      const period=body.type==='pulsar'? .000004 : body.spin;
      item.spin.rotation.y=body.id==='moon' && !experiment && parent?
        Math.atan2(group.position.x-parent.group.position.x,group.position.z-parent.group.position.z)+Math.PI/2:
        spinAngle(rotation,period);
      if (item.clouds) {
        item.clouds.visible=details;
        item.clouds.rotation.y=item.spin.rotation.y+spinAngle(days,7.1);
      }
      if (item.axisGuide) item.axisGuide.visible=options.axes;
      if (item.atmosphere) {
        item.atmosphere.visible=details;
        item.atmosphere.material.uniforms.sun.value.copy(this.lightingFor(item));
      }
    }
    if (this.belt) this.belt.geometry.setDrawRange(0,details?2000:840);
    this.moveCamera(delta);
    if(this.effect){
      const offset=this.projection.subVectors(this.camera.position,this.controls.target).normalize();
      this.effect.quaternion.copy(this.camera.quaternion);
      const uniforms=this.effect.material.uniforms;
      uniforms.time.value=days;
      uniforms.tilt.value=offset.y;
      uniforms.angle.value=Math.atan2(offset.x,offset.z);
      uniforms.jets.value=Number(options.jets);
      uniforms.guide.value=Number(options.horizon);
      uniforms.lens.value=Number(options.lens);
    }
    if (this.data.eclipses) {
      const [earth,moon]=this.items;
      const moonCoords=orbitAt(moon.body.orbit,days);
      const eclipse=eclipseState(moonCoords);
      moon.sphere.material.color.set(eclipse?.type==='lunar' && options.moons?(eclipse.total?0x8d422e:0xae837e):0xffffff);
      const geometry=shadowAt([0,0,0],moonCoords,1737.4,SUN_AT,695700);
      const target=earth.shadow;
      target.shadow.value=Number(eclipse?.type==='solar' && options.moons);
      const offY=moonCoords[1]/earth.body.radius;
      const offZ=moonCoords[2]/earth.body.radius;
      const lightSide=Math.sqrt(Math.max(.001,1-offY*offY-offZ*offZ));
      target.position.value.set(lightSide,offY,offZ).multiplyScalar(earth.radius);
      target.spot.value=earth.radius*geometry.penumbra/earth.body.radius;
    }
    this.renderer.render(this.scene,this.camera);
    this.updateLabels(options);
  }
}
