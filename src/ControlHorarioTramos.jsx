import React, { useEffect, useMemo, useState } from 'react';

const TRAMOS_DEFAULT = ['PE1', 'PE2', 'PE3', 'PE4'];

function horaStrAMinutos(horaStr = '22:00') {
  const [hh = '22', mm = '00'] = String(horaStr).split(':');
  const h = Math.max(0, Math.min(23, parseInt(hh, 10) || 0));
  const m = Math.max(0, Math.min(59, parseInt(mm, 10) || 0));
  return h * 60 + m;
}

function minutosAHoraStr(totalMinutos) {
  const minsEnDia = 24 * 60;
  const norm = ((Math.round(totalMinutos) % minsEnDia) + minsEnDia) % minsEnDia;
  const h = String(Math.floor(norm / 60)).padStart(2, '0');
  const m = String(norm % 60).padStart(2, '0');
  return `${h}:${m}`;
}

export default function ControlHorarioTramos({
  evento,
  inscriptos = [],
  esAdmin = false,
  onClose
}) {
  const [tramoActivo, setTramoActivo] = useState('PE1');
  const [intervaloMin, setIntervaloMin] = useState(2);

  const [configTramos, setConfigTramos] = useState(() => {
    const categoriasDetectadas = Array.from(
      new Set(
        inscriptos
          .map((p) => (p.categoria || p.clase || 'General').trim())
          .filter(Boolean)
      )
    );

    const porCategoria = {};
    categoriasDetectadas.forEach((cat) => {
      porCategoria[cat] = inscriptos
        .filter((p) => ((p.categoria || p.clase || 'General').trim()) === cat)
        .map((p) => String(p.id ?? p.pilotoId ?? p.nombre));
    });

    const base = {};
    TRAMOS_DEFAULT.forEach((tramo, idx) => {
      base[tramo] = {
        horaInicio: minutosAHoraStr(22 * 60 + idx * 45),
        ordenCategorias: [...categoriasDetectadas],
        ordenPilotosPorCategoria: JSON.parse(JSON.stringify(porCategoria)),
        overridesHora: {}
      };
    });
    return base;
  });

  // Cerrar con tecla ESC para mayor comodidad en la ventana grande
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && onClose) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const tramoCfg = configTramos[tramoActivo] || {
    horaInicio: '22:00',
    ordenCategorias: [],
    ordenPilotosPorCategoria: {},
    overridesHora: {}
  };

  const mapaPilotos = useMemo(() => {
    const map = new Map();
    inscriptos.forEach((p, i) => {
      const key = String(p.id ?? p.pilotoId ?? p.nombre ?? i);
      map.set(key, {
        ...p,
        _key: key,
        _cat: (p.categoria || p.clase || 'General').trim()
      });
    });
    return map;
  }, [inscriptos]);

  const grillaCalculada = useMemo(() => {
    const gap = Math.max(1, Number(intervaloMin) || 2);
    let cursorMin = horaStrAMinutos(tramoCfg.horaInicio);
    const filas = [];
    let posicionGlobal = 1;

    tramoCfg.ordenCategorias.forEach((cat) => {
      const idsCat = tramoCfg.ordenPilotosPorCategoria[cat] || [];
      let posEnCat = 1;

      idsCat.forEach((pilotoKey) => {
        const piloto = mapaPilotos.get(pilotoKey);
        if (!piloto) return;

        if (tramoCfg.overridesHora && tramoCfg.overridesHora[pilotoKey]) {
          cursorMin = horaStrAMinutos(tramoCfg.overridesHora[pilotoKey]);
        }

        const horaLargada = minutosAHoraStr(cursorMin);

        filas.push({
          ...piloto,
          ordenGeneral: posicionGlobal,
          ordenCategoria: posEnCat,
          categoriaNombre: cat,
          horaLargada
        });

        cursorMin += gap;
        posicionGlobal += 1;
        posEnCat += 1;
      });
    });

    return filas;
  }, [tramoCfg, intervaloMin, mapaPilotos]);

  const actualizarTramo = (updater) => {
    if (!esAdmin) return;
    setConfigTramos((prev) => ({
      ...prev,
      [tramoActivo]: updater(prev[tramoActivo])
    }));
  };

  const cambiarHoraBaseTramo = (nuevaHora) => {
    actualizarTramo((curr) => ({
      ...curr,
      horaInicio: nuevaHora,
      overridesHora: {}
    }));
  };

  const cambiarHoraPilotoCascada = (pilotoKey, nuevaHora) => {
    actualizarTramo((curr) => ({
      ...curr,
      overridesHora: {
        ...(curr.overridesHora || {}),
        [pilotoKey]: nuevaHora
      }
    }));
  };

  const moverCategoria = (index, direccion) => {
    const destino = index + direccion;
    actualizarTramo((curr) => {
      const lista = [...curr.ordenCategorias];
      if (destino < 0 || destino >= lista.length) return curr;
      const [item] = lista.splice(index, 1);
      lista.splice(destino, 0, item);
      return { ...curr, ordenCategorias: lista };
    });
  };

  const moverPilotoEnCategoria = (cat, index, direccion) => {
    const destino = index + direccion;
    actualizarTramo((curr) => {
      const lista = [...(curr.ordenPilotosPorCategoria[cat] || [])];
      if (destino < 0 || destino >= lista.length) return curr;
      const [item] = lista.splice(index, 1);
      lista.splice(destino, 0, item);
      return {
        ...curr,
        ordenPilotosPorCategoria: {
          ...curr.ordenPilotosPorCategoria,
          [cat]: lista
        },
        overridesHora: {}
      };
    });
  };

  const descargarPDFTramo = () => {
    const tituloEvento = evento?.nombre || evento?.titulo || 'Rally Evento';
    const htmlFilas = grillaCalculada
      .map(
        (f) => `
          <tr>
            <td>${f.ordenGeneral}</td>
            <td><strong>${f.horaLargada}</strong></td>
            <td>${f.categoriaNombre} (#${f.ordenCategoria})</td>
            <td>${f.nombre || f.piloto || 'Piloto'}</td>
            <td>${f.auto || f.vehiculo || '-'}</td>
          </tr>
        `
      )
      .join('');

    const ventana = window.open('', '_blank', 'width=950,height=720');
    if (!ventana) return;

    ventana.document.write(`
      <html>
        <head>
          <title>Control Horario - ${tituloEvento} - ${tramoActivo}</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 24px; color: #111827; }
            h1 { margin: 0 0 6px; font-size: 22px; }
            p { margin: 0 0 18px; color: #4b5563; font-size: 13px; }
            table { width: 100%; border-collapse: collapse; font-size: 13px; }
            th, td { border: 1px solid #d1d5db; padding: 8px 10px; text-align: left; }
            th { background: #111827; color: #ffffff; }
            tr:nth-child(even) { background: #f9fafb; }
          </style>
        </head>
        <body>
          <h1>Control Horario — ${tituloEvento} (${tramoActivo})</h1>
          <p>Inicio base: ${tramoCfg.horaInicio} | Intervalo entre autos: ${intervaloMin} min</p>
          <table>
            <thead>
              <tr>
                <th>Pos</th>
                <th>Largada</th>
                <th>Categoría</th>
                <th>Piloto</th>
                <th>Auto</th>
              </tr>
            </thead>
            <tbody>${htmlFilas}</tbody>
          </table>
          <script>
            window.onload = () => { window.print(); };
          </script>
        </body>
      </html>
    `);
    ventana.document.close();
  };

  return (
    <div
      className="ch-modal-backdrop"
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.75)',
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px'
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && onClose) onClose();
      }}
    >
      <div
        className="ch-modal-ventana"
        style={{
          width: 'min(1200px, 96vw)',
          maxHeight: '90vh',
          overflowY: 'auto',
          borderRadius: '14px',
          padding: '24px',
          backgroundColor: '#12161f',
          color: '#f3f4f6',
          border: '1px solid rgba(255,255,255,0.12)',
          boxShadow: '0 24px 60px rgba(0,0,0,0.55)'
        }}
      >
        <div
          className="ch-header"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '12px',
            flexWrap: 'wrap',
            marginBottom: '18px'
          }}
        >
          <div>
            <h3 style={{ margin: 0 }}>
              Control Horarios — {evento?.nombre || evento?.titulo || 'Evento'}
            </h3>
            <p style={{ margin: '4px 0 0', opacity: 0.8, fontSize: '13px' }}>
              {esAdmin
                ? 'Modo Admin activo: podés reordenar categorías/pilotos y ajustar horarios en cascada.'
                : 'Modo lectura: consultá los horarios de largada por tramo o descargá el PDF.'}
            </p>
          </div>

          <div className="ch-acciones" style={{ display: 'flex', gap: '10px' }}>
            <button type="button" onClick={descargarPDFTramo}>
              Descargar PDF ({tramoActivo})
            </button>
            {onClose && (
              <button type="button" onClick={onClose}>
                Cerrar
              </button>
            )}
          </div>
        </div>

        {/* Selector de tramos PE1 - PE4 */}
        <div
          className="ch-tramos-tabs"
          style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}
        >
          {TRAMOS_DEFAULT.map((tramo) => (
            <button
              key={tramo}
              type="button"
              className={tramo === tramoActivo ? 'activo' : ''}
              onClick={() => setTramoActivo(tramo)}
            >
              {tramo}
            </button>
          ))}
        </div>

        {/* Controles de edición solo visibles/habilitados en vista admin */}
        {esAdmin && (
          <>
            <div
              className="ch-config-bar"
              style={{
                display: 'flex',
                gap: '18px',
                flexWrap: 'wrap',
                marginBottom: '18px'
              }}
            >
              <label>
                Hora inicial ({tramoActivo}):{' '}
                <input
                  type="time"
                  value={tramoCfg.horaInicio}
                  onChange={(e) => cambiarHoraBaseTramo(e.target.value)}
                />
              </label>

              <label>
                Intervalo entre autos (min):{' '}
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={intervaloMin}
                  onChange={(e) =>
                    setIntervaloMin(Math.max(1, Number(e.target.value) || 2))
                  }
                />
              </label>
            </div>

            <div
              className="ch-edicion-grid"
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
                gap: '16px',
                marginBottom: '20px'
              }}
            >
              {/* Orden de categorías */}
              <div className="ch-categorias">
                <h4>Orden de categorías (1° = Categoría Mayor)</h4>
                {tramoCfg.ordenCategorias.map((cat, idx) => (
                  <div
                    key={cat}
                    className="ch-cat-item"
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '6px 0'
                    }}
                  >
                    <span>
                      <strong>{idx + 1}°</strong> — {cat}
                    </span>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moverCategoria(idx, -1)}
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        disabled={idx === tramoCfg.ordenCategorias.length - 1}
                        onClick={() => moverCategoria(idx, 1)}
                      >
                        ↓
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Orden de pilotos por categoría */}
              <div className="ch-orden-pilotos">
                <h4>Orden de largada por categoría</h4>
                {tramoCfg.ordenCategorias.map((cat) => {
                  const listaIds = tramoCfg.ordenPilotosPorCategoria[cat] || [];
                  return (
                    <div key={cat} className="ch-cat-bloque" style={{ marginBottom: '10px' }}>
                      <strong>{cat}</strong>
                      {listaIds.map((idKey, idx) => {
                        const p = mapaPilotos.get(idKey);
                        if (!p) return null;
                        return (
                          <div
                            key={idKey}
                            className="ch-piloto-orden-row"
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              padding: '4px 0'
                            }}
                          >
                            <span>
                              {idx + 1}. {p.nombre || p.piloto} ({p.auto || p.vehiculo || 'Auto'})
                            </span>
                            <div style={{ display: 'flex', gap: '6px' }}>
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => moverPilotoEnCategoria(cat, idx, -1)}
                              >
                                ↑
                              </button>
                              <button
                                type="button"
                                disabled={idx === listaIds.length - 1}
                                onClick={() => moverPilotoEnCategoria(cat, idx, 1)}
                              >
                                ↓
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        )}

        {/* Tabla final del control horario */}
        <div className="ch-tabla-wrap" style={{ overflowX: 'auto' }}>
          <h4>Planilla de Largada — {tramoActivo}</h4>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <th>#</th>
                <th>Categoría</th>
                <th>Piloto</th>
                <th>Auto</th>
                <th>Hora Largada</th>
              </tr>
            </thead>
            <tbody>
              {grillaCalculada.map((fila) => (
                <tr key={`${tramoActivo}-${fila._key}`}>
                  <td>{fila.ordenGeneral}</td>
                  <td>{fila.categoriaNombre}</td>
                  <td>{fila.nombre || fila.piloto}</td>
                  <td>{fila.auto || fila.vehiculo || '-'}</td>
                  <td>
                    {esAdmin ? (
                      <input
                        type="time"
                        value={fila.horaLargada}
                        onChange={(e) =>
                          cambiarHoraPilotoCascada(fila._key, e.target.value)
                        }
                      />
                    ) : (
                      <strong>{fila.horaLargada}</strong>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}