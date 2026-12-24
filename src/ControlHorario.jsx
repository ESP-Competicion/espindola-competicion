import { useState } from 'react';

const sumarMinutos = (hora, min) => {
  if (!/^\d{2}:\d{2}/.test(hora || '')) return '--:--';
  const [h, m] = hora.split(':').map(Number);
  const total = (((h * 60 + m + min) % 1440) + 1440) % 1440;
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
};

export default function ControlHorario({ inscriptos, control = {}, onGuardar }) {
  const [tramo, setTramo] = useState(1);
  const [arrastrado, setArrastrado] = useState(null);

  const seguro = control && typeof control === 'object' && !Array.isArray(control) ? control : {};
  const actual = seguro[tramo] || {};
  const chOffsetMin = Number.isFinite(Number(actual.chOffsetMin)) ? Number(actual.chOffsetMin) : 1;

  const orden = Array.isArray(actual.orden)
    ? actual.orden
    : (Array.isArray(seguro[1]?.orden) ? seguro[1].orden : []);

  const posicion = (i) => {
    const p = orden.indexOf(String(i.id));
    return p === -1 ? orden.length : p;
  };
  const lista = [...inscriptos].sort((a, b) => posicion(a) - posicion(b));

  const guardar = (cambios) =>
    onGuardar({
      ...seguro,
      [tramo]: {
        hora: actual.hora || '',
        chOffsetMin,
        orden: lista.map((i) => String(i.id)),
        ...cambios
      }
    });

  const mover = (desde, hasta) => {
    if (desde === null || hasta < 0 || hasta >= lista.length || desde === hasta) return;
    const ids = lista.map((i) => String(i.id));
    ids.splice(hasta, 0, ids.splice(desde, 1)[0]);
    guardar({ orden: ids });
  };

  return (
    <div className="mt-3 border-t border-white/10 pt-3 space-y-2 font-wrc">
      <div className="flex flex-wrap gap-1.5">
        {[1, 2, 3, 4].map((n) => (
          <button key={n} type="button" onClick={() => setTramo(n)}
            className={`text-[11px] px-3 py-1.5 rounded-lg cursor-pointer ${tramo === n
              ? 'bg-[#38bdf8] text-slate-950 font-black' : 'bg-neutral-950 text-white border border-white/15'}`}>
            TRAMO {n}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <label className="flex items-center gap-2 text-[11px] text-neutral-300">
          LARGADA DEL PRIMER AUTO
          <input type="time" value={actual.hora || ''} onChange={(e) => guardar({ hora: e.target.value })}
            className="bg-neutral-950 border border-[#38bdf8]/50 rounded-lg px-2 py-1 text-sm text-white [color-scheme:dark]" />
        </label>

        <label className="flex items-center gap-2 text-[11px] text-neutral-300">
          C.H ANTES DE SALIDA (MIN)
          <input type="number" min="0" max="60" value={chOffsetMin}
            onChange={(e) => guardar({ chOffsetMin: Math.max(0, Number(e.target.value) || 0) })}
            className="w-16 bg-neutral-950 border border-amber-400/50 rounded-lg px-2 py-1 text-sm text-amber-300 font-mono" />
        </label>
      </div>

      {!lista.length && <p className="text-[11px] text-neutral-400">SIN INSCRIPTOS</p>}

      {lista.map((i, idx) => {
        const salida = sumarMinutos(actual.hora || '', idx);
        const ch = salida === '--:--' ? '--:--' : sumarMinutos(actual.hora || '', idx - chOffsetMin);
        return (
          <div key={i.id} draggable
            onDragStart={(e) => {
              e.dataTransfer.setData('text/plain', String(idx));
              setArrastrado(idx);
            }}
            onDragEnd={() => setArrastrado(null)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              mover(arrastrado, idx);
            }}
            className={`flex items-center gap-3 rounded-lg border px-3 py-2 cursor-grab bg-neutral-950 ${arrastrado === idx
              ? 'border-[#38bdf8] opacity-50' : 'border-white/10'}`}>
            <span className="text-neutral-500">☰</span>
            <span className="text-xs text-[#38bdf8] w-6">{idx + 1}</span>
            <div className="flex-1 min-w-0">
              <p className="text-xs text-white truncate">{i.nombre_piloto}</p>
              <p className="text-[10px] text-neutral-400 truncate">{i.categoria_seleccionada} • {i.auto_seleccionado}</p>
            </div>
            <div className="text-right font-mono leading-tight">
              <p className="text-[10px] text-amber-300">C.H {ch}</p>
              <p className="text-xs text-[#38bdf8] font-bold">SAL {salida}</p>
            </div>
            <button type="button" aria-label="Subir" onClick={() => mover(idx, idx - 1)}
              className="text-neutral-300 hover:text-[#38bdf8] cursor-pointer">▲</button>
            <button type="button" aria-label="Bajar" onClick={() => mover(idx, idx + 1)}
              className="text-neutral-300 hover:text-[#38bdf8] cursor-pointer">▼</button>
          </div>
        );
      })}
    </div>
  );
}