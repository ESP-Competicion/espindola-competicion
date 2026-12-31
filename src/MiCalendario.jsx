import { useState, useEffect, useCallback } from 'react';
import { api } from './api';

const TABLA = 'mi_calendario';
const PAISES = ['AR','ES','PT','FR','IT','MC','GB','FI','SE','EE','PL','GR','SA','KE','JP','NZ','CL','PY','UY','BR','PE','MX'];
const SIMRALLY = {
  Dakar: ['01-09 Prólogo','01-11 1ª etapa','01-12 2ª etapa','01-13 3ª etapa','01-14 4ª etapa','01-15 5ª etapa Marathon','01-18 6ª etapa','01-19 7ª etapa','01-20 8ª etapa','01-21 9ª etapa','01-22 10ª etapa'],
  RallySprint: ['02-27 1º RallySprint','04-10 2º RallySprint','04-24 3º RallySprint','05-29 4º RallySprint','06-12 5º RallySprint','07-31 1º RallySprint','09-18 2º RallySprint','10-02 3º RallySprint','10-16 4º RallySprint','11-27 5º RallySprint']
};
const VACIO = { campeonato: '', comunidad: '', categoria: '', pais: '', lineas: '' };
const CAMPO = 'bg-black/60 border border-white/20 rounded-lg px-2 py-1.5 text-xs text-white';
const BOTON = 'px-3.5 py-1.5 rounded-full font-wrc text-xs bg-[#38bdf8] text-slate-950 cursor-pointer disabled:opacity-50';

// "15/03 Nombre" o "15/03/2027 Nombre"
function leerLinea(linea) {
  const m = linea.match(/^(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?\s+(.+)$/);
  if (!m) return null;
  const [, d, mes, anio = '2027', carrera] = m;
  const f = new Date(Date.UTC(+anio, mes - 1, +d));
  if (f.getUTCMonth() !== mes - 1) return null;
  return { fecha: f.toISOString().slice(0, 10), carrera };
}

export default function MiCalendario({ usuario }) {
  const [filas, setFilas] = useState([]);
  const [form, setForm] = useState(VACIO);
  const [opciones, setOpciones] = useState(false);
  const [aviso, setAviso] = useState('CARGANDO...');
  const [ocupado, setOcupado] = useState(false);

  const cargar = useCallback(async () => {
    const { data, error } = await api.from(TABLA).eq('perfil_id', usuario.id).order('fecha.asc').select();
    if (error) return setAviso(`NO SE PUDO CARGAR: ${error.message}`);
    setFilas(data);
    setAviso('');
  }, [usuario.id]);

  useEffect(() => { cargar(); }, [cargar]);

  async function guardar(tareas) {
    setOcupado(true);
    let fallo = null;
    for (const tarea of tareas) {
      const { error } = await tarea();
      if (error) { fallo = error; break; }
    }
    await cargar();
    if (fallo) setAviso(`NO SE PUDO GUARDAR: ${fallo.message}`);
    setOcupado(false);
    return !fallo;
  }

  const insertar = (fila) => () => api.from(TABLA).insert({ perfil_id: usuario.id, corrida: false, ...fila });
  const cambiar = (id, datos) => guardar([() => api.from(TABLA).eq('id', id).update(datos)]);

  async function agregar() {
    const { lineas, ...datos } = form;
    const textos = lineas.split('\n').map((l) => l.trim()).filter(Boolean);
    const leidas = textos.map(leerLinea);
    if (!textos.length || leidas.includes(null)) return setAviso('USÁ UNA CARRERA POR LÍNEA: DÍA/MES NOMBRE');
    if (await guardar(leidas.map((l) => insertar({ ...datos, ...l })))) setForm(VACIO);
  }

  const sumarSimrally = (nombre) => guardar(SIMRALLY[nombre].map((x) => insertar({
    campeonato: nombre, comunidad: 'SIMRALLY', categoria: '', pais: '',
    fecha: `2027-${x.slice(0, 5)}`, carrera: x.slice(6)
  })));

  const grupos = {};
  filas.forEach((f) => {
    const clave = [f.comunidad, f.campeonato || 'Fechas sueltas'].filter(Boolean).join(' · ');
    (grupos[clave] ||= []).push(f);
  });
  const del2027 = filas.filter((f) => String(f.fecha).startsWith('2027'));
  const corridas = del2027.filter((f) => f.corrida).length;

  return (
    <div className="space-y-3 text-white">
      <div className="flex justify-between items-center">
        <h3 className="font-wrc text-lg">MI CALENDARIO 2027</h3>
        <button type="button" aria-label="Opciones" onClick={() => setOpciones(!opciones)} className="text-xl cursor-pointer">⚙️</button>
      </div>

      <p className="font-wrc text-xs text-[#38bdf8]">
        CORRIDAS: {corridas} · PENDIENTES: {del2027.length - corridas} · ANOTADAS: {del2027.length}
      </p>
      {aviso && <p role="status" className="font-wrc text-xs text-amber-300">{aviso}</p>}

      {opciones && (
        <div className="bg-neutral-900/70 border border-white/10 rounded-2xl p-4 flex flex-col gap-2">
          {[['campeonato', 'Campeonato (vacío = fecha suelta)'], ['comunidad', 'Comunidad'], ['categoria', 'Categoría']].map(([k, texto]) => (
            <input key={k} className={CAMPO} placeholder={texto} value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
          ))}
          <select className={CAMPO} value={form.pais} onChange={(e) => setForm({ ...form, pais: e.target.value })}>
            <option value="">Sin país</option>
            {PAISES.map((p) => <option key={p}>{p}</option>)}
          </select>
          <textarea className={CAMPO} rows={4} placeholder={'15/03 Fecha 1\n29/03 Fecha 2'} value={form.lineas} onChange={(e) => setForm({ ...form, lineas: e.target.value })} />
          <button type="button" className={BOTON} disabled={ocupado} onClick={agregar}>AGREGAR</button>
          {Object.keys(SIMRALLY).filter((n) => !filas.some((f) => f.comunidad === 'SIMRALLY' && f.campeonato === n)).map((n) => (
            <button key={n} type="button" className={BOTON} disabled={ocupado} onClick={() => sumarSimrally(n)}>SUMAR {n.toUpperCase()} (SIMRALLY)</button>
          ))}
        </div>
      )}

      {Object.entries(grupos).map(([nombre, lista]) => (
        <details key={nombre} className="bg-neutral-900/65 backdrop-blur-md border border-white/10 rounded-2xl p-4">
          <summary className="font-wrc text-sm cursor-pointer">
            {nombre.toUpperCase()} ({lista.filter((f) => f.corrida).length}/{lista.length}) {lista[0].categoria}
          </summary>
          {lista.map((f) => (
            <div key={f.id} className="flex items-center gap-2 border-t border-white/10 py-2 mt-2">
              <input type="checkbox" className="w-5 h-5 accent-[#38bdf8]" aria-label={`Corrida: ${f.carrera}`} checked={Boolean(f.corrida)} disabled={ocupado} onChange={(e) => cambiar(f.id, { corrida: e.target.checked })} />
              <div className="flex-1 min-w-0 text-xs">
                <p className="truncate">{f.carrera}</p>
                <p className="text-neutral-400">{String(f.fecha).slice(0, 10).split('-').reverse().join('/')} {f.pais}</p>
              </div>
              {Boolean(f.corrida) && (
                <input type="number" min="1" placeholder="Puesto" aria-label={`Puesto en ${f.carrera}`} className={`${CAMPO} w-20`} defaultValue={f.puesto || ''}
                  onBlur={(e) => { const puesto = parseInt(e.target.value, 10) || null; if (puesto !== (f.puesto || null)) cambiar(f.id, { puesto }); }} />
              )}
              {opciones && (
                <button type="button" aria-label={`Borrar ${f.carrera}`} className="cursor-pointer" disabled={ocupado}
                  onClick={() => guardar([() => api.from(TABLA).eq('id', f.id).delete()])}>✕</button>
              )}
            </div>
          ))}
        </details>
      ))}
    </div>
  );
}