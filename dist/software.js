// CPU projection for browsers with no 3D device. Shares the world, physics and game state.
const B=BABYLON,V=B.Vector3
export function software(view,port,cam,gear,names){
 const ctx=view.getContext('2d',{alpha:false}),images={}
 function image(k){let a=new Image();a.src=k;images[k]=a;return a}
 let frames=names.map((name,i)=>Array.from({length:i?2:8},(_,j)=>image(name+j+'.png')))
 let asphalt=image('road.jpg'),metal=image('rust.jpg')
 function boxData(m){
  let b=m.getBoundingInfo().boundingBox,lo=b.minimum,hi=b.maximum,mat=m.computeWorldMatrix(true),pts=[]
  for(let i=0;i<8;i++)pts.push(V.TransformCoordinates(new V(i&1?hi.x:lo.x,i&2?hi.y:lo.y,i&4?hi.z:lo.z),mat))
  return {pts,c:m.material.diffuseColor,radius:b.extendSize.length(),source:m,p:m.getAbsolutePosition().clone(),lit:m.material.disableLighting}
 }
 let boxes=port.pieces.filter(a=>!a.isDisposed()).map(boxData).filter(b=>b.radius>.13),cache=[],tex
 let faces=[[0,2,3,1],[4,5,7,6],[0,4,6,2],[1,3,7,5],[2,6,7,3],[0,1,5,4]]
 const fog=[46,72,89]
 function render(t,actors,flash,q,night){
 let w=view.width,h=view.height,f=.5*h/Math.tan(cam.fov/2),x=w/2,y=h/2,yaw=cam.rotation.y,pitch=cam.rotation.x,sy=Math.sin(yaw),cy=Math.cos(yaw),sx=Math.sin(pitch),cx=Math.cos(pitch),eye=cam.position
 const transform=p=>{let a=p.x-eye.x,b=p.y-eye.y,c=p.z-eye.z,z=sy*a+cy*c;return [a*cy-c*sy,b*cx+z*sx,z*cx-b*sx]}
 const project=p=>[x+p[0]*f/p[2],y-p[1]*f/p[2]]
 const horizon=y-f*Math.tan(pitch),grad=ctx.createLinearGradient(0,0,0,h)
 const stop=Math.min(.99,Math.max(.01,horizon/h))
 grad.addColorStop(0,'#07141f');grad.addColorStop(stop,'#476782');grad.addColorStop(1,'#060d15');ctx.fillStyle=grad;ctx.fillRect(0,0,w,h)
 if(asphalt.naturalWidth&&horizon<h){
  if(!tex)tex=ctx.createPattern(asphalt,'repeat')
  ctx.save();ctx.translate(-(eye.x*90+yaw*375)%1024,horizon+(eye.z*41)%720);ctx.scale(1,.5);ctx.globalAlpha=.28;ctx.fillStyle=tex;ctx.fillRect(-1300,((horizon>0?horizon:0)-ctx.getTransform().f)*2,w+2600,h*2);ctx.restore()
 }
 function halo(X,Y,r,col,alpha=1,ratio=1){
  if(r<1||X<-r||X>w+r)return
  ctx.save();ctx.translate(X,Y);ctx.scale(1,ratio);ctx.globalCompositeOperation='lighter';ctx.globalAlpha=alpha;let g=ctx.createRadialGradient(0,0,0,0,0,r);g.addColorStop(0,col);g.addColorStop(1,'transparent');ctx.fillStyle=g;ctx.fillRect(-r,-r,2*r,2*r);ctx.restore()
 }
 const list=[]
 function poly(pts,col,depth){
  let out=[]
  for(let i=0;i<pts.length;i++){
   let a=pts[i],b=pts[(i+1)%pts.length]
   if(a[2]>.045)out.push(project(a))
   if((a[2]>.045)!=(b[2]>.045))out.push(project(a.map((k,j)=>k+(b[j]-k)*(.045-a[2])/(b[2]-a[2]))))
  }
  if(out.length<3||out.every(p=>p[0]<0)||out.every(p=>p[0]>w)||out.every(p=>p[1]<0)||out.every(p=>p[1]>h))return
  list.push({depth,out,col})
 }
 function drawBox(b,held=false){
  let {p,pts,c,source,lit}=b
  if(!held&&(source.isDisposed()||!source.isEnabled()))return
  let center=transform(p),z=center[2],r=b.radius
  if(z+r<.05||z-r>62||Math.abs(center[0])>z*x/f+r*2||(!held&&r<.18&&z>22))return
  if(!held&&z>14&&r<1.55)return;let v=pts.map(transform),fade=held?0:1-Math.exp(-.001*z*z)
  for(let i=0;i<6;i++){
   let face=faces[i].map(j=>v[j]),[a,d,e]=face
   let u=d.map((n,j)=>n-a[j]),l=e.map((n,j)=>n-a[j])
   if((u[1]*l[2]-u[2]*l[1])*a[0]+(u[2]*l[0]-u[0]*l[2])*a[1]+(u[0]*l[1]-u[1]*l[0])*a[2]>0)continue
   let k=lit?1.8:([.58,.34,.4,.75,.97,.19][i]+(held?.15:0)+flash*.07)*(1-fade)
   let col='rgb('+[c.r*201,c.g*226,c.b*260].map((v,j)=>Math.round(v*k+fog[j]*fade)).join(',')+')'
   poly(face,col,face.reduce((n,a)=>n+a[2],0)/4)
  }
 }
 function paint(){
  list.sort((a,b)=>b.depth-a.depth)
  for(let a of list){
   if(a.draw){a.draw();continue}
   ctx.beginPath();for(let p of a.out)ctx.lineTo(...p);ctx.closePath();ctx.fillStyle=a.col;ctx.fill()
   if(a.depth<6){ctx.lineWidth=.65;ctx.strokeStyle='#9ec3e325';ctx.stroke()}
  }
  list.length=0
 }
 for(let s of [-1,1])for(let z=-48;z<50;z+=4)poly([[3.3*s,0,z],[3.42*s,0,z],[3.42*s,0,z+2.6],[3.3*s,0,z+2.6]].map(p=>transform(new V(...p))),'#aea170',0)
 paint()
 for(let b of boxes)if(Math.abs(b.p.x-eye.x)<44&&Math.abs(b.p.z-eye.z)<44)drawBox(b)
 for(let a of actors){
  let v=transform(a.p);if(v[2]<.15)continue
  let [X,Y]=project(v),size=f*a.h/v[2],frame=frames[a.b][a.b?+(a.wind>0):Math.floor(t*9+a.seed)%8]
  list.push({depth:v[2],draw(){
   ctx.fillStyle='#02050788';ctx.beginPath();ctx.ellipse(X,Y,size*.29,size*.07,0,0,7);ctx.fill()
   ctx.globalAlpha=Math.max(.18,1-v[2]/50)
   if(frame.naturalWidth)ctx.drawImage(frame,X-size*.675,Y-size*1.175,size*1.35,size*1.35)
   ctx.globalAlpha=1
  }})
 }
 for(let p of [...port.lights,...port.fires]){
  let v=transform(p);if(v[2]<.5||v[2]>48)continue
  let [X,Y]=project(v),r=f/v[2],burn=port.fires.includes(p)
  let [rx,ry]=project(transform(new V(p.x,-p.y,p.z)))
  halo(rx,ry,1.7*r,burn?'#ff5c12':'#83cbff',.31,3.8)
  list.push({depth:v[2]-.6,draw(){
   halo(X,Y,r*3,burn?'#fb4204':'#70baff',.55)
   if(burn)for(let i=0;i<24;i++){let k=(i*.127+t*.92)%1;halo(X+Math.sin(i*14+k)*r*.73,Y-r*k*2,r*.42*(1-k),'#ff6512',.95,2.5)}
   else halo(X,Y,r,'#c2edff',1,.52)
  }})
 }
 paint()
 ctx.strokeStyle='#d4edff40';ctx.beginPath()
 for(let j=0;j<300;j++){
 let X=(j*119.3-t*63+w*100)%w,Y=(j*33.8+t*(420+j))%h;ctx.moveTo(X,Y);ctx.lineTo(X-1,Y+j%19)
 }
 ctx.stroke();if(flash>.15)halo(x,y,110,'#ff8239',Math.min(1,flash/3))
 for(let a of gear.root.getChildMeshes())drawBox(boxData(a),true)
 paint()
 }
 return render
}
