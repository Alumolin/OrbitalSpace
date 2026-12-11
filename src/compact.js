import * as T from 'three';

export function blackHole() {
  const material = new T.ShaderMaterial({
    transparent:true, depthWrite:false,
    uniforms:{time:{value:0},tilt:{value:.3},angle:{value:0},jets:{value:0},guide:{value:0},lens:{value:1}},
    vertexShader:`varying vec2 v;
      void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`
      varying vec2 v; uniform float time,tilt,angle,jets,guide,lens;
      float noise(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float line(float n,float w){return exp(-n*n/(w*w));}
      vec3 disc(vec2 p,float sight){
        float r=length(p);
        float a=atan(p.y,p.x)+angle;
        float shear=time*2.2/pow(max(r,.23)*3.,1.5);
        float f=sin(r*124.+sin(a*7.-shear*6.)*3.+shear*3.);
        float g=sin(r*251.+sin(a*13.-shear*9.)*2.)*.20+sin(r*41.-a*3.+shear)*.28;
        float ed=smoothstep(.275,.32,r)*(1.-smoothstep(.61,.84,r));
        float heat=exp(-3.4*(r-.27));
        float doppler=pow(1./(1.+.32*sight*p.x/max(r,.01)),2.7);
        vec3 tint=mix(vec3(.88,.135,.034),vec3(1.,.86,.53),pow(heat,1.3));
        return tint*ed*heat*doppler*(.62+.22*f+g);
      }
      void main(){
        float aspect=max(.062,abs(tilt)); float sight=sqrt(1.-clamp(tilt*tilt,0.,1.));
        float r=length(v); float phi=atan(v.y,v.x);
        float shadow=smoothstep(.203,.211,r);
        vec2 diskPoint=vec2(v.x,(v.y+.018*v.x)/aspect);
        vec3 direct=disc(diskPoint,sight);
        float front = 1.-smoothstep(-.008,.018,(v.y+.018*v.x)*sign(tilt));
        float arcTop=.216+.18*sight*pow(max(0.,sin(phi)),.65);
        float arcBottom=.212+.05*sight*pow(max(0.,-sin(phi)),.75);
        float arc=mix(arcBottom,arcTop,step(0.,v.y));
        float filaments=.62+.20*sin(r*443.+sin(phi*11.-time*.8))+.18*sin(r*258.+phi*5.);
        float bend=line(r-arc,.034)*sight*filaments*(.9+.3*cos(phi+2.))*lens;
        float photon=line(r-.212,.0065)*(.65+.28*sin(phi+1.3))*lens;
        vec3 c=direct*2.8*max(shadow,front)+
           vec3(1.,.37,.09)*bend*.95+vec3(1.,.75,.35)*photon*.93;
        float warpedStar=0.;
        if(r>.213 && r<.76){
          vec2 warp=v*(1.+lens*.047/(r*r));
          vec2 grid=warp*35.; float candidate=noise(floor(grid));
          warpedStar=step(.91,candidate)*line(length(fract(grid)-.48),.045)*(1.-smoothstep(.41,.76,r))*shadow*.56*lens;
        }
        c+=vec3(.53,.72,1.)*warpedStar;
        float jetWidth=.017+abs(v.y)*.078;
        float jet=line(v.x,jetWidth)*sight*smoothstep(.24,.38,abs(v.y))*(1.-smoothstep(.54,.98,abs(v.y)));
        jet*=.67+.23*sin(73.*abs(v.y)-time*3.+v.x*90.);
        c+=jet*vec3(.31,.56,1.)*jets*.87;
        float dashed=step(0.,sin(phi*34.));
        c+=vec3(.36,.83,1.)*line(r-.081,.003)*guide*dashed*.8;
        float ambient=exp(-r*r*8.)*.075*shadow;
        c+=vec3(.88,.24,.06)*ambient;
        c+=vec3(.26,.072,.025)*exp(-r*r*3.)*max(0.,1.-r)*shadow*.16;
        c+=noise(v+fract(time))*.008*max(0.,1.-r)*shadow;
        float alpha=clamp(max((1.-shadow)*.99,length(c)*1.23+ambient),0.,1.);
        vec3 rgb=1.-exp(-max(c,vec3(0.))*1.35);
        gl_FragColor=vec4(rgb/max(.19,alpha),alpha);
      }`,
  });
  const mesh = new T.Mesh(new T.PlaneGeometry(34,34),material);
  mesh.renderOrder = 8;
  return mesh;
}

export function pulsarBeams(radius) {
  const tilt = Math.PI*.23;
  const magnet = new T.Group();
  magnet.rotation.z = tilt;
  const layers = [[.19,5.8,0x6d89ff,.10],[.085,5.5,0x6899ff,.20],[.028,5.15,0x91e4ff,.62]];
  for (const direction of [-1,1]) for (const [width,length,color,opacity] of layers) {
    const geometry = new T.ConeGeometry(radius*width*length,radius*length,32,1,true);
    geometry.rotateZ(direction>0?Math.PI:0);
    geometry.translate(0,direction*(length/2+.42)*radius,0);
    const material = new T.MeshBasicMaterial({color,transparent:true,opacity,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide});
    magnet.add(new T.Mesh(geometry,material));
  }
  for (const stretch of [1.15,1.65,2.25]) for (const angle of [0,Math.PI/3,Math.PI*2/3]) {
    const positions = [];
    for (let i=0;i<=90;i++) {
      const a=i/90*Math.PI;
      const r=radius*(1+stretch*Math.sin(a)**2);
      positions.push(new T.Vector3(Math.sin(a)*r*Math.cos(angle),Math.cos(a)*r,Math.sin(a)*r*Math.sin(angle)));
    }
    magnet.add(new T.Line(new T.BufferGeometry().setFromPoints(positions),new T.LineBasicMaterial({color:0x427cf1,transparent:true,opacity:.37})));
  }
  return magnet;
}
