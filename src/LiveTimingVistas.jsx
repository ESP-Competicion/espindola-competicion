import { useEffect, useState } from 'react';
import LiveTiming from './LiveTiming';
import { api } from './api';

const PENALIZACION_DNF_SEG = 30;

const tiempo = (seg) => {
  if (seg === null) return '--:--.---';
  const ms = Math.round(seg * 1000);
  return `${String(Math.floor(ms / 60000)).padStart(2, '0')}:${((ms % 60000) / 1000).toFixed(3).padStart(6, '0')}`;
};
const valido = (t) => typeof t === 'number' && t > 0;

function Tabla({ titulo, columna, filas, tramo }) {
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
                {f.penal ? `+${f.penal}s` : '-'}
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
  const [publicados, setPublicados] = useState([]);
  const [titulos, setTitulos] = useState({});
  const [estado, setEstado] = useState('CARGANDO...');
  const [evento, setEvento] = useState('');
  const [categoria, setCategoria] = useState('TODAS');
  const [tramoElegido, setTramo] = useState(0);

  useEffect(() => {
    let montado = true;
    const leer = async () => {
      const [t, e] = await Promise.all([
        api.from('tiempos_en_vivo').select(),
        api.from('eventos').select()
      ]);
      if (!montado) return;
      if (t.error || e.error) {
        setEstado('SIN SEÑAL');
        return;
      }
      setPublicados(t.data);
      setTitulos(Object.fromEntries(e.data.map((ev) => [String(ev.id), ev.titulo])));
      setEstado('EN VIVO');
    };
    leer();
    const id = setInterval(leer, 5000);
    return () => {
      montado = false;
      clearInterval(id);
    };
  }, []);

  // solo eventos que existen y ya tienen tiempos; el último actualizado primero
  const conTiempos = publicados
    .filter((f) => titulos[f.evento_id] && (f.datos_json?.clasificacion || []).some((p) => (p.tramosSeg || []).some(valido)))
    .sort((a, b) => String(b.updated_at).localeCompare(String(a.updated_at)));
  const actual = conTiempos.find((f) => String(f.evento_id) === evento) || conTiempos[0];
  const todos = (actual?.datos_json.clasificacion || []).map((p) => ({
    nombre: p.piloto,
    auto: p.auto,
    categoria: String(p.categoria || '').toUpperCase(),
    tiempos: p.tramosSeg || [],
    dnf: p.dnfTramos || {},
    sancion: parseFloat(p.penalizacionSeg) || 0
  }));

  // tantos tramos como se hayan cargado
  const cantidad = Math.max(1, ...todos.map((p) =>
    Math.max(p.tiempos.reduce((max, t, i) => (valido(t) ? i + 1 : max), 0), ...Object.keys(p.dnf).map((i) => Number(i) + 1))));
  const tramo = Math.min(tramoElegido, cantidad - 1);
  const categorias = [...new Set(todos.map((p) => p.categoria))].sort();
  const pilotos = todos.filter((p) => categoria === 'TODAS' || p.categoria === categoria);

  const delTramo = pilotos
    .map((p) => ({
      ...p,
      valor: valido(p.tiempos[tramo]) ? p.tiempos[tramo] + (tramo === 0 ? p.sancion : 0) : null,
      penal: (p.dnf[tramo] ? PENALIZACION_DNF_SEG : 0) + (tramo === 0 ? p.sancion : 0)
    }))
    .filter((p) => p.valor !== null || p.dnf[tramo])
    .sort((a, b) => (a.valor ?? Infinity) - (b.valor ?? Infinity));
  const general = pilotos
    .map((p) => {
      const hechos = p.tiempos.slice(0, tramo + 1).filter(valido);
      const dnfs = Object.keys(p.dnf).filter((i) => Number(i) <= tramo).length;
      return {
        ...p,
        hechos: hechos.length,
        valor: hechos.reduce((a, b) => a + b, 0) + p.sancion,
        penal: dnfs * PENALIZACION_DNF_SEG + p.sancion
      };
    })
    .filter((p) => p.hechos)
    .sort((a, b) => b.hechos - a.hechos || a.valor - b.valor);

  const clase = 'bg-neutral-950 border border-white/15 rounded-lg px-3 py-1.5 text-[11px] text-white';

  return (
    <div className="bg-neutral-950/85 border border-white/15 rounded-2xl overflow-hidden">
      <div className="flex flex-wrap items-center gap-2 p-3 border-b border-white/10">
        <span className="text-[10px] text-emerald-400 mr-auto">{estado}</span>
        <select aria-label="Evento" className={clase} value={actual ? String(actual.evento_id) : ''} onChange={(e) => setEvento(e.target.value)}>
          {!conTiempos.length && <option value="">SIN TIEMPOS CARGADOS</option>}
          {conTiempos.map((f) => <option key={f.evento_id} value={String(f.evento_id)}>{titulos[f.evento_id]}</option>)}
        </select>
        <select aria-label="Categoría" className={clase} value={categoria} onChange={(e) => setCategoria(e.target.value)}>
          <option value="TODAS">CAT: TODAS</option>
          {categorias.map((c) => <option key={c}>{c}</option>)}
        </select>
        {Array.from({ length: cantidad }, (_, i) => (
          <button key={i} type="button" onClick={() => setTramo(i)}
            className={`text-[11px] px-3 py-1.5 rounded-lg cursor-pointer ${tramo === i ? 'bg-[#38bdf8] text-slate-950 font-black' : 'text-white border border-white/15'}`}>
            TRAMO {i + 1}
          </button>
        ))}
      </div>
      <div className="grid xl:grid-cols-2 xl:divide-x divide-white/10">
        <Tabla titulo={`⏱️ TIEMPO TRAMO ${tramo + 1}`} columna="TIEMPO" filas={delTramo} tramo={tramo} />
        <Tabla titulo={`🏆 GENERAL HASTA TRAMO ${tramo + 1}`} columna="TOTAL" filas={general} tramo={null} />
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