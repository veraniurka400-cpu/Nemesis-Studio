import { useMemo, useState } from 'react';
import {
  Activity, Box, ChevronDown, ChevronRight, CircleHelp, Code2, Command,
  Cuboid, FileCode2, Folder, Gamepad2, Grid2X2, Layers3, Maximize2,
  MoreHorizontal, PanelLeftClose, Play, Plus, Search, Settings2, ShieldCheck,
  Sparkles, Square, Terminal, Undo2, Redo2, Pause, X, Zap
} from 'lucide-react';

type Tab = 'Inicio' | 'Modelo' | 'Prueba' | 'Vista';
type ExplorerItem = { name: string; kind: 'folder' | 'part' | 'script'; depth: number; color?: string };

const initialItems: ExplorerItem[] = [
  { name: 'Workspace', kind: 'folder', depth: 0 },
  { name: 'Camera', kind: 'part', depth: 1 },
  { name: 'Baseplate', kind: 'part', depth: 1, color: 'green' },
  { name: 'SpawnLocation', kind: 'part', depth: 1, color: 'purple' },
  { name: 'Lighting', kind: 'folder', depth: 0 },
  { name: 'ReplicatedStorage', kind: 'folder', depth: 0 },
  { name: 'ServerScriptService', kind: 'folder', depth: 0 },
  { name: 'StarterGui', kind: 'folder', depth: 0 },
];

export default function App() {
  const [tab, setTab] = useState<Tab>('Inicio');
  const [selected, setSelected] = useState('Workspace');
  const [playing, setPlaying] = useState(false);
  const [paused, setPaused] = useState(false);
  const [explorerOpen, setExplorerOpen] = useState(true);
  const [propertiesOpen, setPropertiesOpen] = useState(true);
  const [outputOpen, setOutputOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [command, setCommand] = useState('');
  const [logs, setLogs] = useState<string[]>(['[NEMESIS] Entorno preparado.', '[INFO] Vista previa local lista.']);
  const [search, setSearch] = useState('');
  const [notice, setNotice] = useState('Bienvenido a tu espacio de creación');
  const items = useMemo(() => initialItems.filter(item => item.name.toLowerCase().includes(search.toLowerCase())), [search]);

  const log = (message: string) => setLogs(old => [...old, message]);
  const runCommand = () => {
    const value = command.trim();
    if (!value) return;
    log(`> ${value}`);
    log('[INFO] La barra de comandos V1 acepta comandos internos; el intérprete completo llegará en una actualización.');
    setCommand('');
  };
  const startPlay = () => {
    setPlaying(true); setPaused(false); setOutputOpen(true);
    log('[PLAY] Vista previa de NEMESIS iniciada. No es todavía el motor oficial de Roblox.');
    setNotice('Vista previa iniciada');
  };
  const stopPlay = () => {
    setPlaying(false); setPaused(false); log('[STOP] Vista previa detenida.'); setNotice('Vista previa detenida');
  };

  return <div className="app-shell">
    <header className="topbar">
      <div className="brand"><div className="brand-mark"><Cuboid size={20}/></div><div><b>NEMESIS <span>STUDIO</span></b><small>MOBILE EDITION <i>V1.0</i></small></div></div>
      <div className="top-center"><span className="project-dot"/><span>Proyecto sin título</span><ChevronDown size={14}/><span className="saved">Guardado local</span></div>
      <div className="top-actions"><button className="icon-btn" title="Deshacer"><Undo2 size={17}/></button><button className="icon-btn" title="Rehacer"><Redo2 size={17}/></button><span className="top-divider"/><button className="icon-btn" title="Ayuda"><CircleHelp size={17}/></button><div className="avatar">N</div></div>
    </header>

    <nav className="ribbon">
      <div className="ribbon-tabs">{(['Inicio','Modelo','Prueba','Vista'] as Tab[]).map((name, i) => <button key={name} className={tab===name?'ribbon-tab active':'ribbon-tab'} onClick={()=>setTab(name)}>{[<Grid2X2 size={15}/>,<Cuboid size={15}/>,<Gamepad2 size={15}/>,<Layers3 size={15}/>][i]}{name}</button>)}</div>
      <div className="ribbon-tools">
        <button className="tool-btn" onClick={()=>setNotice('Panel de inserción disponible próximamente')}><Plus size={16}/> Insertar</button>
        <button className="tool-btn" onClick={()=>setCommandOpen(v=>!v)}><Terminal size={16}/> Comandos</button>
        <button className="tool-btn" onClick={()=>setOutputOpen(v=>!v)}><Activity size={16}/> Output</button>
        <div className="ribbon-spacer"/>
        {!playing ? <button className="play-btn" onClick={startPlay}><Play size={15} fill="currentColor"/> Play</button> : <><button className="tool-btn" onClick={()=>{setPaused(v=>!v);log(paused?'[PLAY] Reanudado.':'[PAUSE] Vista previa pausada.')}}>{paused?<Play size={15}/>:<Pause size={15}/>} {paused?'Reanudar':'Pausar'}</button><button className="stop-btn" onClick={stopPlay}><Square size={14} fill="currentColor"/> Stop</button></>}
      </div>
    </nav>

    <main className="workspace">
      {explorerOpen && <aside className="side-panel explorer">
        <div className="panel-heading"><div><PanelLeftClose size={15}/><b>EXPLORER</b></div><button className="mini-btn" onClick={()=>setExplorerOpen(false)}><X size={14}/></button></div>
        <div className="search-wrap"><Search size={14}/><input placeholder="Buscar objetos..." value={search} onChange={e=>setSearch(e.target.value)}/></div>
        <div className="tree-root"><ChevronDown size={14}/><Box size={15}/><b>NemesisProject</b><span className="tree-count">8</span></div>
        <div className="tree-list">{items.map(item=><button key={item.name} onClick={()=>setSelected(item.name)} className={selected===item.name?'tree-item selected':'tree-item'} style={{paddingLeft:14+item.depth*16}}>{item.kind==='folder'?<Folder size={15} className="folder-icon"/>:item.kind==='script'?<FileCode2 size={15}/>:<Box size={15} className={item.color==='green'?'green-icon':item.color==='purple'?'purple-icon':''}/>}<span>{item.name}</span></button>)}</div>
        <div className="panel-bottom"><span className="online-dot"/> Escena local <span className="muted">•</span> 8 objetos</div>
      </aside>}

      <section className="center-stage">
        <div className="viewport-toolbar"><div className="view-label"><span className="live-dot"/><b>VISTA 3D</b><span className="muted">/</span> Perspectiva</div><div className="view-controls"><button className="mini-btn"><Grid2X2 size={15}/></button><button className="mini-btn"><Maximize2 size={15}/></button><button className="mini-btn"><MoreHorizontal size={16}/></button></div></div>
        <div className="viewport">
          <div className="viewport-glow"/><div className="axis axis-x"/><div className="axis axis-z"/>
          <div className="grid-floor"><div className="grid-cross"/></div>
          <div className="scene-placeholder"><div className="cube-outer"><div className="cube-face front"/><div className="cube-face side"/><div className="cube-face top"/></div><div className="cube-shadow"/></div>
          <div className="viewport-hint"><span className="hint-key">W</span><span className="hint-key">A</span><span className="hint-key">S</span><span className="hint-key">D</span><span className="hint-text">Controles de cámara — próximamente</span></div>
          {playing && <div className="play-overlay"><span className="play-pulse"/>{paused?'VISTA PREVIA PAUSADA':'VISTA PREVIA ACTIVA'}</div>}
          <div className="viewport-empty-note"><Sparkles size={14}/> Tu mundo comienza aquí</div>
        </div>
        <div className="bottom-dock">
          <button className={outputOpen?'dock-tab active':'dock-tab'} onClick={()=>setOutputOpen(v=>!v)}><Terminal size={14}/> Output</button>
          <button className={commandOpen?'dock-tab active':'dock-tab'} onClick={()=>setCommandOpen(v=>!v)}><Command size={14}/> Command Bar</button>
          <div className="dock-spacer"/><span className="status-text"><ShieldCheck size={13}/> Sistema estable</span>
        </div>
        {outputOpen && <div className="output-panel"><div className="output-head"><b><Terminal size={14}/> OUTPUT</b><button className="mini-btn" onClick={()=>setLogs([])}>Limpiar</button><button className="mini-btn" onClick={()=>setOutputOpen(false)}><X size={14}/></button></div><div className="log-lines">{logs.map((line,i)=><div key={i} className="log-line">{line}</div>)}</div></div>}
        {commandOpen && <div className="command-panel"><Command size={16}/><input value={command} onChange={e=>setCommand(e.target.value)} onKeyDown={e=>e.key==='Enter'&&runCommand()} placeholder="Escribe un comando interno..." autoFocus/><button onClick={runCommand}>Ejecutar</button><button className="mini-btn" onClick={()=>setCommandOpen(false)}><X size={14}/></button></div>}
      </section>

      {propertiesOpen && <aside className="side-panel properties">
        <div className="panel-heading"><div><Settings2 size={15}/><b>PROPERTIES</b></div><button className="mini-btn" onClick={()=>setPropertiesOpen(false)}><X size={14}/></button></div>
        <div className="selected-card"><div className="selected-icon"><Box size={19}/></div><div><b>{selected}</b><small>{selected==='Workspace'?'Servicio':'Objeto de escena'}</small></div></div>
        <div className="property-section"><div className="section-title">GENERAL <ChevronDown size={13}/></div><div className="property-row"><span>Name</span><strong>{selected}</strong></div><div className="property-row"><span>ClassName</span><strong>{selected==='Workspace'?'Workspace':'Part'}</strong></div><div className="property-row"><span>Parent</span><strong>NemesisProject</strong></div></div>
        <div className="property-section"><div className="section-title">TRANSFORM <ChevronDown size={13}/></div>{['Position','Rotation','Scale'].map((label,i)=><div className="property-row stacked" key={label}><span>{label}</span><div className="vector-values"><em>{i===0?'0.00':'0°'}</em><em>{i===0?'0.00':'0°'}</em><em>{i===0?'0.00':'0°'}</em></div></div>)}</div>
        <div className="property-note"><Zap size={14}/> Inspector visual inicial. Edición real de propiedades en próxima fase.</div>
      </aside>}
    </main>
    <footer className="statusbar"><span><span className="online-dot"/> {notice}</span><span> NEMESIS ENGINE <b>PREVIEW</b></span><span>100%</span></footer>
    <div className="mobile-panel-toggles"><button onClick={()=>setExplorerOpen(v=>!v)}><PanelLeftClose size={16}/> Explorer</button><button onClick={()=>setPropertiesOpen(v=>!v)}><Settings2 size={16}/> Properties</button></div>
  </div>;
}
