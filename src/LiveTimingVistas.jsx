import { useEffect, useState } from 'react';
import LiveTiming from './LiveTiming';

const URL_SCRIPT = 'https://script.google.com/macros/s/AKfycbxASsDLnkR_pc0f0pJWAqQhtCssKcZlEFq26z40mc8Mpt8CjP2MPcpgXFofD9O1pv8/exec';
const PENALIZACION_DNF_MS = 30000;
const PE = ['pe1', 'pe2', 'pe3', 'pe4'];

const aMs = (v) => {
  const m = String(v ?? '').trim().replace(',', '.').match(/^(?:(\d+):)?(\d+(?:\.\d+)?)$/);
  return m ? Math.round((Number(m[1] || 0) * 60 + Number(m[2])) * 1000) || null : null;
};
const tiempo = (ms) => ms === null ? '--:--.---'
  : `${String(Math.floor(ms / 60000)).padStart(2, '0')}:${((ms % 60000) / 1000).toFixed(3).padStart(6, '0')}`;

// Un rally = pista + fecha (la fecha viene dentro del rallyid)
const rallyDe = (f) => {
  const fecha = String(f.rallyid || '').match(/_(\d{4})(\d{2})(\d{2})_/);
  return `${String(f.track || 'SIN PISTA').trim()}${fecha ? ` • ${fecha[3]}/${fecha[2]}/${fecha[1]}` : ''}`;
};

function armarPilotos(filas) {
  const mapa = new Map();
  filas.forEach((f) => {
    const nombre = String(f.driver || f.piloto || '').replace(/\+/g, ' ').trim().toUpperCase();
    if (!nombre) return;
    const p = mapa.get(nombre) || { nombre, tiempos: [null, null, null, null], dnf: {} };
    p.categoria = String(f.category || p.categoria || 'SIN CATEGORÍA').trim().toUpperCase();
    p.auto = String(f.car || p.auto || '').replace(/%20/g, ' ');
    PE.forEach((pe, i) => {
      const texto = String(f[pe] ?? '').trim().toUpperCase();
      if (texto === 'DNF') {
        p.dnf[i] = true;
        p.tiempos[i] = null;
      } else if (aMs(texto) !== null) {
        delete p.dnf[i];
        p.tiempos[i] = aMs(texto);
      }
    });
    mapa.set(nombre, p);
  });
  const pilotos = [...mapa.values()];
  // DNF: peor tiempo de otro piloto en ese tramo + 30 s
  pilotos.forEach((p) => Object.keys(p.dnf).forEach((i) => {
    const otros = pilotos.filter((o) => !o.dnf[i] && o.tiempos[i] !== null).map((o) => o.tiempos[i]);
    p.tiempos[i] = otros.length ? Math.max(...otros) + PENALIZACION_DNF_MS : null;
  }));
  return pilotos;
}

function Tabla({ titulo, columna, filas, tramo, hasta }) {
  return (
    <div className="overflow-x-auto">
      <h3 className="text-[#38bdf8] text-xs font-black px-3 py-2">{titulo}</h3>
      <table className="w-full text-xs whitespace-nowrap">
        <thead>
          <tr className="text-neutral-400 text-left border-b border-white/15">
            <th className="px-3 py-2">POS</th>
            <th className="px-3">PILOTO / AUTO</th>
            <th className="px-3 text-right">{columna}</th>
            <th className="px-3 text-right">PENALIZACIÓN</th>
            <th className="px-3 text-right">DIF 1º</th>
            <th className="px-3 text-right">DIF ANT</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/10">
          {!filas.length && <tr><td colSpan="6" className="text-center text-neutral-400 py-8">SIN TIEMPOS</td></tr>}
          {filas.map((f, i) => (
            <tr key={f.nombre}>
              <td className="px-3 py-2 text-[#38bdf8]">#{i + 1}</td>
              <td className="px-3">
                <p className="text-white">{f.nombre} {tramo !== null && f.dnf[tramo] && <span className="text-red-400">DNF</span>}</p>
                <p className="text-[10px] text-neutral-400">{f.auto} [{f.categoria}]</p>
              </td>
              <td className="px-3 text-right font-mono text-white">{tiempo(f.valor)}</td>
              <td className="px-3 text-right font-mono text-red-400">
                {(() => {
                  // cantidad de DNF incluidos en este tiempo
                  const n = Object.keys(f.dnf).filter((t) => f.tiempos[t] !== null && (tramo !== null ? Number(t) === tramo : Number(t) <= hasta)).length;
                  return n ? `+${(n * PENALIZACION_DNF_MS) / 1000}s` : '-';
                })()}
              </td>
              <td className="px-3 text-right font-mono text-sky-300">{f.valor === null ? '-' : `+${tiempo(f.valor - filas[0].valor)}`}</td>
              <td className="px-3 text-right font-mono text-neutral-400">{i && f.valor !== null ? `+${tiempo(f.valor - filas[i - 1].valor)}` : '-'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function TiemposRally() {
  const [filas, setFilas] = useState([]);
  const [estado, setEstado] = useState('CARGANDO...');
  const [rally, setRally] = useState('');
  const [categoria, setCategoria] = useState('TODAS');
  const [tramo, setTramo] = useState(0);

  useEffect(() => {
    let montado = true;
    const leer = async () => {
      try {
        const res = await fetch(`${URL_SCRIPT}?action=json&t=${Date.now()}`, { cache: 'no-store' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        if (!montado) return;
        setFilas(Array.isArray(data) ? data : data.rows || []);
        setEstado('EN VIVO');
      } catch (err) {
        if (montado) setEstado(`SIN SEÑAL (${err.message})`);
      }
    };
    leer();
    const id = setInterval(leer, 5000);
    return () => {
      montado = false;
      clearInterval(id);
    };
  }, []);

  const rallies = [...new Set(filas.map(rallyDe))].reverse(); // el último cargado primero
  const elegido = rallies.includes(rally) ? rally : rallies[0];
  const todos = armarPilotos(filas.filter((f) => rallyDe(f) === elegido));
  const categorias = [...new Set(todos.map((p) => p.categoria))].sort();
  const pilotos = todos.filter((p) => categoria === 'TODAS' || p.categoria === categoria);

  const delTramo = pilotos
    .map((p) => ({ ...p, valor: p.tiempos[tramo] }))
    .filter((p) => p.valor !== null || p.dnf[tramo])
    .sort((a, b) => (a.valor ?? Infinity) - (b.valor ?? Infinity));
  const general = pilotos
    .map((p) => {
      const hechos = p.tiempos.slice(0, tramo + 1).filter((t) => t !== null);
      return { ...p, hechos: hechos.length, valor: hechos.length ? hechos.reduce((a, b) => a + b, 0) : null };
    })
    .filter((p) => p.hechos)
    .sort((a, b) => b.hechos - a.hechos || a.valor - b.valor);

  const clase = 'bg-neutral-950 border border-white/15 rounded-lg px-3 py-1.5 text-[11px] text-white';

  return (
    <div className="bg-neutral-950/85 border border-white/15 rounded-2xl overflow-hidden">
      <div className="flex flex-wrap items-center gap-2 p-3 border-b border-white/10">
        <span className="text-[10px] text-emerald-400 mr-auto">{estado}</span>
        <select aria-label="Rally" className={clase} value={elegido || ''} onChange={(e) => setRally(e.target.value)}>
          {rallies.map((r) => <option key={r}>{r}</option>)}
        </select>
        <select aria-label="Categoría" className={clase} value={categoria} onChange={(e) => setCategoria(e.target.value)}>
          <option value="TODAS">CAT: TODAS</option>
          {categorias.map((c) => <option key={c}>{c}</option>)}
        </select>
        {PE.map((pe, i) => (
          <button key={pe} type="button" onClick={() => setTramo(i)}
            className={`text-[11px] px-3 py-1.5 rounded-lg cursor-pointer ${tramo === i ? 'bg-[#38bdf8] text-slate-950 font-black' : 'text-white border border-white/15'}`}>
            TRAMO {i + 1}
          </button>
        ))}
      </div>
      <div className="grid xl:grid-cols-2 xl:divide-x divide-white/10">
        <Tabla titulo={`⏱️ TIEMPO TRAMO 0${tramo + 1}`} columna="TIEMPO" filas={delTramo} tramo={tramo} />
        <Tabla titulo={`🏆 GENERAL HASTA TRAMO 0${tramo + 1}`} columna="TOTAL" filas={general} tramo={null} hasta={tramo} />
      </div>
    </div>
  );
}

export default function LiveTimingVistas() {
  const [vista, setVista] = useState('server');
  return (
    <div className="w-full max-w-[1400px] mx-auto font-wrc uppercase">
      <div className="flex justify-center gap-2 py-2">
        {[['server', 'SERVIDOR EN VIVO'], ['rally', 'TIEMPOS RALLY']].map(([id, texto]) => (
          <button key={id} type="button" onClick={() => setVista(id)}
            className={`text-xs px-4 py-2 rounded-xl border cursor-pointer ${vista === id
              ? 'bg-[#38bdf8] border-[#38bdf8] text-slate-950 font-black' : 'bg-neutral-950/90 border-[#38bdf8]/40 text-white'}`}>
            {texto}
          </button>
        ))}
      </div>
      {vista === 'server' ? <LiveTiming /> : <div className="px-3 md:px-6"><TiemposRally /></div>}
    </div>
  );
}