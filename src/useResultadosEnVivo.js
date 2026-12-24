import { useEffect, useRef, useState } from 'react';

// Comparte los tiempos de cada evento usando la tabla "resultados_sesiones" del Worker.
const TABLA = 'resultados_sesiones';
const TIPO = 'LIVE_EVENTO';
const INTERVALO_MS = 5000;

// forzadoGuardadoEn cambia en cada escaneo: se ignora para no subir datos repetidos
const firma = ({ forzadoGuardadoEn, ...resto }) => JSON.stringify(resto);

const tieneDatos = (d) =>
  Boolean(d.finalizadoEn) ||
  (d.sanciones || []).length > 0 ||
  (d.clasificacion || []).some((p) => (p.tramosSeg || []).some((t) => t > 0));

export default function useResultadosEnVivo({
  api, resultados, setResultados, guardarLocal, esAdmin, activo, onEstado
}) {
  const base = useRef({}); // última versión conocida del servidor, por evento
  const cola = useRef(Promise.resolve());
  const pendientes = useRef(0);
  const escrituras = useRef(0);
  const [cargado, setCargado] = useState(false);

  // Lectura: al abrir la web y cada 5 s con tiempos o resultados abiertos
  useEffect(() => {
    let montado = true;
    const leer = async () => {
      const version = escrituras.current;
      const { data, error } = await api.from(TABLA).eq('sesion_tipo', TIPO).select();
      // descartar si falló o si hubo una subida mientras se consultaba
      if (!montado || error || pendientes.current > 0 || version !== escrituras.current) return;

      const nuevos = {};
      (data || []).forEach((fila) => {
        const evId = String(fila.evento_id);
        const datos = fila.datos_json;
        if (!datos || typeof datos !== 'object') return;
        const f = firma(datos);
        if (base.current[evId] !== f) {
          base.current[evId] = f;
          nuevos[evId] = datos;
        }
      });

      if (Object.keys(nuevos).length) {
        setResultados((prev) => {
          const siguiente = { ...prev, ...nuevos };
          guardarLocal(siguiente);
          return siguiente;
        });
      }
      setCargado(true);
    };

    leer();
    const id = activo ? setInterval(leer, INTERVALO_MS) : null;
    return () => {
      montado = false;
      if (id) clearInterval(id);
    };
  }, [activo]);

  // Escritura: solo el admin, y recién después de haber leído el servidor
  useEffect(() => {
    if (!esAdmin || !cargado) return;
    const espera = setTimeout(() => {
      Object.entries(resultados).forEach(([evId, datos]) => {
        const f = firma(datos);
        if (base.current[evId] === f) return;
        if (base.current[evId] === undefined && !tieneDatos(datos)) return;

        pendientes.current += 1;
        escrituras.current += 1;
        cola.current = cola.current.then(async () => {
          const ahora = new Date().toISOString();
          const { error } = await api.from(TABLA).insert(
            {
              id: `live-${evId}`,
              evento_id: evId,
              sesion_tipo: TIPO,
              titulo: `TIEMPOS EN VIVO ${evId}`,
              pista: 'RALLY',
              circuito: 'RALLY',
              fecha: ahora,
              created_at: ahora,
              datos_json: datos
            },
            { upsert: true }
          );
          pendientes.current -= 1;
          if (error) onEstado(`NO SE PUDO PUBLICAR: ${error.message}`);
          else base.current[evId] = f;
        });
      });
    }, 600);
    return () => clearTimeout(espera);
  }, [resultados, esAdmin, cargado]);
}
