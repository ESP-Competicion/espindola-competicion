import { useState, useEffect, useMemo } from 'react';
import { api } from './api';

const API_BASE_ST = "https://br.assettohosting.com:10314/api/v1";
const TOKEN_ST = import.meta.env.VITE_ASSETTO_API_TOKEN || "ahsm_0a5fdc7e3c9fa77fdba10849c6f9855212f3c4c4d403577";

const ESCALA_PUNTOS_DEFAULT = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1];
const LOGO_EQUIPO_URL = "/Logo.SVG";

const BANDERAS_POR_PILOTO = {
  "LUCAS HUTTER": "AR",
  "LEO ESPINDOLA": "AR",
  "PEDRO LANINHA": "BR"
};

const BANDERAS_SVG = {
  AR: `<svg class="flag" viewBox="0 0 24 16" aria-label="ARG"><rect width="24" height="5.33" y="0" fill="#74acdf"/><rect width="24" height="5.34" y="5.33" fill="#ffffff"/><rect width="24" height="5.33" y="10.67" fill="#74acdf"/><circle cx="12" cy="8" r="2.1" fill="#f6b40e"/></svg>`,
  PE: `<svg class="flag" viewBox="0 0 24 16" aria-label="PER"><rect width="8" height="16" x="0" fill="#d91023"/><rect width="8" height="16" x="8" fill="#ffffff"/><rect width="8" height="16" x="16" fill="#d91023"/></svg>`,
  BR: `<svg class="flag" viewBox="0 0 24 16" aria-label="BRA"><rect width="24" height="16" fill="#009b3a"/><polygon points="12,2 22,8 12,14 2,8" fill="#ffdf00"/><circle cx="12" cy="8" r="3.4" fill="#002776"/></svg>`,
  UY: `<svg class="flag" viewBox="0 0 24 16" aria-label="URY"><rect width="24" height="16" fill="#ffffff"/><rect width="24" height="1.8" y="2" fill="#0038a8"/><rect width="24" height="1.8" y="5.6" fill="#0038a8"/><rect width="24" height="1.8" y="9.2" fill="#0038a8"/><rect width="24" height="1.8" y="12.8" fill="#0038a8"/><rect width="10" height="8.8" fill="#ffffff"/><circle cx="5" cy="4.4" r="2.2" fill="#fcd116"/></svg>`,
  PY: `<svg class="flag" viewBox="0 0 24 16" aria-label="PRY"><rect width="24" height="5.33" y="0" fill="#d52b1e"/><rect width="24" height="5.34" y="5.33" fill="#ffffff"/><rect width="24" height="5.33" y="10.67" fill="#0038a8"/><circle cx="12" cy="8" r="2" fill="#f9d616"/></svg>`,
  CL: `<svg class="flag" viewBox="0 0 24 16" aria-label="CHL"><rect width="24" height="8" y="0" fill="#ffffff"/><rect width="24" height="8" y="8" fill="#d52b1e"/><rect width="9" height="8" fill="#0039a6"/><polygon points="4.5,1.8 5.2,3.6 7.1,3.6 5.6,4.7 6.2,6.5 4.5,5.4 2.8,6.5 3.4,4.7 1.9,3.6 3.8,3.6" fill="#ffffff"/></svg>`,
  BO: `<svg class="flag" viewBox="0 0 24 16" aria-label="BOL"><rect width="24" height="5.33" y="0" fill="#d52b1e"/><rect width="24" height="5.34" y="5.33" fill="#f9e300"/><rect width="24" height="5.33" y="10.67" fill="#007934"/></svg>`,
  ES: `<svg class="flag" viewBox="0 0 24 16" aria-label="ESP"><rect width="24" height="4" y="0" fill="#aa151b"/><rect width="24" height="8" y="4" fill="#f1bf00"/><rect width="24" height="4" y="12" fill="#aa151b"/></svg>`,
  IT: `<svg class="flag" viewBox="0 0 24 16" aria-label="ITA"><rect width="8" height="16" x="0" fill="#009246"/><rect width="8" height="16" x="8" fill="#ffffff"/><rect width="8" height="16" x="16" fill="#ce2b37"/></svg>`,
  US: `<svg class="flag" viewBox="0 0 24 16" aria-label="USA"><rect width="24" height="16" fill="#b22234"/><rect width="24" height="2.28" y="2.28" fill="#ffffff"/><rect width="24" height="2.28" y="6.84" fill="#ffffff"/><rect width="24" height="2.28" y="11.4" fill="#ffffff"/><rect width="10.5" height="9.12" fill="#3c3b6e"/></svg>`
};

function obtenerCodigoPais(nombrePiloto) {
  const limpio = String(nombrePiloto || '').trim().toUpperCase();
  if (BANDERAS_POR_PILOTO[limpio]) {
    return BANDERAS_POR_PILOTO[limpio];
  }
  const codigos = [
    { key: 'PER', code: 'PE' },
    { key: 'BRA', code: 'BR' },
    { key: 'URY', code: 'UY' },
    { key: 'URU', code: 'UY' },
    { key: 'PRY', code: 'PY' },
    { key: 'PAR', code: 'PY' },
    { key: 'CHL', code: 'CL' },
    { key: 'CHI', code: 'CL' },
    { key: 'BOL', code: 'BO' },
    { key: 'ESP', code: 'ES' },
    { key: 'ITA', code: 'IT' },
    { key: 'USA', code: 'US' },
    { key: 'ARG', code: 'AR' }
  ];
  for (const item of codigos) {
    if (limpio.includes(`[${item.key}]`) || limpio.includes(`(${item.key})`) || limpio.endsWith(` ${item.key}`)) {
      return item.code;
    }
  }
  return 'AR';
}

function renderBanderaHtml(nombrePiloto) {
  const code = obtenerCodigoPais(nombrePiloto);
  return `${BANDERAS_SVG[code] || BANDERAS_SVG.AR}<span class="pais-txt">${code === 'PE' ? 'PER' : code === 'BR' ? 'BRA' : code === 'UY' ? 'URY' : code === 'PY' ? 'PRY' : code === 'CL' ? 'CHL' : code === 'BO' ? 'BOL' : code === 'ES' ? 'ESP' : code === 'IT' ? 'ITA' : code === 'US' ? 'USA' : 'ARG'}</span>`;
}

const extraerTexto = (valor, porDefecto = '---') => {
  if (valor === null || valor === undefined || valor === '') return porDefecto;
  if (typeof valor === 'string' || typeof valor === 'number') return String(valor);
  if (typeof valor === 'object') {
    return valor.name || valor.type || valor.model || valor.title || porDefecto;
  }
  return porDefecto;
};

const detectarCategoria = (j, nombreAuto = '') => {
  const rawCat = extraerTexto(
    j?.carClass || j?.class || j?.category || j?.categoria || j?.car?.class || j?.car?.category || '',
    ''
  ).trim().toUpperCase();

  if (rawCat && rawCat !== '---') {
    return rawCat;
  }

  const autoUpper = String(nombreAuto || '').toUpperCase();

  const patronesConocidos = [
    'RALLY1', 'RC1',
    'RALLY2', 'RC2',
    'RALLY3', 'RC3',
    'RALLY4', 'RC4',
    'RALLY5', 'RC5',
    'AYGO CUP', 'AYGO',
    'GT3', 'GT4', 'GTE',
    'TCR', 'N5', 'MAXI', 'HISTORIC', 'GROUP A', 'GROUP B'
  ];

  for (const patron of patronesConocidos) {
    if (autoUpper.includes(patron)) {
      return patron;
    }
  }

  return 'GENERAL';
};

function formatearMilisegundos(ms) {
  if (!ms || isNaN(ms) || ms === 0) return "--:--.---";
  const totalSeconds = ms / 1000;
  const mins = Math.floor(totalSeconds / 60);
  const secs = (totalSeconds % 60).toFixed(3);
  const secsFormatted = Number(secs) < 10 ? `0${secs}` : secs;
  return `${mins}:${secsFormatted}`;
}

function parsearTiempoAMilisegundos(textoTiempo) {
  const limpio = String(textoTiempo || '').trim().replace(',', '.');
  if (!limpio) return 0;

  if (limpio.includes(':')) {
    const partes = limpio.split(':');
    if (partes.length !== 2) return NaN;
    const mins = Number(partes[0]);
    const segs = Number(partes[1]);
    if (isNaN(mins) || isNaN(segs) || mins < 0 || segs < 0) return NaN;
    return Math.round((mins * 60 + segs) * 1000);
  }

  const segsDirectos = Number(limpio);
  if (isNaN(segsDirectos) || segsDirectos < 0) return NaN;
  return Math.round(segsDirectos * 1000);
}

function convertirMsASegundos(ms) {
  return (Number(ms) || 0) / 1000;
}

function formatearFechaSesion(s) {
  const fechaRaw = s.fecha || s.created_at || s.inserted_at;
  if (!fechaRaw) return `SESIÓN #${s.id}`;
  return new Date(fechaRaw).toLocaleString();
}

function escaparHtml(texto) {
  return String(texto ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export default function ResultadosRallyServer({
  esAdmin,
  eventoId = null,
  campeonatoId = null,
  numeroFecha = null,
  tituloEvento = '',
  onVolver = null
}) {
  const [vistaPrincipal, setVistaPrincipal] = useState('rally');
  const [subVistaRally, setSubVistaRally] = useState('general');
  const [categoriaSeleccionada, setCategoriaSeleccionada] = useState('TODAS');

  const [sesionesServidor, setSesionesServidor] = useState([]);
  const [inscripcionesPilotos, setInscripcionesPilotos] = useState([]);
  const [sesionActivaId, setSesionActivaId] = useState(null);
  const [guardandoManual, setGuardandoManual] = useState(false);
  const [guardandoTiempoManual, setGuardandoTiempoManual] = useState(false);
  const [aplicandoSancion, setAplicandoSancion] = useState(false);
  const [enviandoPuntosCamp, setEnviandoPuntosCamp] = useState(false);
  const [borrando, setBorrando] = useState(false);

  const [mostrarFormManual, setMostrarFormManual] = useState(false);
  const [mostrarEditarSancion, setMostrarEditarSancion] = useState(false);

  const [formTiempoManual, setFormTiempoManual] = useState({
    tramoIndex: '0',
    piloto: '',
    auto: '',
    categoria: 'RC2',
    tiempoTexto: ''
  });

  const [formSancion, setFormSancion] = useState({
    piloto: '',
    tramoIndex: '0',
    segundosSancion: '10',
    razon: ''
  });

  useEffect(() => {
    cargarSesionesServidor();
    cargarInscripcionesPilotos();
  }, [eventoId]);

  async function cargarInscripcionesPilotos() {
    try {
      const filtros = eventoId
        ? { eq_evento_id: String(eventoId), order: 'created_at.desc' }
        : { order: 'created_at.desc' };

      const { data, error } = await api.from('inscripciones').select(filtros);
      if (error) {
        console.error("Error al cargar inscripciones:", error.message);
        return;
      }

      const filas = Array.isArray(data)
        ? (eventoId
            ? data.filter((ins) => String(ins.evento_id) === String(eventoId))
            : data)
        : [];

      setInscripcionesPilotos(filas);
    } catch (err) {
      console.error("Error inesperado cargando inscripciones:", err);
    }
  }

  const mapaInscripciones = useMemo(() => {
    const mapa = new Map();
    inscripcionesPilotos.forEach((ins) => {
      const clave = String(ins?.nombre_piloto || '').trim().toUpperCase();
      if (!clave || mapa.has(clave)) return;

      const autoInsc = String(ins?.auto_seleccionado || '').trim().toUpperCase();
      const catInsc = String(ins?.categoria_seleccionada || '').trim().toUpperCase();

      mapa.set(clave, {
        auto: autoInsc || '',
        categoria: catInsc || ''
      });
    });
    return mapa;
  }, [inscripcionesPilotos]);

  const resolverAutoYCategoria = (j, nombrePiloto = '') => {
    const autoServer = typeof j?.auto === 'object'
      ? (j.auto.name || 'AUTO')
      : (j?.auto || j?.car || 'AUTO');
    const autoServerLimpio = String(autoServer || 'AUTO').trim().toUpperCase();
    const catServerLimpia = detectarCategoria(j, autoServerLimpio);

    const clavePiloto = String(nombrePiloto || '').trim().toUpperCase();
    const insc = mapaInscripciones.get(clavePiloto);

    return {
      auto: insc?.auto || autoServerLimpio,
      categoria: insc?.categoria || catServerLimpia
    };
  };

  async function cargarSesionesServidor() {
    const filtros = eventoId
      ? { eq_evento_id: String(eventoId), order: 'fecha.desc' }
      : { order: 'fecha.desc' };

    const { data, error } = await api.from('resultados_sesiones').select(filtros);

    if (error) {
      console.error("Error al cargar desde API:", error.message);
      return;
    }

    const filas = Array.isArray(data)
      ? (eventoId
          ? data.filter(s => String(s.evento_id) === String(eventoId))
          : data)
      : [];

    if (filas.length > 0) {
      setSesionesServidor(filas);
      setSesionActivaId((prevId) => {
        if (prevId && filas.some(s => s.id === prevId)) return prevId;
        return filas[0].id;
      });
    } else {
      setSesionesServidor([]);
      setSesionActivaId(null);
    }
  }

  const sesionesCronologicas = useMemo(() => [...sesionesServidor].reverse(), [sesionesServidor]);

  const rankingConTramos = useMemo(() => {
    if (sesionesCronologicas.length === 0) return [];

    const acumulados = {};
    sesionesCronologicas.slice(0, 4).forEach((ses, sIdx) => {
      if (ses && Array.isArray(ses.datos_json)) {
        ses.datos_json.forEach((j) => {
          const nombre = String(j.nombre || j.driver || j.name || '').trim().toUpperCase();
          if (!nombre || nombre === 'PILOTO') return;

          const { auto, categoria: cat } = resolverAutoYCategoria(j, nombre);
          const ms = Number(j.bestLapMs || j.bestLap || j.tiempoMs || j.lastLapMs || 0);
          const sanc = Number(j.sancionSegundos) || 0;

          if (!acumulados[nombre]) {
            acumulados[nombre] = {
              piloto: nombre,
              auto,
              categoria: cat,
              tramosMs: [0, 0, 0, 0],
              totalMs: 0,
              tramosConTiempo: 0,
              sancionTotalSeg: 0
            };
          }

          if (ms > 0) {
            acumulados[nombre].tramosMs[sIdx] = ms;
            acumulados[nombre].totalMs += ms;
            acumulados[nombre].tramosConTiempo += 1;
          }
          acumulados[nombre].sancionTotalSeg += sanc;
        });
      }
    });

    const ordenados = Object.values(acumulados)
      .filter((p) => p.tramosConTiempo > 0)
      .sort((a, b) => a.totalMs - b.totalMs);

    return ordenados.map((p, idx) => {
      const totalSeg = convertirMsASegundos(p.totalMs);
      const liderSeg = ordenados.length > 0 ? convertirMsASegundos(ordenados[0].totalMs) : 0;
      const difLider = idx === 0 ? '0.0' : `+${(totalSeg - liderSeg).toFixed(2)}`;

      return {
        ...p,
        pos: idx + 1,
        tramosStr: p.tramosMs.map((m) => formatearMilisegundos(m)),
        tiempoTotal: formatearMilisegundos(p.totalMs),
        difLider
      };
    });
  }, [sesionesCronologicas, mapaInscripciones]);

  // Estadísticas completas del rally: ganador general, podios por categoría, récord por tramo y máximo ganador de tramos
  const estadisticasRally = useMemo(() => {
    const recordsTramos = [];
    const victoriasMap = new Map();

    sesionesCronologicas.forEach((ses, sIdx) => {
      if (!ses || !Array.isArray(ses.datos_json)) return;

      const filtrados = ses.datos_json
        .map((j) => {
          const nombre = String(j.nombre || j.driver || j.name || '').trim().toUpperCase();
          if (!nombre || nombre === 'PILOTO') return null;

          const { auto, categoria: cat } = resolverAutoYCategoria(j, nombre);
          const ms = Number(j.bestLapMs || j.bestLap || j.tiempoMs || j.lastLapMs || 0);
          if (!ms || ms <= 0) return null;

          return {
            piloto: nombre,
            auto,
            categoria: cat,
            ms,
            tiempoStr: formatearMilisegundos(ms)
          };
        })
        .filter((item) => {
          if (!item) return false;
          if (categoriaSeleccionada !== 'TODAS' && categoriaSeleccionada !== 'GENERAL') {
            return item.categoria === categoriaSeleccionada;
          }
          return true;
        })
        .sort((a, b) => a.ms - b.ms);

      if (filtrados.length > 0) {
        const record = filtrados[0];
        recordsTramos.push({
          tramoNumero: sIdx + 1,
          tramoLabel: `TRAMO ${sIdx + 1}`,
          piloto: record.piloto,
          auto: record.auto,
          categoria: record.categoria,
          ms: record.ms,
          tiempoStr: record.tiempoStr
        });

        const actual = victoriasMap.get(record.piloto) || {
          piloto: record.piloto,
          auto: record.auto,
          categoria: record.categoria,
          victorias: 0,
          tramosGanados: []
        };
        actual.victorias += 1;
        actual.tramosGanados.push(`T${sIdx + 1}`);
        victoriasMap.set(record.piloto, actual);
      }
    });

    const rankingVictorias = Array.from(victoriasMap.values()).sort((a, b) => b.victorias - a.victorias);
    const maxVictorias = rankingVictorias.length > 0 ? rankingVictorias[0].victorias : 0;
    const maxGanadoresTramos = rankingVictorias.filter((p) => p.victorias === maxVictorias);

    const ganadorGeneral = rankingConTramos.length > 0 ? rankingConTramos[0] : null;

    const gruposPorCategoria = new Map();
    rankingConTramos.forEach((p) => {
      const cat = p.categoria || 'GENERAL';
      if (!gruposPorCategoria.has(cat)) gruposPorCategoria.set(cat, []);
      gruposPorCategoria.get(cat).push(p);
    });

    const podiosPorCategoria = Array.from(gruposPorCategoria.entries()).map(([cat, pilotosCat]) => {
      const ordenadosCat = [...pilotosCat].sort((a, b) => a.totalMs - b.totalMs);
      return {
        categoria: cat,
        podio: ordenadosCat.slice(0, 3).map((pil, idx) => ({
          ...pil,
          puestoCat: idx + 1
        }))
      };
    });

    return {
      ganadorGeneral,
      podiosPorCategoria,
      recordsTramos,
      maxGanadoresTramos,
      maxVictorias
    };
  }, [sesionesCronologicas, categoriaSeleccionada, mapaInscripciones, rankingConTramos]);

  const pilotosDisponiblesEvento = useMemo(() => {
    const setPilotos = new Set();
    sesionesCronologicas.forEach((ses) => {
      if (ses && Array.isArray(ses.datos_json)) {
        ses.datos_json.forEach((j) => {
          const nombre = String(j.nombre || j.driver || j.name || '').trim().toUpperCase();
          if (nombre && nombre !== 'PILOTO') {
            setPilotos.add(nombre);
          }
        });
      }
    });
    return Array.from(setPilotos).sort();
  }, [sesionesCronologicas]);

  useEffect(() => {
    if (pilotosDisponiblesEvento.length > 0 && !pilotosDisponiblesEvento.includes(formSancion.piloto)) {
      setFormSancion((prev) => ({ ...prev, piloto: pilotosDisponiblesEvento[0] }));
    }
  }, [pilotosDisponiblesEvento, formSancion.piloto]);

  const sancionesDetalladas = useMemo(() => {
    const lista = [];
    sesionesCronologicas.slice(0, 4).forEach((ses, sIdx) => {
      if (!ses || !Array.isArray(ses.datos_json)) return;
      ses.datos_json.forEach((j) => {
        const sanc = Number(j.sancionSegundos) || 0;
        const razon = String(j.razonSancion || '').trim();
        if (sanc !== 0 || razon) {
          const nombre = String(j.nombre || j.driver || j.name || 'PILOTO').trim().toUpperCase();
          const { auto, categoria: cat } = resolverAutoYCategoria(j, nombre);
          lista.push({
            piloto: nombre,
            auto,
            categoria: cat,
            tramo: `TRAMO ${sIdx + 1}`,
            segundos: sanc,
            razon: razon || 'SIN MOTIVO ESPECIFICADO'
          });
        }
      });
    });
    return lista;
  }, [sesionesCronologicas, mapaInscripciones]);

  async function obtenerLogoDataUrl() {
    const rutasCandidatas = [
      LOGO_EQUIPO_URL,
      '/Logo.SVG',
      '/logo.svg',
      '/Logo.svg'
    ];
    const unicas = Array.from(new Set(rutasCandidatas));

    for (const ruta of unicas) {
      try {
        const resp = await fetch(ruta, { cache: 'no-store' });
        if (!resp.ok) continue;
        const textoSvg = await resp.text();
        if (!textoSvg || !textoSvg.includes('<svg')) continue;

        const svgLimpio = textoSvg.replace(/^\uFEFF/, '').trim();
        const encoded = encodeURIComponent(svgLimpio)
          .replace(/'/g, '%27')
          .replace(/"/g, '%22');
        return `data:image/svg+xml;charset=utf-8,${encoded}`;
      } catch {
        // Probar siguiente ruta candidata
      }
    }
    return '';
  }

  async function handleDescargarPDF() {
    if (!esAdmin) return;
    if (rankingConTramos.length === 0) {
      alert('No hay resultados cargados para exportar a PDF.');
      return;
    }

    const nombreRally = (tituloEvento || (numeroFecha ? `FECHA ${numeroFecha}` : 'RALLY OFICIAL')).toUpperCase();
    const tituloPrincipal = `RESULTADO RALLY OFICIAL — ${nombreRally}`;
    const logoDataUrl = await obtenerLogoDataUrl();

    const construirFilasTabla = (listaPilotos) => {
      const liderSeg = listaPilotos.length > 0 ? convertirMsASegundos(listaPilotos[0].totalMs) : 0;
      return listaPilotos
        .map((p, idx) => {
          const segs = convertirMsASegundos(p.totalMs);
          const dif1 = idx === 0 ? '0.0' : `+${(segs - liderSeg).toFixed(2)}`;
          const sancBadge =
            p.sancionTotalSeg !== 0
              ? ` <span class="sanc-badge">[${p.sancionTotalSeg > 0 ? `+${p.sancionTotalSeg}s` : `${p.sancionTotalSeg}s`}]</span>`
              : '';

          return `
            <tr>
              <td class="pos">${idx + 1}</td>
              <td class="nac">${renderBanderaHtml(p.piloto)}</td>
              <td><strong>${escaparHtml(p.piloto)}</strong>${sancBadge}</td>
              <td>${escaparHtml(p.auto)}</td>
              <td class="mono center">${escaparHtml(p.tramosStr[0])}</td>
              <td class="mono center">${escaparHtml(p.tramosStr[1])}</td>
              <td class="mono center">${escaparHtml(p.tramosStr[2])}</td>
              <td class="mono center">${escaparHtml(p.tramosStr[3])}</td>
              <td class="mono center total-cell"><strong>${escaparHtml(p.tiempoTotal)}</strong></td>
              <td class="mono right">${escaparHtml(dif1)}</td>
            </tr>
          `;
        })
        .join('');
    };

    const gruposCat = new Map();
    rankingConTramos.forEach((p) => {
      const cat = p.categoria || 'GENERAL';
      if (!gruposCat.has(cat)) gruposCat.set(cat, []);
      gruposCat.get(cat).push(p);
    });

    const bloquesCategoriaHtml = Array.from(gruposCat.entries())
      .map(([cat, pilotosCat]) => {
        const ordenCat = [...pilotosCat].sort((a, b) => a.totalMs - b.totalMs);
        return `
          <div class="section">
            <div class="cat-banner">CLASE ${escaparHtml(cat)}</div>
            <table>
              <thead>
                <tr>
                  <th class="pos">POS</th>
                  <th class="nac">NAC</th>
                  <th>PILOTO</th>
                  <th>AUTO</th>
                  <th class="center">TRAMO 1</th>
                  <th class="center">TRAMO 2</th>
                  <th class="center">TRAMO 3</th>
                  <th class="center">TRAMO 4</th>
                  <th class="center">TOTAL</th>
                  <th class="right">DIF 1º</th>
                </tr>
              </thead>
              <tbody>${construirFilasTabla(ordenCat)}</tbody>
            </table>
          </div>
        `;
      })
      .join('');

    const bloqueSancionesHtml =
      sancionesDetalladas.length === 0
        ? `<p class="sin-sanciones">NO SE REGISTRARON SANCIONES EN ESTE RALLY.</p>`
        : `
          <table class="sanc-table">
            <thead>
              <tr>
                <th class="nac">NAC</th>
                <th>PILOTO</th>
                <th class="center">CLASE</th>
                <th class="center">TRAMO</th>
                <th class="center">SANCIÓN</th>
                <th>MOTIVO DE LA SANCIÓN</th>
              </tr>
            </thead>
            <tbody>
              ${sancionesDetalladas
                .map(
                  (s) => `
                    <tr>
                      <td class="nac">${renderBanderaHtml(s.piloto)}</td>
                      <td><strong>${escaparHtml(s.piloto)}</strong></td>
                      <td class="center">${escaparHtml(s.categoria)}</td>
                      <td class="center mono">${escaparHtml(s.tramo)}</td>
                      <td class="center mono sanc-seg">${s.segundos > 0 ? `+${s.segundos}s` : `${s.segundos}s`}</td>
                      <td>${escaparHtml(s.razon)}</td>
                    </tr>
                  `
                )
                .join('')}
            </tbody>
          </table>
        `;

    const contenidoLogoHtml = logoDataUrl
      ? `<img src="${logoDataUrl}" alt="Logo" class="logo-img" />`
      : `<span class="logo-fallback">ESPÍNDOLA</span>`;

    const htmlReporte = `
      <!DOCTYPE html>
      <html lang="es">
      <head>
        <meta charset="UTF-8" />
        <title>${escaparHtml(tituloPrincipal)}</title>
        <style>
          * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          html, body {
            background: #e5e7eb !important;
            color: #0f172a;
            font-family: 'Segoe UI', Arial, sans-serif;
            margin: 0;
            padding: 14px 18px;
            font-size: 11px;
          }
          .sheet {
            background: #f3f4f6;
            border: 1px solid #9ca3af;
            border-radius: 10px;
            padding: 14px 16px;
          }
          .top-bar {
            background: #1f2937;
            color: #ffffff;
            border: 2px solid #38bdf8;
            border-radius: 10px;
            display: grid;
            grid-template-columns: auto 1fr auto;
            align-items: center;
            padding: 12px 18px;
            margin-bottom: 16px;
            gap: 16px;
          }
          .logo-img {
            height: 62px;
            max-width: 170px;
            width: auto;
            object-fit: contain;
            display: block;
          }
          .logo-fallback {
            font-size: 14px;
            font-weight: 900;
            letter-spacing: 1px;
            color: #38bdf8;
          }
          .main-title {
            margin: 0;
            text-align: center;
            font-size: 19px;
            font-weight: 900;
            letter-spacing: 0.4px;
            text-transform: uppercase;
            color: #ffffff;
          }
          .top-right {
            text-align: right;
            font-size: 10px;
            color: #d1d5db;
            white-space: nowrap;
          }
          .section {
            margin-bottom: 18px;
            page-break-inside: avoid;
          }
          .cat-banner {
            background: #1f2937;
            color: #ffffff;
            font-weight: 800;
            font-size: 11px;
            letter-spacing: 0.5px;
            padding: 6px 10px;
            border-left: 4px solid #38bdf8;
            text-transform: uppercase;
          }
          table {
            width: 100%;
            border-collapse: collapse;
            background: #ffffff;
          }
          th, td {
            border: 1px solid #cbd5e1;
            padding: 5px 6px;
            font-size: 10px;
          }
          th {
            background: #0284c7;
            color: #ffffff;
            text-transform: uppercase;
            font-size: 9.5px;
            letter-spacing: 0.3px;
          }
          tr:nth-child(even) td { background: #f8fafc; }
          .pos { width: 36px; text-align: center; font-weight: 800; }
          .nac { width: 56px; text-align: center; }
          .center { text-align: center; }
          .right { text-align: right; }
          .mono { font-family: Consolas, 'Courier New', monospace; }
          .total-cell { background: #f0f9ff !important; color: #0369a1; }
          .flag {
            width: 16px;
            height: 11px;
            vertical-align: middle;
            margin-right: 3px;
            border: 1px solid rgba(15, 23, 42, 0.2);
          }
          .pais-txt {
            font-size: 8.5px;
            font-weight: 700;
            color: #334155;
            vertical-align: middle;
          }
          .sanc-badge {
            color: #b91c1c;
            font-weight: 800;
            font-family: Consolas, monospace;
            font-size: 9.5px;
          }
          .sanc-section {
            margin-top: 22px;
            page-break-inside: avoid;
          }
          .sanc-banner {
            background: #92400e;
            color: #ffffff;
            font-weight: 800;
            font-size: 11px;
            letter-spacing: 0.5px;
            padding: 5px 10px;
            text-transform: uppercase;
          }
          .sanc-table th {
            background: #b45309;
            color: #ffffff;
          }
          .sanc-seg {
            color: #b91c1c;
            font-weight: 800;
            background: #fef2f2 !important;
          }
          .sin-sanciones {
            background: #ffffff;
            border: 1px solid #cbd5e1;
            padding: 10px;
            margin: 0;
            color: #475569;
            font-style: italic;
          }
          @media print {
            html, body { padding: 8px 10px; background: #e5e7eb !important; }
            .sheet { border: none; padding: 8px; }
          }
        </style>
      </head>
      <body>
        <div class="sheet">
          <div class="top-bar">
            <div>${contenidoLogoHtml}</div>
            <h1 class="main-title">${escaparHtml(tituloPrincipal)}</h1>
            <div class="top-right">
              <div>Tramos computados: <strong>${Math.min(4, sesionesCronologicas.length)}</strong></div>
              <div>Emitido: ${new Date().toLocaleString()}</div>
            </div>
          </div>

          <div class="section">
            <div class="cat-banner">CLASIFICACIÓN GENERAL</div>
            <table>
              <thead>
                <tr>
                  <th class="pos">POS</th>
                  <th class="nac">NAC</th>
                  <th>PILOTO</th>
                  <th>AUTO</th>
                  <th class="center">TRAMO 1</th>
                  <th class="center">TRAMO 2</th>
                  <th class="center">TRAMO 3</th>
                  <th class="center">TRAMO 4</th>
                  <th class="center">TOTAL</th>
                  <th class="right">DIF 1º</th>
                </tr>
              </thead>
              <tbody>${construirFilasTabla(rankingConTramos)}</tbody>
            </table>
          </div>

          ${bloquesCategoriaHtml}

          <div class="sanc-section">
            <div class="sanc-banner">SANCIONES APLICADAS Y MOTIVOS</div>
            ${bloqueSancionesHtml}
          </div>
        </div>

        <script>
          window.onload = function() {
            setTimeout(function() { window.print(); }, 350);
          };
        </script>
      </body>
      </html>
    `;

    const ventanaPdf = window.open('', '_blank');
    if (!ventanaPdf) {
      alert('El navegador bloqueó la ventana emergente. Habilitá los pop-ups para descargar el PDF.');
      return;
    }
    ventanaPdf.document.open();
    ventanaPdf.document.write(htmlReporte);
    ventanaPdf.document.close();
  }

  async function handleAplicarSancionTramo(e) {
    e.preventDefault();
    if (!esAdmin) return;

    const pilotoObjetivo = String(formSancion.piloto || '').trim().toUpperCase();
    if (!pilotoObjetivo) {
      alert('Seleccioná un piloto.');
      return;
    }

    const segs = Number(String(formSancion.segundosSancion || '').replace(',', '.'));
    if (isNaN(segs) || segs === 0) {
      alert('Ingresá una cantidad de segundos válida (por ejemplo: 10 o 5.5).');
      return;
    }

    const tramoIdx = Math.max(0, Number(formSancion.tramoIndex) || 0);
    const sesionTramo = sesionesCronologicas[tramoIdx];
    if (!sesionTramo || !Array.isArray(sesionTramo.datos_json)) {
      alert(`No hay datos guardados en el TRAMO ${tramoIdx + 1}.`);
      return;
    }

    const idxPiloto = sesionTramo.datos_json.findIndex(
      (j) => String(j.nombre || j.driver || j.name || '').trim().toUpperCase() === pilotoObjetivo
    );
    if (idxPiloto < 0) {
      alert(`El piloto ${pilotoObjetivo} no figura en el TRAMO ${tramoIdx + 1}.`);
      return;
    }

    try {
      setAplicandoSancion(true);
      const msDelta = Math.round(segs * 1000);
      const listaActualizada = [...sesionTramo.datos_json];
      const registroActual = { ...listaActualizada[idxPiloto] };

      const baseMs = Number(registroActual.bestLapMs || registroActual.bestLap || registroActual.tiempoMs || registroActual.lastLapMs || 0);
      const nuevoMs = Math.max(0, baseMs + msDelta);
      const sancionPreviaSeg = Number(registroActual.sancionSegundos) || 0;
      const nuevaSancionTotal = Number((sancionPreviaSeg + segs).toFixed(3));
      const razonLimpia = String(formSancion.razon || '').trim().toUpperCase();

      const razonesPrevias = Array.isArray(registroActual.razonesSancion)
        ? [...registroActual.razonesSancion]
        : (registroActual.razonSancion ? [registroActual.razonSancion] : []);

      if (razonLimpia) {
        razonesPrevias.push(`${segs > 0 ? `+${segs}s` : `${segs}s`}: ${razonLimpia}`);
      }

      registroActual.bestLapMs = nuevoMs;
      if (registroActual.tiempoMs !== undefined) registroActual.tiempoMs = nuevoMs;
      registroActual.sancionSegundos = nuevaSancionTotal;
      registroActual.razonesSancion = razonesPrevias;
      registroActual.razonSancion = razonesPrevias.join(' | ');

      listaActualizada[idxPiloto] = registroActual;

      const { error } = await api.from('resultados_sesiones').update(
        { datos_json: listaActualizada },
        { eq_id: sesionTramo.id }
      );

      if (error) {
        alert('Error al aplicar la sanción: ' + error.message);
        return;
      }

      setFormSancion((prev) => ({ ...prev, razon: '' }));
      await cargarSesionesServidor();
      alert(
        `Sanción aplicada a ${pilotoObjetivo} en TRAMO ${tramoIdx + 1}: ${segs > 0 ? `+${segs}s` : `${segs}s`}` +
        (razonLimpia ? `\nRazón: ${razonLimpia}` : '') +
        `\nNuevo tiempo del tramo: ${formatearMilisegundos(nuevoMs)}`
      );
    } finally {
      setAplicandoSancion(false);
    }
  }

  async function handleEnviarPuntosAlCampeonato() {
    if (!esAdmin || !campeonatoId) return;

    if (sesionesCronologicas.length === 0) {
      alert('No hay tiempos guardados en este evento para calcular puntos.');
      return;
    }

    try {
      setEnviandoPuntosCamp(true);

      const { data: campData, error: errCamp } = await api
        .from('campeonatos')
        .eq('id', campeonatoId)
        .single()
        .select();

      if (errCamp || !campData) {
        alert('No se encontró el campeonato vinculado.');
        return;
      }

      const escala =
        Array.isArray(campData.puntos_final1) && campData.puntos_final1.length > 0
          ? campData.puntos_final1.map((n) => Number(n) || 0)
          : ESCALA_PUNTOS_DEFAULT;

      const { data: fechasData, error: errFechas } = await api
        .from('campeonato_fechas')
        .select({
          eq_campeonato_id: campeonatoId,
          order: 'numero_fecha.asc'
        });

      const listaFechas = Array.isArray(fechasData) ? fechasData : [];
      if (errFechas || listaFechas.length === 0) {
        alert('Este campeonato no tiene fechas creadas.');
        return;
      }

      const numFechaObjetivo = Number(numeroFecha) || 1;
      const fechaObj =
        listaFechas.find((f) => Number(f.numero_fecha) === numFechaObjetivo) ||
        listaFechas[0];

      const acumulados = {};
      sesionesCronologicas.forEach((ses) => {
        if (ses && Array.isArray(ses.datos_json)) {
          ses.datos_json.forEach((j) => {
            const nombre = String(j.nombre || j.driver || j.name || '').trim().toUpperCase();
            if (!nombre || nombre === 'PILOTO') return;

            const { categoria: cat } = resolverAutoYCategoria(j, nombre);
            const ms = Number(j.bestLapMs || j.bestLap || j.tiempoMs || j.lastLapMs || 0);

            if (!acumulados[nombre]) {
              acumulados[nombre] = {
                piloto: nombre,
                categoria: cat,
                totalMs: 0,
                tramosConTiempo: 0
              };
            }
            if (ms > 0) {
              acumulados[nombre].totalMs += ms;
              acumulados[nombre].tramosConTiempo += 1;
            }
          });
        }
      });

      const pilotosValidos = Object.values(acumulados).filter((p) => p.tramosConTiempo > 0);
      if (pilotosValidos.length === 0) {
        alert('No hay tiempos válidos (> 0) para calcular posiciones.');
        return;
      }

      const ordenGeneral = [...pilotosValidos].sort((a, b) => a.totalMs - b.totalMs);
      const mapaGeneral = new Map();
      ordenGeneral.forEach((p, i) => {
        mapaGeneral.set(p.piloto, {
          posicionGeneral: i + 1,
          puntosGeneral: i < escala.length ? escala[i] : 0
        });
      });

      const porCategoria = new Map();
      pilotosValidos.forEach((p) => {
        const cat = p.categoria || 'GENERAL';
        if (!porCategoria.has(cat)) porCategoria.set(cat, []);
        porCategoria.get(cat).push(p);
      });

      const mapaCategoria = new Map();
      for (const [, pilotosCat] of porCategoria.entries()) {
        const ordenCat = [...pilotosCat].sort((a, b) => a.totalMs - b.totalMs);
        ordenCat.forEach((p, i) => {
          mapaCategoria.set(p.piloto, {
            posicionCategoria: i + 1,
            puntosCategoria: i < escala.length ? escala[i] : 0
          });
        });
      }

      const { data: existentesFecha } = await api
        .from('campeonato_resultados_fecha')
        .select({ eq_fecha_id: fechaObj.id });
      const listaExistentes = Array.isArray(existentesFecha) ? existentesFecha : [];

      const resumenGuardado = [];

      for (const item of ordenGeneral) {
        const genInfo = mapaGeneral.get(item.piloto) || { posicionGeneral: 0, puntosGeneral: 0 };
        const catInfo = mapaCategoria.get(item.piloto) || { posicionCategoria: 0, puntosCategoria: 0 };

        const payloadResultado = {
          categoria: item.categoria,
          posicion_final: genInfo.posicionGeneral,
          posicion_categoria: catInfo.posicionCategoria,
          puntos_qualy: 0,
          puntos_final1: catInfo.puntosCategoria,
          puntos_final2: 0,
          puntos_tramo1: 0,
          puntos_tramo2: 0,
          puntos_tramo3: 0,
          puntos_tramo4: 0,
          puntos_total: genInfo.puntosGeneral,
          sancion_aplicada: ''
        };

        const existente = listaExistentes.find(
          (r) => String(r.piloto_nombre || '').trim().toUpperCase() === item.piloto
        );

        if (existente?.id) {
          await api
            .from('campeonato_resultados_fecha')
            .eq('id', existente.id)
            .update(payloadResultado);
        } else {
          await api.from('campeonato_resultados_fecha').insert([
            {
              fecha_id: fechaObj.id,
              piloto_nombre: item.piloto,
              ...payloadResultado
            }
          ]);
        }

        resumenGuardado.push(
          `• #${genInfo.posicionGeneral} GEN ${item.piloto} [${item.categoria}]: ${genInfo.puntosGeneral} PTS GEN (${catInfo.puntosCategoria} PTS cat)`
        );
      }

      await api
        .from('campeonato_fechas')
        .eq('id', fechaObj.id)
        .update({ estado: 'finalizada' });

      alert(
        `¡Puntos calculados y enviados a ${campData.nombre} (${fechaObj.titulo_fecha || `FECHA ${numFechaObjetivo}`})!\n\n` +
        resumenGuardado.join('\n')
      );
    } catch (err) {
      console.error('Error al calcular y enviar puntos:', err);
      alert('Ocurrió un error al enviar los puntos al campeonato.');
    } finally {
      setEnviandoPuntosCamp(false);
    }
  }

  async function handleGuardarTiempoManual(e) {
    e.preventDefault();
    if (!esAdmin) return;

    const pilotoLimpio = formTiempoManual.piloto.trim().toUpperCase();
    if (!pilotoLimpio) {
      alert('Ingresá el nombre del piloto.');
      return;
    }

    const ms = parsearTiempoAMilisegundos(formTiempoManual.tiempoTexto);
    if (isNaN(ms) || ms <= 0) {
      alert('Formato de tiempo inválido. Usá por ejemplo 04:18.420 o 258.42');
      return;
    }

    const autoLimpio = (formTiempoManual.auto || 'AUTO').trim().toUpperCase();
    const categoriaLimpia = (formTiempoManual.categoria || 'GENERAL').trim().toUpperCase();
    const tramoIdx = Math.max(0, Number(formTiempoManual.tramoIndex) || 0);
    const nombreTramo = `TRAMO ${tramoIdx + 1}`;

    try {
      setGuardandoTiempoManual(true);
      const sesionExistente = sesionesCronologicas[tramoIdx] || null;

      const nuevoRegistroPiloto = {
        pos: 1,
        nombre: pilotoLimpio,
        auto: autoLimpio,
        categoria: categoriaLimpia,
        bestLapMs: ms,
        lastLapMs: ms,
        vueltas: 1
      };

      if (sesionExistente && Array.isArray(sesionExistente.datos_json)) {
        const listaActual = [...sesionExistente.datos_json];
        const idxExistente = listaActual.findIndex(
          (j) => String(j.nombre || j.driver || j.name || '').trim().toUpperCase() === pilotoLimpio
        );

        if (idxExistente >= 0) {
          listaActual[idxExistente] = {
            ...listaActual[idxExistente],
            nombre: pilotoLimpio,
            auto: autoLimpio,
            categoria: categoriaLimpia,
            bestLapMs: ms,
            lastLapMs: ms
          };
        } else {
          listaActual.push(nuevoRegistroPiloto);
        }

        const { error } = await api.from('resultados_sesiones').update(
          { datos_json: listaActual },
          { eq_id: sesionExistente.id }
        );

        if (error) {
          alert('Error al actualizar el tramo: ' + error.message);
          return;
        }
      } else {
        const payload = {
          sesion_tipo: 'RALLY_MANUAL',
          pista: tituloEvento ? `${tituloEvento} - ${nombreTramo}` : nombreTramo,
          datos_json: [nuevoRegistroPiloto]
        };
        if (eventoId) payload.evento_id = String(eventoId);
        if (campeonatoId) payload.campeonato_id = String(campeonatoId);

        const { error } = await api.from('resultados_sesiones').insert([payload]);
        if (error) {
          alert('Error al guardar el tiempo del tramo: ' + error.message);
          return;
        }
      }

      setFormTiempoManual((prev) => ({
        ...prev,
        piloto: '',
        tiempoTexto: ''
      }));
      await cargarSesionesServidor();
      alert(`Tiempo guardado en ${nombreTramo} para ${pilotoLimpio}.`);
    } finally {
      setGuardandoTiempoManual(false);
    }
  }

  async function eliminarSesionIndividual(id, e) {
    if (e) e.stopPropagation();
    if (!esAdmin) return;

    const confirmar = window.confirm('¿Seguro que querés borrar esta sesión guardada?');
    if (!confirmar) return;

    try {
      setBorrando(true);
      const { error } = await api.from('resultados_sesiones').eq('id', id).delete();

      if (error) {
        alert('Error al borrar la sesión: ' + error.message);
      } else {
        alert('Sesión eliminada correctamente.');
        await cargarSesionesServidor();
      }
    } catch (err) {
      console.error("Error al borrar sesión:", err);
      alert('Ocurrió un error al intentar borrar la sesión.');
    } finally {
      setBorrando(false);
    }
  }

  async function resetearTodosLosResultados() {
    if (!esAdmin) return;

    const confirmar1 = window.confirm(
      eventoId
        ? `¿Seguro que querés borrar TODOS los tramos/resultados guardados de "${tituloEvento || 'este evento'}"?`
        : '⚠️ ¿Seguro que querés borrar TODOS los resultados y sesiones guardadas para empezar de cero?'
    );
    if (!confirmar1) return;

    const confirmar2 = window.confirm('Última confirmación: se eliminarán estos registros de la tabla resultados_sesiones.');
    if (!confirmar2) return;

    try {
      setBorrando(true);
      for (const s of sesionesServidor) {
        const { error } = await api.from('resultados_sesiones').eq('id', s.id).delete();
        if (error) {
          alert('Error al borrar sesión #' + s.id + ': ' + error.message);
          await cargarSesionesServidor();
          return;
        }
      }

      alert('¡Resultados borrados correctamente!');
      setSesionesServidor([]);
      setSesionActivaId(null);
    } catch (err) {
      console.error("Error al resetear:", err);
      alert('Ocurrió un error al resetear los resultados.');
    } finally {
      setBorrando(false);
    }
  }

  async function forzarGuardadoManual() {
    try {
      setGuardandoManual(true);
      const headers = {
        'Authorization': `Bearer ${TOKEN_ST}`,
        'Accept': 'application/json'
      };

      const resServidor = await fetch(`${API_BASE_ST}/server`, { headers }).catch(() => null);
      if (!resServidor || !resServidor.ok) {
        alert(`Error (${resServidor?.status || 'sin conexión'}): No se pudo conectar con el servidor de Assetto Hosting.`);
        return;
      }
      const datosServ = await resServidor.json();

      const rawSesion = extraerTexto(
        datosServ?.session?.type ||
        datosServ?.session?.name ||
        datosServ?.session,
        ''
      ).trim().toUpperCase();

      const tipoSesionActual =
        rawSesion && rawSesion !== '---' && rawSesion !== 'UNDEFINED' && rawSesion !== 'NULL'
          ? rawSesion
          : 'PRACTICE';

      const rawPista = extraerTexto(datosServ?.track?.name || datosServ?.track, '').trim();
      const pistaNombre =
        rawPista && rawPista !== '---'
          ? rawPista
          : (tituloEvento || 'TRAMO DE RALLY');

      const resJugadores = await fetch(`${API_BASE_ST}/players`, { headers }).catch(() => null);
      if (!resJugadores || !resJugadores.ok) {
        alert(`Error (${resJugadores?.status || 'sin conexión'}): No se pudieron obtener los jugadores actuales de la pista.`);
        return;
      }
      const dataJ = await resJugadores.json();

      let lista = [];
      if (Array.isArray(dataJ)) {
        lista = dataJ;
      } else if (dataJ?.data && Array.isArray(dataJ.data)) {
        lista = dataJ.data;
      } else if (dataJ?.players && Array.isArray(dataJ.players)) {
        lista = dataJ.players;
      } else if (dataJ && typeof dataJ === 'object') {
        lista = Object.values(dataJ);
      }

      const jugadoresFiltrados = lista.filter(j => typeof j === 'object' && j !== null);

      if (jugadoresFiltrados.length === 0) {
        alert('Atención: No hay pilotos activos en este momento en la pista para guardar.');
        return;
      }

      const datosProcesados = jugadoresFiltrados.map((j, idx) => {
        const nombrePiloto = extraerTexto(j?.name, 'PILOTO').trim().toUpperCase();
        const nombreAutoServer = extraerTexto(j?.car?.name || j?.car, 'AUTO');
        const { auto, categoria: categoriaDetectada } = resolverAutoYCategoria(
          { ...j, carClass: j?.carClass || j?.class || j?.category },
          nombrePiloto
        );

        return {
          pos: idx + 1,
          nombre: nombrePiloto,
          auto: auto || nombreAutoServer,
          categoria: categoriaDetectada,
          bestLapMs: Number(j?.bestLapMs) || 0,
          lastLapMs: Number(j?.lastLapMs) || 0,
          vueltas: Number(j?.laps) || 0,
          sectores: j?.lastLap?.sectors || [0, 0, 0],
          posicionLargada: j?.startingPosition !== undefined ? Number(j.startingPosition) : (idx + 1)
        };
      });

      const payload = {
        sesion_tipo: tipoSesionActual,
        pista: pistaNombre,
        datos_json: datosProcesados
      };
      if (eventoId) payload.evento_id = String(eventoId);
      if (campeonatoId) payload.campeonato_id = String(campeonatoId);

      const { error } = await api.from('resultados_sesiones').insert([payload]);

      if (error) {
        alert('Error al guardar en la API: ' + error.message);
      } else {
        alert('¡Sesión y tiempos guardados exitosamente en la base de datos!');
        await cargarSesionesServidor();
      }
    } catch (err) {
      console.error("Error al forzar guardado:", err);
      alert('Ocurrió un error inesperado al forzar el guardado.');
    } finally {
      setGuardandoManual(false);
    }
  }

  const categoriasDisponibles = useMemo(() => {
    const categoriasSet = new Set();
    sesionesCronologicas.forEach(s => {
      if (s.datos_json && Array.isArray(s.datos_json)) {
        s.datos_json.forEach(j => {
          const nombrePiloto = String(j.nombre || j.driver || j.name || '').trim().toUpperCase();
          const { categoria: cat } = resolverAutoYCategoria(j, nombrePiloto);
          if (cat && cat !== 'GENERAL') {
            categoriasSet.add(cat);
          }
        });
      }
    });
    return ['TODAS', ...Array.from(categoriasSet), 'GENERAL'];
  }, [sesionesCronologicas, mapaInscripciones]);

  const datosTramo = useMemo(() => {
    let idx = 0;
    if (subVistaRally === 'tramo2') idx = 1;
    else if (subVistaRally === 'tramo3') idx = 2;
    else if (subVistaRally === 'tramo4') idx = 3;
    else if (subVistaRally === 'general') idx = Math.max(0, sesionesCronologicas.length - 1);

    const sesion = sesionesCronologicas[idx] || null;
    if (!sesion || !sesion.datos_json) return [];

    let lista = sesion.datos_json.map((j, i) => {
      const nombrePiloto = String(j.nombre || j.driver || j.name || 'PILOTO').trim().toUpperCase();
      const { auto, categoria: cat } = resolverAutoYCategoria(j, nombrePiloto);
      const mejorMs = Number(j.bestLapMs || j.bestLap || j.tiempoMs || j.lastLapMs || 0);

      return {
        pos: i + 1,
        piloto: nombrePiloto,
        auto,
        categoria: cat,
        tiempoMs: mejorMs,
        tiempoStr: formatearMilisegundos(mejorMs),
        segundos: convertirMsASegundos(mejorMs),
        sancionSegundos: Number(j.sancionSegundos) || 0,
        razonSancion: j.razonSancion || ''
      };
    });

    if (categoriaSeleccionada !== 'TODAS' && categoriaSeleccionada !== 'GENERAL') {
      lista = lista.filter(p => p.categoria === categoriaSeleccionada);
    }

    lista.sort((a, b) => {
      if (a.segundos === 0) return 1;
      if (b.segundos === 0) return -1;
      return a.segundos - b.segundos;
    });

    return lista.map((p, i) => {
      const liderSeg = lista[0]?.segundos || 0;
      const difLider = i === 0 ? 0 : p.segundos - liderSeg;
      const difAnt = i === 0 ? 0 : p.segundos - lista[i - 1].segundos;

      return {
        ...p,
        pos: i + 1,
        difLider: i === 0 ? '0.0' : `+${difLider.toFixed(2)}`,
        difAnterior: i === 0 ? '-' : `+${difAnt.toFixed(2)}`
      };
    });
  }, [sesionesCronologicas, subVistaRally, categoriaSeleccionada, mapaInscripciones]);

  const datosGeneral = useMemo(() => {
    let cantTramos = sesionesCronologicas.length;
    if (subVistaRally === 'tramo1') cantTramos = 1;
    if (subVistaRally === 'tramo2') cantTramos = 2;
    if (subVistaRally === 'tramo3') cantTramos = 3;
    if (subVistaRally === 'tramo4') cantTramos = 4;

    const tramosAIncluir = sesionesCronologicas.slice(0, cantTramos);
    if (tramosAIncluir.length === 0) return [];

    const acumulados = {};

    tramosAIncluir.forEach((ses, sIdx) => {
      if (ses && ses.datos_json && Array.isArray(ses.datos_json)) {
        ses.datos_json.forEach(j => {
          const nombre = (j.nombre || j.driver || j.name || 'PILOTO').trim().toUpperCase();
          const { auto, categoria: cat } = resolverAutoYCategoria(j, nombre);
          const ms = Number(j.bestLapMs || j.bestLap || j.tiempoMs || j.lastLapMs || 0);
          const sanc = Number(j.sancionSegundos) || 0;

          if (!acumulados[nombre]) {
            acumulados[nombre] = {
              piloto: nombre,
              auto,
              categoria: cat,
              totalMs: 0,
              tramosConTiempo: 0,
              sancionTotalSeg: 0,
              razones: []
            };
          }
          if (ms > 0) {
            acumulados[nombre].totalMs += ms;
            acumulados[nombre].tramosConTiempo += 1;
          }
          acumulados[nombre].sancionTotalSeg += sanc;
          if (j.razonSancion) {
            acumulados[nombre].razones.push(`T${sIdx + 1}: ${j.razonSancion}`);
          }
        });
      }
    });

    let listaGen = Object.values(acumulados).filter(p => p.tramosConTiempo > 0);

    if (categoriaSeleccionada !== 'TODAS' && categoriaSeleccionada !== 'GENERAL') {
      listaGen = listaGen.filter(p => p.categoria === categoriaSeleccionada);
    }

    listaGen.sort((a, b) => a.totalMs - b.totalMs);

    return listaGen.map((p, idx) => {
      const totalSeg = convertirMsASegundos(p.totalMs);
      const liderSeg = listaGen.length > 0 ? convertirMsASegundos(listaGen[0].totalMs) : 0;
      const difLider = idx === 0 ? 0 : totalSeg - liderSeg;
      const difAnt = idx === 0 ? 0 : totalSeg - convertirMsASegundos(listaGen[idx - 1].totalMs);

      return {
        ...p,
        pos: idx + 1,
        tiempoTotal: formatearMilisegundos(p.totalMs),
        difLider: idx === 0 ? '0.0' : `+${difLider.toFixed(2)}`,
        difAnterior: idx === 0 ? '-' : `+${difAnt.toFixed(2)}`,
        razonResumen: p.razones.join(' | ')
      };
    });
  }, [sesionesCronologicas, subVistaRally, categoriaSeleccionada, mapaInscripciones]);

  const sesionActualObj = useMemo(
    () => sesionesServidor.find(s => s.id === sesionActivaId),
    [sesionesServidor, sesionActivaId]
  );

  return (
    <div className="max-w-6xl mx-auto space-y-6 font-wrc text-white uppercase p-4">

      {(eventoId || typeof onVolver === 'function') && (
        <div className="bg-[#38bdf8]/10 border border-[#38bdf8]/40 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {typeof onVolver === 'function' && (
              <button
                type="button"
                onClick={onVolver}
                className="bg-neutral-950/90 hover:bg-[#38bdf8] text-[#38bdf8] hover:text-slate-950 border border-[#38bdf8]/50 font-black text-xs px-3.5 py-2 rounded-xl transition cursor-pointer shrink-0"
              >
                ← VOLVER A RESULTADOS
              </button>
            )}
            <div>
              <span className="text-[10px] text-[#38bdf8] tracking-widest block">RESULTADO OFICIAL DEL EVENTO</span>
              <h3 className="text-base md:text-xl text-white font-black">{tituloEvento || `EVENTO #${eventoId}`}</h3>
            </div>
          </div>
          <span className="text-[10px] font-mono text-sky-300">
            TRAMOS GUARDADOS: {sesionesCronologicas.length}
          </span>
        </div>
      )}

      <div className="flex flex-wrap justify-between items-center gap-4 bg-neutral-900/60 p-3 rounded-2xl border border-white/10 backdrop-blur-md">
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setVistaPrincipal('server')}
            className={`px-6 py-2.5 rounded-xl font-black text-xs tracking-wider transition cursor-pointer ${
              vistaPrincipal === 'server'
                ? 'bg-[#38bdf8] text-slate-950 shadow-lg shadow-[#38bdf8]/20'
                : 'bg-neutral-950/80 text-neutral-400 hover:text-white border border-white/5'
            }`}
          >
            RESULTADOS SERVER
          </button>
          <button
            onClick={() => setVistaPrincipal('rally')}
            className={`px-6 py-2.5 rounded-xl font-black text-xs tracking-wider transition cursor-pointer ${
              vistaPrincipal === 'rally'
                ? 'bg-[#38bdf8] text-slate-950 shadow-lg shadow-[#38bdf8]/20'
                : 'bg-neutral-950/80 text-neutral-400 hover:text-white border border-white/5'
            }`}
          >
            RESULTADOS RALLY
          </button>
          {esAdmin && (
            <button
              type="button"
              onClick={handleDescargarPDF}
              disabled={rankingConTramos.length === 0}
              className="bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 border border-sky-400/50 font-black text-xs px-4 py-2.5 rounded-xl transition flex items-center gap-2 cursor-pointer disabled:opacity-40"
            >
              📄 DESCARGAR PDF
            </button>
          )}
        </div>

        {esAdmin && (
          <div className="flex flex-wrap items-center gap-2">
            {campeonatoId && (
              <button
                type="button"
                onClick={handleEnviarPuntosAlCampeonato}
                disabled={enviandoPuntosCamp || sesionesCronologicas.length === 0}
                className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs px-4 py-2.5 rounded-xl transition shadow-lg shadow-emerald-500/20 flex items-center gap-2 cursor-pointer disabled:opacity-40"
              >
                {enviandoPuntosCamp
                  ? 'CALCULANDO PUNTOS...'
                  : `🏆 ENVIAR PUNTOS AL CAMPEONATO${numeroFecha ? ` (F${numeroFecha})` : ''}`}
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setMostrarEditarSancion((prev) => !prev);
                setMostrarFormManual(false);
              }}
              className="bg-amber-400/15 hover:bg-amber-400/25 text-amber-300 border border-amber-400/50 font-black text-xs px-4 py-2.5 rounded-xl transition flex items-center gap-2 cursor-pointer"
            >
              ⚖️ {mostrarEditarSancion ? 'OCULTAR SANCIONES' : 'EDITAR RESULTADOS'}
            </button>

            <button
              type="button"
              onClick={() => {
                setMostrarFormManual((prev) => !prev);
                setMostrarEditarSancion(false);
              }}
              className="bg-[#38bdf8]/15 hover:bg-[#38bdf8]/25 text-[#38bdf8] border border-[#38bdf8]/50 font-black text-xs px-4 py-2.5 rounded-xl transition flex items-center gap-2 cursor-pointer"
            >
              ✍️ {mostrarFormManual ? 'OCULTAR CARGA MANUAL' : 'CARGAR TIEMPO MANUAL'}
            </button>

            <button
              onClick={forzarGuardadoManual}
              disabled={guardandoManual || borrando}
              className="bg-red-600 hover:bg-red-500 text-white font-black text-xs px-4 py-2.5 rounded-xl transition shadow-lg flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {guardandoManual ? 'GUARDANDO SESIÓN...' : '⚡ FORZAR GUARDADO DE SESIÓN'}
            </button>

            <button
              onClick={resetearTodosLosResultados}
              disabled={guardandoManual || borrando || sesionesServidor.length === 0}
              className="bg-neutral-900 hover:bg-neutral-800 text-red-400 border border-red-500/40 font-black text-xs px-4 py-2.5 rounded-xl transition shadow-lg flex items-center gap-2 cursor-pointer disabled:opacity-40"
              title="Borrar todas las sesiones guardadas para empezar de cero"
            >
              {borrando ? 'BORRANDO...' : '🗑️ RESETEAR TODO'}
            </button>
          </div>
        )}
      </div>

      {esAdmin && mostrarEditarSancion && (
        <form
          onSubmit={handleAplicarSancionTramo}
          className="bg-neutral-900/90 border border-amber-400/50 rounded-2xl p-4 shadow-xl space-y-3"
        >
          <div className="flex flex-wrap justify-between items-center gap-2 border-b border-white/10 pb-2">
            <h4 className="text-xs font-black text-amber-300 tracking-wider">
              ⚖️ APLICAR SANCIÓN EN SEGUNDOS POR TRAMO
            </h4>
            <span className="text-[10px] font-mono text-neutral-400">
              SUMA AUTOMÁTICAMENTE LOS SEGUNDOS AL TRAMO Y RECALCULA GENERAL Y DIFERENCIAS
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-[10px] text-neutral-300 mb-1">PILOTO</label>
              <select
                value={formSancion.piloto}
                onChange={(e) => setFormSancion({ ...formSancion, piloto: e.target.value })}
                className="w-full bg-neutral-950 border border-white/15 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-amber-400 cursor-pointer"
              >
                {pilotosDisponiblesEvento.length === 0 ? (
                  <option value="">SIN PILOTOS CARGADOS</option>
                ) : (
                  pilotosDisponiblesEvento.map((nombrePil) => (
                    <option key={nombrePil} value={nombrePil}>
                      {nombrePil}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div>
              <label className="block text-[10px] text-neutral-300 mb-1">TRAMO DE LA INFRACCIÓN</label>
              <select
                value={formSancion.tramoIndex}
                onChange={(e) => setFormSancion({ ...formSancion, tramoIndex: e.target.value })}
                className="w-full bg-neutral-950 border border-white/15 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-amber-400 cursor-pointer"
              >
                {Array.from({ length: Math.max(4, sesionesCronologicas.length) }).map((_, i) => (
                  <option key={i} value={String(i)}>
                    TRAMO {i + 1}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[10px] text-amber-300 mb-1">SANCIÓN (SEGUNDOS)</label>
              <input
                type="number"
                step="0.001"
                placeholder="EJ: 10"
                value={formSancion.segundosSancion}
                onChange={(e) => setFormSancion({ ...formSancion, segundosSancion: e.target.value })}
                className="w-full bg-neutral-950 border border-amber-400/50 rounded-xl px-3 py-2 text-xs text-white font-mono outline-none focus:border-amber-400"
                required
              />
            </div>

            <div>
              <label className="block text-[10px] text-amber-300 mb-1">RAZÓN</label>
              <input
                type="text"
                placeholder="EJ: CORTE EN CHICANA / DENUNCIA"
                value={formSancion.razon}
                onChange={(e) => setFormSancion({ ...formSancion, razon: e.target.value })}
                className="w-full bg-neutral-950 border border-white/15 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-amber-400"
              />
            </div>
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="submit"
              disabled={aplicandoSancion || pilotosDisponiblesEvento.length === 0}
              className="bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs px-5 py-2 rounded-xl transition cursor-pointer disabled:opacity-50"
            >
              {aplicandoSancion ? 'APLICANDO SANCIÓN...' : '✅ CONFIRMAR SANCIÓN'}
            </button>
          </div>
        </form>
      )}

      {esAdmin && mostrarFormManual && (
        <form
          onSubmit={handleGuardarTiempoManual}
          className="bg-neutral-900/80 border border-[#38bdf8]/40 rounded-2xl p-4 shadow-xl space-y-3"
        >
          <div className="flex flex-wrap justify-between items-center gap-2 border-b border-white/10 pb-2">
            <h4 className="text-xs font-black text-[#38bdf8] tracking-wider">
              ✍️ CARGAR TIEMPO DE TRAMO MANUALMENTE (SIN SERVIDOR EN VIVO)
            </h4>
            <span className="text-[10px] font-mono text-neutral-400">
              FORMATO: MM:SS.MS (EJ: 04:18.420) O SEGUNDOS (EJ: 258.42)
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
            <div>
              <label className="block text-[10px] text-neutral-300 mb-1">TRAMO</label>
              <select
                value={formTiempoManual.tramoIndex}
                onChange={(e) => setFormTiempoManual({ ...formTiempoManual, tramoIndex: e.target.value })}
                className="w-full bg-neutral-950 border border-white/15 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
              >
                <option value="0">TRAMO 1</option>
                <option value="1">TRAMO 2</option>
                <option value="2">TRAMO 3</option>
                <option value="3">TRAMO 4</option>
              </select>
            </div>

            <div>
              <label className="block text-[10px] text-neutral-300 mb-1">PILOTO</label>
              <input
                type="text"
                placeholder="EJ: LEO ESPINDOLA"
                value={formTiempoManual.piloto}
                onChange={(e) => setFormTiempoManual({ ...formTiempoManual, piloto: e.target.value })}
                className="w-full bg-neutral-950 border border-white/15 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                required
              />
            </div>

            <div>
              <label className="block text-[10px] text-neutral-300 mb-1">AUTO</label>
              <input
                type="text"
                placeholder="EJ: PEUGEOT 208 RALLY4"
                value={formTiempoManual.auto}
                onChange={(e) => setFormTiempoManual({ ...formTiempoManual, auto: e.target.value })}
                className="w-full bg-neutral-950 border border-white/15 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
              />
            </div>

            <div>
              <label className="block text-[10px] text-neutral-300 mb-1">CATEGORÍA</label>
              <input
                type="text"
                placeholder="EJ: RC2 / RALLY4"
                value={formTiempoManual.categoria}
                onChange={(e) => setFormTiempoManual({ ...formTiempoManual, categoria: e.target.value })}
                className="w-full bg-neutral-950 border border-white/15 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
              />
            </div>

            <div>
              <label className="block text-[10px] text-neutral-300 mb-1">TIEMPO DEL TRAMO</label>
              <input
                type="text"
                placeholder="04:18.420"
                value={formTiempoManual.tiempoTexto}
                onChange={(e) => setFormTiempoManual({ ...formTiempoManual, tiempoTexto: e.target.value })}
                className="w-full bg-neutral-950 border border-white/15 rounded-xl px-3 py-2 text-xs text-white font-mono outline-none focus:border-[#38bdf8]"
                required
              />
            </div>
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="submit"
              disabled={guardandoTiempoManual}
              className="bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-black text-xs px-5 py-2 rounded-xl transition cursor-pointer disabled:opacity-50"
            >
              {guardandoTiempoManual ? 'GUARDANDO TIEMPO...' : '💾 GUARDAR TIEMPO EN TRAMO'}
            </button>
          </div>
        </form>
      )}

      {vistaPrincipal === 'server' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-neutral-950/90 border border-white/10 rounded-2xl p-5 shadow-2xl">
          <div className="space-y-3 bg-neutral-900/50 p-4 rounded-xl border border-white/5">
            <h3 className="text-xs text-[#38bdf8] font-bold">SESIONES GUARDADAS ({sesionesServidor.length})</h3>
            <div className="space-y-2 max-h-[350px] overflow-y-auto">
              {sesionesServidor.map(s => (
                <div
                  key={s.id}
                  onClick={() => setSesionActivaId(s.id)}
                  className={`p-3 rounded-xl cursor-pointer border transition flex justify-between items-start gap-2 ${
                    sesionActivaId === s.id
                      ? 'bg-[#38bdf8]/15 border-[#38bdf8] text-white'
                      : 'bg-neutral-950 border-white/5 text-neutral-400 hover:bg-white/5'
                  }`}
                >
                  <div className="min-w-0">
                    <span className="text-[10px] text-[#38bdf8] font-bold">[{s.sesion_tipo}]</span>
                    <p className="text-xs font-bold text-white truncate">{s.pista}</p>
                    <span className="text-[9px] text-neutral-500">{formatearFechaSesion(s)}</span>
                  </div>

                  {esAdmin && (
                    <button
                      onClick={(e) => eliminarSesionIndividual(s.id, e)}
                      disabled={borrando}
                      className="text-red-400 hover:text-red-300 bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 px-2 py-1 rounded text-[10px] cursor-pointer shrink-0"
                      title="Borrar esta sesión"
                    >
                      ✕
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="md:col-span-2 bg-neutral-900/40 p-4 rounded-xl border border-white/5 flex flex-col justify-between">
            {sesionActualObj ? (
              <div className="space-y-4">
                <div className="flex justify-between items-center border-b border-white/10 pb-3">
                  <div>
                    <span className="text-xs text-[#38bdf8] font-bold">{sesionActualObj.sesion_tipo}</span>
                    <h3 className="text-sm font-black text-white">{sesionActualObj.pista}</h3>
                  </div>
                  <span className="text-[10px] text-neutral-400 font-mono">{formatearFechaSesion(sesionActualObj)}</span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="text-neutral-400 border-b border-white/10">
                        <th className="py-2 px-2">POS</th>
                        <th className="py-2 px-2">PILOTO</th>
                        <th className="py-2 px-2">AUTO</th>
                        <th className="py-2 px-2 text-center">VUELTAS</th>
                        <th className="py-2 px-2 text-right">MEJOR TIEMPO</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5 font-mono">
                      {sesionActualObj.datos_json?.map((j, idx) => {
                        const nombrePiloto = String(j.nombre || j.driver || 'PILOTO').trim().toUpperCase();
                        const { auto } = resolverAutoYCategoria(j, nombrePiloto);
                        return (
                          <tr key={idx} className="hover:bg-white/5">
                            <td className="py-2 px-2 text-[#38bdf8] font-bold">#{j.pos || idx + 1}</td>
                            <td className="py-2 px-2 font-bold text-white">{nombrePiloto}</td>
                            <td className="py-2 px-2 text-neutral-300">{auto}</td>
                            <td className="py-2 px-2 text-center">{j.vueltas || j.laps || '-'}</td>
                            <td className="py-2 px-2 text-right text-sky-300">{formatearMilisegundos(j.bestLapMs || j.tiempoMs)}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-center h-full text-neutral-500 text-xs">
                NO HAY SESIONES REGISTRADAS POR EL SERVIDOR TODAVÍA
              </div>
            )}
          </div>
        </div>
      )}

      {vistaPrincipal === 'rally' && (
        <div className="space-y-5">
          <div className="bg-neutral-950/90 border border-[#38bdf8]/40 rounded-2xl shadow-2xl overflow-hidden backdrop-blur-md">
            <div className="bg-neutral-900/90 p-3 border-b border-white/10 flex flex-wrap justify-between items-center gap-2">

              <div className="flex items-center gap-2">
                <select
                  value={categoriaSeleccionada}
                  onChange={(e) => setCategoriaSeleccionada(e.target.value)}
                  className="bg-neutral-950 border border-[#38bdf8]/60 text-[#38bdf8] text-xs font-bold rounded-xl px-3 py-2 outline-none cursor-pointer shadow"
                >
                  {categoriasDisponibles.map(cat => (
                    <option key={cat} value={cat} className="bg-neutral-900 text-white">
                      {cat === 'TODAS' ? 'CAT: TODAS' : cat === 'GENERAL' ? 'GENERAL (TODOS)' : `CAT: ${cat}`}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 bg-neutral-950/70 p-1 rounded-xl border border-white/5">
                {['tramo1', 'tramo2', 'tramo3', 'tramo4', 'general'].map((tramoKey) => {
                  const labels = { tramo1: 'TRAMO 1', tramo2: 'TRAMO 2', tramo3: 'TRAMO 3', tramo4: 'TRAMO 4', general: 'TIEMPO GENERAL' };
                  const activo = subVistaRally === tramoKey;
                  return (
                    <button
                      key={tramoKey}
                      onClick={() => setSubVistaRally(tramoKey)}
                      className={`px-3 py-1.5 rounded-lg text-[10px] font-black transition cursor-pointer ${
                        activo
                          ? 'bg-[#38bdf8] text-slate-950 shadow'
                          : 'text-neutral-300 hover:text-white hover:bg-white/5'
                      }`}
                    >
                      {labels[tramoKey]}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-white/10">

              <div className="p-4 space-y-3 bg-neutral-900/20">
                <div className="flex justify-between items-center border-b border-[#38bdf8]/30 pb-2">
                  <h4 className="text-[#38bdf8] text-xs font-black">
                    ⏱️ TIEMPO {subVistaRally === 'general' ? `TRAMO ${Math.max(1, sesionesCronologicas.length)} (ÚLTIMO)` : subVistaRally.toUpperCase()}
                  </h4>
                  <span className="text-[10px] text-neutral-400">FILTRO: {categoriaSeleccionada}</span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="text-neutral-400 border-b border-white/10 text-[10px]">
                        <th className="py-2 px-1 w-8 text-center">POS</th>
                        <th className="py-2 px-2">PILOTO / AUTO</th>
                        <th className="py-2 px-2 text-center font-mono">TIEMPO</th>
                        <th className="py-2 px-2 text-right font-mono">DIF 1º</th>
                        <th className="py-2 px-2 text-right font-mono">DIF ANT</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5 font-mono">
                      {datosTramo.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="text-center py-8 text-neutral-500 text-xs">
                            NO HAY DATOS EN ESTE TRAMO
                          </td>
                        </tr>
                      ) : (
                        datosTramo.map((dt, idx) => (
                          <tr key={idx} className="hover:bg-white/5">
                            <td className="py-2.5 px-1 text-center font-bold text-[#38bdf8]">#{dt.pos}</td>
                            <td className="py-2 px-2">
                              <p className="font-bold text-white">
                                {dt.piloto}
                                {dt.sancionSegundos !== 0 && (
                                  <span className="ml-1.5 text-[10px] text-amber-300">
                                    ({dt.sancionSegundos > 0 ? `+${dt.sancionSegundos}s` : `${dt.sancionSegundos}s`})
                                  </span>
                                )}
                              </p>
                              <span className="text-[9px] text-[#38bdf8]">{dt.auto} — [{dt.categoria}]</span>
                              {dt.razonSancion && (
                                <span className="text-[9px] text-amber-300 block">
                                  ⚖️ {dt.razonSancion}
                                </span>
                              )}
                            </td>
                            <td className="py-2 px-2 text-center text-white font-bold">{dt.tiempoStr}</td>
                            <td className="py-2 px-2 text-right text-sky-300">{dt.difLider}</td>
                            <td className="py-2 px-2 text-right text-neutral-400">{dt.difAnterior}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="p-4 space-y-3 bg-neutral-900/40">
                <div className="flex justify-between items-center border-b border-[#38bdf8]/30 pb-2">
                  <h4 className="text-[#38bdf8] text-xs font-black">
                    🏆 TABLA DE TIEMPO TOTAL (CLASIFICACIÓN GENERAL)
                  </h4>
                  <span className="text-[10px] text-neutral-400">
                    {subVistaRally === 'general' ? 'TOTAL FINAL' : `HASTA ${subVistaRally.toUpperCase()}`}
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="text-neutral-400 border-b border-white/10 text-[10px]">
                        <th className="py-2 px-1 w-8 text-center">POS</th>
                        <th className="py-2 px-2">PILOTO / AUTO</th>
                        <th className="py-2 px-2 text-center font-mono">TOTAL</th>
                        <th className="py-2 px-2 text-right font-mono">DIF 1º</th>
                        <th className="py-2 px-2 text-right font-mono">DIF ANT</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5 font-mono">
                      {datosGeneral.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="text-center py-8 text-neutral-500 text-xs">
                            NO HAY TIEMPOS ACUMULADOS
                          </td>
                        </tr>
                      ) : (
                        datosGeneral.map((dg, idx) => {
                          const esPodio = idx < 3;
                          return (
                            <tr key={idx} className={`hover:bg-white/5 ${esPodio ? 'bg-[#38bdf8]/5' : ''}`}>
                              <td className="py-2.5 px-1 text-center font-black text-[#38bdf8]">#{dg.pos}</td>
                              <td className="py-2 px-2">
                                <p className="font-bold text-white">
                                  {dg.piloto}
                                  {dg.sancionTotalSeg !== 0 && (
                                    <span className="ml-1.5 text-[10px] text-amber-300">
                                      ({dg.sancionTotalSeg > 0 ? `+${dg.sancionTotalSeg}s` : `${dg.sancionTotalSeg}s`})
                                    </span>
                                  )}
                                </p>
                                <span className="text-[9px] text-[#38bdf8]">{dg.auto} — [{dg.categoria}]</span>
                                {dg.razonResumen && (
                                  <span className="text-[9px] text-amber-300 block">
                                    ⚖️ {dg.razonResumen}
                                  </span>
                                )}
                              </td>
                              <td className="py-2 px-2 text-center text-[#38bdf8] font-bold">{dg.tiempoTotal}</td>
                              <td className="py-2 px-2 text-right text-sky-300">{dg.difLider}</td>
                              <td className="py-2 px-2 text-right text-neutral-400">{dg.difAnterior}</td>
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

          {/* ESTADÍSTICAS DEL RALLY: GANADOR GENERAL, PODIOS POR CATEGORÍA, RÉCORDS DE TRAMO Y MÁS GANADOR */}
          <div className="bg-neutral-950/90 border border-[#38bdf8]/35 rounded-2xl p-4 shadow-2xl space-y-4 backdrop-blur-md">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
              <div>
                <span className="text-[10px] text-[#38bdf8] tracking-widest block">ESTADÍSTICAS DEL RALLY</span>
                <h4 className="text-sm md:text-base font-black text-white">
                  🏆 GANADOR DEL RALLY, PODIOS POR CATEGORÍA & RÉCORDS DE TRAMO
                </h4>
              </div>
              <span className="text-[10px] font-mono text-neutral-400">
                FILTRO: {categoriaSeleccionada}
              </span>
            </div>

            {rankingConTramos.length === 0 && estadisticasRally.recordsTramos.length === 0 ? (
              <p className="text-center py-6 text-neutral-500 text-xs">
                AÚN NO HAY TIEMPOS REGISTRADOS PARA CALCULAR ESTADÍSTICAS.
              </p>
            ) : (
              <div className="space-y-4">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {/* GANADOR DEL RALLY + MÁS GANADOR DE TRAMOS */}
                  <div className="space-y-3">
                    {estadisticasRally.ganadorGeneral && (
                      <div className="bg-gradient-to-r from-[#38bdf8]/20 via-neutral-900/85 to-neutral-900/70 border border-[#38bdf8]/50 rounded-xl p-4 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] text-[#38bdf8] font-black tracking-wider">
                            🥇 GANADOR DEL RALLY (CLASIFICACIÓN GENERAL)
                          </span>
                          <span className="text-[10px] font-mono bg-[#38bdf8] text-slate-950 font-black px-2 py-0.5 rounded-full">
                            {estadisticasRally.ganadorGeneral.tiempoTotal}
                          </span>
                        </div>
                        <p className="text-lg font-black text-white">{estadisticasRally.ganadorGeneral.piloto}</p>
                        <p className="text-[10px] text-[#38bdf8]">
                          {estadisticasRally.ganadorGeneral.auto} — [{estadisticasRally.ganadorGeneral.categoria}]
                        </p>
                      </div>
                    )}

                    {estadisticasRally.recordsTramos.length > 0 && (
                      <div className="bg-neutral-900/70 border border-white/10 rounded-xl p-4 space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] text-[#38bdf8] font-black tracking-wider">
                            👑 MÁS GANADOR DE TRAMOS
                          </span>
                          <span className="text-[10px] font-mono bg-sky-500/20 text-sky-300 border border-sky-400/40 font-black px-2 py-0.5 rounded-full">
                            {estadisticasRally.maxVictorias} {estadisticasRally.maxVictorias === 1 ? 'TRAMO' : 'TRAMOS'}
                          </span>
                        </div>
                        <div className="space-y-2">
                          {estadisticasRally.maxGanadoresTramos.map((ganador) => (
                            <div
                              key={ganador.piloto}
                              className="bg-neutral-950/85 border border-white/10 rounded-xl p-3 flex items-center justify-between gap-2"
                            >
                              <div className="min-w-0">
                                <p className="text-sm font-black text-white truncate">{ganador.piloto}</p>
                                <p className="text-[9px] text-[#38bdf8] truncate">
                                  {ganador.auto} — [{ganador.categoria}]
                                </p>
                              </div>
                              <span className="text-[10px] font-mono text-sky-200 shrink-0">
                                {ganador.tramosGanados.join(', ')}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* RÉCORD DE TIEMPO EN LOS TRAMOS */}
                  <div className="bg-neutral-900/50 border border-white/10 rounded-xl p-4 space-y-3">
                    <div className="flex items-center justify-between border-b border-white/10 pb-2">
                      <h5 className="text-xs font-black text-[#38bdf8] tracking-wider">
                        🏁 RÉCORD DE TIEMPO EN LOS TRAMOS
                      </h5>
                      <span className="text-[10px] font-mono text-neutral-400">
                        {estadisticasRally.recordsTramos.length} ESPECIALES
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {estadisticasRally.recordsTramos.map((rec) => (
                        <div
                          key={rec.tramoLabel}
                          className="bg-neutral-950/85 border border-white/10 rounded-xl p-3 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <span className="text-[10px] font-black text-[#38bdf8] block">
                              {rec.tramoLabel}
                            </span>
                            <p className="text-xs sm:text-sm font-black text-white truncate">
                              {rec.piloto}
                            </p>
                            <p className="text-[9px] text-neutral-400 truncate">
                              {rec.auto} — [{rec.categoria}]
                            </p>
                          </div>

                          <div className="text-right font-mono shrink-0">
                            <span className="text-xs sm:text-sm font-black text-emerald-400 block">
                              {rec.tiempoStr}
                            </span>
                            <span className="text-[8px] text-neutral-500">RÉCORD TRAMO</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* PODIO DE CADA CATEGORÍA */}
                {estadisticasRally.podiosPorCategoria.length > 0 && (
                  <div className="bg-neutral-900/50 border border-white/10 rounded-xl p-4 space-y-3">
                    <div className="flex items-center justify-between border-b border-white/10 pb-2">
                      <h5 className="text-xs font-black text-[#38bdf8] tracking-wider">
                        🏅 PODIO DE CADA CATEGORÍA
                      </h5>
                      <span className="text-[10px] font-mono text-neutral-400">
                        {estadisticasRally.podiosPorCategoria.length} {estadisticasRally.podiosPorCategoria.length === 1 ? 'CATEGORÍA' : 'CATEGORÍAS'}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                      {estadisticasRally.podiosPorCategoria.map((grupo) => (
                        <div
                          key={grupo.categoria}
                          className="bg-neutral-950/85 border border-white/10 rounded-xl p-3 space-y-2"
                        >
                          <div className="flex items-center justify-between border-b border-white/10 pb-1.5">
                            <span className="text-xs font-black text-[#38bdf8]">
                              CAT: {grupo.categoria}
                            </span>
                            <span className="text-[9px] font-mono text-neutral-400">TOP {grupo.podio.length}</span>
                          </div>

                          <div className="space-y-1.5">
                            {grupo.podio.map((pil) => {
                              const medalla = pil.puestoCat === 1 ? '🥇' : pil.puestoCat === 2 ? '🥈' : '🥉';
                              return (
                                <div
                                  key={`${grupo.categoria}-${pil.piloto}`}
                                  className="flex items-center justify-between gap-2 text-xs bg-neutral-900/60 rounded-lg px-2.5 py-1.5"
                                >
                                  <div className="min-w-0">
                                    <p className="font-bold text-white truncate">
                                      <span className="mr-1">{medalla}</span>
                                      #{pil.puestoCat} {pil.piloto}
                                    </p>
                                    <p className="text-[9px] text-neutral-400 truncate">{pil.auto}</p>
                                  </div>
                                  <span className="font-mono text-[11px] text-sky-300 font-bold shrink-0">
                                    {pil.tiempoTotal}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* APARTADO DE SANCIONES REGISTRADAS */}
          <div className="bg-neutral-950/90 border border-amber-400/35 rounded-2xl p-4 shadow-2xl space-y-3 backdrop-blur-md">
            <div className="flex items-center justify-between border-b border-white/10 pb-2">
              <div>
                <span className="text-[10px] text-amber-300 tracking-widest block">CONTROL DE CARRERA</span>
                <h4 className="text-sm font-black text-white">
                  ⚖️ SANCIONES REGISTRADAS EN EL EVENTO
                </h4>
              </div>
              <span className="text-[10px] font-mono text-amber-300">
                TOTAL: {sancionesDetalladas.length}
              </span>
            </div>

            {sancionesDetalladas.length === 0 ? (
              <p className="text-center py-4 text-neutral-400 text-xs">
                NO SE REGISTRARON SANCIONES EN ESTE EVENTO.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="text-neutral-400 border-b border-white/10 text-[10px]">
                      <th className="py-2 px-2">PILOTO</th>
                      <th className="py-2 px-2">CATEGORÍA</th>
                      <th className="py-2 px-2 text-center">TRAMO</th>
                      <th className="py-2 px-2 text-center font-mono">SANCIÓN</th>
                      <th className="py-2 px-2">MOTIVO</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5 font-mono">
                    {sancionesDetalladas.map((s, idx) => (
                      <tr key={`${s.piloto}-${s.tramo}-${idx}`} className="hover:bg-white/5">
                        <td className="py-2 px-2 font-bold text-white">{s.piloto}</td>
                        <td className="py-2 px-2 text-sky-300">{s.categoria}</td>
                        <td className="py-2 px-2 text-center text-neutral-300">{s.tramo}</td>
                        <td className="py-2 px-2 text-center text-amber-300 font-black">
                          {s.segundos > 0 ? `+${s.segundos}s` : `${s.segundos}s`}
                        </td>
                        <td className="py-2 px-2 text-neutral-200">{s.razon}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

    </div>
  );
}