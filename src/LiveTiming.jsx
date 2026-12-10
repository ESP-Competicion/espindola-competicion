import { useState, useEffect, Component } from 'react';

const API_BASE = "https://br.assettohosting.com:10314/api/v1";
const TOKEN = import.meta.env.VITE_ASSETTO_API_TOKEN || "ahsm_0a5fdc7e3c9fa77fdba10849c6f9855212f3c4c4d403577";

// Opcional: si tenés una URL/endpoint JSON que devuelva los tiempos reales del tramo (ej. ~1:55)
// podés ponerla acá o en VITE_START_CLOCK_TIMING_URL. Si está vacía, funciona igual que siempre.
const TIMING_STAGE_URL = import.meta.env.VITE_START_CLOCK_TIMING_URL || "";

// Agregá acá los nombres o IDs de tramos que usan Rally Start Clock
const TRAMOS_START_CLOCK = new Set([
  "erally shakedown cutralco",
]);

const normalizarTexto = (valor = "") =>
  String(valor)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();

const parsearTiempoAMs = (valor) => {
  if (valor === null || valor === undefined || valor === "") return 0;
  if (typeof valor === "number") {
    return Number.isFinite(valor) && valor > 0 ? valor : 0;
  }
  const str = String(valor).trim();
  if (!str) return 0;

  // Formato "MM:SS.mmm" o "SS.mmm"
  if (str.includes(":")) {
    const partes = str.split(":");
    const min = Number(partes[0]) || 0;
    const seg = Number(partes[1]) || 0;
    const totalMs = (min * 60 + seg) * 1000;
    return Number.isFinite(totalMs) && totalMs > 0 ? totalMs : 0;
  }

  const num = Number(str);
  if (!Number.isFinite(num) || num <= 0) return 0;
  if (num < 1000 && str.includes(".")) return Math.round(num * 1000);
  return num;
};

const esTramoStartClock = (pistaTexto, jugador = null) => {
  const modoJugador = normalizarTexto(
    jugador?.timingMode || jugador?.timing_mode || jugador?.source || ""
  );
  if (
    jugador?.startClock === true ||
    jugador?.rallyStartClock === true ||
    modoJugador === "rally_start_clock" ||
    modoJugador === "start_clock"
  ) {
    return true;
  }

  const pistaJugador = jugador?.track?.name || jugador?.track || jugador?.stage || "";
  const clave = normalizarTexto(pistaJugador || pistaTexto);
  if (!clave) return false;

  if (TRAMOS_START_CLOCK.has(clave)) return true;
  if (
    clave.includes("start_clock") ||
    clave.includes("start clock") ||
    clave.includes("rally_start_clock")
  ) {
    return true;
  }

  for (const tramo of TRAMOS_START_CLOCK) {
    const tramoNorm = normalizarTexto(tramo);
    if (tramoNorm && clave.includes(tramoNorm)) {
      return true;
    }
  }

  return false;
};

const obtenerTiempoRealStartClock = (j, tipo = "best") => {
  if (!j || typeof j !== "object") return 0;
  const camposBest = [
    j.startClockBestMs,
    j.rallyStartClockBestMs,
    j.stageBestMs,
    j.clockBestMs,
    j.startClockBestTime,
    j.externalBestMs,
  ];
  const camposLast = [
    j.startClockLastMs,
    j.rallyStartClockLastMs,
    j.stageTimeMs,
    j.clockTimeMs,
    j.rallyTimeMs,
    j.startClockTimeMs,
    j.startClockLastTime,
    j.externalLastMs,
  ];

  const candidatos = tipo === "best" ? camposBest : camposLast;
  for (const val of candidatos) {
    const ms = parsearTiempoAMs(val);
    if (ms > 0) return ms;
  }
  return 0;
};

const combinarTiemposExternos = (jugadoresLista, registrosExternos, nombrePistaActual) => {
  if (!Array.isArray(registrosExternos) || registrosExternos.length === 0) {
    return jugadoresLista;
  }

  const pistaNorm = normalizarTexto(nombrePistaActual);

  const mapaPorPiloto = new Map();
  for (const item of registrosExternos) {
    if (!item || typeof item !== "object") continue;
    const nombreClave = normalizarTexto(item.driver || item.driverName || item.name || item.piloto || "");
    if (!nombreClave) continue;

    const tramoItem = normalizarTexto(item.track || item.trackName || item.stage || "");
    if (tramoItem && pistaNorm && !tramoItem.includes(pistaNorm) && !pistaNorm.includes(tramoItem)) {
      continue;
    }

    const tiemposCandidatos = [
      parsearTiempoAMs(item.pasada4),
      parsearTiempoAMs(item.pasada3),
      parsearTiempoAMs(item.pasada2),
      parsearTiempoAMs(item.pasada1),
      parsearTiempoAMs(item.stageTimeMs),
      parsearTiempoAMs(item.lastTimeMs),
      parsearTiempoAMs(item.timeMs),
      parsearTiempoAMs(item.time),
    ].filter((t) => t > 0);

    const ultimoMs = tiemposCandidatos.length > 0 ? tiemposCandidatos[0] : 0;
    const mejorMs = tiemposCandidatos.length > 0 ? Math.min(...tiemposCandidatos) : 0;

    if (ultimoMs > 0 || mejorMs > 0) {
      mapaPorPiloto.set(nombreClave, {
        startClockLastMs: ultimoMs,
        startClockBestMs: mejorMs,
        timingMode: "rally_start_clock",
      });
    }
  }

  return jugadoresLista.map((j) => {
    if (!j || typeof j !== "object") return j;
    const nombreClave = normalizarTexto(j.name || j.driverName || "");
    const match = mapaPorPiloto.get(nombreClave);
    if (!match) return j;
    return {
      ...j,
      startClockLastMs: match.startClockLastMs || j.startClockLastMs,
      startClockBestMs: match.startClockBestMs || j.startClockBestMs,
      timingMode: match.timingMode || j.timingMode,
    };
  });
};

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  componentDidCatch(error, errorInfo) {
    console.error("Error en LiveTiming:", error, errorInfo);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="bg-red-950/80 border-2 border-red-500 text-white p-6 rounded-2xl max-w-4xl mx-auto my-6 font-wrc text-sm">
          <h2 className="text-xl text-red-400 font-black mb-2">⚠️ ERROR EN EL COMPONENTE</h2>
          <pre className="text-xs text-red-300 overflow-auto">{this.state.error?.toString()}</pre>
        </div>
      );
    }
    return this.props.children;
  }
}

const extraerTexto = (valor, porDefecto = '---') => {
  if (valor === null || valor === undefined || valor === '') return porDefecto;
  if (typeof valor === 'string' || typeof valor === 'number') return String(valor);
  if (typeof valor === 'object') {
    return valor.name || valor.type || valor.model || valor.title || porDefecto;
  }
  return porDefecto;
};

const formatearTiempo = (ms) => {
  if (!ms || ms <= 0 || isNaN(ms)) return "--:--.---";
  const minutos = Math.floor(ms / 60000);
  const segundos = Math.floor((ms % 60000) / 1000);
  const milesimas = Math.floor(ms % 1000);
  return `${minutos > 0 ? minutos + ':' : ''}${String(segundos).padStart(minutos > 0 ? 2 : 1, '0')}.${String(milesimas).padStart(3, '0')}`;
};

const formatearSector = (ms) => {
  if (!ms || ms <= 0 || isNaN(ms)) return "--.---";
  const valorMs = ms < 1000 ? ms * 1000 : ms;
  const segundos = Math.floor(valorMs / 1000);
  const milesimas = Math.floor(valorMs % 1000);
  return `${segundos}.${String(milesimas).padStart(3, '0')}`;
};

const formatearDiferencia = (ms) => {
  if (!ms || ms <= 0 || isNaN(ms)) return "---";
  return `+${(ms / 1000).toFixed(3)}`;
};

const obtenerEstadoRelojStartClock = (fechaActual) => {
  const sec = fechaActual.getSeconds();
  if (sec <= 1) {
    return { activo: true, esVerde: true, display: "00", etiqueta: "VERDE (SALIDA)" };
  }
  if (sec >= 55) {
    const value = 60 - sec;
    return {
      activo: true,
      esVerde: false,
      display: String(value).padStart(2, "0"),
      etiqueta: "CUENTA REGRESIVA",
    };
  }
  return { activo: false, esVerde: false, display: "--", etiqueta: "ESPERA" };
};

const obtenerMejorTiempoInfo = (j, esStartClock) => {
  const realClockMs = obtenerTiempoRealStartClock(j, "best");
  if (realClockMs > 0) {
    return { ms: realClockMs, esTiempoRealStartClock: true };
  }
  const baseMs = parsearTiempoAMs(j?.bestLapMs);
  return {
    ms: baseMs,
    esTiempoRealStartClock: baseMs > 0 && esStartClock,
  };
};

const obtenerUltimoTiempoInfo = (j, esStartClock) => {
  const realClockMs = obtenerTiempoRealStartClock(j, "last");
  if (realClockMs > 0) {
    return { ms: realClockMs, esTiempoRealStartClock: true };
  }
  const baseMs = parsearTiempoAMs(j?.lastLapMs);
  return {
    ms: baseMs,
    esTiempoRealStartClock: baseMs > 0 && esStartClock,
  };
};

const obtenerSectoresJugador = (j) => {
  if (j?.lastLap?.sectors && Array.isArray(j.lastLap.sectors)) {
    return j.lastLap.sectors.map(s => Number(s) || 0);
  }
  if (j?.bestLap?.sectors && Array.isArray(j.bestLap.sectors)) {
    return j.bestLap.sectors.map(s => Number(s) || 0);
  }
  if (Array.isArray(j?.sectors) && j.sectors.length > 0) {
    return j.sectors.map(s => Number(s) || 0);
  }
  const s1 = Number(j?.s1 ?? j?.sector1 ?? j?.lastLap?.s1 ?? j?.lastLap?.sector1 ?? 0);
  const s2 = Number(j?.s2 ?? j?.sector2 ?? j?.lastLap?.s2 ?? j?.lastLap?.sector2 ?? 0);
  const s3 = Number(j?.s3 ?? j?.sector3 ?? j?.lastLap?.s3 ?? j?.lastLap?.sector3 ?? 0);

  if (s1 > 0 || s2 > 0 || s3 > 0) {
    return [s1, s2, s3];
  }
  return [0, 0, 0];
};

function ContenidoLiveTiming() {
  const [servidor, setServidor] = useState(null);
  const [jugadores, setJugadores] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [filtroModo, setFiltroModo] = useState("todos"); // "todos" | "start_clock" | "estandar"
  const [ahora, setAhora] = useState(() => new Date());

  useEffect(() => {
    const relojTick = setInterval(() => {
      setAhora(new Date());
    }, 250);
    return () => clearInterval(relojTick);
  }, []);

  useEffect(() => {
    let montado = true;

    async function obtenerTelemetria() {
      try {
        const headers = {
          'Authorization': `Bearer ${TOKEN}`,
          'Accept': 'application/json'
        };

        let dataServidorActual = null;
        const resServidor = await fetch(`${API_BASE}/server`, { headers }).catch(() => null);
        if (resServidor && resServidor.ok) {
          dataServidorActual = await resServidor.json();
          if (montado && dataServidorActual) setServidor(dataServidorActual);
        }

        const resJugadores = await fetch(`${API_BASE}/players`, { headers }).catch(() => null);
        if (resJugadores && resJugadores.ok) {
          const dataJugadores = await resJugadores.json();

          if (montado) {
            let lista = [];
            if (Array.isArray(dataJugadores)) {
              lista = dataJugadores;
            } else if (dataJugadores?.data && Array.isArray(dataJugadores.data)) {
              lista = dataJugadores.data;
            } else if (dataJugadores?.players && Array.isArray(dataJugadores.players)) {
              lista = dataJugadores.players;
            } else if (dataJugadores && typeof dataJugadores === 'object') {
              lista = Object.values(dataJugadores);
            }

            if (TIMING_STAGE_URL) {
              const resExternos = await fetch(TIMING_STAGE_URL).catch(() => null);
              if (resExternos && resExternos.ok) {
                const dataExternos = await resExternos.json().catch(() => null);
                const listaExterna = Array.isArray(dataExternos)
                  ? dataExternos
                  : Array.isArray(dataExternos?.data)
                  ? dataExternos.data
                  : Array.isArray(dataExternos?.records)
                  ? dataExternos.records
                  : [];
                const pistaActual = extraerTexto(
                  dataServidorActual?.track?.name || dataServidorActual?.track,
                  ""
                );
                lista = combinarTiemposExternos(lista, listaExterna, pistaActual);
              }
            }

            setJugadores(lista);
          }
        }

        if (montado) setCargando(false);
      } catch (err) {
        console.error("Error en fetch:", err);
        if (montado) setCargando(false);
      }
    }

    obtenerTelemetria();
    const intervalo = setInterval(obtenerTelemetria, 3000);

    return () => {
      montado = false;
      clearInterval(intervalo);
    };
  }, []);

  const nombrePista = extraerTexto(servidor?.track?.name || servidor?.track, 'AUTÓDROMO RÍO CUARTO');
  const estadoSesion = extraerTexto(servidor?.session?.type || servidor?.session?.name || servidor?.session, 'PRACTICE');

  const tramoActualUsaStartClock = esTramoStartClock(nombrePista);
  const hayRegistrosStartClock =
    tramoActualUsaStartClock ||
    TRAMOS_START_CLOCK.size > 0 ||
    jugadores.some(
      (j) =>
        typeof j === 'object' &&
        j !== null &&
        (esTramoStartClock(nombrePista, j) ||
          obtenerTiempoRealStartClock(j, "best") > 0 ||
          obtenerTiempoRealStartClock(j, "last") > 0)
    );

  const estadoReloj = obtenerEstadoRelojStartClock(ahora);

  const cantidadSectores = 3;
  const arraySectores = Array.from({ length: cantidadSectores }, (_, i) => i);

  const jugadoresFiltradosPorModo = jugadores
    .filter((j) => typeof j === 'object' && j !== null)
    .filter((j) => {
      if (filtroModo === "todos") return true;
      const usaClock =
        esTramoStartClock(nombrePista, j) ||
        obtenerTiempoRealStartClock(j, "best") > 0 ||
        obtenerTiempoRealStartClock(j, "last") > 0;
      return filtroModo === "start_clock" ? usaClock : !usaClock;
    });

  const jugadoresOrdenados = [...jugadoresFiltradosPorModo].sort((a, b) => {
    const infoA = obtenerMejorTiempoInfo(a, esTramoStartClock(nombrePista, a));
    const infoB = obtenerMejorTiempoInfo(b, esTramoStartClock(nombrePista, b));
    const tA = infoA.ms || Infinity;
    const tB = infoB.ms || Infinity;
    return (tA === 0 ? Infinity : tA) - (tB === 0 ? Infinity : tB);
  });

  const mejorTiempoAbsoluto =
    jugadoresOrdenados.length > 0
      ? obtenerMejorTiempoInfo(jugadoresOrdenados[0], esTramoStartClock(nombrePista, jugadoresOrdenados[0])).ms || null
      : null;

  const mejoresSectoresGlobales = arraySectores.map(sIdx => {
    let mejor = Infinity;
    jugadoresOrdenados.forEach(j => {
      const sectoresPiloto = obtenerSectoresJugador(j);
      const val = Number(sectoresPiloto[sIdx]);
      if (val > 0 && val < mejor) {
        mejor = val;
      }
    });
    return mejor === Infinity ? null : mejor;
  });

  return (
    <div className="w-full px-3 md:px-6 py-3 font-wrc text-white uppercase space-y-4 max-w-[1400px] mx-auto text-xs">

      {/* CABECERA COMPACTA */}
      <div className="bg-neutral-900/90 backdrop-blur-md border border-[#38bdf8]/40 rounded-2xl px-4 py-3 shadow-xl flex flex-col lg:flex-row justify-between items-start lg:items-center gap-3 w-full">
        <div>
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
            <span className="text-[9px] text-emerald-400 tracking-widest font-bold">LIVE TIMING OFICIAL • ESPÍNDOLA COMPETICIÓN</span>
            {tramoActualUsaStartClock && (
              <span className="bg-amber-500/20 text-amber-300 border border-amber-400/50 text-[9px] font-black px-2 py-0.5 rounded">
                RALLY START CLOCK ACTIVO
              </span>
            )}
            {tramoActualUsaStartClock && (
              <span
                className={`text-[9px] font-mono font-black px-2 py-0.5 rounded border ${
                  estadoReloj.esVerde
                    ? "bg-emerald-500/25 text-emerald-300 border-emerald-400/60"
                    : estadoReloj.activo
                    ? "bg-amber-500/25 text-amber-200 border-amber-400/60"
                    : "bg-neutral-800 text-neutral-300 border-white/15"
                }`}
              >
                CLOCK {estadoReloj.display} • {estadoReloj.etiqueta}
              </span>
            )}
          </div>
          <h2 className="text-xs md:text-sm text-white font-black tracking-wide truncate max-w-[700px]">
            {extraerTexto(servidor?.name, "ESPINDOLA COMPETICION | SERVER OFICIAL")}
          </h2>
        </div>

        <div className="grid grid-cols-3 gap-2 text-[11px] w-full lg:w-auto">
          <div className="bg-neutral-950/90 px-3 py-2 rounded-xl border border-white/10 text-center">
            <span className="text-neutral-400 block text-[9px]">SESIÓN</span>
            <span className="text-white text-xs">{estadoSesion}</span>
          </div>
          <div className="bg-neutral-950/90 px-3 py-2 rounded-xl border border-white/10 text-center">
            <span className="text-neutral-400 block text-[9px]">PILOTOS EN PISTA</span>
            <span className="text-[#38bdf8] text-xs">{jugadoresOrdenados.length} / {servidor?.slots || 20}</span>
          </div>
          <div className="bg-neutral-950/90 px-3 py-2 rounded-xl border border-white/10 text-center">
            <span className="text-neutral-400 block text-[9px]">RÉCORD DE SESIÓN</span>
            <span className="text-purple-400 text-xs font-mono font-black">{formatearTiempo(mejorTiempoAbsoluto)}</span>
          </div>
        </div>
      </div>

      {/* CONTENEDOR PRINCIPAL: TABLA DE TIEMPOS */}
      <div className="w-full">
        <div className="bg-neutral-950/85 backdrop-blur-md border border-white/15 rounded-2xl overflow-hidden shadow-2xl w-full">
          <div className="bg-gradient-to-r from-[#38bdf8]/20 via-neutral-900 to-neutral-900 px-4 py-2.5 border-b border-[#38bdf8]/30 flex flex-wrap justify-between items-center gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="bg-[#38bdf8] text-slate-950 text-[10px] font-black px-2 py-0.5 rounded">EN VIVO</span>
              <h3 className="text-white text-xs tracking-wider font-black">CLASIFICACIÓN Y PARCIALES</h3>

              {hayRegistrosStartClock && (
                <div className="flex items-center gap-1 ml-2 bg-black/60 p-0.5 rounded-lg border border-white/10 text-[10px]">
                  <button
                    type="button"
                    onClick={() => setFiltroModo("todos")}
                    className={`px-2 py-0.5 rounded font-bold transition ${
                      filtroModo === "todos" ? "bg-[#38bdf8] text-slate-950" : "text-neutral-300 hover:text-white"
                    }`}
                  >
                    TODOS
                  </button>
                  <button
                    type="button"
                    onClick={() => setFiltroModo("start_clock")}
                    className={`px-2 py-0.5 rounded font-bold transition ${
                      filtroModo === "start_clock" ? "bg-amber-400 text-slate-950" : "text-amber-300/80 hover:text-amber-200"
                    }`}
                  >
                    START CLOCK
                  </button>
                  <button
                    type="button"
                    onClick={() => setFiltroModo("estandar")}
                    className={`px-2 py-0.5 rounded font-bold transition ${
                      filtroModo === "estandar" ? "bg-neutral-200 text-slate-950" : "text-neutral-400 hover:text-white"
                    }`}
                  >
                    ESTÁNDAR
                  </button>
                </div>
              )}
            </div>
            <span className="text-[11px] text-[#38bdf8] font-bold truncate max-w-[350px]">
              🏁 {nombrePista}
            </span>
          </div>

          <div className="w-full overflow-x-auto">
            <table className="w-full text-left border-collapse whitespace-nowrap text-xs">
              <thead>
                <tr className="border-b border-white/15 text-[#38bdf8] tracking-wider bg-black/70">
                  <th className="py-2.5 px-3 text-center w-10">POS</th>
                  <th className="py-2.5 px-3">PILOTO</th>
                  <th className="py-2.5 px-3">AUTO</th>
                  <th className="py-2.5 px-3 text-right">LAST</th>
                  <th className="py-2.5 px-3 text-right">GAP</th>
                  <th className="py-2.5 px-3 text-right">DELTA</th>
                  <th className="py-2.5 px-3 text-center">VUELTAS</th>
                  {arraySectores.map((idx) => (
                    <th key={`header-s-${idx}`} className="py-2.5 px-2 text-center text-neutral-300 bg-white/[0.02] border-l border-white/5">
                      S{idx + 1}
                    </th>
                  ))}
                  <th className="py-2.5 px-3 text-right border-l border-white/10 text-purple-400">MEJOR</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-white/10">
                {cargando ? (
                  <tr>
                    <td colSpan={8 + cantidadSectores} className="text-center py-10 text-neutral-400 text-xs">
                      SINCRONIZANDO TELEMETRÍA...
                    </td>
                  </tr>
                ) : jugadoresOrdenados.length === 0 ? (
                  <tr>
                    <td colSpan={8 + cantidadSectores} className="text-center py-10 text-neutral-400 text-xs">
                      ESPERANDO DATOS EN PISTA...
                    </td>
                  </tr>
                ) : (
                  jugadoresOrdenados.map((j, index) => {
                    const nombrePiloto = extraerTexto(j?.name, "PILOTO");
                    const modeloAuto = extraerTexto(j?.car?.name, "AUTO");
                    const vueltas = Number(j?.laps) || 0;
                    const esStartClockFila =
                      esTramoStartClock(nombrePista, j) ||
                      obtenerTiempoRealStartClock(j, "best") > 0 ||
                      obtenerTiempoRealStartClock(j, "last") > 0;

                    const infoMejor = obtenerMejorTiempoInfo(j, esStartClockFila);
                    const infoUltimo = obtenerUltimoTiempoInfo(j, esStartClockFila);

                    const mejorLapMs = infoMejor.ms;
                    const ultimoMs = infoUltimo.ms;
                    const ultimoFormateado = formatearTiempo(ultimoMs);

                    let gapTexto = "---";
                    if (index === 0 && mejorLapMs > 0) {
                      gapTexto = "LÍDER";
                    } else if (mejorLapMs > 0 && mejorTiempoAbsoluto > 0) {
                      gapTexto = formatearDiferencia(mejorLapMs - mejorTiempoAbsoluto);
                    }

                    let deltaTexto = "---";
                    if (index > 0 && mejorLapMs > 0) {
                      const infoAdelante = obtenerMejorTiempoInfo(
                        jugadoresOrdenados[index - 1],
                        esTramoStartClock(nombrePista, jugadoresOrdenados[index - 1])
                      );
                      if (infoAdelante.ms > 0) {
                        deltaTexto = formatearDiferencia(mejorLapMs - infoAdelante.ms);
                      }
                    }

                    const sectoresPiloto = obtenerSectoresJugador(j);
                    const esPrimero = index === 0;
                    const colorPos = esPrimero
                      ? "bg-[#38bdf8] text-slate-950 font-black"
                      : index === 1
                      ? "bg-neutral-300 text-black font-black"
                      : index === 2
                      ? "bg-sky-700 text-white font-black"
                      : "text-neutral-300 font-bold";

                    return (
                      <tr key={j?.steamId || j?.carId || index} className={`transition ${esPrimero ? 'bg-[#38bdf8]/10 hover:bg-[#38bdf8]/15' : 'hover:bg-white/5'}`}>
                        <td className="py-2.5 px-3 text-center">
                          <span className={`inline-block w-5 h-5 leading-5 rounded text-[11px] ${colorPos}`}>{index + 1}</span>
                        </td>
                        <td className="py-2.5 px-3 font-bold text-white">
                          <div className="flex items-center gap-2">
                            <span>{nombrePiloto}</span>
                            {esStartClockFila && (
                              <span className="bg-amber-500/20 text-amber-300 border border-amber-400/40 text-[9px] font-black px-1.5 py-0.2 rounded">
                                START CLOCK
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-neutral-300 text-[11px]">{modeloAuto}</td>
                        <td className="py-2.5 px-3 text-right font-mono text-sky-300 font-bold">
                          <div className="inline-flex flex-col items-end">
                            <span>{ultimoFormateado}</span>
                            {infoUltimo.esTiempoRealStartClock && ultimoMs > 0 && (
                              <span className="text-[8px] text-amber-300 font-sans font-black tracking-wider">
                                REAL • CLOCK
                              </span>
                            )}
                          </div>
                        </td>
                        <td className={`py-2.5 px-3 text-right font-mono text-[11px] ${index === 0 && mejorLapMs > 0 ? 'text-[#38bdf8] font-bold' : 'text-neutral-300'}`}>{gapTexto}</td>
                        <td className="py-2.5 px-3 text-right font-mono text-[11px] text-neutral-400">{deltaTexto}</td>
                        <td className="py-2.5 px-3 text-center text-white font-bold">{vueltas}</td>

                        {arraySectores.map((sIdx) => {
                          const valSector = Number(sectoresPiloto[sIdx]);
                          const esMejorSector = mejoresSectoresGlobales[sIdx] !== null && valSector === mejoresSectoresGlobales[sIdx];

                          return (
                            <td
                              key={`cell-s-${index}-${sIdx}`}
                              className={`py-2.5 px-2 text-center font-mono text-[11px] border-l border-white/5 ${
                                esMejorSector ? 'bg-purple-600/30 text-purple-300 font-black border-purple-500/50' : 'text-neutral-300 bg-white/[0.01]'
                              }`}
                            >
                              {formatearSector(valSector)}
                            </td>
                          );
                        })}

                        <td className="py-2.5 px-3 text-right font-mono font-black text-purple-400 border-l border-white/10 bg-purple-950/20">
                          <div className="inline-flex flex-col items-end">
                            <span>{formatearTiempo(mejorLapMs)}</span>
                            {infoMejor.esTiempoRealStartClock && mejorLapMs > 0 && (
                              <span className="text-[8px] text-amber-300 font-sans font-black tracking-wider">
                                REAL • CLOCK
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LiveTiming() {
  return (
    <ErrorBoundary>
      <ContenidoLiveTiming />
    </ErrorBoundary>
  );
}