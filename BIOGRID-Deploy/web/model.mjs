import * as T from './vendor/three.mjs'

const V=(...a)=>new T.Vector3(...a)
const tau=Math.PI*2
const steel=0xb0bebb, dark=0x374744, pale=0xe0ddc8, concrete=0x858981, green=0x497154
const gold=0xf9ac49, lime=0xc4f275, blue=0x8dcaca, black=0x192724
export const centers={mill:[-4,1,-1.4],supply:[-4,1,1.6],digester:[-.55,1,.55],
  gas:[.6,1,-2],machine:[3.1,.8,1.4],grid:[4.5,1,-1.65]}

// Bake static pieces into one buffer per stage and surface. Keep moving lids separate.
export function plant(){
  const root=new T.Group(), bins=new Map()
  let stage='base',part=''
  function add(g,c,x,y,z,metal=false,rotate){
    const key=stage+'|'+part+'|'+metal
    if(!bins.has(key))bins.set(key,{stage,part,metal,pos:[],norm:[],rgb:[]})
    const bin=bins.get(key),color=new T.Color(c)
    if(rotate)g.applyQuaternion(rotate)
    g.translate(x,y,z)
    const {position:p,normal:n}=g.attributes
    for(let i=0;i<(g.index?.count??p.count);i++){
      const j=g.index?g.index.getX(i):i
      bin.pos.push(p.getX(j),p.getY(j),p.getZ(j))
      bin.norm.push(n.getX(j),n.getY(j),n.getZ(j))
      bin.rgb.push(color.r,color.g,color.b)
    }
    g.dispose()
  }
  const box=(x,y,z,w,h,d,c,m=false,angle=0)=>add(new T.BoxGeometry(w,h,d),c,x,y,z,m,new T.Quaternion().setFromAxisAngle(V(0,0,1),angle))
  const cyl=(x,y,z,r,h,c,m=true,top=r,n=32)=>add(new T.CylinderGeometry(top,r,h,n),c,x,y,z,m)
  function rod(a,b,r,c,m=true,n=8){
    const d=V(...b).sub(V(...a)),mid=V(...a).lerp(V(...b),.5)
    add(new T.CylinderGeometry(r,r,d.length(),n),c,...mid.toArray(),m,new T.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize()))
  }
  const pipe=(points,r,c)=>points.slice(1).forEach((b,i)=>{
    rod(points[i],b,r,c,true,12)
    if(i)add(new T.SphereGeometry(r,10,6),c,...points[i],true)
  })
  function tank(x,z,r,h,dome=false){
    cyl(x,.08,z,r+.12,.16,concrete,false)
    cyl(x,h/2+.15,z,r,h,steel,true,r,48)
    for(let j=0;j<=4;j++)cyl(x,.17+j*h/4,z,r+.016,j===4?.08:.036,dark,true,r+.016,48)
    const y=h+.2
    cyl(x,y,z,r*.98,.03,0x6d5031,false)
    if(dome){
      // Sectional rim and service bridge sit above the conceptual fluid layer.
      const ring=(height,radius,thickness,color)=>{
        add(new T.TorusGeometry(radius,thickness,8,64).rotateX(Math.PI/2),color,x,height,z,true)
      }
      ring(y+.055,r-.03,.052,steel)
      for(const radius of [.33,.55,.88,1.08])ring(y+.018,radius,.006,0x9c7945)
      for(let k=0;k<24;k++){
        const a=k*tau/24
        cyl(x+(r-.055)*Math.cos(a),y+.099,z+(r-.055)*Math.sin(a),.023,.036,dark,true,.023,6)
      }
      part='bridge'
      for(const dz of [-.125,.125])box(x,y+.13,z+dz,2*r,.08,.036,steel,true)
      for(let k=-13;k<=13;k++)box(x+k*.095,y+.17,z,.052,.018,.28,dark,true)
      cyl(x,y+.22,z,.16,.14,steel)
      cyl(x,y+.315,z,.104,.05,gold)
      part='lid'
      add(new T.SphereGeometry(r,48,16,0,tau,0,Math.PI/2).scale(1,.64,1),green,x,y+.02,z)
      for(let j=0;j<12;j++){
        const a=j*tau/12
        let last
        for(let k=0;k<=8;k++){
          const t=k*Math.PI/16
          const next=[x+r*Math.cos(t)*Math.cos(a),y+.024+r*.64*Math.sin(t),z+r*Math.cos(t)*Math.sin(a)]
          if(last)rod(last,next,.011,0x79967a,false,5)
          last=next
        }
      }
      cyl(x,y+r*.64+.05,z,.16,.12,steel)
      part=''
    }else cyl(x,y+.06,z,r,.1,steel,true,r*.82)
    for(const dx of [-.105,.105])rod([x+dx,.12,z+r+.07],[x+dx,y+.16,z+r+.07],.016,gold)
    for(let j=.25;j<y+.12;j+=.19)rod([x-.11,j,z+r+.07],[x+.11,j,z+r+.07],.014,steel)
  }
  box(0,-.26,0,12,.45,7,0x39453f)
  box(0,-.04,0,11.92,.08,6.92,concrete)
  stage='digester'
  tank(-.55,.55,1.35,1.48,true)
  stage='supply'
  tank(-4.1,1.48,.72,1.28)
  part='feed'
  pipe([[-5.98,.36,1.48],[-4.8,.36,1.48]],.085,pale)
  part=''
  pipe([[-3.4,.36,1.48],[-2.26,.36,1.48],[-2.26,.36,.55],[-1.85,.36,.55]],.08,steel)
  // Pressure bands, valves and a short manifold at the collection point.
  for(const x of [-5.65,-5.49,-3.18,-2.57]){
    rod([x-.028,.36,1.48],[x+.028,.36,1.48],.129,steel,true,16)
    if(x===-5.49||x===-2.57){
      cyl(x,.54,1.48,.029,.32,dark)
      add(new T.TorusGeometry(.115,.018,6,18).rotateX(Math.PI/2),gold,x,.71,1.48,true)
      box(x,.71,1.48,.22,.025,.03,gold,true)
    }
  }
  // Pad joints, service edges and planting
  stage='base'
  for(let x=-5;x<=5;x++)box(x,.002,0,.012,.006,6.88,0x626962)
  for(let z=-3;z<=3;z++)box(0,.002,z,11.88,.006,.012,0x626962)
  for(const z of [-3.39,3.39])box(0,.04,z,11.8,.08,.12,pale)
  for(const x of [-5.86,5.86])box(x,.04,0,.12,.08,6.7,pale)
  for(let x=-5.5;x<5.8;x+=.45)box(x,.012,2.75,.22,.009,.035,pale)
  for(const x of [-4.9,-3.55,-2.2,-.85,.5,1.85,3.2,4.55]){
    box(x,-.29,3.507,.8,.034,.018,steel,true)
  }
  for(const [x,z,r] of [[-5.22,2.75,.33],[-5.48,2.25,.23],[5.46,2.85,.31],[4.94,3.04,.22],[-1.91,-2.9,.29],[2.38,-2.91,.25]]){
    cyl(x,.22,z,.045,.44,0x665644,false,.04,6)
    for(let i=0;i<3;i++)add(new T.DodecahedronGeometry(r*(1-.16*i)),[0x36573c,0x517549,0x729551][i],x+.04*i,.45+i*r*.58,z)
  }
  stage='mill'
  for(const [x,w,h] of [[-4.78,1.53,1.52],[-3.17,1.54,1.93]]){
    box(x,h/2,-1.52,w,h,2.7,0xc7c6b4)
    box(x,.22,-1.52,w+.04,.44,2.74,dark)
    for(let j=0;j<5;j++){
      const xx=x-.58+j*.29
      box(xx,h-.35,-.16,.24,.35,.05,black,true)
      box(xx,h-.35,-.123,.22,.026,.022,steel)
    }
    for(const s of [-1,1]){
      box(x+s*.397,h+.146,-1.52,.91,.09,2.92,dark,true,-s*.36)
      for(let j=0;j<=13;j++)box(x+s*.397,h+.2,-2.9+j*.214,.87,.024,.027,steel,true,-s*.36)
      for(let j=0;j<9;j++)box(x+s*(w/2+.01),h/2,-2.8+j*.32,.04,h,.032,steel)
    }
    box(x,.48,-.13,.91,.96,.08,green)
    for(let i=1;i<8;i++)box(x,.12*i,-.08,.88,.016,.018,dark)
    box(x,h-.79,-.04,1.12,.06,.36,steel,true)
  }
  for(const [x,h] of [[-4.7,3.14],[-3.95,3.72]]){
    cyl(x,h/2,-2.21,.175,h,steel,true,.123)
    for(let j=0;j<2;j++)cyl(x,h-.2-.32*j,-2.21,.143,.145,0xc66336,false)
    cyl(x,h,-2.21,.16,.05,dark)
    cyl(x,h+.03,-2.21,.11,.012,black)
  }
  pipe([[-3.32,.35,-.18],[-3.32,.35,.39],[-4.1,.35,.39],[-4.1,.35,.81]],.075,steel)
  for(const x of [-2.93,-2.22]){
    cyl(x,.7,1.98,.24,1.3,steel)
    cyl(x,1.37,1.98,.25,.08,dark)
    cyl(x,1.45,1.98,.065,.1,gold)
    pipe([[x,1.5,1.98],[x,1.63,1.98],[x+.32,1.63,1.98],[x+.32,.35,1.98]],.036,steel)
  }
  stage='gas'
  box(.13,.08,-2.03,3.23,.16,1.68,dark)
  for(let i=0;i<3;i++){
    const x=-.93+i*.8,h=1.94-i*.24
    cyl(x,h/2+.17,-2,.31,h,steel)
    for(const t of [.18,.78])cyl(x,.17+h*t,-2,.33,.07,green)
    add(new T.SphereGeometry(.31,20,10).scale(1,.65,1),steel,x,h+.17,-2,true)
    pipe([[x,h+.32,-2],[x,2.57,-2],[x,2.57,-2.63],[x,.44,-2.63]],.044,gold)
  }
  for(const z of [-2.69,-1.29]){
    for(let j=0;j<6;j++)rod([-1.35+j*.58,.15,z],[-1.35+j*.58,1.13,z],.023,steel)
    for(const y of [.76,1.13])rod([-1.36,y,z],[1.56,y,z],.025,gold)
  }
  pipe([[-.55,1.38,-.73],[-.55,1.38,-1.03],[-.55,1.7,-1.03],[-.93,1.7,-1.03],[-.93,1.7,-2]],.069,gold)
  for(let j=0;j<3;j++){
    const x=1.18+j*.24
    pipe([[.66,1.5-j*.18,-2],[x,1.5-j*.18,-2],[x,1.5-j*.18,.75],[2.28,1.5-j*.18,.75]],.054,j===0?gold:steel)
  }
  for(const z of [-.96,.08]){
    for(const x of [1,1.87])box(x,.78,z,.064,1.55,.064,dark)
    box(1.44,1.045,z,.96,.07,.07,dark)
  }
  stage='machine'
  box(3.54,.1,1.35,3.18,.2,2.12,dark)
  box(3.54,.79,1.35,2.94,1.24,1.82,0xdddcc8)
  box(3.54,1.46,1.35,3.05,.12,1.91,steel,true)
  for(const x of [2.62,3.63]){
    cyl(x,1.54,1.38,.43,.07,dark)
    cyl(x,1.59,1.38,.31,.04,black)
    for(let i=0;i<8;i++){
      const a=i*tau/8
      rod([x,1.63,1.38],[x+.35*Math.cos(a),1.63,1.38+.35*Math.sin(a)],.021,steel)
    }
    cyl(x,1.65,1.38,.088,.06,steel)
  }
  for(let j=0;j<12;j++){
    box(2.75,.36+j*.075,2.277,1.12,.045,.054,dark,true)
    box(5.034,.36+j*.075,1.35,.06,.045,1.55,dark,true)
  }
  box(3.94,.78,2.279,.84,1,.045,green)
  box(4.21,.84,2.323,.06,.21,.05,pale)
  for(const z of [.86,1.64]){
    cyl(4.67,1.98,z,.109,.94,steel)
    cyl(4.67,2.47,z,.134,.094,dark)
  }
  stage='grid'
  box(3.93,.09,-1.88,3.33,.18,2.1,concrete)
  box(3.07,.68,-1.64,1.07,1,1.19,green,true)
  for(let i=0;i<10;i++)box(2.56+i*.114,.7,-1.64,.046,.91,1.48,steel,true)
  for(const x of [2.71,3.06,3.41]){
    cyl(x,1.42,-1.64,.06,.55,dark)
    for(let j=0;j<5;j++)cyl(x,1.22+j*.09,-1.64,.1,.04,pale)
  }
  const mast=(x,y,z)=>[4.65+x*(.58-.13*y),y,-1.85+z*(.58-.13*y)]
  for(const i of [-1,1])for(const j of [-1,1]){
    rod(mast(i,.17,j),mast(i,3.6,j),.046,steel)
    for(let k=0;k<4;k++){
      let a=.2+.84*k,b=a+.84
      rod(mast(i,a,j),mast(-i,b,j),.024,steel)
      rod(mast(i,a,j),mast(i,b,-j),.024,steel)
    }
  }
  for(const y of [2.62,3.45]){
    box(4.65,y,-1.85,1.98,.074,.22,steel,true)
    for(const sign of [-1,1]){
      rod([4.65,y-.45,-1.85],[4.65+sign*.95,y,-1.85],.033,steel)
      cyl(4.65+sign*.91,y-.14,-1.85,.07,.29,dark)
    }
  }
  part='power'
  pipe([[3.58,.31,.48],[3.58,.31,-.53],[3.06,.31,-.53],[3.06,.31,-1.36]],.078,pale)
  for(const [x,y] of [[2.71,2.36],[3.41,3.2]])pipe([[x,1.69,-1.64],[x+.65,1.84,-1.74],[3.74,y,-1.85]],.024,pale)
  part=''
  for(const [key,{stage,part,metal,pos,norm,rgb}] of bins){
    const g=new T.BufferGeometry()
    for(const [name,values] of Object.entries({position:pos,normal:norm,color:rgb}))
      g.setAttribute(name,new T.Float32BufferAttribute(values,3))
    const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:metal?.32:.76,metalness:metal?.56:.04})
    // Convert the lit surface, including tinted reflections, to neutral gray.
    // Each batch shares the same shader program and owns one blend uniform.
    const gray={value:0}
    mat.onBeforeCompile=shader=>{
      shader.uniforms.stageGray=gray
      const end='#include <dithering_fragment>'
      shader.fragmentShader='uniform float stageGray;\n'+shader.fragmentShader.replace(end,end+`
        float stageLuma = dot(gl_FragColor.rgb, vec3(0.2126, 0.7152, 0.0722));
        gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(stageLuma), stageGray);
      `)
    }
    const mesh=new T.Mesh(g,mat)
    mesh.name=key
    mesh.castShadow=mesh.receiveShadow=true
    mesh.userData={stage,part,gray}
    root.add(mesh)
  }
  return root
}

export function applyScenario(root,data,selected,animateColor=false){
  const d=data.results.D
  for(const obj of root.children){
    const {stage,part}=obj.userData
    const limited=data.active.includes(stage)||(stage==='digester'&&data.active.includes('yield'))
    const active=part==='feed'?d.purchase_m3>0:part==='power'?d.sale_kwh>0:false
    const path=part==='feed'||part==='power'
    const inFocus=!selected||stage===selected
    if(!animateColor)obj.userData.gray.value=inFocus?0:1
    obj.material.color.set(path?(active?(inFocus?lime:0xffffff):dark):0xffffff)
    let highlight=0
    if(inFocus&&!(path&&!active)){
      if(limited)highlight=0x783509
      else if(stage===selected)highlight=0x31582b
      else if(active)highlight=0x52701a
    }
    obj.material.emissive.set(highlight)
    obj.userData.flow=active
  }
}
