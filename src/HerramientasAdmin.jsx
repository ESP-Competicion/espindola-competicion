import { useState } from 'react';
import ControlHorario from './ControlHorario';
import { autosDe } from './autos';

const SECCIONES = ['HISTORIA', 'EVENTOS', 'LIVETIMING', 'RESULTADOS', 'CALENDARIO', 'NOTICIAS',
  'SALÓN DE LA FAMA', 'PUNTOS CAMPEONATOS', 'MIEMBROS'];
const lista = (t) => String(t || '').split(',').map((x) => x.trim().toUpperCase()).filter(Boolean);
const campo = 'bg-neutral-950 border border-white/15 rounded-lg px-2 py-1 font-wrc text-[11px] text-white outline-none focus:border-[#38bdf8]';

function Boton({ children, onClick, peligro }) {
  return (
    <button type="button" onClick={onClick}
      className={`font-wrc text-[11px] px-2.5 py-1.5 rounded-lg border cursor-pointer transition ${peligro
        ? 'text-red-300 border-red-500/40 hover:bg-red-500/20'
        : 'text-[#38bdf8] border-[#38bdf8]/40 hover:bg-[#38bdf8]/15'}`}>
      {children}
    </button>
  );
}

function Fila({ titulo, detalle, children, extra }) {
  return (
    <div className="bg-neutral-900/70 border border-white/10 rounded-xl p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="font-wrc text-sm text-white">{titulo}</p>
          {detalle && <p className="font-wrc text-[11px] text-neutral-400">{detalle}</p>}
        </div>
        <div className="flex flex-wrap gap-1.5">{children}</div>
      </div>
      {extra}
    </div>
  );
}

export default function HerramientasAdmin({ onClose, datos, acciones, formularios, campeonatos, liveTiming }) {
  const [seccion, setSeccion] = useState('EVENTOS');
  const [eventoAbierto, setEventoAbierto] = useState(null);
  const [horarioAbierto, setHorarioAbierto] = useState(null);
  const { eventos, inscripciones, noticias, carreras, calendario, hallFama, miembros } = datos;

  const inscriptos = (ev) => {
    const filas = inscripciones.filter((i) => String(i.evento_id) === String(ev.id));
    if (!filas.length) return <p className="font-wrc text-[11px] text-neutral-400 mt-3">SIN INSCRIPTOS</p>;
    const selector = (ins, columna, opciones) => (
      <select className={campo} value={ins[columna] || ''}
        onChange={(e) => {
          const cambios = { [columna]: e.target.value };
          // al cambiar de categoría, pasar a un auto de esa categoría
          if (columna === 'categoria_seleccionada') {
            const autos = autosDe(ev.modelos_autos, e.target.value);
            if (autos.length && !autos.includes(ins.auto_seleccionado)) cambios.auto_seleccionado = autos[0];
          }
          acciones.cambiarInscripto(ins, cambios);
        }}>
        {[...new Set([ins[columna] || '', ...opciones])].map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
    );
    return (
      <div className="mt-3 border-t border-white/10 pt-2 space-y-2">
        {filas.map((ins) => (
          <div key={ins.id} className="flex flex-wrap items-center gap-2">
            <span className="font-wrc text-xs text-white min-w-[160px]">{ins.nombre_piloto}</span>
            {selector(ins, 'categoria_seleccionada', lista(ev.categorias))}
            {selector(ins, 'auto_seleccionado', autosDe(ev.modelos_autos, ins.categoria_seleccionada))}
            <Boton peligro onClick={() => acciones.quitarInscripto(ins)}>QUITAR</Boton>
          </div>
        ))}
      </div>
    );
  };

  const contenido = {
    'HISTORIA': formularios.historia,
    'EVENTOS': (
      <>
        {formularios.evento}
        {eventos.map((ev) => (
          <Fila key={ev.id} titulo={ev.titulo}
            detalle={`${ev.fecha} ${ev.horario || ''}${Number(ev.archivado) === 1 ? ' (ARCHIVADO)' : ''}`}
            extra={
              <>
                {eventoAbierto === ev.id && inscriptos(ev)}
                {horarioAbierto === ev.id && (
                  <ControlHorario
                    inscriptos={inscripciones.filter((i) => String(i.evento_id) === String(ev.id))}
                    control={datos.resultados[String(ev.id)]?.controlHorario}
                    onGuardar={(control) => acciones.guardarControlHorario(ev, control)}
                  />
                )}
              </>
            }>
            <Boton onClick={() => setHorarioAbierto(horarioAbierto === ev.id ? null : ev.id)}>CONTROL HORARIO</Boton>
            <Boton onClick={() => setEventoAbierto(eventoAbierto === ev.id ? null : ev.id)}>PILOTOS INSCRIPTOS</Boton>
            <Boton onClick={() => acciones.editarEvento(ev)}>EDITAR DATOS Y FECHA</Boton>
            <Boton onClick={() => acciones.tiempos(ev)}>TIEMPOS</Boton>
            <Boton onClick={() => acciones.finalizarEvento(ev)}>FINALIZAR</Boton>
            <Boton onClick={() => acciones.archivarEvento(ev)}>{Number(ev.archivado) === 1 ? 'DESARCHIVAR' : 'ARCHIVAR'}</Boton>
            <Boton peligro onClick={() => acciones.eliminarEvento(ev.id)}>ELIMINAR</Boton>
          </Fila>
        ))}
      </>
    ),
    'LIVETIMING': liveTiming,
    'RESULTADOS': eventos.map((ev) => (
      <Fila key={ev.id} titulo={ev.titulo} detalle={ev.fecha}>
        <Boton onClick={() => acciones.tiempos(ev)}>CORREGIR TIEMPOS</Boton>
        <Boton onClick={() => acciones.resultado(ev)}>SANCIONES Y PUNTOS</Boton>
      </Fila>
    )),
    'CALENDARIO': (
      <>
        {formularios.carrera}
        {carreras.map((c) => (
          <Fila key={c.id} titulo={c.titulo} detalle={c.fecha}>
            <Boton onClick={() => acciones.editarCarrera(c)}>EDITAR</Boton>
            <Boton peligro onClick={() => acciones.eliminarCarrera(c.id)}>ELIMINAR</Boton>
          </Fila>
        ))}
        {formularios.calendario}
        {calendario.map((c) => (
          <Fila key={c.id} titulo={c.titulo} detalle={c.fecha}>
            <Boton peligro onClick={() => acciones.eliminarCalendario(c.id)}>ELIMINAR</Boton>
          </Fila>
        ))}
      </>
    ),
    'NOTICIAS': (
      <>
        <Boton onClick={acciones.nuevaNoticia}>+ NUEVA NOTICIA</Boton>
        {noticias.map((n) => (
          <Fila key={n.id} titulo={n.titulo} detalle={n.fecha_texto}>
            <Boton onClick={() => acciones.editarNoticia(n)}>EDITAR</Boton>
            <Boton peligro onClick={() => acciones.eliminarNoticia(n.id)}>ELIMINAR</Boton>
          </Fila>
        ))}
      </>
    ),
    'SALÓN DE LA FAMA': (
      <>
        {formularios.fama}
        {hallFama.map((p) => (
          <Fila key={p.id} titulo={p.nombre} detalle={`CAMPEONATOS: ${p.campeonatos ?? 0}`}>
            <Boton onClick={() => acciones.editarFama(p)}>EDITAR</Boton>
            <Boton peligro onClick={() => acciones.eliminarFama(p.id)}>ELIMINAR</Boton>
          </Fila>
        ))}
      </>
    ),
    'PUNTOS CAMPEONATOS': campeonatos,
    'MIEMBROS': miembros.map((m) => (
      <Fila key={m.id} titulo={m.nombre_piloto} detalle={Number(m.es_oficial) === 1 ? 'PILOTO OFICIAL' : 'INVITADO'}>
        <Boton onClick={() => acciones.editarMiembro(m)}>EDITAR</Boton>
      </Fila>
    ))
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#070b12] flex flex-col">
      <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-[#38bdf8]/40">
        <h2 className="font-wrc text-xl text-[#38bdf8]">HERRAMIENTAS ADMIN</h2>
        <Boton onClick={onClose}>✕ CERRAR</Boton>
      </div>
      <div className="flex flex-col md:flex-row flex-1 min-h-0">
        <nav className="flex md:flex-col gap-1 p-2 md:w-60 shrink-0 overflow-auto border-b md:border-b-0 md:border-r border-white/10">
          {SECCIONES.map((s) => (
            <button key={s} type="button" onClick={() => setSeccion(s)}
              className={`font-wrc text-xs text-left whitespace-nowrap px-3 py-2.5 rounded-lg cursor-pointer ${seccion === s
                ? 'bg-[#38bdf8] text-slate-950 font-black' : 'text-white hover:bg-white/10'}`}>
              {s}
            </button>
          ))}
        </nav>
        <section className="flex-1 overflow-y-auto p-4 space-y-3">{contenido[seccion]}</section>
      </div>
    </div>
  );
}
