import { useState } from 'react';
import ControlHorario from './ControlHorario';
import { autosDe } from './autos';

const SECCIONES = [
  'HISTORIA',
  'EVENTOS',
  'LIVETIMING',
  'RESULTADOS',
  'CALENDARIO',
  'NOTICIAS',
  'SALÓN DE LA FAMA',
  'PUNTOS CAMPEONATOS',
  'MIEMBROS'
];

const lista = (t) =>
  String(t || '')
    .split(',')
    .map((x) => x.trim().toUpperCase())
    .filter(Boolean);

const campo =
  'bg-neutral-950 border border-white/15 rounded-lg px-2 py-1 font-wrc text-[11px] text-white outline-none focus:border-[#38bdf8]';

function Boton({ children, onClick, peligro }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`font-wrc text-[11px] px-2.5 py-1.5 rounded-lg border cursor-pointer transition ${
        peligro
          ? 'text-red-300 border-red-500/40 hover:bg-red-500/20'
          : 'text-[#38bdf8] border-[#38bdf8]/40 hover:bg-[#38bdf8]/15'
      }`}
    >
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

export default function HerramientasAdmin({
  onClose,
  datos,
  acciones,
  formularios,
  campeonatos,
  liveTiming
}) {
  const [seccion, setSeccion] = useState('EVENTOS');
  const [eventoAbierto, setEventoAbierto] = useState(null);
  const [horarioAbierto, setHorarioAbierto] = useState(null);
  const [infoAbierta, setInfoAbierta] = useState(null);

  const [nuevoInscripto, setNuevoInscripto] = useState({
    nombre_piloto: '',
    categoria_seleccionada: '',
    auto_seleccionado: '',
    pais_origen: 'ARGENTINA'
  });

  const [formInfoCarrera, setFormInfoCarrera] = useState({
    modalidad: 'RALLY',
    superficie: 'ASFALTO / TIERRA',
    cantidad_tramos: '4',
    autodromo: '',
    descripcion: ''
  });

  const { eventos, inscripciones, noticias, carreras, calendario, hallFama, miembros } = datos;

  const abrirInfoCarrera = (ev) => {
    if (infoAbierta === ev.id) {
      setInfoAbierta(null);
      return;
    }
    setFormInfoCarrera({
      modalidad: String(ev.modalidad || ev.tipo_carrera || 'RALLY').toUpperCase(),
      superficie: String(ev.superficie || 'ASFALTO / TIERRA').toUpperCase(),
      cantidad_tramos: String(ev.cantidad_tramos || '4'),
      autodromo: ev.autodromo || '',
      descripcion: ev.descripcion || ''
    });
    setInfoAbierta(ev.id);
  };

  const handleAgregarPilotoManual = async (e, ev) => {
    e.preventDefault();
    const nombre = nuevoInscripto.nombre_piloto.trim().toUpperCase();
    if (!nombre) return;
    const cats = lista(ev.categorias);
    const categoria = (nuevoInscripto.categoria_seleccionada || cats[0] || 'GENERAL')
      .trim()
      .toUpperCase();
    const autosCat = autosDe(ev.modelos_autos, categoria);
    const auto = (nuevoInscripto.auto_seleccionado || autosCat[0] || 'LIBRE')
      .trim()
      .toUpperCase();

    if (typeof acciones.agregarInscriptoManual === 'function') {
      await acciones.agregarInscriptoManual(ev, {
        nombre_piloto: nombre,
        categoria_seleccionada: categoria,
        auto_seleccionado: auto,
        pais_origen: nuevoInscripto.pais_origen || 'ARGENTINA'
      });
    } else {
      alert('Falta conectar la acción agregarInscriptoManual en App.jsx.');
    }

    setNuevoInscripto({
      nombre_piloto: '',
      categoria_seleccionada: categoria,
      auto_seleccionado: autosCat[0] || '',
      pais_origen: 'ARGENTINA'
    });
  };

  const handleMandarListaAControlHorario = (ev) => {
    const filas = inscripciones.filter((i) => String(i.evento_id) === String(ev.id));
    if (!filas.length) {
      alert('No hay pilotos inscriptos para mandar al control horario.');
      return;
    }

    const idsOrdenados = filas.map((ins) => String(ins.id));
    const horaBase = /^\d{2}:\d{2}/.test(String(ev.horario || ''))
      ? String(ev.horario).slice(0, 5)
      : '22:00';

    const controlPrevio = datos.resultados?.[String(ev.id)]?.controlHorario;
    const controlActual =
      controlPrevio && typeof controlPrevio === 'object' && !Array.isArray(controlPrevio)
        ? controlPrevio
        : {};

    const normalizarTramo = (n) => {
      const tramoPrev = controlActual[n];
      const ordenPrev = Array.isArray(tramoPrev?.orden) ? tramoPrev.orden.map(String) : [];
      const fusionado = [
        ...ordenPrev.filter((id) => idsOrdenados.includes(id)),
        ...idsOrdenados.filter((id) => !ordenPrev.includes(id))
      ];
      return {
        hora: /^\d{2}:\d{2}/.test(String(tramoPrev?.hora || ''))
          ? String(tramoPrev.hora).slice(0, 5)
          : horaBase,
        orden: fusionado
      };
    };

    const controlGenerado = {
      ...controlActual,
      1: normalizarTramo(1),
      2: normalizarTramo(2),
      3: normalizarTramo(3),
      4: normalizarTramo(4)
    };

    acciones.guardarControlHorario(ev, controlGenerado);
    alert(`Se enviaron ${filas.length} piloto(s) al Control Horario (Tramos 1 a 4).`);
  };

  const handleGuardarInfoCarrera = async (e, ev) => {
    e.preventDefault();
    if (typeof acciones.guardarInfoCarrera === 'function') {
      await acciones.guardarInfoCarrera(ev, {
        modalidad: formInfoCarrera.modalidad.trim().toUpperCase(),
        superficie: formInfoCarrera.superficie.trim().toUpperCase(),
        cantidad_tramos: String(formInfoCarrera.cantidad_tramos || '4').trim(),
        autodromo: formInfoCarrera.autodromo.trim().toUpperCase(),
        descripcion: formInfoCarrera.descripcion.trim()
      });
      setInfoAbierta(null);
    } else {
      alert('Falta conectar la acción guardarInfoCarrera en App.jsx.');
    }
  };

  const inscriptos = (ev) => {
    const filas = inscripciones.filter((i) => String(i.evento_id) === String(ev.id));
    const cats = lista(ev.categorias);
    const catActual = nuevoInscripto.categoria_seleccionada || cats[0] || 'GENERAL';
    const autosDisponibles = autosDe(ev.modelos_autos, catActual);

    const selector = (ins, columna, opciones) => (
      <select
        className={campo}
        value={ins[columna] || ''}
        onChange={(e) => {
          const cambios = { [columna]: e.target.value };
          if (columna === 'categoria_seleccionada') {
            const autos = autosDe(ev.modelos_autos, e.target.value);
            if (autos.length && !autos.includes(ins.auto_seleccionado)) {
              cambios.auto_seleccionado = autos[0];
            }
          }
          acciones.cambiarInscripto(ins, cambios);
        }}
      >
        {[...new Set([ins[columna] || '', ...opciones])].map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    );

    return (
      <div className="mt-3 border-t border-white/10 pt-3 space-y-3">
        <form
          onSubmit={(e) => handleAgregarPilotoManual(e, ev)}
          className="bg-neutral-950/80 border border-[#38bdf8]/30 rounded-xl p-2.5 flex flex-wrap items-center gap-2"
        >
          <span className="font-wrc text-[10px] text-[#38bdf8] w-full">
            + AGREGAR PILOTO MANUAL AL EVENTO
          </span>
          <input
            type="text"
            placeholder="NOMBRE DEL PILOTO"
            value={nuevoInscripto.nombre_piloto}
            onChange={(e) =>
              setNuevoInscripto({ ...nuevoInscripto, nombre_piloto: e.target.value })
            }
            className={`${campo} flex-1 min-w-[160px]`}
            required
          />
          {cats.length > 0 ? (
            <select
              value={nuevoInscripto.categoria_seleccionada || cats[0]}
              onChange={(e) => {
                const nuevaCat = e.target.value;
                const autos = autosDe(ev.modelos_autos, nuevaCat);
                setNuevoInscripto({
                  ...nuevoInscripto,
                  categoria_seleccionada: nuevaCat,
                  auto_seleccionado: autos[0] || ''
                });
              }}
              className={campo}
            >
              {cats.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          ) : (
            <input
              type="text"
              placeholder="CATEGORÍA"
              value={nuevoInscripto.categoria_seleccionada}
              onChange={(e) =>
                setNuevoInscripto({ ...nuevoInscripto, categoria_seleccionada: e.target.value })
              }
              className={`${campo} w-32`}
            />
          )}
          {autosDisponibles.length > 0 ? (
            <select
              value={nuevoInscripto.auto_seleccionado || autosDisponibles[0]}
              onChange={(e) =>
                setNuevoInscripto({ ...nuevoInscripto, auto_seleccionado: e.target.value })
              }
              className={campo}
            >
              {autosDisponibles.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          ) : (
            <input
              type="text"
              placeholder="MODELO DE AUTO"
              value={nuevoInscripto.auto_seleccionado}
              onChange={(e) =>
                setNuevoInscripto({ ...nuevoInscripto, auto_seleccionado: e.target.value })
              }
              className={`${campo} w-40`}
            />
          )}
          <button
            type="submit"
            className="bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-wrc text-[11px] font-black px-3 py-1.5 rounded-lg cursor-pointer transition"
          >
            + AGREGAR
          </button>
        </form>

        {!filas.length ? (
          <p className="font-wrc text-[11px] text-neutral-400">SIN INSCRIPTOS</p>
        ) : (
          <div className="space-y-2">
            {filas.map((ins) => (
              <div key={ins.id} className="flex flex-wrap items-center gap-2">
                <span className="font-wrc text-xs text-white min-w-[160px]">
                  {ins.nombre_piloto}
                </span>
                {selector(ins, 'categoria_seleccionada', cats)}
                {selector(
                  ins,
                  'auto_seleccionado',
                  autosDe(ev.modelos_autos, ins.categoria_seleccionada)
                )}
                <Boton peligro onClick={() => acciones.quitarInscripto(ins)}>
                  QUITAR
                </Boton>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  const panelInfoCarrera = (ev) => (
    <form
      onSubmit={(e) => handleGuardarInfoCarrera(e, ev)}
      className="mt-3 border-t border-white/10 pt-3 space-y-2.5 bg-neutral-950/70 rounded-xl p-3"
    >
      <p className="font-wrc text-[11px] text-[#38bdf8]">MODIFICAR INFORMACIÓN DE CARRERA</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
        <select
          value={formInfoCarrera.modalidad}
          onChange={(e) =>
            setFormInfoCarrera({ ...formInfoCarrera, modalidad: e.target.value })
          }
          className={campo}
        >
          <option value="RALLY">RALLY</option>
          <option value="CIRCUITO">CIRCUITO</option>
        </select>

        {formInfoCarrera.modalidad === 'CIRCUITO' ? (
          <input
            type="text"
            placeholder="NOMBRE DEL AUTÓDROMO"
            value={formInfoCarrera.autodromo}
            onChange={(e) =>
              setFormInfoCarrera({ ...formInfoCarrera, autodromo: e.target.value })
            }
            className={`${campo} sm:col-span-2`}
          />
        ) : (
          <>
            <select
              value={formInfoCarrera.superficie}
              onChange={(e) =>
                setFormInfoCarrera({ ...formInfoCarrera, superficie: e.target.value })
              }
              className={campo}
            >
              <option value="ASFALTO">ASFALTO</option>
              <option value="TIERRA">TIERRA</option>
              <option value="ASFALTO / TIERRA">ASFALTO / TIERRA</option>
            </select>
            <input
              type="number"
              min="1"
              placeholder="CANTIDAD DE TRAMOS"
              value={formInfoCarrera.cantidad_tramos}
              onChange={(e) =>
                setFormInfoCarrera({ ...formInfoCarrera, cantidad_tramos: e.target.value })
              }
              className={campo}
            />
          </>
        )}

        <button
          type="submit"
          className="bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-wrc text-[11px] font-black px-3 py-1.5 rounded-lg cursor-pointer transition"
        >
          GUARDAR INFO
        </button>
      </div>
      <textarea
        rows="2"
        placeholder="MÁS DATOS / DESCRIPCIÓN DE LA CARRERA"
        value={formInfoCarrera.descripcion}
        onChange={(e) =>
          setFormInfoCarrera({ ...formInfoCarrera, descripcion: e.target.value })
        }
        className={`${campo} w-full normal-case`}
      />
    </form>
  );

  const contenido = {
    HISTORIA: formularios.historia,
    EVENTOS: (
      <>
        {formularios.evento}
        {eventos.map((ev) => {
          const controlEv = datos.resultados?.[String(ev.id)]?.controlHorario;
          const controlSeguro =
            controlEv && typeof controlEv === 'object' && !Array.isArray(controlEv)
              ? controlEv
              : {};
          return (
            <Fila
              key={ev.id}
              titulo={ev.titulo}
              detalle={`${ev.fecha} ${ev.horario || ''}${
                Number(ev.archivado) === 1 ? ' (ARCHIVADO)' : ''
              }`}
              extra={
                <>
                  {eventoAbierto === ev.id && inscriptos(ev)}
                  {infoAbierta === ev.id && panelInfoCarrera(ev)}
                  {horarioAbierto === ev.id && (
                    <div className="mt-3 border-t border-white/10 pt-3 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-wrc text-[11px] text-[#38bdf8]">
                          CONTROL HORARIO DEL EVENTO
                        </span>
                        <Boton onClick={() => handleMandarListaAControlHorario(ev)}>
                          MANDAR LISTA DE INSCRIPTOS AL CONTROL HORARIO
                        </Boton>
                      </div>
                      <ControlHorario
                        inscriptos={inscripciones.filter(
                          (i) => String(i.evento_id) === String(ev.id)
                        )}
                        control={controlSeguro}
                        onGuardar={(control) => acciones.guardarControlHorario(ev, control)}
                      />
                    </div>
                  )}
                </>
              }
            >
              <Boton
                onClick={() =>
                  setHorarioAbierto(horarioAbierto === ev.id ? null : ev.id)
                }
              >
                CONTROL HORARIO
              </Boton>
              <Boton
                onClick={() =>
                  setEventoAbierto(eventoAbierto === ev.id ? null : ev.id)
                }
              >
                PILOTOS INSCRIPTOS
              </Boton>
              <Boton onClick={() => abrirInfoCarrera(ev)}>INFO CARRERA</Boton>
              <Boton onClick={() => acciones.editarEvento(ev)}>EDITAR DATOS Y FECHA</Boton>
              <Boton onClick={() => acciones.tiempos(ev)}>TIEMPOS</Boton>
              <Boton onClick={() => acciones.finalizarEvento(ev)}>FINALIZAR</Boton>
              <Boton onClick={() => acciones.archivarEvento(ev)}>
                {Number(ev.archivado) === 1 ? 'DESARCHIVAR' : 'ARCHIVAR'}
              </Boton>
              <Boton peligro onClick={() => acciones.eliminarEvento(ev.id)}>
                ELIMINAR
              </Boton>
            </Fila>
          );
        })}
      </>
    ),
    LIVETIMING: liveTiming,
    RESULTADOS: eventos.map((ev) => (
      <Fila key={ev.id} titulo={ev.titulo} detalle={ev.fecha}>
        <Boton onClick={() => acciones.tiempos(ev)}>CORREGIR TIEMPOS</Boton>
        <Boton onClick={() => acciones.resultado(ev)}>SANCIONES Y PUNTOS</Boton>
      </Fila>
    )),
    CALENDARIO: (
      <>
        {formularios.carrera}
        {carreras.map((c) => (
          <Fila key={c.id} titulo={c.titulo} detalle={c.fecha}>
            <Boton onClick={() => acciones.editarCarrera(c)}>EDITAR</Boton>
            <Boton peligro onClick={() => acciones.eliminarCarrera(c.id)}>
              ELIMINAR
            </Boton>
          </Fila>
        ))}
        {formularios.calendario}
        {calendario.map((c) => (
          <Fila key={c.id} titulo={c.titulo} detalle={c.fecha}>
            <Boton peligro onClick={() => acciones.eliminarCalendario(c.id)}>
              ELIMINAR
            </Boton>
          </Fila>
        ))}
      </>
    ),
    NOTICIAS: (
      <>
        <Boton onClick={acciones.nuevaNoticia}>+ NUEVA NOTICIA</Boton>
        {noticias.map((n) => (
          <Fila key={n.id} titulo={n.titulo} detalle={n.fecha_texto}>
            <Boton onClick={() => acciones.editarNoticia(n)}>EDITAR</Boton>
            <Boton peligro onClick={() => acciones.eliminarNoticia(n.id)}>
              ELIMINAR
            </Boton>
          </Fila>
        ))}
      </>
    ),
    'SALÓN DE LA FAMA': (
      <>
        {formularios.fama}
        {hallFama.map((p) => (
          <Fila
            key={p.id}
            titulo={p.nombre}
            detalle={`CAMPEONATOS: ${p.campeonatos ?? 0}`}
          >
            <Boton onClick={() => acciones.editarFama(p)}>EDITAR</Boton>
            <Boton peligro onClick={() => acciones.eliminarFama(p.id)}>
              ELIMINAR
            </Boton>
          </Fila>
        ))}
      </>
    ),
    'PUNTOS CAMPEONATOS': campeonatos,
    MIEMBROS: miembros.map((m) => (
      <Fila
        key={m.id}
        titulo={m.nombre_piloto}
        detalle={Number(m.es_oficial) === 1 ? 'PILOTO OFICIAL' : 'INVITADO'}
      >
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
            <button
              key={s}
              type="button"
              onClick={() => setSeccion(s)}
              className={`font-wrc text-xs text-left whitespace-nowrap px-3 py-2.5 rounded-lg cursor-pointer ${
                seccion === s
                  ? 'bg-[#38bdf8] text-slate-950 font-black'
                  : 'text-white hover:bg-white/10'
              }`}
            >
              {s}
            </button>
          ))}
        </nav>
        <section className="flex-1 overflow-y-auto p-4 space-y-3">
          {contenido[seccion]}
        </section>
      </div>
    </div>
  );
}