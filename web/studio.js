import * as T from 'three'
import { environment } from './lighting.js'
import { dress } from '../body/props.js'
import { performer } from '../body/shell.js'
import { V, side, both, ry } from '../body/math.js'

const vtx = `
 varying vec2 screen;
 void main(){
   screen=uv;
   gl_Position=vec4(2.*uv-1.,0.,1.);
 }
`
const floorShader = `
 varying vec2 screen;
 varying vec3 ground;
 uniform sampler2D mirrorMap;
 uniform vec3 heel[6],toe[6];
 float ss(float x){return x*x;}
 float proximity(vec3 a,vec3 b){
   vec3 k=ground-a, d=b-a;
   vec3 n=k-d*clamp(dot(k,d)/(dot(d,d)+.000001),0.,1.);
   float d2=dot(n.xz,n.xz);
   float h=abs(n.y);
   float local=exp(-d2/ss(.069+.26*h)-h*16.);
   float shade=exp(-d2/ss(.192+.45*h)-h*7.);
   return min(1.,.857*local+.456*shade);
 }
 void main(){
   vec2 uv=screen;
   vec2 s=screen*2.-1.;
   float side=exp(-1.26*ss(s.x));
   float m=.065+.935*exp(-1.94*ss(s.y+.54));
   vec3 back=mix(vec3(.0031,.0064,.012),vec3(.026,.060,.083),m*(.55+.45*side));
   float pool=exp(-ss(ground.x*.56))*(.58+.42*side);
   vec3 floorColor=mix(vec3(.005,.011,.018),vec3(.056,.086,.105),pool);
   float crossfade=smoothstep(.139,.245,uv.y);
   vec3 col=mix(floorColor,back,crossfade);
   col+=vec3(.004,.009,.012)*exp(-ss((uv.y-.223)*6.5))*side;
   if(uv.y<.27){
    float hide=1.;
    for(int i=0;i<6;i++)hide*=1.-.948*proximity(heel[i],toe[i]);
    vec2 q=vec2(uv.x,1.-uv.y);
    float distanceToPlane=max(0.,(.137-uv.y)*10.);
    vec4 bounce=texture2D(mirrorMap,q,1.3+distanceToPlane*2.3);
    float fade=(.051*exp(-1.75*distanceToPlane))*(1.-smoothstep(.118,.162,uv.y));
    col=col*(1.-fade*bounce.a)+min(bounce.rgb,vec3(1.4))*fade;
    col*=.115+.885*hide;
   }
   gl_FragColor=vec4(col,1.);
 }
`
const compose = `
 varying vec2 screen;
 uniform sampler2D image;
 uniform sampler2D zbuffer;
 uniform float span;
 uniform float height;
 uniform float aspect;
 float grain(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
 vec3 viewPoint(vec2 uv){
   return vec3((uv-.5)*vec2(aspect,1.)*height,-(texture2D(zbuffer,uv).x*span));
 }
 float shade(vec3 p,float a){
   vec3 n=normalize(cross(dFdx(p),dFdy(p)));
   if(p.z< -11.82||length(n)<.85)return 1.;
   mat2 stepR=mat2(-.73736888,-.67549029,.67549029,-.73736888);
   vec2 dir=vec2(cos(a),sin(a));
   const int STEPS=AO_STEPS;
   float sum=0.;
   for(int i=0;i<STEPS;i++){
     float x=(float(i)+.53)/float(STEPS);
     vec2 k=dir*(.004+.141*x*x)/vec2(aspect,1.)/height;
     vec3 d=viewPoint(screen+k)-p;
     float r=length(d)+.000001;
     sum+=max(0.,dot(d/r,n)-.032)*smoothstep(.0005,.004,r)*(1.-smoothstep(.022,.166,r));
     dir=stepR*dir;
   }
   return 1.-smoothstep(-11.8,-10.48,p.z)*min(.72,sum*4.9/float(STEPS));
 }
 void main(){
    float g=grain(gl_FragCoord.xy);
    vec3 raw=texture2D(image,screen).rgb;
    vec3 p=viewPoint(screen);
    vec3 c=raw*shade(p,6.283185*g);
    vec2 o=screen*2.-1.;
    c*=1.03-.136*dot(o,o);
    float l=dot(c,vec3(.2126,.7152,.0722));
    c=mix(vec3(l),c,.974);
    c+=vec3(.0014,.0019,.0029)*(1.-smoothstep(.0,.094,l));
    gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    gl_FragColor.rgb=(gl_FragColor.rgb-.36)*1.061+.357+(g-.5)*.011;
 }
`

function rigidPanels(actors) {
  const single = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <skinbase_vertex>',
        'mat4 panel = bindMatrixInverse * getBoneMatrix( skinIndex.x ) * bindMatrix;',
      )
      .replace('#include <skinnormal_vertex>', 'objectNormal = mat3(panel) * objectNormal;')
      .replace('#include <skinning_vertex>', 'transformed = (panel * vec4(transformed,1.0)).xyz;')
  }
  const depth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking })
  depth.onBeforeCompile = single
  for (const actor of actors)
    for (const mesh of actor.pieces) {
      mesh.material.onBeforeCompile = single
      mesh.customDepthMaterial = depth
    }
}
export function studio(canvas, high = false) {
  const r = new T.WebGLRenderer({
    canvas,
    powerPreference: 'high-performance',
    alpha: false,
    antialias: false,
    preserveDrawingBuffer: high,
  })
  r.setPixelRatio(1)
  r.toneMapping = T.ACESFilmicToneMapping
  r.toneMappingExposure = 1
  r.setClearColor(0, 0)
  const world = new T.Scene()
  world.environment = environment(r)
  world.environmentIntensity = 0.429
  const camera = new T.OrthographicCamera(-2, 2, 1.125, -1.125, 0.1, 60)
  const virtual = camera.clone()
  const size = high ? 3072 : 1536
  function light(color, power, x, y, z, shadow = 0) {
    const l = new T.DirectionalLight(color, power)
    world.add(l, l.target)
    l.position.set(x, y + 0.8, z)
    l.target.position.set(0, 0.8, 0)
    if (shadow) {
      l.castShadow = true
      const m = l.shadow
      m.mapSize.set(size, size)
      Object.assign(m.camera, { left: -2.65, right: 2.65, top: 2.65, bottom: -2.65, near: 0.1, far: 13 })
      m.camera.updateProjectionMatrix()
      m.bias = -0.000055
      m.normalBias = 0.00142
      m.radius = shadow * (size / 2048)
    }
  }
  light(0xffecd9, 2.73, 3.7, 5.9, 4.4, 7.5)
  light(0xaee2ff, 3.61, -3.7, 2.7, -3, high ? 4.5 : 0)
  light(0xffbd80, 1.13, -2.1, 1.5, 4.2)
  light(0xd4ebff, 0.32, 3.7, 1.3, -2.5)
  r.shadowMap.type = T.PCFShadowMap
  r.shadowMap.enabled = true
  r.shadowMap.autoUpdate = false
  const reflection = new T.WebGLRenderTarget(4, 4, {
    type: T.HalfFloatType,
    minFilter: T.LinearMipmapLinearFilter,
    generateMipmaps: true,
    depthBuffer: true,
  })
  const raw = new T.WebGLRenderTarget(4, 4, {
    type: T.HalfFloatType,
    samples: Math.min(r.capabilities.maxSamples, high ? 4 : 2),
    depthBuffer: true,
  })
  raw.depthTexture = new T.DepthTexture(4, 4, T.UnsignedIntType)
  const screen = new T.Scene(),
    flat = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 2)
  const perFrame = {
    image: { value: raw.texture },
    zbuffer: { value: raw.depthTexture },
    span: { value: camera.far - camera.near },
    height: { value: 2.3 },
    aspect: { value: 16 / 9 },
  }
  screen.add(
    new T.Mesh(
      new T.PlaneGeometry(2, 2),
      new T.ShaderMaterial({
        uniforms: perFrame,
        depthTest: false,
        depthWrite: false,
        vertexShader: vtx,
        fragmentShader: compose.replace('AO_STEPS', high ? '32' : '12'),
      }),
    ),
  )
  const heel = Array.from({ length: 6 }, () => V()),
    toe = heel.map(() => V())
  const stage = new T.ShaderMaterial({
    uniforms: { mirrorMap: { value: reflection.texture }, heel: { value: heel }, toe: { value: toe } },
    vertexShader: `
   varying vec2 screen;
   varying vec3 ground;
   void main(){
     ground=(modelMatrix*vec4(position,1.)).xyz;
     gl_Position=projectionMatrix*viewMatrix*vec4(ground,1.);
     screen=.5+.5*gl_Position.xy/gl_Position.w;
   }`,
    fragmentShader: floorShader,
  })
  const floor = new T.Mesh(new T.PlaneGeometry(55, 55), stage)
  floor.rotation.x = -Math.PI / 2
  world.add(floor)
  const shadow = new T.Mesh(
    floor.geometry,
    new T.ShadowMaterial({ opacity: 0.104, color: 0x040c17, depthWrite: false }),
  )
  shadow.receiveShadow = true
  shadow.rotation.x = floor.rotation.x
  shadow.position.y = 0.0001
  world.add(shadow)
  const players = new Map()
  function instance(key) {
    if (!players.has(key)) {
      const actor = performer(world)
      if (!high) rigidPanels([actor])
      players.set(key, actor)
    }
    return players.get(key)
  }
  if (!high) shadow.scale.set(6 / 55, 6 / 55, 1)
  let w = 0,
    h = 0
  function resize(width, height) {
    if (w === width && h === height) return
    w = width
    h = height
    perFrame.aspect.value = w / h
    r.setSize(w, h, false)
    raw.setSize(w, h)
    reflection.setSize(Math.ceil(w * 0.48), Math.ceil(h * 0.48))
    if (!high) {
      const low = Math.floor(reflection.height * 0.73)
      reflection.scissor.set(0, low, reflection.width, reflection.height - low)
      reflection.scissorTest = true
    }
  }
  function draw(subjects, height = 2.43, center = 0.372 * height) {
    for (const actor of players.values()) actor.root.visible = false
    perFrame.height.value = height
    const y0 = center
    camera.position.set(10, y0 + 1.16, 0)
    virtual.position.set(10, -y0 - 1.16, 0)
    for (let c of [camera, virtual]) {
      const span = height * 0.5 * perFrame.aspect.value
      c.left = -span
      c.right = span
      c.top = height * 0.5
      c.bottom = -height * 0.5
      c.lookAt(0, c === camera ? y0 : -y0, 0)
      c.updateProjectionMatrix()
    }
    for (let i = 0; i < 3; i++) {
      if (!subjects[i]) {
        heel[2 * i].set(23, 4, 0)
        heel[2 * i + 1].set(23, 4, 0)
        toe[2 * i].set(23, 4, 0)
        toe[2 * i + 1].set(23, 4, 0)
        continue
      }
      const actor = instance(i)
      dress(actor.root, subjects[i].plain ? null : subjects[i].id)
      const { pose, yaw = 0, z = 0, x = 0 } = subjects[i]
      pose.transform(ry(yaw), V(x, 0, z))
      actor.pose(pose)
      for (let j = 0; j < 2; j++) {
        const k = 'foot' + side(both[j])
        heel[i * 2 + j].copy(pose.local(k, [-0.024, -0.08, 0]))
        toe[i * 2 + j].copy(pose.local(k, [0.145, -0.08, 0]))
      }
    }
    floor.visible = shadow.visible = false
    r.shadowMap.needsUpdate = true
    r.setRenderTarget(reflection)
    r.render(world, virtual)
    floor.visible = shadow.visible = true
    r.setRenderTarget(raw)
    r.render(world, camera)
    r.setRenderTarget(null)
    r.render(screen, flat)
  }
  return { resize, draw, renderer: r }
}
