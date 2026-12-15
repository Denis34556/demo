(()=>{
const canvas=document.querySelector('canvas'), hint=document.querySelector('[data-hint]');
const buttons=[...document.querySelectorAll('.part')];
let renderer;
try{
 renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true});
}catch{
 canvas.parentElement.hidden=true;
 document.querySelector('.controls').hidden=true;
 document.querySelector('.instructions').textContent='Выберите повреждённые детали из списка';
 document.querySelector('details').open=true;
 return;
}
const scene=new THREE.Scene(), car=new THREE.Group(), camera=new THREE.OrthographicCamera();
scene.add(car,new THREE.HemisphereLight(0xffffff,0x8996ab,1.32));
for(const [x,y,z,power] of [[-4,6,3,1.5],[4,2,-5,2.4],[2,4,0,.8]]){
 const light=new THREE.DirectionalLight(0xffffff,power);
 light.position.set(x,y,z);scene.add(light);
}
const white=0xe3eaf4,glass=0x203045,black=0x10141b;
const targets=[];
function mesh(geometry,color,id){
 const material=new THREE.MeshPhongMaterial({color,specular:0x555555,shininess:55,side:THREE.DoubleSide});
 const object=new THREE.Mesh(geometry,material);
 if(id){
   object.userData={id,color};
   targets.push(object);
 }
 car.add(object);
 return object;
}
function patch(getPoint,color,id,nu=20,nv=10,edges=true){
 const pos=[],indices=[];
 for(let i=0;i<=nu;i++){
   for(let j=0;j<=nv;j++){
     pos.push(...getPoint(i/nu,j/nv));
     const a=i*(nv+1)+j,b=a+nv+1;
     if(i<nu && j<nv) indices.push(a,b,a+1,b,b+1,a+1);
   }
 }
 const geo=new THREE.BufferGeometry();
 geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
 geo.setIndex(indices);geo.computeVertexNormals();
 const obj=mesh(geo,color,id);
 if(edges) obj.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo,85),new THREE.LineBasicMaterial({color:0x586579})));
}
function box(x,y,z,w,h,d,color,id){
 const m=mesh(new THREE.BoxGeometry(w,h,d),color,id);
 m.position.set(x,y,z);return m;
}
const width=x=>.977-.14*(x/2.42)**8;
const belt=x=>.985+.06*x-.14*(x/2.42)**8;
const arch=x=>.415+Math.sqrt(Math.max(0,.468**2-(Math.abs(x)-1.51)**2));
const lerp=(a,b,t)=>a+(b-a)*t;
for(const s of [-1,1]){
 const suffix=s===1?'-l':'-r';
 for(const [a,b,id] of [[-2.42,-2.05,'bumper-f'],[-2.05,-1.03,'fender-f'+suffix],[-1.03,.12,'door-f'+suffix],[.12,1.03,'door-r'+suffix],[1.03,2.06,'fender-r'+suffix],[2.06,2.42,'bumper-r']]){
   patch((u,v)=>{
     const x=lerp(a,b,u),bottom=Math.max(.253,Math.abs(Math.abs(x)-1.51)<.468?arch(x):.253);
     return [x,lerp(bottom,belt(x),v),s*(width(x)-.038+.055*Math.sin(v*2.9)-.018*Math.sin(v*6.28))];
   },white,id,64,15);
 }
 box(0,.215,s*.926,2.08,.075,.095,0x8292a8,'sill'+suffix);
 for(const x of [-.035,.85]) box(x,.87,s*.98,.155,.029,.03,0x65727f);
 for(const x of [-1.51,1.51]){
   function wheel(radius,depth,z,color){
     const m=mesh(new THREE.CylinderGeometry(radius,radius,depth,64),color);
     m.rotation.x=Math.PI/2;m.position.set(x,.44,s*z);
   }
   wheel(.443,.29,.837,black);wheel(.345,.018,.986,0x8997a8);
   wheel(.317,.02,.99,0x171d24);wheel(.239,.026,.99,0x596068);
   for(let i=0;i<10;i++){
     const a=i*Math.PI/5;
     box(x+.175*Math.cos(a),.44+.175*Math.sin(a),s*1.013,.29,.043,.026,0xb7c2cf).rotation.z=a+.18;
   }
   wheel(.083,.045,1.015,0x252d38);
 }
 box(-.79,1.038,s*.97,.16,.045,.22,black);
 const mirror=mesh(new THREE.SphereGeometry(1,20,12),white);
 mirror.scale.set(.14,.07,.112);mirror.position.set(-.76,1.08,s*1.092);
}
box(0,.315,0,4.7,.265,1.55,black);
for(const [a,b,id] of [[-2.42,-1.03,'hood'],[1.68,2.42,'trunk']]){
 patch((u,v)=>{
  const x=lerp(a,b,u),t=v*2-1;
  return [x,belt(x)+.072*(1-t*t),t*(width(x)-.025)];
 },white,id);
}
function cabin(u,v,w){
 const left=lerp(-1.03,-.28,v),right=lerp(1.68,.92,v);
 const x=lerp(left,right,u);
 return [x,lerp(belt(x),1.421+.045*Math.sin(u*Math.PI),v)+(.072+.012*v)*(1-w*w),w*lerp(width(x)-.025,.721,v)];
}
patch((u,v)=>cabin(u,1,2*v-1),white,'roof');
for(const s of [-1,1]){
 patch((u,v)=>cabin(s<0?0:1,u,2*v-1),glass,s<0?'glass-f':'glass-r');
 for(const [a,b,color,id] of [[0,.042,white,'roof'],[.042,.445,glass,'door-f'],[.445,.488,black,'roof'],[.488,.91,glass,'door-r'],[.91,1,white,'roof']]){
   patch((u,v)=>cabin(lerp(a,b,u),v,s),color,id==='roof'?id:id+(s===1?'-l':'-r'));
 }
 const x=s*2.42,id=s===1?'bumper-r':'bumper-f';
 patch((u,v)=>[x,lerp(.415,belt(x)+.072*(1-(u*2-1)**2),v),(u*2-1)*(.8+.018*Math.sin(v*3))],white,id);
 box(x,.33,0,.06,.17,1.59,0x273342,id);
 box(x+s*.014,.5,0,.04,.155,1.09,black,id);
 for(const side of [-1,1]){
   const y=belt(x)-.088;
   box(x+s*.014,y,side*.557,.04,.115,.465,black,id);
   box(x+s*.04,y+.015,side*.557,.018,.052,.428,s===1?0xff1523:0xc2ecff,id);
 }
}
camera.position.set(0,3.8,9);camera.lookAt(0,.69,0);
car.rotation.y=.49;
const markers=[];
for(const [id,x,y,z] of [['hood',-1.6,.956,0],['roof',.3,1.56,0],['trunk',2,1.14,0],
 ['door-f-l',-.44,.61,.985],['door-r-l',.55,.61,.985],['door-f-r',-.44,.61,-.985],['door-r-r',.55,.61,-.985]]){
 const pin=document.createElement('span');
 pin.className='pin';
 canvas.parentElement.append(pin);
 markers.push({pin,id,point:new THREE.Vector3(x,y,z)});
}
function draw(){
 renderer.render(scene,camera);
 for(const {pin,id,point} of markers){
   const projected=point.clone().applyMatrix4(car.matrixWorld).project(camera);
   const sight=new THREE.Raycaster();
   sight.setFromCamera(projected,camera);
   const surface=sight.intersectObjects(targets,false)[0]?.object;
   pin.hidden=surface?.userData.id!==id;
   pin.style.left=(projected.x+1)*50+'%';
   pin.style.top=(1-projected.y)*50+'%';
 }
}
new ResizeObserver(()=>{
 const w=canvas.clientWidth,h=canvas.clientHeight;
 if(!w||!h)return;
 const scale=Math.max(2.84/w,1.58/h);
 Object.assign(camera,{left:-scale*w,right:scale*w,top:scale*h,bottom:-scale*h,near:.1,far:40});
 camera.updateProjectionMatrix();renderer.setPixelRatio(Math.min(2,devicePixelRatio));
 renderer.setSize(w,h,false);draw();
}).observe(canvas);
function paint(){
 const selected=new Set(buttons.filter(b=>b.ariaPressed==='true').map(b=>b.dataset.part));
 for(const obj of targets){
   const {id,color}=obj.userData;
   obj.material.color.set(selected.has(id)?0x073cff:color);
 }
 draw();
}
const observer=new MutationObserver(paint);
buttons.forEach(b=>observer.observe(b,{attributes:true,attributeFilter:['aria-pressed']}));
const ray=new THREE.Raycaster();
function hit(e){
 const r=canvas.getBoundingClientRect();
 ray.setFromCamera({x:2*(e.clientX-r.left)/r.width-1,y:1-2*(e.clientY-r.top)/r.height},camera);
 return ray.intersectObjects(targets,false)[0]?.object.userData.id;
}
let drag=null;
canvas.onpointerdown=e=>{
 canvas.setPointerCapture(e.pointerId);
 drag={x:e.clientX,angle:car.rotation.y,moved:false};
};
canvas.onpointermove=e=>{
 if(drag){
   const dx=e.clientX-drag.x;
   if(Math.abs(dx)>5) drag.moved=true;
   if(drag.moved){car.rotation.y=drag.angle+dx*6/canvas.clientWidth;draw()}
 }else{
   const id=hit(e);hint.textContent=SITE.parts[id]?.[1]||'Вид в 3D';
   canvas.style.cursor=id?'pointer':'grab';
 }
};
canvas.onpointerup=e=>{
 if(drag&&!drag.moved){
   const id=hit(e);buttons.find(b=>b.dataset.part===id)?.click();
 }
 drag=null;
};
canvas.onpointercancel=()=>drag=null;
for(const [id,direction] of [['prev',-1],['next',1]]){
 document.getElementById(id).onclick=()=>{car.rotation.y+=direction*Math.PI/4;draw()};
}
paint();
})();


