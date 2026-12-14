(() => {
  const stage = document.querySelector('.space .planet');
  const canvas = stage.querySelector('canvas');
  const controls = document.querySelector('.orbit-controls');
  const button = controls.querySelector('.rotate');
  const gl = canvas.getContext('webgl2', { alpha:false, antialias:false, depth:false });
  if (!gl) return; // The static render remains in place on devices without WebGL.

  // Intersect each view ray with a unit sphere and an inclined ring plane.
  // The gas map follows longitude and latitude. Lighting stays in world space.
  const fragment = `#version 300 es
  precision highp float;
  in vec2 uv;
  out vec4 color;
  uniform sampler2D dust, gas, rings;
  uniform vec3 pose;
  float sat(float n){return clamp(n,0.,1.);}
  float square(float n){return n*n;}
  float grain(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711,.005837))))*2.-1.;}
  vec2 band(float r){return textureLod(rings,vec2(clamp((r-1.15)/1.4,0.,1.),.5),0.).rg;}
  void main(){
    vec2 p=(uv-.5)*vec2(5.3,3.88);
    float c=cos(pose.x), s=sin(pose.x);
    mat2 rotation=mat2(c,s,-s,c);
    vec2 pt=rotation*p;
    float q=pose.y, k=sqrt(1.-q*q);
    vec3 light=normalize(vec3(rotation*vec2(-.728,-.545),-.415));
    float u=pt.x, v=pt.y, r=length(p);
    float h=abs(r-1.);
    float a=square(sat(dot(pt,light.xy)/max(.05,r)));
    float noise=grain(gl_FragCoord.xy);
    vec3 sky=vec3(4,5,14);
    vec3 violet=vec3(126,97,255);
    vec3 white=vec3(255,248,255);
    vec3 col=sky+255.*texture(dust,uv).rgb;
    if(r<=1.){
      float z=sqrt(max(0.,1.-r*r));
      float mu=dot(vec3(pt,z),light);
      float lat=-v*k+z*q;
      float lon=atan(u,z*k+v*q);
      vec2 coords=vec2(.5+(lon-pose.z)/6.283185,.5+.5*lat);
      float lines=(textureLod(gas,coords,0.).r-.5)/.55;
      float cloud=.78+lines+.05*noise;
      float day=pow(sat(mu+.08),.72);
      float dusk=square(sat(mu+.42));
      float t=-lat/(-light.y*k+light.z*q);
      float shadow=t>0.?band(length((pt+light.xy*t)/vec2(1.,q))).r*1.83:0.;
      vec3 base=mix(vec3(56,36,129),vec3(147,161,241),sat(.32+lines+.6*mu));
      col=vec3(6,5,17)+vec3(23,16,54)*(.57*sat(mu+.63)*(cloud+.22))+
        (base*(day*cloud*1.36)+vec3(64,46,103)*(dusk*.68*cloud))*(1.-.9*shadow);
      col+=vec3(86,70,223)*(square(1.-z)*(.14+.65*a))+vec3(204,180,255)*(pow(1.-z,5.)*a);
    }
    col+=violet*((.06+.95*a*a)*(.55*exp(-h*10.)+.34*exp(-h*2.4)))+
      vec3(174,143,255)*(exp(-h*55.)*(.1+1.52*a*a))+white*(exp(-h*370.)*(.15+2.7*a));
    // The near half of the ring occludes the planet. The far half passes behind it.
    float rr=length(vec2(u,v/q));
    float lod=log2(max(1.,fwidth(rr)*1100.));
    if(r>1. || v>0.){
      if(rr>1.15 && rr<2.55){
        vec2 stripe=textureLod(rings,vec2((rr-1.15)/1.4,.5),lod).rg;
        float ray=dot(vec3(pt,v*k/q),light);
        float hit=ray<0.?sqrt(max(0.,rr*rr-ray*ray)):rr;
        float sh=smoothstep(.96,1.04,hit);
        float br=.4+.59*sat(-u*.55+.42)+.37*exp(-square((u+1.35)/.45));
        float den=stripe.r*1.9;
        float factor=den*br*(1.+.165*noise);
        vec3 tint=mix(vec3(101,86,195),vec3(243,219,255),sat(.69*factor+.38*(stripe.g-.5)+.14));
        col=col*(1.-sat(den*.93))+(tint*(1.04*sh)+vec3(29,20,63))*factor;
      }
      col+=violet*(.137*exp(-square((rr-1.92)/.55)));
    }
    vec2 flare=(p+vec2(.534,.849))/.16;
    col+=white*exp(-dot(flare,flare))*.6;
    float edge=(1.-smoothstep(2.23,2.65,abs(p.x)))*(1.-smoothstep(1.63,1.94,abs(p.y)));
    col=mix(sky,col,edge);
    col=min(col,183.)+72.*(1.-exp(-max(vec3(0),col-183.)/72.));
    color=vec4((col+noise*(.52+min(col*.025,vec3(3.))))/255.,1.);
  }`;
  const vertex = `#version 300 es
  out vec2 uv;
  void main(){
    vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
    uv=vec2(p.x,1.-p.y);
    gl_Position=vec4(p*2.-1.,0.,1.);
  }`;

  function compile(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    return shader;
  }
  async function setup() {
    const program = gl.createProgram();
    gl.attachShader(program,compile(gl.VERTEX_SHADER,vertex));
    gl.attachShader(program,compile(gl.FRAGMENT_SHADER,fragment));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    await Promise.all(['dust','gas','rings'].map(async (name,i) => {
      const image = new Image();
      image.src = 'assets/' + name + (name==='rings' ? '.png' : '.webp');
      await image.decode();
      gl.activeTexture(gl.TEXTURE0+i);
      gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,name==='gas' ? gl.REPEAT : gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
      if (name==='rings') {
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
      }
      gl.uniform1i(gl.getUniformLocation(program,name),i);
    }));
    pose = gl.getUniformLocation(program,'pose');
    render(true);
    stage.classList.add('ready');
    controls.hidden=false;
  }

  const enabled = () => document.documentElement.dataset.motion === 'on';
  const limit = (v,min,max) => Math.max(min,Math.min(v,max));
  const rest = [.41,.259,0];
  const state = [...rest];
  let goal = [...rest], pose, frame=0, last=0, drag, pressed=false, visible=true;
  function render(still) {
    if (!pose || gl.isContextLost()) return;
    // Resolve at high resolution on settling. There is no render loop at rest.
    const w = Math.round(Math.min(stage.clientWidth*(still ? 2 : 1),still ? 2350 : 1050));
    if (w !== canvas.width) {
      canvas.width=w;
      canvas.height=Math.round(w*3.88/5.3);
      gl.viewport(0,0,w,canvas.height);
    }
    gl.uniform3fv(pose,state);
    gl.drawArrays(gl.TRIANGLES,0,3);
  }
  function tick(now) {
    frame=0;
    if (!visible) return;
    const ease = !enabled() ? 1 : 1-Math.exp(-Math.min(55,now-last)/(drag ? 47 : 155));
    last=now;
    let still=true;
    state.forEach((value,i) => {
      state[i] += (goal[i]-value)*ease;
      if (Math.abs(goal[i]-state[i]) > .0008) still=false;
      else state[i]=goal[i];
    });
    render(still);
    if (!still) requestFrame();
  }
  function requestFrame() {
    if (!frame && visible) frame=requestAnimationFrame(tick);
  }
  function change(roll, tilt, spin) {
    goal=[limit(roll,.04,.69),limit(tilt,.095,.52),spin];
    requestFrame();
  }
  button.addEventListener('pointerdown', e => {
    if (e.button!==0 || !e.isPrimary) return;
    button.setPointerCapture(e.pointerId);
    pressed=false;
    drag={x:e.clientX,y:e.clientY, start:[...state], width:button.offsetWidth};
  });
  button.addEventListener('pointermove', e => {
    if (!drag || !e.isPrimary) return;
    const x=(e.clientX-drag.x)/drag.width, y=(e.clientY-drag.y)/drag.width;
    if (Math.abs(x)+Math.abs(y)>.012) pressed=true;
    if (!pressed) return;
    button.classList.add('used');
    change(drag.start[0]+x*.58, drag.start[1]+y*.72+x*.25, drag.start[2]+x*4.3);
  });
  button.addEventListener('lostpointercapture', () => { drag=null; });
  button.addEventListener('click', e => {
    if (e.detail && pressed) return;
    button.classList.add('used');
    change(goal[0]>.34 ? .18 : .48, goal[1]>.31 ? .21 : .435, goal[2]+1.7);
  });
  button.addEventListener('keydown', e => {
    const [roll,tilt,spin]=goal;
    switch(e.key) {
      case 'ArrowLeft': change(roll-.07,tilt,spin-.55); break;
      case 'ArrowRight': change(roll+.07,tilt,spin+.55); break;
      case 'ArrowUp': change(roll,tilt+.05,spin); break;
      case 'ArrowDown': change(roll,tilt-.05,spin); break;
      case 'Home': change(...rest); break;
      default: return;
    }
    e.preventDefault();
  });
  canvas.addEventListener('webglcontextlost', e => {
    e.preventDefault();
    stage.classList.remove('ready');
    controls.hidden=true;
    pose=null;
  });
  function initialize() { setup().catch(error => console.warn('Using the static planet',error)); }
  canvas.addEventListener('webglcontextrestored',initialize);
  window.addEventListener('resize',requestFrame);
  window.addEventListener('motionchange',requestFrame);
  new IntersectionObserver(([entry]) => {
    visible=entry.isIntersecting;
    if (visible) requestFrame();
  }).observe(stage);
  initialize();
})();
