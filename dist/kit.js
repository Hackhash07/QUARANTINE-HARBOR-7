const B=BABYLON,V=B.Vector3,C=B.Color3
export const kit=[
 ['AR-7 REVENANT',42,.092,42,1.45],['M-90 BUTCHER',9,.59,245,1.9],['DAGGER .50',14,.21,112,1.1],['HMG-350 DEVASTATOR',135,.078,52,3.2],['RPG-9 LEVIATHAN',3,.9,490,3],['MX-20 THUNDERSTORM',7,.54,264,2.4],['VANGUARD BOW',6,.75,385,1.2],['V-8 CHAINSAW',180,.04,82,2.8],['HELIOS-X',100,.055,52,1.9],['MJOLNIR RAIL CANNON',8,.71,590,2.7],['CERBERUS MINIGUN',240,.046,41,3.8],['BLACKSTAR',4,1,950,4]
]
export function equipment(s,cam){
 let root=new B.TransformNode('gear',s);root.parent=cam
 function paint(hex,glow=false){
  let m=new B.StandardMaterial(hex,s);m.diffuseColor=C.FromHexString(hex);m.specularColor=new C(.55,.63,.7);m.specularPower=32
  if(glow)m.emissiveColor=m.diffuseColor.scale(2)
  return m
 }
 let alloy=paint('#414853'),coal=paint('#15191f'),rubber=paint('#262930'),copper=paint('#ae542f'),blue=paint('#3befff',true),orange=paint('#ff4213',true),cloth=paint('#444d48')
 function change(i){
  root.getChildMeshes().forEach(m=>m.dispose())
  let large=[3,4,5,10,11].includes(i),energy=i>=8&&i!=10,trim=energy?blue:orange,len=[.58,.69,.29,.73,.67,.48,.54,.6,.57,.74,.7,.52][i]
  function part(x,y,z,w,h,d,m,round=false){
   let a=round?B.MeshBuilder.CreateCylinder('kit',{diameter:w,height:d,tessellation:20},s):B.MeshBuilder.CreateBox('kit',{width:w,height:h,depth:d},s)
   if(round)a.rotation.x=Math.PI/2
   a.parent=root;a.position.set(x,y,z);a.material=m;a.renderingGroupId=2;a.isPickable=false;return a
  }
  let width=large?.158:.105
  part(0,0,len*.45,width,.135,len*.85,coal,i===4)
  part(0,.033,len*.52,width+.008,.054,len*.81,alloy)
  part(0,-.05,.15,width+.004,.052,.25,rubber)
  for(let side of [-1,1]){
   part(side*width*.5,.025,.155,.013,.035,.16,copper)
   for(let j=0;j<8;j++)part(side*width*.52,.024,.09+j*.017,.016,.028,.009,coal)
   for(let j=0;j<9;j++)part(side*width*.51,-.008,len*(.51+j*.044),.012,.052,.014,energy?trim:rubber)
  }
  for(let j=0;j<len*42;j++)part(0,.075,.054+j*.02,width*.84,.015,.013,rubber)
  part(0,.01,.04,.074,.026,.014,coal)
  for(let j=-2;j<=2;j++)part(j*.012,.01,.031,.006,.011,.005,trim)
  for(let j=0;j<(i===10?6:i===1?2:1);j++){
   let x=i===10?.055*Math.cos(j*1.047):i===1?.026*(j*2-1):0,y=i===10?.055*Math.sin(j*1.047):0
   part(x,y,len,.042,0,.29,alloy,true);part(x,y,len+.113,.055,0,.07,coal,true)
  }
  if([0,3,6,8,9].includes(i)){
   for(let j of [-1,1])part(j*.047,.123,.26,.014,.092,.061,alloy)
   part(0,.167,.26,.105,.014,.061,coal)
   if(i===9)part(0,.125,.28,.13,0,.28,coal,true)
  }
  if(i===6)for(let side of [-1,1])part(side*.18,.015,.48,.41,.048,.04,copper).rotation.y=side*.44
  if(i===7){part(0,0,.73,.035,.158,.54,alloy);for(let j=0;j<20;j++)part(0,.081,.51+j*.025,.047,.025,.018,copper)}
  if(large||energy)for(let j=0;j<5;j++)part(0,0,len*.66+j*.045,width*1.25,0,.026,j%2?trim:rubber,true)
  let hand=part(-.17,-.175,.24,.129,0,.41,cloth,true);hand.rotation.y=.62;hand.rotation.x=1.1
  part(-.064,-.082,.38,.14,0,.18,coal,true)
  for(let j=0;j<4;j++)part(-.065,-.048,.32+j*.037,.056,0,.11,rubber,true).rotation.x=.26
 }
 return {root,change}
}
export function audio(){
 let ac=new AudioContext(),master=ac.createGain();master.connect(ac.destination)
 let buffer=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate),data=buffer.getChannelData(0)
 for(let j=0;j<data.length;j++)data[j]=Math.random()*2-1
 function fx(freq,duration,strength,noise=true,pan=0,loop=false){
  let t=ac.currentTime,source=noise?ac.createBufferSource():ac.createOscillator(),filter=ac.createBiquadFilter(),gain=ac.createGain(),p=ac.createStereoPanner()
  if(noise){source.buffer=buffer;source.loop=loop;filter.frequency.value=freq}
  else{source.type='sawtooth';source.frequency.value=freq;source.frequency.exponentialRampToValueAtTime(freq*.25,t+duration);filter.frequency.value=freq*2}
  p.pan.value=Math.max(-1,Math.min(1,pan));gain.gain.value=strength
  source.connect(filter).connect(gain).connect(p).connect(master);source.start()
  if(!loop){gain.gain.exponentialRampToValueAtTime(.0001,t+duration);source.stop(t+duration)}
 }
 fx(5600,1,.07,true,0,true);fx(180,1,.29,true,0,true)
 return {ac,fx,master}
}
