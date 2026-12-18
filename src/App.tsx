import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { TransformControls } from 'three/examples/jsm/controls/TransformControls.js';
import {
  Activity, Box, ChevronDown, CircleHelp, Command, Cuboid, FileCode2,
  Folder, Gamepad2, Grid2X2, Layers3, Maximize2, MoreHorizontal,
  PanelLeftClose, Play, Plus, Search, Settings2, ShieldCheck, Sparkles,
  Square, Terminal, Undo2, Redo2, Pause, X, Trash2, Server
} from 'lucide-react';

type Tab = 'Inicio' | 'Modelo' | 'Prueba' | 'Vista';
type ServiceName = 'Workspace' | 'Players' | 'Lighting' | 'ReplicatedStorage' | 'ServerStorage' | 'ServerScriptService' | 'StarterGui' | 'StarterPlayer' | 'SoundService' | 'TextChatService';
type SceneObject = {
  id: number; name: string; className: string; parent: ServiceName;
  position: [number, number, number]; size: [number, number, number]; rotation: [number, number, number];
  color: string; transparency: number;
};
const services: ServiceName[] = ['Workspace','Players','Lighting','ReplicatedStorage','ServerStorage','ServerScriptService','StarterGui','StarterPlayer','SoundService','TextChatService'];
const initialObjects: SceneObject[] = [
  {id:1,name:'Baseplate',className:'Part',parent:'Workspace',position:[0,0,0],size:[512,1,512],rotation:[0,0,0],color:'#48a879',transparency:0},
  {id:2,name:'SpawnLocation',className:'SpawnLocation',parent:'Workspace',position:[0,1,0],size:[6,1,6],rotation:[0,0,0],color:'#7770dc',transparency:0},
  {id:3,name:'Camera',className:'Camera',parent:'Workspace',position:[0,5,12],size:[1,1,1],rotation:[0,0,0],color:'#8b91a4',transparency:1},
];
type TransformMode = 'translate' | 'rotate' | 'scale';
type ThreeViewportProps = {
  objects: SceneObject[];
  selected: string;
  onSelect: (id: string) => void;
  onTransform: (id: number, patch: Partial<SceneObject>) => void;
};
function ThreeViewport({objects,selected,onSelect,onTransform}:ThreeViewportProps) {
  const hostRef=useRef<HTMLDivElement>(null);
  const sceneRef=useRef<THREE.Scene|null>(null);
  const cameraRef=useRef<THREE.PerspectiveCamera|null>(null);
  const rendererRef=useRef<THREE.WebGLRenderer|null>(null);
  const orbitRef=useRef<OrbitControls|null>(null);
  const transformRef=useRef<TransformControls|null>(null);
  const meshesRef=useRef<Map<number,THREE.Mesh>>(new Map());
  const callbacksRef=useRef({onSelect,onTransform});
  const objectsRef=useRef(objects);objectsRef.current=objects;
  const [mode,setMode]=useState<TransformMode>('translate');
  useEffect(()=>{callbacksRef.current={onSelect,onTransform};},[onSelect,onTransform]);
  useEffect(()=>{
    const host=hostRef.current;if(!host)return;
    const scene=new THREE.Scene();scene.background=new THREE.Color('#87b9df');scene.fog=new THREE.Fog('#87b9df',260,850);
    const camera=new THREE.PerspectiveCamera(55,1,0.1,2000);camera.position.set(34,28,42);camera.lookAt(0,2,0);
    const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.setSize(host.clientWidth,host.clientHeight);renderer.domElement.className='three-canvas';host.appendChild(renderer.domElement);
    scene.add(new THREE.HemisphereLight(0xffffff,0x78906b,2));
    const sun=new THREE.DirectionalLight(0xffffff,2.1);sun.position.set(-45,90,35);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);scene.add(sun);
    const grid=new THREE.GridHelper(512,128,0x647b8c,0x9baeb9);grid.position.y=0.006;scene.add(grid);
    const axes=new THREE.AxesHelper(8);axes.position.y=0.02;scene.add(axes);
    const orbit=new OrbitControls(camera,renderer.domElement);orbit.enableDamping=true;orbit.dampingFactor=0.07;orbit.target.set(0,2,0);orbit.maxPolarAngle=Math.PI*0.49;orbit.minDistance=3;orbit.maxDistance=700;
    const transform=new TransformControls(camera,renderer.domElement);transform.setMode('translate');scene.add(transform.getHelper());
    transform.addEventListener('dragging-changed',(event)=>{orbit.enabled=!(event as unknown as {value:boolean}).value;});
    transform.addEventListener('mouseUp',()=>{
      const item=transform.object;if(!item)return;
      const id=Number(item.userData.objectId);const data=objectsRef.current.find(o=>o.id===id);if(!data)return;
      callbacksRef.current.onTransform(id,{position:[Number(item.position.x.toFixed(2)),Number(item.position.y.toFixed(2)),Number(item.position.z.toFixed(2))],size:[Number((data.size[0]*item.scale.x).toFixed(2)),Number((data.size[1]*item.scale.y).toFixed(2)),Number((data.size[2]*item.scale.z).toFixed(2))],rotation:[Number(THREE.MathUtils.radToDeg(item.rotation.x).toFixed(1)),Number(THREE.MathUtils.radToDeg(item.rotation.y).toFixed(1)),Number(THREE.MathUtils.radToDeg(item.rotation.z).toFixed(1))]});
      item.scale.set(1,1,1);
    });
    const raycaster=new THREE.Raycaster();const pointer=new THREE.Vector2();
    const pick=(event:PointerEvent)=>{if(transform.dragging)return;const rect=renderer.domElement.getBoundingClientRect();pointer.x=((event.clientX-rect.left)/rect.width)*2-1;pointer.y=-((event.clientY-rect.top)/rect.height)*2+1;raycaster.setFromCamera(pointer,camera);const hits=raycaster.intersectObjects([...meshesRef.current.values()],false);if(hits.length){const id=hits[0].object.userData.objectId;if(id!==undefined)callbacksRef.current.onSelect(String(id));}};
    renderer.domElement.addEventListener('pointerdown',pick);
    const resize=new ResizeObserver(()=>{if(!host.clientWidth||!host.clientHeight)return;camera.aspect=host.clientWidth/host.clientHeight;camera.updateProjectionMatrix();renderer.setSize(host.clientWidth,host.clientHeight);});resize.observe(host);
    let frame=0;const animate=()=>{frame=requestAnimationFrame(animate);orbit.update();renderer.render(scene,camera);};animate();
    sceneRef.current=scene;cameraRef.current=camera;rendererRef.current=renderer;orbitRef.current=orbit;transformRef.current=transform;
    return()=>{cancelAnimationFrame(frame);resize.disconnect();renderer.domElement.removeEventListener('pointerdown',pick);transform.detach();transform.dispose();orbit.dispose();renderer.dispose();renderer.domElement.remove();scene.clear();sceneRef.current=null;cameraRef.current=null;rendererRef.current=null;orbitRef.current=null;transformRef.current=null;meshesRef.current.clear();};
  },[]);
  useEffect(()=>{
    const scene=sceneRef.current,transform=transformRef.current;if(!scene||!transform)return;
    transform.detach();for(const mesh of meshesRef.current.values()){scene.remove(mesh);mesh.geometry.dispose();const material=mesh.material;if(Array.isArray(material))material.forEach(m=>m.dispose());else material.dispose();}meshesRef.current.clear();
    for(const obj of objects){
      if(obj.className==='Folder'||obj.className==='Script'||obj.className==='Camera')continue;
      const geometry=new THREE.BoxGeometry(1,1,1);
      const material=new THREE.MeshStandardMaterial({color:obj.color,transparent:obj.transparency>0,opacity:1-obj.transparency,roughness:0.78});
      const mesh=new THREE.Mesh(geometry,material);mesh.name=obj.name;mesh.userData.objectId=obj.id;mesh.position.set(...obj.position);mesh.rotation.set(THREE.MathUtils.degToRad(obj.rotation[0]),THREE.MathUtils.degToRad(obj.rotation[1]),THREE.MathUtils.degToRad(obj.rotation[2]));mesh.scale.set(...obj.size);mesh.castShadow=true;mesh.receiveShadow=true;
      if(obj.className==='Baseplate'){mesh.position.y=obj.position[1]-0.5;mesh.receiveShadow=true;}
      if(obj.className==='SpawnLocation'){mesh.position.y=obj.position[1]+0.55;}
      scene.add(mesh);meshesRef.current.set(obj.id,mesh);
    }
    const active=meshesRef.current.get(Number(selected));if(active){transform.attach(active);transform.setMode(mode);}
  },[objects,selected,mode]);
  return <div className="three-viewport-host" ref={hostRef}>
    <div className="three-tools"><button className={mode==='translate'?'selected':''} onClick={()=>setMode('translate')} title="Mover (W)">Mover</button><button className={mode==='rotate'?'selected':''} onClick={()=>setMode('rotate')} title="Rotar (E)">Rotar</button><button className={mode==='scale'?'selected':''} onClick={()=>setMode('scale')} title="Escalar (R)">Escalar</button><button onClick={()=>{const c=orbitRef.current;if(c){c.target.set(0,2,0);c.update();}}}>Centrar</button></div>
    <div className="three-hint">Arrastra para orbitar · Pellizca para zoom · Toca una pieza para seleccionarla</div>
  </div>;
}

type GuiItem = {id:number;kind:'Frame'|'TextLabel'|'TextButton'|'ImageLabel';x:number;y:number;w:number;h:number;rotation:number;color:string;text:string};
function ScreenGuiEditor({onClose,log}:{onClose:()=>void;log:(message:string)=>void}) {
 const [items,setItems]=useState<GuiItem[]>([{id:1,kind:'Frame',x:25,y:25,w:50,h:45,rotation:0,color:'#343b59',text:'Panel'},{id:2,kind:'TextButton',x:34,y:43,w:32,h:12,rotation:0,color:'#8266ed',text:'BOTÓN'}]);
 const [active,setActive]=useState(2);const [next,setNext]=useState(3);const drag=useRef<{id:number;sx:number;sy:number;item:GuiItem;mode:string;handle:string}|null>(null);const canvas=useRef<HTMLDivElement>(null);
 const add=(kind:GuiItem['kind'])=>{const item:GuiItem={id:next,kind,x:35,y:35,w:30,h:14,rotation:0,color:kind==='TextButton'?'#8266ed':'#343b59',text:kind==='TextButton'?'BOTÓN':kind==='TextLabel'?'Texto nuevo':kind==='ImageLabel'?'Imagen':'Frame'};setItems(v=>[...v,item]);setActive(next);setNext(v=>v+1);log('[GUI] '+kind+' insertado en StarterGui.');};
 const begin=(e:React.PointerEvent,id:number,mode:string,handle='')=>{e.stopPropagation();e.preventDefault();const item=items.find(v=>v.id===id);if(item){setActive(id);drag.current={id,sx:e.clientX,sy:e.clientY,item:{...item},mode,handle};}};
 const move=(e:React.PointerEvent)=>{if(!drag.current||!canvas.current)return;const d=drag.current;const r=canvas.current.getBoundingClientRect();const dx=(e.clientX-d.sx)/r.width*100,dy=(e.clientY-d.sy)/r.height*100;setItems(v=>v.map(it=>{if(it.id!==d.id)return it;const n={...d.item};if(d.mode==='move'){n.x=Math.max(0,Math.min(100-n.w,n.x+dx));n.y=Math.max(0,Math.min(100-n.h,n.y+dy));}else if(d.mode==='rotate')n.rotation=d.item.rotation+dx*3;else{const h=d.handle;if(h.includes('e'))n.w=Math.max(5,d.item.w+dx);if(h.includes('s'))n.h=Math.max(5,d.item.h+dy);if(h.includes('w')){n.w=Math.max(5,d.item.w-dx);n.x=d.item.x+dx;}if(h.includes('n')){n.h=Math.max(5,d.item.h-dy);n.y=d.item.y+dy;}}return n;}));};
 const selected=items.find(v=>v.id===active);
 return <div className="gui-editor-backdrop"><div className="gui-editor"><header className="gui-editor-head"><div><b>SCREEN GUI EDITOR</b><small>Editor visual · StarterGui</small></div><button onClick={onClose}>Cerrar ✕</button></header><div className="gui-editor-layout"><aside className="gui-editor-tools"><b>INSERTAR</b>{(['Frame','TextLabel','TextButton','ImageLabel'] as const).map(k=><button key={k} onClick={()=>add(k)}>＋ {k}</button>)}<hr/><b>OBJETOS</b>{items.map(it=><button key={it.id} className={active===it.id?'active':''} onClick={()=>setActive(it.id)}>{it.kind} #{it.id}</button>)}</aside><section className="gui-editor-center"><div className="gui-device"><div className="gui-device-top">VISTA PREVIA DE PANTALLA</div><div className="gui-canvas" ref={canvas} onPointerMove={move} onPointerUp={()=>drag.current=null} onPointerCancel={()=>drag.current=null}>{items.map(it=><div key={it.id} onPointerDown={e=>begin(e,it.id,'move')} className={'gui-item '+(active===it.id?'chosen':'')} style={{left:it.x+'%',top:it.y+'%',width:it.w+'%',height:it.h+'%',background:it.color,transform:'rotate('+it.rotation+'deg)'}}>{(it.kind==='TextLabel'||it.kind==='TextButton')?it.text:null}{active===it.id&&<><span className="gui-rotate" onPointerDown={e=>begin(e,it.id,'rotate')}>↻</span>{(['nw','n','ne','e','se','s','sw','w'] as const).map(h=><span key={h} className={'gui-handle '+h} onPointerDown={e=>begin(e,it.id,'resize',h)}/>)}</>}</div>)}</div></div></section><aside className="gui-editor-properties"><b>PROPERTIES</b>{selected?<>{(selected.kind==='TextLabel'||selected.kind==='TextButton')&&<label>Texto<input value={selected.text} onChange={e=>setItems(v=>v.map(it=>it.id===active?{...it,text:e.target.value}:it))}/></label>}<label>Color<input type="color" value={selected.color} onChange={e=>setItems(v=>v.map(it=>it.id===active?{...it,color:e.target.value}:it))}/></label>{(['x','y','w','h','rotation'] as const).map(k=><label key={k}>{k.toUpperCase()}<input type="number" value={selected[k]} onChange={e=>setItems(v=>v.map(it=>it.id===active?{...it,[k]:Number(e.target.value)}:it))}/></label>)}<button className="gui-delete" onClick={()=>{setItems(v=>v.filter(it=>it.id!==active));setActive(0);}}>Eliminar objeto</button></>:<p>Selecciona un objeto.</p>}</aside></div><footer className="gui-editor-foot">Arrastra para mover · Puntos del borde para escalar · ↻ para rotar · Compatible con pantalla táctil</footer></div></div>;
}

export default function App() {
  const [tab,setTab] = useState<Tab>('Inicio');
  const [menuOpen,setMenuOpen] = useState<Tab|null>(null);
  const [guiEditorOpen,setGuiEditorOpen] = useState(false);
  const [objects,setObjects] = useState<SceneObject[]>(initialObjects);
  const [selected,setSelected] = useState<string>('Workspace');
  const [selectedService,setSelectedService] = useState<ServiceName>('Workspace');
  const [playing,setPlaying] = useState(false);
  const [paused,setPaused] = useState(false);
  const [explorerOpen,setExplorerOpen] = useState(true);
  const [propertiesOpen,setPropertiesOpen] = useState(true);
  const [servicesOpen,setServicesOpen] = useState(true);
  const [outputOpen,setOutputOpen] = useState(false);
  const [commandOpen,setCommandOpen] = useState(false);
  const [command,setCommand] = useState('');
  const [search,setSearch] = useState('');
  const [logs,setLogs] = useState<string[]>(['[NEMESIS] Escena local inicializada.','[INFO] Sistema de objetos V1.1 listo.']);
  const [notice,setNotice] = useState('Editor local listo');
  const [nextId,setNextId] = useState(4);
  const selectedObject = objects.find(o=>String(o.id)===selected);
  const visibleObjects = useMemo(()=>objects.filter(o=>o.parent===selectedService && o.name.toLowerCase().includes(search.toLowerCase())),[objects,selectedService,search]);
  const log = (message:string) => setLogs(old=>[...old,message]);
  const addObject = (className:'Part'|'Folder'|'Script'|'Model') => {
    const id=nextId;
    const name=className==='Part'?'Part':className==='Folder'?'Folder':className==='Script'?'Script':'Model';
    const obj:SceneObject={id,name: name+(objects.filter(o=>o.className===className).length+1),className,parent:selectedService,position:[0,3,0],size:[4,1,4],rotation:[0,0,0],color:'#9274ff',transparency:0};
    setObjects(old=>[...old,obj]); setNextId(id+1); setSelected(String(id));
    log('[INSERT] '+obj.name+' añadido a '+selectedService+'.'); setNotice(obj.name+' creado');
  };
  const updateSelected=(patch:Partial<SceneObject>)=>{
    if(!selectedObject)return;
    setObjects(old=>old.map(o=>o.id===selectedObject.id?{...o,...patch}:o));
  };
  const updateVector=(key:'position'|'size'|'rotation',index:number,value:string)=>{
    if(!selectedObject)return;
    const parsed=Number(value); if(!Number.isFinite(parsed))return;
    const next=[...selectedObject[key]] as [number,number,number]; next[index]=parsed;
    updateSelected({[key]:next});
  };
  const deleteSelected=()=>{
    if(!selectedObject)return;
    log('[DELETE] '+selectedObject.name+' eliminado.'); setObjects(old=>old.filter(o=>o.id!==selectedObject.id)); setSelected(selectedService); setNotice('Objeto eliminado');
  };
  const startPlay=()=>{setPlaying(true);setPaused(false);setOutputOpen(true);log('[PLAY] Vista previa local iniciada. No ejecuta el motor oficial de Roblox.');setNotice('Vista previa iniciada');};
  const stopPlay=()=>{setPlaying(false);setPaused(false);log('[STOP] Vista previa detenida.');setNotice('Vista previa detenida');};
  const runCommand=()=>{
    const value=command.trim(); if(!value)return;
    const lower=value.toLowerCase();
    log('> '+value);
    const selectedNow=objects.find(o=>String(o.id)===selected);
    if(lower==='help'||lower==='ayuda'){
      log('[HELP] add part | add folder | add script | add model | delete | duplicate | clear | play | stop | show explorer/properties/services/output | hide explorer/properties/services/output | select nombre | rename nombre | move x y z | size x y z | color #hex | transparency 0-1');
    } else if(lower==='clear'){setLogs([]);}
    else if(lower==='add part'){addObject('Part');}
    else if(lower==='add folder'){addObject('Folder');}
    else if(lower==='add script'){addObject('Script');}
    else if(lower==='add model'){addObject('Model');}
    else if(lower==='delete'){if(selectedNow)deleteSelected();else log('[WARN] Selecciona un objeto primero.');}
    else if(lower==='duplicate'){
      if(selectedNow){const id=nextId;const copy={...selectedNow,id,name:selectedNow.name+'Copy'};setObjects(old=>[...old,copy]);setNextId(id+1);setSelected(String(id));log('[INSERT] '+copy.name+' duplicado.');}
      else log('[WARN] Selecciona un objeto primero.');
    } else if(lower==='play'){startPlay();}
    else if(lower==='stop'){stopPlay();}
    else if(lower.startsWith('show ')||lower.startsWith('hide ')){
      const [verb,target]=lower.split(/\\s+/,2);const open=verb==='show';
      if(target==='explorer')setExplorerOpen(open);
      else if(target==='properties')setPropertiesOpen(open);
      else if(target==='services')setServicesOpen(open);
      else if(target==='output')setOutputOpen(open);
      else if(target==='command')setCommandOpen(open);
      else log('[WARN] Panel desconocido: '+target);
    } else if(lower.startsWith('select ')){
      const name=value.slice(7).trim().toLowerCase();const found=objects.find(o=>o.name.toLowerCase()===name);
      if(found){setSelected(String(found.id));setSelectedService(found.parent);log('[SELECT] '+found.name+' seleccionado.');}
      else log('[WARN] No existe un objeto llamado '+name+'.');
    } else if(lower.startsWith('rename ')){
      if(selectedNow){const name=value.slice(7).trim();if(name){setObjects(old=>old.map(o=>o.id===selectedNow.id?{...o,name}:o));log('[EDIT] Nombre cambiado a '+name+'.');}}
      else log('[WARN] Selecciona un objeto primero.');
    } else if(lower.startsWith('move ')||lower.startsWith('size ')){
      if(!selectedNow)log('[WARN] Selecciona un objeto primero.');
      else {const parts=value.split(/\\s+/).slice(1).map(Number);if(parts.length!==3||parts.some(n=>!Number.isFinite(n)))log('[ERROR] Usa tres números: '+(lower.startsWith('move')?'move x y z':'size x y z'));
      else if(lower.startsWith('move')){setObjects(old=>old.map(o=>o.id===selectedNow.id?{...o,position:parts as [number,number,number]}:o));log('[EDIT] Posición actualizada.');}
      else {setObjects(old=>old.map(o=>o.id===selectedNow.id?{...o,size:parts as [number,number,number]}:o));log('[EDIT] Tamaño actualizado.');}}
    } else if(lower.startsWith('color ')){
      if(selectedNow){const color=value.slice(6).trim();if(/^#[0-9a-f]{6}$/i.test(color)){updateSelected({color});log('[EDIT] Color actualizado.');}else log('[ERROR] Usa formato hexadecimal, por ejemplo #ff8800.');}
      else log('[WARN] Selecciona un objeto primero.');
    } else if(lower.startsWith('transparency ')){
      const amount=Number(value.slice(13));if(selectedNow&&Number.isFinite(amount)&&amount>=0&&amount<=1){updateSelected({transparency:amount});log('[EDIT] Transparencia actualizada.');}else log('[ERROR] Usa un valor de 0 a 1 y selecciona un objeto.');
    } else log('[ERROR] Comando no reconocido. Escribe help para ver los comandos.');
    setCommand('');
  };
  const menuItems:Record<Tab,{label:string;action:()=>void}[]> = {
    Inicio:[
      {label:'Insertar Part',action:()=>addObject('Part')},{label:'Insertar Folder',action:()=>addObject('Folder')},{label:'Insertar Script',action:()=>addObject('Script')},{label:'Mostrar Output',action:()=>setOutputOpen(true)},{label:'Command Bar',action:()=>setCommandOpen(true)}
    ],
    Modelo:[
      {label:'Crear Part',action:()=>addObject('Part')},{label:'Crear Model',action:()=>addObject('Model')},{label:'Duplicar seleccionado',action:()=>{if(selectedObject){const id=nextId;setObjects(old=>[...old,{...selectedObject,id,name:selectedObject.name+'Copy'}]);setNextId(id+1);setSelected(String(id));log('[INSERT] Objeto duplicado.');}else log('[WARN] Selecciona un objeto.');}},{label:'Eliminar seleccionado',action:deleteSelected}
    ],
    Prueba:[
      {label:'Iniciar Play',action:startPlay},{label:'Pausar / Reanudar',action:()=>{if(playing){setPaused(v=>!v);log(paused?'[PLAY] Reanudado.':'[PAUSE] Vista previa pausada.');}else log('[WARN] Inicia Play primero.');}},{label:'Detener prueba',action:stopPlay}
    ],
    Vista:[
      {label:'Alternar Explorer',action:()=>setExplorerOpen(v=>!v)},{label:'Alternar Properties',action:()=>setPropertiesOpen(v=>!v)},{label:'Alternar Services',action:()=>setServicesOpen(v=>!v)},{label:'Alternar Output',action:()=>setOutputOpen(v=>!v)},{label:'Alternar Command Bar',action:()=>setCommandOpen(v=>!v)}
    ]
  };
  const chooseMenuItem=(action:()=>void)=>{action();setMenuOpen(null);};
  return <div className="app-shell">
    <header className="topbar">
      <div className="brand"><div className="brand-mark"><Cuboid size={20}/></div><div><b>NEMESIS <span>STUDIO</span></b><small>MOBILE EDITION <i>V1.2</i></small></div></div>
      <div className="top-center"><span className="project-dot"/><span>Proyecto sin título</span><ChevronDown size={14}/><span className="saved">Sesión local</span></div>
      <div className="top-actions"><button className="icon-btn" title="Deshacer (próximamente)"><Undo2 size={17}/></button><button className="icon-btn" title="Rehacer (próximamente)"><Redo2 size={17}/></button><span className="top-divider"/><button className="icon-btn" title="Ayuda"><CircleHelp size={17}/></button><div className="avatar">N</div></div>
    </header>
    <nav className="ribbon">
      <div className="ribbon-tabs">{(['Inicio','Modelo','Prueba','Vista'] as Tab[]).map((name,i)=><button key={name} className={tab===name?'ribbon-tab active':'ribbon-tab'} onClick={()=>{setTab(name);setMenuOpen(menuOpen===name?null:name);}}>{[<Grid2X2 size={15}/>,<Cuboid size={15}/>,<Gamepad2 size={15}/>,<Layers3 size={15}/>][i]}{name}<ChevronDown size={11}/></button>)}</div>
      <div className="ribbon-tools">
        <button className="tool-btn" onClick={()=>addObject('Part')}><Plus size={16}/> Insertar Part</button>
        <button className="tool-btn" onClick={()=>setCommandOpen(v=>!v)}><Terminal size={16}/> Comandos</button>
        <button className="tool-btn" onClick={()=>setOutputOpen(v=>!v)}><Activity size={16}/> Output</button>
        <div className="ribbon-spacer"/>
        {!playing?<button className="play-btn" onClick={startPlay}><Play size={15} fill="currentColor"/> Play</button>:<><button className="tool-btn" onClick={()=>{setPaused(v=>!v);log(paused?'[PLAY] Reanudado.':'[PAUSE] Vista previa pausada.')}}>{paused?<Play size={15}/>:<Pause size={15}/>} {paused?'Reanudar':'Pausar'}</button><button className="stop-btn" onClick={stopPlay}><Square size={14} fill="currentColor"/> Stop</button></>}
      </div>
    </nav>
    {menuOpen&&<div className="ribbon-menu"><div className="ribbon-menu-title">{menuOpen}</div>{menuItems[menuOpen].map(item=><button key={item.label} onClick={()=>chooseMenuItem(item.action)}>{item.label}</button>)}</div>}
    <main className="workspace">
      {explorerOpen&&<aside className="side-panel explorer">
        <div className="panel-heading"><div><PanelLeftClose size={15}/><b>EXPLORER</b></div><button className="mini-btn" onClick={()=>setExplorerOpen(false)}><X size={14}/></button></div>
        <div className="search-wrap"><Search size={14}/><input placeholder="Buscar objetos..." value={search} onChange={e=>setSearch(e.target.value)}/></div>
        <div className="tree-root"><ChevronDown size={14}/><Cuboid size={15}/><b>NemesisProject</b><span className="tree-count">{objects.length}</span></div>
        <div className="tree-list">{services.map(service=><div key={service}>
          <button className={selected===service?'tree-item selected service-item':'tree-item service-item'} onClick={()=>{setSelectedService(service);setSelected(service);}}><Server size={14}/><span>{service}</span><span className="tree-count">{objects.filter(o=>o.parent===service).length}</span></button>
          {selectedService===service&&visibleObjects.map(obj=><button key={obj.id} className={selected===String(obj.id)?'tree-item selected':'tree-item'} style={{paddingLeft:29}} onClick={()=>setSelected(String(obj.id))}>{obj.className==='Script'?<FileCode2 size={14}/>:obj.className==='Folder'?<Folder size={14}/>:<Box size={14}/>}<span>{obj.name}</span></button>)}
        </div>)}</div>
        <div className="explorer-actions"><button onClick={()=>addObject('Part')}><Plus size={13}/> Part</button><button onClick={()=>addObject('Folder')}><Folder size={13}/> Folder</button><button onClick={()=>addObject('Script')}><FileCode2 size={13}/> Script</button></div>
        <div className="panel-bottom"><span className="online-dot"/> Escena local <span className="muted">•</span> {objects.length} objetos</div>
      </aside>}
      <section className="center-stage">
        <div className="viewport-toolbar"><div className="view-label"><span className="live-dot"/><b>VISTA 3D</b><span className="muted">/</span> Escena local</div><div className="view-controls"><button className="mini-btn gui-open-btn" onClick={()=>setGuiEditorOpen(true)} title="Editor de ScreenGui">GUI</button><button className="mini-btn" onClick={()=>setServicesOpen(v=>!v)} title="Services"><Server size={15}/></button><button className="mini-btn" onClick={()=>setNotice('Vista centrada en la escena')}><Maximize2 size={15}/></button><button className="mini-btn" onClick={()=>setOutputOpen(v=>!v)}><MoreHorizontal size={16}/></button></div></div>
        <div className="viewport">
          <ThreeViewport objects={objects} selected={selected} onSelect={(id)=>{const found=objects.find(o=>String(o.id)===id);if(found){setSelected(id);setSelectedService(found.parent);}}} onTransform={(id,patch)=>setObjects(old=>old.map(o=>o.id===id?{...o,...patch}:o))}/>
          {playing&&<div className="play-overlay"><span className="play-pulse"/>{paused?'VISTA PREVIA PAUSADA':'VISTA PREVIA ACTIVA'}</div>}
          <div className="viewport-empty-note"><Sparkles size={14}/> {selectedObject?selectedObject.name+' seleccionado':'Selecciona un objeto en Explorer'}</div>
        </div>
        <div className="bottom-dock"><button className={outputOpen?'dock-tab active':'dock-tab'} onClick={()=>setOutputOpen(v=>!v)}><Terminal size={14}/> Output</button><button className={commandOpen?'dock-tab active':'dock-tab'} onClick={()=>setCommandOpen(v=>!v)}><Command size={14}/> Command Bar</button><div className="dock-spacer"/><span className="status-text"><ShieldCheck size={13}/> Sistema local</span></div>
        {outputOpen&&<div className="output-panel"><div className="output-head"><b><Terminal size={14}/> OUTPUT</b><button className="mini-btn" onClick={()=>setLogs([])}>Limpiar</button><button className="mini-btn" onClick={()=>setOutputOpen(false)}><X size={14}/></button></div><div className="log-lines">{logs.map((line,i)=><div key={i} className="log-line">{line}</div>)}</div></div>}
        {commandOpen&&<div className="command-panel"><Command size={16}/><input value={command} onChange={e=>setCommand(e.target.value)} onKeyDown={e=>e.key==='Enter'&&runCommand()} placeholder="add part · add folder · clear"/><button onClick={runCommand}>Ejecutar</button><button className="mini-btn" onClick={()=>setCommandOpen(false)}><X size={14}/></button></div>}
      </section>
      {servicesOpen&&<aside className="side-panel services-panel"><div className="panel-heading"><div><Server size={15}/><b>SERVICES</b></div><button className="mini-btn" onClick={()=>setServicesOpen(false)}><X size={14}/></button></div><div className="services-list">{services.map(service=><div key={service}><button className={selectedService===service?'service-row active':'service-row'} onClick={()=>{setSelectedService(service);setSelected(service);}}><Server size={14}/><span>{service}</span><ChevronDown size={12}/></button>{selectedService===service&&<div className="service-insert">{(service==='Workspace'?['Part','Model','Folder','Script']:service==='StarterGui'?['ScreenGui','Frame','TextLabel','TextButton','ImageLabel','LocalScript']:service==='ServerScriptService'?['Script','ModuleScript']:service==='ReplicatedStorage'||service==='ServerStorage'?['Folder','Model','RemoteEvent','RemoteFunction','ModuleScript']:['Folder','Script']).map(kind=><button key={kind} onClick={()=>addObject(kind)}>＋ {kind}</button>)}</div>}</div>)}</div><div className="service-foot">Servicios simulados del editor local</div></aside>}
      {propertiesOpen&&<aside className="side-panel properties">
        <div className="panel-heading"><div><Settings2 size={15}/><b>PROPERTIES</b></div><button className="mini-btn" onClick={()=>setPropertiesOpen(false)}><X size={14}/></button></div>
        {selectedObject?<><div className="selected-card"><div className="selected-icon"><Box size={19}/></div><div><b>{selectedObject.name}</b><small>{selectedObject.className}</small></div><button className="mini-btn danger-btn" onClick={deleteSelected} title="Eliminar"><Trash2 size={14}/></button></div>
          <div className="property-section"><div className="section-title">GENERAL <ChevronDown size={13}/></div><label className="edit-property">Name<input value={selectedObject.name} onChange={e=>updateSelected({name:e.target.value})}/></label><div className="property-row"><span>ClassName</span><strong>{selectedObject.className}</strong></div><div className="property-row"><span>Parent</span><strong>{selectedObject.parent}</strong></div></div>
          <div className="property-section"><div className="section-title">TRANSFORM <ChevronDown size={13}/></div>{(['position','rotation','size'] as const).map(key=><div className="property-row stacked" key={key}><span>{key==='position'?'Position':key==='rotation'?'Rotation (°)':'Size'}</span><div className="vector-values">{selectedObject[key].map((v,i)=><input aria-label={key+' '+i} key={i} type="number" step="0.1" value={v} onChange={e=>updateVector(key,i,e.target.value)}/>)}</div></div>)}</div>
          <div className="property-section"><div className="section-title">APPEARANCE <ChevronDown size={13}/></div><label className="edit-property color-edit">Color<input type="color" value={selectedObject.color} onChange={e=>updateSelected({color:e.target.value})}/></label><label className="edit-property">Transparency <input type="number" min="0" max="1" step="0.1" value={selectedObject.transparency} onChange={e=>updateSelected({transparency:Math.max(0,Math.min(1,Number(e.target.value)))})}/></label></div>
        </>:<div className="empty-properties"><Settings2 size={23}/><b>{selected}</b><span>Servicio del editor. Selecciona un objeto para editar sus propiedades.</span></div>}
      </aside>}
    </main>
    {guiEditorOpen&&<ScreenGuiEditor onClose={()=>setGuiEditorOpen(false)} log={log}/>}
    <footer className="statusbar"><span><span className="online-dot"/> {notice}</span><span>NEMESIS ENGINE <b>LOCAL EDITOR</b></span><span>100%</span></footer>
    <div className="mobile-panel-toggles"><button onClick={()=>setExplorerOpen(v=>!v)}><PanelLeftClose size={16}/> Explorer</button><button onClick={()=>setServicesOpen(v=>!v)}><Server size={16}/> Services</button><button onClick={()=>setPropertiesOpen(v=>!v)}><Settings2 size={16}/> Properties</button></div>
  </div>;
}
