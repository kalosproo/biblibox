import {
  AmbientLight, BufferGeometry, CanvasTexture, CatmullRomCurve3, CylinderGeometry,
  DirectionalLight, DoubleSide, ExtrudeGeometry, Float32BufferAttribute, Group,
  Mesh, MeshStandardMaterial, OrthographicCamera, Path, RepeatWrapping, Scene, Shape,
  SRGBColorSpace, TorusGeometry, Vector3, WebGLRenderer,
} from 'three';

const tau = 2 * Math.PI;

// One repeat of perforated 35 mm stock, including the unexposed border.
function stock() {
  const frame = document.createElement('canvas');
  frame.width = 384;
  frame.height = 256;
  const ctx = frame.getContext('2d')!;
  ctx.fillStyle = '#c29251';
  ctx.fillRect(0, 0, 384, 256);
  ctx.fillStyle = '#382516';
  ctx.fillRect(0, 3, 384, 250);
  ctx.fillStyle = '#ba8743';
  ctx.fillRect(4, 32, 376, 192);
  ctx.fillStyle = '#231c17';
  ctx.fillRect(7, 35, 370, 186);
  for (let i = 0; i < 8; i++) {
    for (const y of [8, 231]) ctx.clearRect(12 + 48 * i, y, 25, 17);
  }
  const texture = new CanvasTexture(frame);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = RepeatWrapping;
  return texture;
}

function strip() {
  const path = new CatmullRomCurve3([
    [-5, -.16, .5], [-3.5, -.86, .45], [-2.1, -.72, .8], [-1.42, -.89, 1.6],
    [-.2, -1.44, 2], [1.3, -1.35, 1.95], [2.63, -.55, 1.38], [3.46, -.1, .15], [5, -.42, -.7],
  ].map(([x,y,z]) => new Vector3(x,y,z)));
  const geometry = new BufferGeometry();
  const points: number[] = [], uv: number[] = [], indices: number[] = [];
  const count = 128;
  const length = path.getLength();
  for (let i=0; i<=count; i++) {
    const t = i/count;
    const pos = path.getPointAt(t);
    const tangent = path.getTangentAt(t);
    const up = new Vector3(0, 1, .48 * Math.cos(t * tau * 2));
    up.addScaledVector(tangent, -up.dot(tangent)).normalize();
    for (const side of [-1,1]) {
      points.push(...pos.clone().addScaledVector(up, side * .29).toArray());
      uv.push(t * length / .9, (side+1)/2);
    }
    const n = i*2;
    if (i<count) indices.push(n,n+2,n+1,n+1,n+2,n+3);
  }
  geometry.setAttribute('position', new Float32BufferAttribute(points,3));
  geometry.setAttribute('uv', new Float32BufferAttribute(uv,2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

// Lathe marks and directional reflections on the brushed brass face.
function brushedMetal() {
  const disk = document.createElement('canvas');
  disk.width = disk.height = 768;
  const ctx = disk.getContext('2d')!;
  const gradient = ctx.createConicGradient(.45,384,384);
  for (const [i, color] of ['#6b5339','#362b20','#604529','#f9dfb9','#ffe7c4','#906234','#543e28','#2d231f','#76563b','#e2b67a','#ffedc1','#b0926a','#6b5339'].entries()) {
    gradient.addColorStop(i/12, color);
  }
  ctx.fillStyle=gradient;
  ctx.fillRect(0,0,768,768);
  for(let radius=1;radius<384;radius++) {
    ctx.strokeStyle = radius%3 === 0 ? '#fff1d52c' : '#0806061a';
    ctx.lineWidth = .65;
    ctx.beginPath();
    ctx.arc(384,384,radius,0,tau);
    ctx.stroke();
  }
  const map = new CanvasTexture(disk);
  map.colorSpace = SRGBColorSpace;
  map.repeat.set(1/3,1/3);
  map.offset.set(.5,.5);
  return map;
}

function plate() {
  const face = new Shape();
  face.absarc(0,0,1.42,0,tau,false);
  function hole(x:number,y:number,r:number) {
    const path = new Path();
    path.absarc(x,y,r,0,tau,true);
    face.holes.push(path);
  }
  hole(0,0,.14);
  for (let i=0; i<6; i++) {
    const angle = tau * i / 6;
    hole(.88*Math.cos(angle), .88*Math.sin(angle), .347);
    hole(.43*Math.cos(angle + tau/12), .43*Math.sin(angle + tau/12), .052);
  }
  return new ExtrudeGeometry(face, { depth:.045, curveSegments:28, bevelThickness:.022, bevelSize:.022, bevelSegments:3 });
}

// Orthographic framing keeps the image and the live model perfectly registered.
export function createReel(canvas: HTMLCanvasElement, width: number) {
  const gl = canvas.getContext('webgl2', { alpha:true, antialias:true });
  if (!gl) return null;
  const renderer = new WebGLRenderer({ canvas, context:gl, alpha:true, antialias:true });
  renderer.setSize(width,width/2,false);
  const camera = new OrthographicCamera(-4,4,2,-2,.1,30);
  camera.position.z = 10;
  const scene = new Scene();
  const reel = new Group();
  const axis = new Group();
  axis.position.set(.52,.17,0);
  axis.add(reel);
  scene.add(axis);

  const grain = brushedMetal();
  const bronze = new MeshStandardMaterial({map:grain, metalness:.36,roughness:.64});
  const gold = new MeshStandardMaterial({color:0xffc676,metalness:.58,roughness:.27});
  const black = new MeshStandardMaterial({color:0x100e0c,metalness:.1,roughness:.92});
  const disc = plate();
  function ring(radius:number, depth:number, tube:number, material=gold) {
    const mesh = new Mesh(new TorusGeometry(radius,tube,8,100),material);
    mesh.position.z=depth;
    reel.add(mesh);
  }
  for (const depth of [-.42,.37]) {
    const side = new Mesh(disc,bronze);
    side.position.z = depth;
    reel.add(side);
    ring(1.424,depth+.04,.022);
  }
  const film = new Mesh(new CylinderGeometry(1.32,1.32,.68,96),black);
  film.rotation.x=tau/4;
  reel.add(film);
  for (let i=0;i<7;i++) ring(1.318,-.3+.1*i,.004,gold);
  ring(1.321,.442,.01);
  ring(1.297,.44,.006,black);
  ring(.49,.44,.012);
  ring(.346,.44,.015,black);
  ring(.28,.466,.038);
  ring(.187,.459,.023);
  for (let i=0; i<6; i++) {
    const rim = new Mesh(new TorusGeometry(.357,.013,8,48), gold);
    rim.position.set(.88*Math.cos(i*tau/6),.88*Math.sin(i*tau/6),.435);
    reel.add(rim);
  }
  const texture = stock();
  const ribbon = new Mesh(strip(), new MeshStandardMaterial({
    map:texture, side:DoubleSide, alphaTest:.5, metalness:.48, roughness:.31,
  }));
  scene.add(ribbon);
  function lamp(color:number, intensity:number,x:number,y:number,z:number) {
    const light = new DirectionalLight(color,intensity);
    light.position.set(x,y,z);
    scene.add(light);
    return light;
  }
  scene.add(new AmbientLight(0xfff2dc,.68));
  const key = lamp(0xffefd1,4,-5,4,5);
  lamp(0xffb450,5,3,1,-3);
  lamp(0xffe8c4,1.4,3,-3,3);
  const glint = lamp(0xffdfab,1.2,-4,1,-1);
  return {
    paint(turn:number, light:number, lean:number) {
      axis.rotation.set(-.24, -.56 + lean, -.19);
      reel.rotation.z = turn * tau/6 + .2;
      key.position.x = -5 + light*3;
      glint.position.y = light*1.4 + 1;
      texture.offset.x = turn;
      renderer.render(scene,camera);
    },
    dispose() {
      scene.traverse(node => { if (node instanceof Mesh) node.geometry.dispose(); });
      for (const material of [bronze, gold, black, ribbon.material]) material.dispose();
      texture.dispose();
      grain.dispose();
      renderer.dispose();
    },
  };
}
