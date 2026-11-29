import { useState, useEffect, useRef, useMemo } from 'react';
import { api } from './api';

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
  const sigla =
    code === 'PE' ? 'PER' :
    code === 'BR' ? 'BRA' :
    code === 'UY' ? 'URY' :
    code === 'PY' ? 'PRY' :
    code === 'CL' ? 'CHL' :
    code === 'BO' ? 'BOL' :
    code === 'ES' ? 'ESP' :
    code === 'IT' ? 'ITA' :
    code === 'US' ? 'USA' : 'ARG';
  return `${BANDERAS_SVG[code] || BANDERAS_SVG.AR}<span class="pais-txt">${sigla}</span>`;
}

function escaparHtml(texto) {
  return String(texto ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function esCampeonatoArchivado(camp) {
  return String(camp?.estado || 'activo').toLowerCase().trim() === 'archivado';
}

export default function Campeonatos({ esAdmin }) {
  const [campeonatos, setCampeonatos] = useState([]);
  const [subPestana, setSubPestana] = useState('activos'); // 'activos' | 'archivados'
  const [campeonatoSeleccionado, setCampeonatoSeleccionado] = useState(null);
  const [fechasCampeonato, setFechasCampeonato] = useState([]);
  const [todosResultadosCamp, setTodosResultadosCamp] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [calculandoAuto, setCalculandoAuto] = useState(false);

  const [mostrarHerramientasAdmin, setMostrarHerramientasAdmin] = useState(false);

  const cacheResultadosFecha = useRef({});
  const cacheTodosResultadosCamp = useRef({});
  const cacheFechasCamp = useRef({});

  const [nuevoNombre, setNuevoNombre] = useState('');
  const [modalidadTorneo, setModalidadTorneo] = useState('rally');
  const [cantidadFechas, setCantidadFechas] = useState(5);

  const [strPuntosQ, setStrPuntosQ] = useState('10, 8, 6, 4, 2');
  const [strPuntosF1, setStrPuntosF1] = useState('25, 18, 15, 12, 10, 8, 6, 4, 2, 1');
  const [strPuntosF2, setStrPuntosF2] = useState('25, 18, 15, 12, 10, 8, 6, 4, 2, 1');
  const [strPuntosPruebaRally, setStrPuntosPruebaRally] = useState('25, 18, 15, 12, 10, 8, 6, 4, 2, 1');

  const [fechaSeleccionadaId, setFechaSeleccionadaId] = useState('');
  const [resultadosFecha, setResultadosFecha] = useState([]);
  const [filtroCategoria, setFiltroCategoria] = useState('GENERAL');
  const [vistaTabla, setVistaTabla] = useState('acumulado');

  const [formCargaPiloto, setFormCargaPiloto] = useState({
    piloto_nombre: '',
    categoria: 'RC2',
    posicion_final: 1,
    pos_qualy: 1,
    pos_final1: 1,
    pos_final2: 1,
    sancion: ''
  });

  const [editandoFilaId, setEditandoFilaId] = useState(null);
  const [formEditarFila, setFormEditarFila] = useState({
    puntos_total: 0,
    puntos_final1: 0,
    posicion_final: 1,
    sancion_aplicada: ''
  });
  const [guardandoEdicionFila, setGuardandoEdicionFila] = useState(false);

  const campeonatosActivos = useMemo(
    () => campeonatos.filter((c) => !esCampeonatoArchivado(c)),
    [campeonatos]
  );

  const campeonatosArchivados = useMemo(
    () => campeonatos.filter((c) => esCampeonatoArchivado(c)),
    [campeonatos]
  );

  const listaPestanaActual = subPestana === 'archivados' ? campeonatosArchivados : campeonatosActivos;

  useEffect(() => {
    cargarCampeonatos();
  }, []);

  async function cargarCampeonatos(forzarRefresco = false, pestanaObjetivo = null) {
    setCargando(true);
    const { data, error } = await api.from('campeonatos').select({
      order: 'created_at.desc'
    });

    if (error) {
      console.error('Error al cargar campeonatos:', error.message);
      setCargando(false);
      return;
    }

    const todos = Array.isArray(data) ? data : [];
    setCampeonatos(todos);

    const pestanaEfectiva = pestanaObjetivo || subPestana;
    if (pestanaObjetivo && pestanaObjetivo !== subPestana) {
      setSubPestana(pestanaObjetivo);
    }

    const candidatos =
      pestanaEfectiva === 'archivados'
        ? todos.filter((c) => esCampeonatoArchivado(c))
        : todos.filter((c) => !esCampeonatoArchivado(c));

    if (candidatos.length > 0) {
      const actual =
        (!forzarRefresco && campeonatoSeleccionado && candidatos.find((c) => String(c.id) === String(campeonatoSeleccionado.id))) ||
        (forzarRefresco && campeonatoSeleccionado && candidatos.find((c) => String(c.id) === String(campeonatoSeleccionado.id))) ||
        candidatos[0];
      await seleccionarCampeonato(actual, forzarRefresco);
    } else {
      setCampeonatoSeleccionado(null);
      setFechasCampeonato([]);
      setTodosResultadosCamp([]);
      setFechaSeleccionadaId('');
      setResultadosFecha([]);
    }
    setCargando(false);
  }

  async function handleCambiarSubPestana(nuevaPestana) {
    setSubPestana(nuevaPestana);
    setVistaTabla('acumulado');
    setFiltroCategoria('GENERAL');
    setEditandoFilaId(null);

    const candidatos =
      nuevaPestana === 'archivados' ? campeonatosArchivados : campeonatosActivos;

    if (candidatos.length > 0) {
      const yaPertenece =
        campeonatoSeleccionado &&
        candidatos.some((c) => String(c.id) === String(campeonatoSeleccionado.id));
      if (!yaPertenece) {
        await seleccionarCampeonato(candidatos[0], false);
      }
    } else {
      setCampeonatoSeleccionado(null);
      setFechasCampeonato([]);
      setTodosResultadosCamp([]);
      setFechaSeleccionadaId('');
      setResultadosFecha([]);
    }
  }

  async function handleToggleArchivarCampeonato(e, camp) {
    e.stopPropagation();
    if (!esAdmin || !camp?.id) return;

    const archivar = !esCampeonatoArchivado(camp);
    const nuevoEstado = archivar ? 'archivado' : 'activo';
    const mensaje = archivar
      ? `¿Archivar "${camp.nombre}"? Pasará a la pestaña de campeonatos archivados y se conservarán todos sus resultados.`
      : `¿Restaurar "${camp.nombre}" a campeonatos activos?`;

    if (!confirm(mensaje)) return;

    const { error } = await api
      .from('campeonatos')
      .update({ estado: nuevoEstado }, { eq_id: camp.id });

    if (error) {
      alert('Error al cambiar estado del campeonato: ' + error.message);
      return;
    }

    const pestanaDestino = archivar ? 'archivados' : 'activos';
    await cargarCampeonatos(true, pestanaDestino);
  }

  async function handleEliminarCampeonato(e, camp) {
    e.stopPropagation();
    if (!esAdmin || !camp?.id) return;

    const confirmar = confirm(
      `¿Eliminar definitivamente el campeonato "${camp.nombre}"? Se borrarán también sus fechas y resultados cargados.`
    );
    if (!confirmar) return;

    try {
      const { data: fechasDelCamp } = await api.from('campeonato_fechas').select({
        eq_campeonato_id: camp.id
      });

      if (Array.isArray(fechasDelCamp) && fechasDelCamp.length > 0) {
        for (const f of fechasDelCamp) {
          await api.from('campeonato_resultados_fecha').eq('fecha_id', f.id).delete();
          delete cacheResultadosFecha.current[f.id];
        }
        await api.from('campeonato_fechas').eq('campeonato_id', camp.id).delete();
      }

      const { error } = await api.from('campeonatos').eq('id', camp.id).delete();
      if (error) {
        alert('Error al eliminar campeonato: ' + error.message);
        return;
      }

      delete cacheFechasCamp.current[camp.id];
      delete cacheTodosResultadosCamp.current[camp.id];

      if (String(campeonatoSeleccionado?.id) === String(camp.id)) {
        setCampeonatoSeleccionado(null);
      }

      await cargarCampeonatos(true);
    } catch (err) {
      console.error('Error al eliminar campeonato:', err);
      alert('Ocurrió un error al eliminar el campeonato.');
    }
  }

  async function seleccionarCampeonato(camp, forzarRefresco = false) {
    setCampeonatoSeleccionado(camp);
    setFiltroCategoria('GENERAL');
    setVistaTabla('acumulado');
    setEditandoFilaId(null);

    if (camp.puntos_final1 && Array.isArray(camp.puntos_final1) && camp.puntos_final1.length > 0) {
      setStrPuntosF1(camp.puntos_final1.join(', '));
      setStrPuntosPruebaRally(camp.puntos_final1.join(', '));
    }
    if (camp.puntos_qualy && Array.isArray(camp.puntos_qualy) && camp.puntos_qualy.length > 0) {
      setStrPuntosQ(camp.puntos_qualy.join(', '));
    }
    if (camp.puntos_final2 && Array.isArray(camp.puntos_final2) && camp.puntos_final2.length > 0) {
      setStrPuntosF2(camp.puntos_final2.join(', '));
    }

    let fechas = cacheFechasCamp.current[camp.id];
    if (!fechas || forzarRefresco) {
      const { data } = await api.from('campeonato_fechas').select({
        eq_campeonato_id: camp.id,
        order: 'numero_fecha.asc'
      });
      fechas = data || [];
      cacheFechasCamp.current[camp.id] = fechas;
    }

    setFechasCampeonato(fechas);
    if (fechas.length > 0) {
      const existePrevia = fechas.some(f => String(f.id) === String(fechaSeleccionadaId));
      const fechaIdActiva = existePrevia ? fechaSeleccionadaId : fechas[0].id;
      setFechaSeleccionadaId(fechaIdActiva);
      await cargarResultadosFecha(fechaIdActiva, forzarRefresco);
    } else {
      setFechaSeleccionadaId('');
      setResultadosFecha([]);
    }

    await cargarTodosResultadosCampeonato(camp.id, fechas, forzarRefresco);
  }

  async function cargarResultadosFecha(fechaId, forzarRefresco = false) {
    if (!fechaId) {
      setResultadosFecha([]);
      return;
    }

    if (!forzarRefresco && cacheResultadosFecha.current[fechaId]) {
      setResultadosFecha(cacheResultadosFecha.current[fechaId]);
      return;
    }

    const { data } = await api.from('campeonato_resultados_fecha').select({
      eq_fecha_id: fechaId
    });

    const lista = data || [];
    cacheResultadosFecha.current[fechaId] = lista;
    setResultadosFecha(lista);
  }

  async function cargarTodosResultadosCampeonato(campId, fechasLista = fechasCampeonato, forzarRefresco = false) {
    if (!campId) {
      setTodosResultadosCamp([]);
      return;
    }

    if (!forzarRefresco && cacheTodosResultadosCamp.current[campId]) {
      setTodosResultadosCamp(cacheTodosResultadosCamp.current[campId]);
      return;
    }

    if (!Array.isArray(fechasLista) || fechasLista.length === 0) {
      setTodosResultadosCamp([]);
      return;
    }

    const idsFechas = fechasLista.map(f => f.id);
    const { data } = await api.from('campeonato_resultados_fecha').select({
      in_fecha_id: idsFechas.join(',')
    });

    const acumulado = Array.isArray(data) ? data : [];
    cacheTodosResultadosCamp.current[campId] = acumulado;
    setTodosResultadosCamp(acumulado);
  }

  async function handleRefrescarTodo() {
    if (!campeonatoSeleccionado) {
      await cargarCampeonatos(true);
      return;
    }
    delete cacheFechasCamp.current[campeonatoSeleccionado.id];
    delete cacheTodosResultadosCamp.current[campeonatoSeleccionado.id];
    if (fechaSeleccionadaId) {
      delete cacheResultadosFecha.current[fechaSeleccionadaId];
    }
    await seleccionarCampeonato(campeonatoSeleccionado, true);
  }

  function parsearEscalaPuntos(str) {
    return str
      .split(',')
      .map(n => parseInt(n.trim(), 10))
      .filter(n => !Number.isNaN(n));
  }

  function obtenerPuntosFilaPorFiltro(filaRaw, filtroCat) {
    const ptsGeneral = Number(filaRaw.puntos_total) || 0;
    const ptsCategoria = Number(filaRaw.puntos_final1) || 0;

    if (filtroCat === 'GENERAL') {
      return ptsGeneral;
    }
    if (
      ptsCategoria > 0 ||
      (filaRaw.puntos_final1 !== undefined &&
        filaRaw.puntos_final1 !== null &&
        Number(filaRaw.posicion_categoria) > 0)
    ) {
      return ptsCategoria;
    }
    return ptsGeneral;
  }

  const categoriasDisponibles = useMemo(() => {
    const setCats = new Set();
    [...todosResultadosCamp, ...resultadosFecha].forEach((r) => {
      const cat = String(r.categoria || '').trim().toUpperCase();
      if (cat && cat !== 'GENERAL') {
        setCats.add(cat);
      }
    });
    return ['GENERAL', ...Array.from(setCats)];
  }, [todosResultadosCamp, resultadosFecha]);

  const filasAcumuladas = useMemo(() => {
    const mapaFechas = new Map();
    fechasCampeonato.forEach((f, idx) => {
      mapaFechas.set(String(f.id), Number(f.numero_fecha) || idx + 1);
    });

    const mapa = new Map();

    todosResultadosCamp.forEach((r) => {
      const piloto = String(r.piloto_nombre || '').trim().toUpperCase();
      if (!piloto) return;
      const categoria = String(r.categoria || 'GENERAL').trim().toUpperCase();
      const numFecha = mapaFechas.get(String(r.fecha_id)) || 1;
      const pts = obtenerPuntosFilaPorFiltro(r, filtroCategoria);
      const posRef = Number(r.posicion_final) || 999;

      if (filtroCategoria !== 'GENERAL' && categoria !== filtroCategoria) {
        return;
      }

      const clave = filtroCategoria === 'GENERAL' ? `${piloto}__${categoria}` : piloto;
      if (!mapa.has(clave)) {
        mapa.set(clave, {
          id: r.id,
          nombre: piloto,
          categoria,
          total: 0,
          mejorPos: posRef,
          porFecha: {}
        });
      }

      const item = mapa.get(clave);
      item.porFecha[numFecha] = (item.porFecha[numFecha] || 0) + pts;
      item.total += pts;
      if (posRef < item.mejorPos) item.mejorPos = posRef;
    });

    return Array.from(mapa.values()).sort((a, b) => {
      if (b.total !== a.total) return b.total - a.total;
      return a.mejorPos - b.mejorPos;
    });
  }, [todosResultadosCamp, fechasCampeonato, filtroCategoria]);

  const filasPorFecha = useMemo(() => {
    const normalizadas = resultadosFecha.map((r, idx) => {
      const cat = String(r.categoria || 'GENERAL').trim().toUpperCase();
      const pts = obtenerPuntosFilaPorFiltro(r, filtroCategoria);
      const posMostrada =
        filtroCategoria !== 'GENERAL' && Number(r.posicion_categoria) > 0
          ? Number(r.posicion_categoria)
          : (Number(r.posicion_final) || idx + 1);

      return {
        id: r.id,
        nombre: String(r.piloto_nombre || '').trim().toUpperCase(),
        categoria: cat,
        posicion: posMostrada,
        total: pts,
        raw: r
      };
    });

    const filtradas =
      filtroCategoria === 'GENERAL'
        ? normalizadas
        : normalizadas.filter((item) => item.categoria === filtroCategoria);

    return filtradas.sort((a, b) => {
      if (filtroCategoria === 'GENERAL') {
        if (b.total !== a.total) return b.total - a.total;
        return a.posicion - b.posicion;
      }
      if (a.posicion !== b.posicion) return a.posicion - b.posicion;
      return b.total - a.total;
    });
  }, [resultadosFecha, filtroCategoria]);

  const datosPdfCampeonato = useMemo(() => {
    const mapaFechas = new Map();
    fechasCampeonato.forEach((f, idx) => {
      mapaFechas.set(String(f.id), Number(f.numero_fecha) || idx + 1);
    });

    const mapaGeneral = new Map();
    const mapaCategorias = new Map();
    const sanciones = [];

    todosResultadosCamp.forEach((r) => {
      const piloto = String(r.piloto_nombre || '').trim().toUpperCase();
      if (!piloto) return;
      const categoria = String(r.categoria || 'GENERAL').trim().toUpperCase();
      const numFecha = mapaFechas.get(String(r.fecha_id)) || 1;
      const ptsGen = Number(r.puntos_total) || 0;
      const ptsCat = Number(r.puntos_final1) || 0;
      const sancionTxt = String(r.sancion_aplicada || '').trim();

      if (!mapaGeneral.has(piloto)) {
        mapaGeneral.set(piloto, {
          nombre: piloto,
          categoria,
          total: 0,
          porFecha: {}
        });
      }
      const itemGen = mapaGeneral.get(piloto);
      itemGen.porFecha[numFecha] = (itemGen.porFecha[numFecha] || 0) + ptsGen;
      itemGen.total += ptsGen;

      if (!mapaCategorias.has(categoria)) {
        mapaCategorias.set(categoria, new Map());
      }
      const claseMap = mapaCategorias.get(categoria);
      if (!claseMap.has(piloto)) {
        claseMap.set(piloto, {
          nombre: piloto,
          categoria,
          total: 0,
          porFecha: {}
        });
      }
      const itemCat = claseMap.get(piloto);
      itemCat.porFecha[numFecha] = (itemCat.porFecha[numFecha] || 0) + ptsCat;
      itemCat.total += ptsCat;

      if (sancionTxt) {
        sanciones.push({
          piloto,
          categoria,
          fecha: `FECHA ${numFecha}`,
          motivo: sancionTxt.toUpperCase()
        });
      }
    });

    const generalOrdenada = Array.from(mapaGeneral.values()).sort((a, b) => b.total - a.total);
    const porCategoriaOrdenadas = Array.from(mapaCategorias.entries()).map(([cat, pilotosMap]) => ({
      categoria: cat,
      pilotos: Array.from(pilotosMap.values()).sort((a, b) => b.total - a.total)
    }));

    return {
      generalOrdenada,
      porCategoriaOrdenadas,
      sanciones
    };
  }, [todosResultadosCamp, fechasCampeonato]);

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

  async function handleDescargarPdfCampeonato() {
    if (!esAdmin) return;
    if (!campeonatoSeleccionado || datosPdfCampeonato.generalOrdenada.length === 0) {
      alert('No hay puntos registrados en este campeonato para exportar a PDF.');
      return;
    }

    const nombreCamp = String(campeonatoSeleccionado.nombre || 'CAMPEONATO').toUpperCase();
    const tituloPrincipal = `PUNTOS CAMPEONATO OFICIAL — ${nombreCamp}`;
    const columnasFechas = fechasCampeonato.map((f, i) => Number(f.numero_fecha) || i + 1);
    const logoDataUrl = await obtenerLogoDataUrl();

    const construirFilasPuntos = (listaPilotos) => {
      const liderPts = listaPilotos.length > 0 ? listaPilotos[0].total : 0;
      return listaPilotos
        .map((p, idx) => {
          const difPts = idx === 0 ? '0' : `-${Math.max(0, liderPts - p.total)}`;
          const celdasFechas = columnasFechas
            .map((numF) => `<td class="mono center">${p.porFecha?.[numF] || 0}</td>`)
            .join('');

          return `
            <tr>
              <td class="pos">${idx + 1}</td>
              <td class="nac">${renderBanderaHtml(p.nombre)}</td>
              <td><strong>${escaparHtml(p.nombre)}</strong></td>
              <td class="center"><span class="cat-pill">${escaparHtml(p.categoria)}</span></td>
              ${celdasFechas}
              <td class="mono center pts-cell"><strong>${p.total} PTS</strong></td>
              <td class="mono right">${escaparHtml(difPts)}</td>
            </tr>
          `;
        })
        .join('');
    };

    const headersFechasHtml = columnasFechas
      .map((numF) => `<th class="center">F${numF}</th>`)
      .join('');

    const bloquesCategoriasHtml = datosPdfCampeonato.porCategoriaOrdenadas
      .map(
        (grupo) => `
          <div class="section">
            <div class="cat-banner">CLASE ${escaparHtml(grupo.categoria)} — PUNTOS</div>
            <table>
              <thead>
                <tr>
                  <th class="pos">POS</th>
                  <th class="nac">NAC</th>
                  <th>PILOTO</th>
                  <th class="center">CLASE</th>
                  ${headersFechasHtml}
                  <th class="center">TOTAL</th>
                  <th class="right">DIF</th>
                </tr>
              </thead>
              <tbody>${construirFilasPuntos(grupo.pilotos)}</tbody>
            </table>
          </div>
        `
      )
      .join('');

    const bloqueSancionesHtml =
      datosPdfCampeonato.sanciones.length === 0
        ? `<p class="sin-sanciones">NO SE REGISTRARON SANCIONES / AJUSTES EN ESTE CAMPEONATO.</p>`
        : `
          <table class="sanc-table">
            <thead>
              <tr>
                <th class="nac">NAC</th>
                <th>PILOTO</th>
                <th class="center">CLASE</th>
                <th class="center">FECHA</th>
                <th>MOTIVO / DETALLE</th>
              </tr>
            </thead>
            <tbody>
              ${datosPdfCampeonato.sanciones
                .map(
                  (s) => `
                    <tr>
                      <td class="nac">${renderBanderaHtml(s.piloto)}</td>
                      <td><strong>${escaparHtml(s.piloto)}</strong></td>
                      <td class="center">${escaparHtml(s.categoria)}</td>
                      <td class="center mono">${escaparHtml(s.fecha)}</td>
                      <td>${escaparHtml(s.motivo)}</td>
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
          .pts-cell { background: #f0f9ff !important; color: #0369a1; }
          .cat-pill {
            background: #e0f2fe;
            color: #0369a1;
            padding: 2px 6px;
            border-radius: 4px;
            font-weight: 700;
            font-size: 9px;
          }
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
              <div>Fechas: <strong>${columnasFechas.length}</strong></div>
              <div>Emitido: ${new Date().toLocaleString()}</div>
            </div>
          </div>

          <div class="section">
            <div class="cat-banner">PUNTOS — CLASIFICACIÓN GENERAL</div>
            <table>
              <thead>
                <tr>
                  <th class="pos">POS</th>
                  <th class="nac">NAC</th>
                  <th>PILOTO</th>
                  <th class="center">CLASE</th>
                  ${headersFechasHtml}
                  <th class="center">TOTAL</th>
                  <th class="right">DIF</th>
                </tr>
              </thead>
              <tbody>${construirFilasPuntos(datosPdfCampeonato.generalOrdenada)}</tbody>
            </table>
          </div>

          ${bloquesCategoriasHtml}

          <div class="sanc-section">
            <div class="sanc-banner">SANCIONES Y MOTIVOS</div>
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

  async function handleFinalizarRallyPorCategoria() {
    if (!esAdmin || !campeonatoSeleccionado || !fechaSeleccionadaId || resultadosFecha.length === 0) return;

    try {
      setCalculandoAuto(true);

      const escala = Array.isArray(campeonatoSeleccionado?.puntos_final1) && campeonatoSeleccionado.puntos_final1.length > 0
        ? campeonatoSeleccionado.puntos_final1.map(n => Number(n) || 0)
        : parsearEscalaPuntos(strPuntosPruebaRally);

      const porCategoria = new Map();
      resultadosFecha.forEach((r, idx) => {
        const cat = String(r.categoria || 'GENERAL').trim().toUpperCase();
        if (!porCategoria.has(cat)) porCategoria.set(cat, []);
        porCategoria.get(cat).push({
          ...r,
          categoria: cat,
          posicion_final: Number(r.posicion_final) || idx + 1
        });
      });

      for (const [, pilotosCat] of porCategoria.entries()) {
        const ordenados = [...pilotosCat].sort((a, b) => a.posicion_final - b.posicion_final);
        for (let i = 0; i < ordenados.length; i++) {
          const piloto = ordenados[i];
          const pts = i < escala.length ? escala[i] : 0;
          await api.from('campeonato_resultados_fecha').update(
            {
              categoria: piloto.categoria,
              posicion_final: i + 1,
              posicion_categoria: i + 1,
              puntos_qualy: 0,
              puntos_final1: pts,
              puntos_final2: 0,
              puntos_tramo1: 0,
              puntos_tramo2: 0,
              puntos_tramo3: 0,
              puntos_tramo4: 0,
              puntos_total: pts
            },
            { eq_id: piloto.id }
          );
        }
      }

      await api.from('campeonato_fechas').update({ estado: 'finalizada' }, { eq_id: fechaSeleccionadaId });

      delete cacheFechasCamp.current[campeonatoSeleccionado.id];
      delete cacheResultadosFecha.current[fechaSeleccionadaId];
      delete cacheTodosResultadosCamp.current[campeonatoSeleccionado.id];

      const { data: fechasActualizadas } = await api.from('campeonato_fechas').select({
        eq_campeonato_id: campeonatoSeleccionado.id,
        order: 'numero_fecha.asc'
      });
      const listaFechas = fechasActualizadas || [];
      cacheFechasCamp.current[campeonatoSeleccionado.id] = listaFechas;
      setFechasCampeonato(listaFechas);

      await cargarResultadosFecha(fechaSeleccionadaId, true);
      await cargarTodosResultadosCampeonato(campeonatoSeleccionado.id, listaFechas, true);
    } finally {
      setCalculandoAuto(false);
    }
  }

  async function handleRecalcularGeneralPorPosicion() {
    if (!esAdmin || !campeonatoSeleccionado || !fechaSeleccionadaId || resultadosFecha.length === 0) return;

    try {
      setCalculandoAuto(true);
      const escala =
        Array.isArray(campeonatoSeleccionado?.puntos_final1) && campeonatoSeleccionado.puntos_final1.length > 0
          ? campeonatoSeleccionado.puntos_final1.map((n) => Number(n) || 0)
          : parsearEscalaPuntos(strPuntosPruebaRally);

      const ordenadosGeneral = [...resultadosFecha].sort(
        (a, b) => (Number(a.posicion_final) || 999) - (Number(b.posicion_final) || 999)
      );

      for (let i = 0; i < ordenadosGeneral.length; i++) {
        const item = ordenadosGeneral[i];
        const ptsGen = i < escala.length ? escala[i] : 0;
        await api.from('campeonato_resultados_fecha').update(
          {
            posicion_final: i + 1,
            puntos_total: ptsGen
          },
          { eq_id: item.id }
        );
      }

      delete cacheResultadosFecha.current[fechaSeleccionadaId];
      delete cacheTodosResultadosCamp.current[campeonatoSeleccionado.id];
      await cargarResultadosFecha(fechaSeleccionadaId, true);
      await cargarTodosResultadosCampeonato(campeonatoSeleccionado.id, fechasCampeonato, true);
    } finally {
      setCalculandoAuto(false);
    }
  }

  async function handleCrearCampeonato(e) {
    e.preventDefault();
    if (!nuevoNombre.trim()) return;

    const esCreacionRally = modalidadTorneo === 'rally';
    const escalaPruebaRally = parsearEscalaPuntos(strPuntosPruebaRally);
    const arrQ = esCreacionRally ? [] : parsearEscalaPuntos(strPuntosQ);
    const arrF1 = esCreacionRally ? escalaPruebaRally : parsearEscalaPuntos(strPuntosF1);
    const arrF2 = esCreacionRally ? [] : parsearEscalaPuntos(strPuntosF2);

    const { data: campNuevo, error } = await api.from('campeonatos').insert({
      nombre: nuevoNombre.toUpperCase(),
      modalidad: modalidadTorneo,
      estado: 'activo',
      puntos_qualy: arrQ,
      puntos_final1: arrF1,
      puntos_final2: arrF2
    });

    if (error || !campNuevo) {
      alert('Error al crear campeonato: ' + (error?.message || 'Error desconocido'));
      return;
    }

    const fechasInsertar = [];
    for (let i = 1; i <= parseInt(cantidadFechas, 10); i++) {
      fechasInsertar.push({
        campeonato_id: campNuevo.id,
        numero_fecha: i,
        titulo_fecha: `FECHA ${i}`,
        fecha_programada: new Date().toISOString().split('T')[0],
        estado: 'pendiente'
      });
    }

    await api.from('campeonato_fechas').insert(fechasInsertar);
    setNuevoNombre('');
    await cargarCampeonatos(true, 'activos');
  }

  async function handleGuardarPuntosPiloto(e) {
    e.preventDefault();
    if (!fechaSeleccionadaId || !formCargaPiloto.piloto_nombre.trim()) return;

    const esRally = campeonatoSeleccionado?.modalidad === 'rally';
    const nombrePiloto = formCargaPiloto.piloto_nombre.toUpperCase().trim();
    const categoriaPiloto = (formCargaPiloto.categoria || 'RC2').toUpperCase().trim();
    const posFinal = Math.max(1, parseInt(formCargaPiloto.posicion_final, 10) || 1);

    let ptsQ = 0, ptsF1 = 0, ptsF2 = 0, total = 0;

    if (esRally) {
      const escala =
        Array.isArray(campeonatoSeleccionado?.puntos_final1) && campeonatoSeleccionado.puntos_final1.length > 0
          ? campeonatoSeleccionado.puntos_final1.map((n) => Number(n) || 0)
          : parsearEscalaPuntos(strPuntosPruebaRally);

      const ptsSegunPosicion = posFinal >= 1 && posFinal <= escala.length ? escala[posFinal - 1] : 0;
      ptsF1 = ptsSegunPosicion;
      total = ptsSegunPosicion;
    } else {
      const arrQ = campeonatoSeleccionado?.puntos_qualy || parsearEscalaPuntos(strPuntosQ);
      const arrF1 = campeonatoSeleccionado?.puntos_final1 || parsearEscalaPuntos(strPuntosF1);
      const arrF2 = campeonatoSeleccionado?.puntos_final2 || parsearEscalaPuntos(strPuntosF2);

      const pq = parseInt(formCargaPiloto.pos_qualy, 10) || 0;
      const pf1 = parseInt(formCargaPiloto.pos_final1, 10) || 0;
      const pf2 = parseInt(formCargaPiloto.pos_final2, 10) || 0;

      ptsQ = pq > 0 && pq <= arrQ.length ? arrQ[pq - 1] : 0;
      ptsF1 = pf1 > 0 && pf1 <= arrF1.length ? arrF1[pf1 - 1] : 0;
      ptsF2 = pf2 > 0 && pf2 <= arrF2.length ? arrF2[pf2 - 1] : 0;
      total = ptsQ + ptsF1 + ptsF2;
    }

    const { data: existentes } = await api.from('campeonato_resultados_fecha').select({
      eq_fecha_id: fechaSeleccionadaId,
      eq_piloto_nombre: nombrePiloto
    });
    const existente = Array.isArray(existentes) && existentes.length > 0 ? existentes[0] : null;

    const datosPayload = {
      categoria: categoriaPiloto,
      posicion_final: posFinal,
      posicion_categoria: posFinal,
      puntos_qualy: ptsQ,
      puntos_final1: ptsF1,
      puntos_final2: ptsF2,
      puntos_tramo1: 0,
      puntos_tramo2: 0,
      puntos_tramo3: 0,
      puntos_tramo4: 0,
      puntos_total: total,
      sancion_aplicada: formCargaPiloto.sancion.toUpperCase()
    };

    if (existente) {
      await api.from('campeonato_resultados_fecha').update(datosPayload, { eq_id: existente.id });
    } else {
      await api.from('campeonato_resultados_fecha').insert([{
        fecha_id: fechaSeleccionadaId,
        piloto_nombre: nombrePiloto,
        ...datosPayload
      }]);
    }

    setFormCargaPiloto({
      piloto_nombre: '',
      categoria: categoriaPiloto,
      posicion_final: posFinal + 1,
      pos_qualy: 1,
      pos_final1: 1,
      pos_final2: 1,
      sancion: ''
    });

    delete cacheResultadosFecha.current[fechaSeleccionadaId];
    delete cacheTodosResultadosCamp.current[campeonatoSeleccionado.id];
    await cargarResultadosFecha(fechaSeleccionadaId, true);
    await cargarTodosResultadosCampeonato(campeonatoSeleccionado.id, fechasCampeonato, true);
  }

  function iniciarEdicionFila(fila) {
    const raw = fila.raw || {};
    setEditandoFilaId(fila.id);
    setFormEditarFila({
      puntos_total: Number(raw.puntos_total ?? fila.total ?? 0),
      puntos_final1: Number(raw.puntos_final1 ?? fila.total ?? 0),
      posicion_final: Number(fila.posicion || 1),
      sancion_aplicada: raw.sancion_aplicada || ''
    });
  }

  async function handleGuardarEdicionFila(e, fila) {
    e.preventDefault();
    if (!esAdmin || !fila?.id) return;

    try {
      setGuardandoEdicionFila(true);
      const ptsGenEdit = Number(formEditarFila.puntos_total);
      const ptsCatEdit = Number(formEditarFila.puntos_final1);
      const posEdit = Math.max(1, parseInt(formEditarFila.posicion_final, 10) || 1);

      const nuevoPtsTotal = Number.isNaN(ptsGenEdit) ? 0 : ptsGenEdit;
      const nuevoPtsCat = Number.isNaN(ptsCatEdit) ? nuevoPtsTotal : ptsCatEdit;

      const payloadUpdate = {
        puntos_total: nuevoPtsTotal,
        puntos_final1: nuevoPtsCat,
        sancion_aplicada: (formEditarFila.sancion_aplicada || '').trim().toUpperCase()
      };

      if (filtroCategoria === 'GENERAL') {
        payloadUpdate.posicion_final = posEdit;
      } else {
        payloadUpdate.posicion_categoria = posEdit;
      }

      const { error } = await api
        .from('campeonato_resultados_fecha')
        .update(payloadUpdate, { eq_id: fila.id });

      if (error) {
        alert('Error al guardar ajuste de puntos: ' + error.message);
        return;
      }

      setEditandoFilaId(null);
      delete cacheResultadosFecha.current[fechaSeleccionadaId];
      delete cacheTodosResultadosCamp.current[campeonatoSeleccionado.id];
      await cargarResultadosFecha(fechaSeleccionadaId, true);
      await cargarTodosResultadosCampeonato(campeonatoSeleccionado.id, fechasCampeonato, true);
    } finally {
      setGuardandoEdicionFila(false);
    }
  }

  async function eliminarResultadoPiloto(id) {
    const { error } = await api.from('campeonato_resultados_fecha').eq('id', id).delete();
    if (error) {
      alert('Error al eliminar resultado: ' + error.message);
      return;
    }
    delete cacheResultadosFecha.current[fechaSeleccionadaId];
    delete cacheTodosResultadosCamp.current[campeonatoSeleccionado.id];
    await cargarResultadosFecha(fechaSeleccionadaId, true);
    await cargarTodosResultadosCampeonato(campeonatoSeleccionado.id, fechasCampeonato, true);
  }

  const filasActivas = vistaTabla === 'acumulado' ? filasAcumuladas : filasPorFecha;

  return (
    <div className="space-y-4 max-w-6xl mx-auto font-wrc text-white uppercase">

      <div className="flex flex-wrap justify-between items-center gap-3 bg-neutral-900/65 backdrop-blur-md border border-white/15 rounded-2xl px-4 py-3 shadow-xl">
        <h2 className="text-2xl md:text-3xl text-[#38bdf8] tracking-wide">
          CAMPEONATOS OFICIALES
        </h2>

        <div className="flex flex-wrap items-center gap-2">
          {esAdmin && (
            <button
              type="button"
              onClick={handleDescargarPdfCampeonato}
              disabled={!campeonatoSeleccionado || datosPdfCampeonato.generalOrdenada.length === 0}
              className="bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 border border-sky-400/50 text-xs font-black px-3.5 py-2 rounded-xl flex items-center gap-1.5 cursor-pointer transition disabled:opacity-40"
            >
              <span>📄 DESCARGAR PDF</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleRefrescarTodo}
            className="bg-neutral-950 hover:bg-neutral-900 text-neutral-200 border border-white/15 text-xs font-black px-3.5 py-2 rounded-xl flex items-center gap-1.5 cursor-pointer transition"
          >
            <span>🔄 ACTUALIZAR</span>
          </button>

          {esAdmin && (
            <button
              type="button"
              onClick={() => setMostrarHerramientasAdmin(!mostrarHerramientasAdmin)}
              className="bg-neutral-950 hover:bg-neutral-900 text-[#38bdf8] border border-[#38bdf8]/60 text-xs font-black px-4 py-2 rounded-xl flex items-center gap-2 cursor-pointer transition"
            >
              <span>⚙️ HERRAMIENTAS ADMIN</span>
              <span>{mostrarHerramientasAdmin ? '▲' : '▼'}</span>
            </button>
          )}
        </div>
      </div>

      {esAdmin && mostrarHerramientasAdmin && (
        <div className="bg-neutral-950/90 backdrop-blur-md border border-[#38bdf8]/40 rounded-2xl p-4 shadow-2xl space-y-4">
          <form onSubmit={handleCrearCampeonato} className="space-y-3 border-b border-white/10 pb-4">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
              <div>
                <label className="block text-[10px] text-neutral-300 mb-1">NOMBRE CAMPEONATO</label>
                <input
                  type="text"
                  value={nuevoNombre}
                  onChange={(e) => setNuevoNombre(e.target.value)}
                  placeholder="EJ: RALLY ESPÍNDOLA"
                  required
                  className="w-full bg-neutral-900 border border-white/15 rounded-lg px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                />
              </div>
              <div>
                <label className="block text-[10px] text-[#38bdf8] mb-1">MODALIDAD</label>
                <select
                  value={modalidadTorneo}
                  onChange={(e) => setModalidadTorneo(e.target.value)}
                  className="w-full bg-neutral-900 border border-white/15 rounded-lg px-3 py-2 text-xs text-white outline-none cursor-pointer"
                >
                  <option value="rally">RALLY</option>
                  <option value="pista">PISTA</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] text-neutral-300 mb-1">CANT. FECHAS</label>
                <input
                  type="number"
                  value={cantidadFechas}
                  onChange={(e) => setCantidadFechas(e.target.value)}
                  min="1"
                  max="30"
                  required
                  className="w-full bg-neutral-900 border border-white/15 rounded-lg px-3 py-2 text-xs text-white font-mono outline-none focus:border-[#38bdf8]"
                />
              </div>
              <button
                type="submit"
                className="bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-black text-xs py-2 px-4 rounded-lg cursor-pointer transition"
              >
                + CREAR CAMPEONATO
              </button>
            </div>

            {modalidadTorneo === 'rally' ? (
              <div>
                <label className="block text-[10px] text-[#38bdf8] mb-1">
                  PUNTOS DE LA PRUEBA (1º, 2º, 3º... SEPARADOS POR COMA - SERVIDOR DE PRÁCTICAS)
                </label>
                <input
                  type="text"
                  value={strPuntosPruebaRally}
                  onChange={(e) => setStrPuntosPruebaRally(e.target.value)}
                  className="w-full bg-neutral-900 border border-white/15 rounded-lg px-3 py-2 text-xs text-white font-mono outline-none focus:border-[#38bdf8]"
                />
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[10px] text-[#38bdf8] mb-1">
                    PUNTOS QUALY (1º, 2º, 3º... SEPARADOS POR COMA)
                  </label>
                  <input
                    type="text"
                    value={strPuntosQ}
                    onChange={(e) => setStrPuntosQ(e.target.value)}
                    className="w-full bg-neutral-900 border border-white/15 rounded-lg px-3 py-2 text-xs text-white font-mono outline-none focus:border-[#38bdf8]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-[#38bdf8] mb-1">
                    PUNTOS FINAL 1 (1º, 2º, 3º... SEPARADOS POR COMA)
                  </label>
                  <input
                    type="text"
                    value={strPuntosF1}
                    onChange={(e) => setStrPuntosF1(e.target.value)}
                    className="w-full bg-neutral-900 border border-white/15 rounded-lg px-3 py-2 text-xs text-white font-mono outline-none focus:border-[#38bdf8]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-[#38bdf8] mb-1">
                    PUNTOS FINAL 2 (1º, 2º, 3º... SEPARADOS POR COMA)
                  </label>
                  <input
                    type="text"
                    value={strPuntosF2}
                    onChange={(e) => setStrPuntosF2(e.target.value)}
                    className="w-full bg-neutral-900 border border-white/15 rounded-lg px-3 py-2 text-xs text-white font-mono outline-none focus:border-[#38bdf8]"
                  />
                </div>
              </div>
            )}
          </form>

          {campeonatoSeleccionado && fechaSeleccionadaId && (
            <div className="space-y-3">
              <div className="flex flex-wrap justify-between items-center gap-2">
                <span className="text-xs text-[#38bdf8] font-bold">
                  CARGA DE RESULTADOS • {campeonatoSeleccionado.nombre}
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={fechaSeleccionadaId}
                    onChange={(e) => {
                      setFechaSeleccionadaId(e.target.value);
                      cargarResultadosFecha(e.target.value);
                    }}
                    className="bg-neutral-900 border border-white/15 rounded-lg px-3 py-1.5 text-xs text-white cursor-pointer"
                  >
                    {fechasCampeonato.map((f, i) => (
                      <option key={f.id} value={f.id}>
                        {f.titulo_fecha || `FECHA ${f.numero_fecha || i + 1}`}
                      </option>
                    ))}
                  </select>

                  {campeonatoSeleccionado.modalidad === 'rally' && (
                    <>
                      <button
                        type="button"
                        onClick={handleRecalcularGeneralPorPosicion}
                        disabled={calculandoAuto || resultadosFecha.length === 0}
                        className="bg-amber-400/20 hover:bg-amber-400/30 text-amber-300 border border-amber-400/50 text-[11px] font-black px-3 py-1.5 rounded-lg cursor-pointer disabled:opacity-40"
                      >
                        {calculandoAuto ? 'CALCULANDO...' : '⚖️ RECALCULAR GENERAL POR POSICIÓN'}
                      </button>

                      <button
                        type="button"
                        onClick={handleFinalizarRallyPorCategoria}
                        disabled={calculandoAuto || resultadosFecha.length === 0}
                        className="bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-400/50 text-[11px] font-black px-3 py-1.5 rounded-lg cursor-pointer disabled:opacity-40"
                      >
                        {calculandoAuto ? 'CALCULANDO...' : 'TERMINAR RALLY Y DAR PUNTOS'}
                      </button>
                    </>
                  )}
                </div>
              </div>

              <form onSubmit={handleGuardarPuntosPiloto} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
                <div>
                  <label className="block text-[10px] text-neutral-300 mb-1">NOMBRE PILOTO</label>
                  <input
                    type="text"
                    value={formCargaPiloto.piloto_nombre}
                    onChange={(e) => setFormCargaPiloto({ ...formCargaPiloto, piloto_nombre: e.target.value })}
                    placeholder="NOMBRE PILOTO"
                    required
                    className="w-full bg-neutral-900 border border-white/15 rounded-lg px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-[#38bdf8] mb-1">CATEGORÍA</label>
                  <input
                    type="text"
                    value={formCargaPiloto.categoria}
                    onChange={(e) => setFormCargaPiloto({ ...formCargaPiloto, categoria: e.target.value })}
                    placeholder="EJ: RC2 / AYGO CUP"
                    required
                    className="w-full bg-neutral-900 border border-white/15 rounded-lg px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                  />
                </div>

                {campeonatoSeleccionado.modalidad === 'rally' ? (
                  <div>
                    <label className="block text-[10px] text-[#38bdf8] mb-1">POSICIÓN EN CATEGORÍA</label>
                    <input
                      type="number"
                      min="1"
                      max="50"
                      value={formCargaPiloto.posicion_final}
                      onChange={(e) => setFormCargaPiloto({ ...formCargaPiloto, posicion_final: e.target.value })}
                      className="w-full bg-neutral-900 border border-white/15 rounded-lg px-3 py-2 text-xs text-white font-mono outline-none focus:border-[#38bdf8]"
                    />
                  </div>
                ) : (
                  <>
                    <div>
                      <label className="block text-[10px] text-[#38bdf8] mb-1">POS. QUALY</label>
                      <input
                        type="number"
                        min="1"
                        max="50"
                        value={formCargaPiloto.pos_qualy}
                        onChange={(e) => setFormCargaPiloto({ ...formCargaPiloto, pos_qualy: e.target.value })}
                        className="w-full bg-neutral-900 border border-white/15 rounded-lg px-3 py-2 text-xs text-white font-mono outline-none focus:border-[#38bdf8]"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-[#38bdf8] mb-1">POS. FINAL 1</label>
                      <input
                        type="number"
                        min="1"
                        max="50"
                        value={formCargaPiloto.pos_final1}
                        onChange={(e) => setFormCargaPiloto({ ...formCargaPiloto, pos_final1: e.target.value })}
                        className="w-full bg-neutral-900 border border-white/15 rounded-lg px-3 py-2 text-xs text-white font-mono outline-none focus:border-[#38bdf8]"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-[#38bdf8] mb-1">POS. FINAL 2</label>
                      <input
                        type="number"
                        min="1"
                        max="50"
                        value={formCargaPiloto.pos_final2}
                        onChange={(e) => setFormCargaPiloto({ ...formCargaPiloto, pos_final2: e.target.value })}
                        className="w-full bg-neutral-900 border border-white/15 rounded-lg px-3 py-2 text-xs text-white font-mono outline-none focus:border-[#38bdf8]"
                      />
                    </div>
                  </>
                )}

                <button
                  type="submit"
                  className="bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-black text-xs py-2 px-4 rounded-lg cursor-pointer transition"
                >
                  GUARDAR PILOTO
                </button>
              </form>
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">

        <div className="lg:col-span-4 bg-neutral-900/65 backdrop-blur-md border border-white/15 rounded-2xl p-4 shadow-2xl space-y-3">
          <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2">
            <h3 className="text-xs font-black text-[#38bdf8] tracking-wider">
              {subPestana === 'archivados' ? 'CAMPEONATOS ARCHIVADOS' : 'CAMPEONATOS ACTIVOS'}
            </h3>
            <span className="text-[10px] font-mono text-neutral-400">
              {listaPestanaActual.length}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-1.5 bg-neutral-950/90 p-1 rounded-xl border border-white/10">
            <button
              type="button"
              onClick={() => handleCambiarSubPestana('activos')}
              className={`py-1.5 px-2 rounded-lg text-[10px] font-black tracking-wider transition cursor-pointer ${
                subPestana === 'activos'
                  ? 'bg-[#38bdf8] text-slate-950'
                  : 'text-neutral-300 hover:text-white'
              }`}
            >
              ACTIVOS ({campeonatosActivos.length})
            </button>
            <button
              type="button"
              onClick={() => handleCambiarSubPestana('archivados')}
              className={`py-1.5 px-2 rounded-lg text-[10px] font-black tracking-wider transition cursor-pointer ${
                subPestana === 'archivados'
                  ? 'bg-[#38bdf8] text-slate-950'
                  : 'text-neutral-300 hover:text-white'
              }`}
            >
              ARCHIVADOS ({campeonatosArchivados.length})
            </button>
          </div>

          {cargando && campeonatos.length === 0 ? (
            <div className="py-6 text-center text-xs text-neutral-300">
              CARGANDO CAMPEONATOS...
            </div>
          ) : listaPestanaActual.length === 0 ? (
            <div className="py-6 text-center text-xs text-neutral-400">
              {subPestana === 'archivados'
                ? 'NO HAY CAMPEONATOS ARCHIVADOS TODAVÍA.'
                : 'NO HAY CAMPEONATOS ACTIVOS TODAVÍA.'}
            </div>
          ) : (
            <div className="space-y-2.5">
              {listaPestanaActual.map((camp) => {
                const seleccionado = String(camp.id) === String(campeonatoSeleccionado?.id);
                const archivado = esCampeonatoArchivado(camp);
                return (
                  <div
                    key={camp.id}
                    className={`rounded-xl border transition overflow-hidden ${
                      seleccionado
                        ? 'bg-neutral-950/90 border-[#38bdf8] shadow-[0_0_15px_rgba(56,189,248,0.2)]'
                        : 'bg-neutral-950/60 border-white/10 hover:border-white/25'
                    }`}
                  >
                    <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => seleccionarCampeonato(camp)}
                        className="flex-1 text-left flex justify-between items-center gap-2 cursor-pointer min-w-0"
                      >
                        <span className="text-sm font-black text-white truncate">{camp.nombre}</span>
                        <span className="text-[10px] text-[#38bdf8] shrink-0">{camp.modalidad || 'RALLY'}</span>
                      </button>

                      {esAdmin && (
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={(e) => handleToggleArchivarCampeonato(e, camp)}
                            title={archivado ? 'Restaurar a activos' : 'Archivar campeonato'}
                            className={`text-[10px] px-2 py-1 rounded-lg border font-black cursor-pointer transition ${
                              archivado
                                ? 'bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border-emerald-400/40'
                                : 'bg-amber-400/15 hover:bg-amber-400/25 text-amber-300 border-amber-400/40'
                            }`}
                          >
                            {archivado ? '↩️' : '📦'}
                          </button>
                          <button
                            type="button"
                            onClick={(e) => handleEliminarCampeonato(e, camp)}
                            title="Eliminar campeonato"
                            className="text-[10px] px-2 py-1 rounded-lg bg-red-500/15 hover:bg-red-500/25 text-red-300 border border-red-500/40 font-black cursor-pointer transition"
                          >
                            🗑️
                          </button>
                        </div>
                      )}
                    </div>

                    {seleccionado && fechasCampeonato.length > 0 && (
                      <div className="px-3 pb-3 pt-1 border-t border-white/10 space-y-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setVistaTabla('acumulado');
                            setEditandoFilaId(null);
                          }}
                          className={`w-full text-left px-2.5 py-1.5 rounded-lg text-[11px] flex justify-between items-center cursor-pointer transition ${
                            vistaTabla === 'acumulado'
                              ? 'bg-[#38bdf8] text-slate-950 font-black'
                              : 'bg-neutral-900 text-neutral-200 hover:bg-neutral-800'
                          }`}
                        >
                          <span>SUMATORIA GENERAL (TODAS LAS FECHAS)</span>
                          <span>TOTAL</span>
                        </button>

                        {fechasCampeonato.map((f, idx) => {
                          const numF = Number(f.numero_fecha) || idx + 1;
                          const activaFecha = vistaTabla === 'fecha' && String(f.id) === String(fechaSeleccionadaId);
                          return (
                            <button
                              key={f.id}
                              type="button"
                              onClick={() => {
                                setVistaTabla('fecha');
                                setFechaSeleccionadaId(f.id);
                                setEditandoFilaId(null);
                                cargarResultadosFecha(f.id);
                              }}
                              className={`w-full text-left px-2.5 py-1.5 rounded-lg text-[11px] flex justify-between items-center cursor-pointer transition ${
                                activaFecha
                                  ? 'bg-[#38bdf8]/25 text-[#38bdf8] border border-[#38bdf8]/60 font-black'
                                  : 'bg-neutral-900/70 text-neutral-300 hover:bg-neutral-800'
                              }`}
                            >
                              <span>{f.titulo_fecha || `FECHA ${numF}`}</span>
                              <span className="text-[10px] font-mono text-neutral-400">{f.fecha_programada || ''}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="lg:col-span-8 bg-neutral-900/65 backdrop-blur-md border border-white/15 rounded-2xl p-4 shadow-2xl space-y-3">
          {!campeonatoSeleccionado ? (
            <div className="py-12 text-center text-xs text-neutral-400">
              {subPestana === 'archivados'
                ? 'SELECCIONÁ O CREÁ UN CAMPEONATO ARCHIVADO PARA VER SUS RESULTADOS.'
                : 'NO HAY CAMPEONATOS ACTIVOS SELECCIONADOS.'}
            </div>
          ) : (
            <>
              <div className="flex flex-wrap justify-between items-center gap-2 border-b border-white/10 pb-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[10px] text-[#38bdf8] font-bold">
                      {campeonatoSeleccionado.nombre} • {vistaTabla === 'acumulado' ? 'ACUMULADO F1 + F2...' : 'POR FECHA'}
                    </span>
                    {esCampeonatoArchivado(campeonatoSeleccionado) && (
                      <span className="text-[9px] px-2 py-0.5 rounded-full bg-amber-400/15 text-amber-300 border border-amber-400/40 font-black">
                        ARCHIVADO
                      </span>
                    )}
                  </div>
                  <h3 className="text-base md:text-lg font-black text-white">
                    {filtroCategoria === 'GENERAL' ? 'SUMATORIA GENERAL (TIEMPO ACUMULADO)' : `CATEGORÍA: ${filtroCategoria}`}
                  </h3>
                </div>

                <div className="flex items-center gap-2">
                  <label className="text-[10px] text-neutral-300">CATEGORÍA:</label>
                  <select
                    value={filtroCategoria}
                    onChange={(e) => {
                      setFiltroCategoria(e.target.value);
                      setEditandoFilaId(null);
                    }}
                    className="bg-neutral-950 border border-[#38bdf8]/60 text-[#38bdf8] text-xs font-black rounded-xl px-3 py-1.5 outline-none cursor-pointer"
                  >
                    {categoriasDisponibles.map((cat) => (
                      <option key={cat} value={cat} className="bg-neutral-900 text-white">
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {esAdmin && vistaTabla === 'fecha' && editandoFilaId !== null && (
                <div className="bg-neutral-950/95 border border-amber-400/50 rounded-xl p-3 space-y-2.5">
                  <div className="flex justify-between items-center border-b border-white/10 pb-1.5">
                    <span className="text-[11px] font-black text-amber-300">
                      ⚖️ AJUSTAR PUNTOS / SANCIÓN POR DENUNCIA
                    </span>
                    <button
                      type="button"
                      onClick={() => setEditandoFilaId(null)}
                      className="text-[10px] text-neutral-400 hover:text-white cursor-pointer"
                    >
                      ✕ CERRAR
                    </button>
                  </div>

                  {(() => {
                    const filaObjetivo = filasPorFecha.find((item) => item.id === editandoFilaId);
                    if (!filaObjetivo) return null;
                    return (
                      <form
                        onSubmit={(e) => handleGuardarEdicionFila(e, filaObjetivo)}
                        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 items-end"
                      >
                        <div>
                          <label className="block text-[10px] text-neutral-400 mb-1">PILOTO</label>
                          <div className="bg-neutral-900 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs font-bold text-white truncate">
                            {filaObjetivo.nombre}
                          </div>
                        </div>

                        <div>
                          <label className="block text-[10px] text-[#38bdf8] mb-1">
                            {filtroCategoria === 'GENERAL' ? 'PUNTOS GENERAL' : `PUNTOS ${filtroCategoria}`}
                          </label>
                          <input
                            type="number"
                            step="1"
                            value={filtroCategoria === 'GENERAL' ? formEditarFila.puntos_total : formEditarFila.puntos_final1}
                            onChange={(e) => {
                              const val = e.target.value;
                              setFormEditarFila((prev) =>
                                filtroCategoria === 'GENERAL'
                                  ? { ...prev, puntos_total: val }
                                  : { ...prev, puntos_final1: val }
                              );
                            }}
                            className="w-full bg-neutral-900 border border-[#38bdf8]/50 rounded-lg px-2.5 py-1.5 text-xs text-white font-mono outline-none focus:border-[#38bdf8]"
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] text-neutral-300 mb-1">POSICIÓN</label>
                          <input
                            type="number"
                            min="1"
                            max="99"
                            value={formEditarFila.posicion_final}
                            onChange={(e) => setFormEditarFila({ ...formEditarFila, posicion_final: e.target.value })}
                            className="w-full bg-neutral-900 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white font-mono outline-none focus:border-[#38bdf8]"
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] text-amber-300 mb-1">MOTIVO / SANCIÓN</label>
                          <input
                            type="text"
                            placeholder="EJ: DENUNCIA TRAMO 2 (-5 PTS)"
                            value={formEditarFila.sancion_aplicada}
                            onChange={(e) => setFormEditarFila({ ...formEditarFila, sancion_aplicada: e.target.value })}
                            className="w-full bg-neutral-900 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white outline-none focus:border-amber-400"
                          />
                        </div>

                        <div className="flex gap-1.5">
                          <button
                            type="submit"
                            disabled={guardandoEdicionFila}
                            className="flex-1 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-[11px] py-1.5 px-3 rounded-lg cursor-pointer transition disabled:opacity-50"
                          >
                            {guardandoEdicionFila ? 'GUARDANDO...' : 'GUARDAR'}
                          </button>
                        </div>
                      </form>
                    );
                  })()}
                </div>
              )}

              <div className="overflow-x-auto bg-neutral-950/80 border border-white/10 rounded-xl">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-white/15 text-[#38bdf8] bg-black/60">
                      <th className="py-2.5 px-3 w-20">POSICION</th>
                      <th className="py-2.5 px-3">NOMBRE</th>
                      <th className="py-2.5 px-3">CATEGORIA</th>
                      {vistaTabla === 'acumulado' &&
                        fechasCampeonato.map((f, i) => (
                          <th key={f.id} className="py-2.5 px-2 text-center text-neutral-300">
                            F{Number(f.numero_fecha) || i + 1}
                          </th>
                        ))}
                      <th className="py-2.5 px-3 text-right">PUNTOS</th>
                      {esAdmin && vistaTabla === 'fecha' && <th className="py-2.5 px-3 text-center w-24">ACCION</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {filasActivas.length === 0 ? (
                      <tr>
                        <td
                          colSpan={4 + (vistaTabla === 'acumulado' ? fechasCampeonato.length : esAdmin ? 1 : 0)}
                          className="py-8 px-4 text-center text-neutral-400"
                        >
                          SIN PUNTOS REGISTRADOS PARA ESTE FILTRO.
                        </td>
                      </tr>
                    ) : (
                      filasActivas.map((fila, idx) => {
                        const sancionTexto = fila.raw?.sancion_aplicada;
                        return (
                          <tr key={`${fila.nombre}-${fila.categoria}-${idx}`} className="hover:bg-white/5 transition">
                            <td className="py-2.5 px-3 font-black text-[#38bdf8]">{idx + 1}º</td>
                            <td className="py-2.5 px-3 font-bold text-white">
                              <div>{fila.nombre}</div>
                              {sancionTexto && (
                                <span className="text-[9px] font-mono text-amber-300 block">
                                  ⚖️ {sancionTexto}
                                </span>
                              )}
                            </td>
                            <td className="py-2.5 px-3 font-mono text-sky-200">{fila.categoria}</td>
                            {vistaTabla === 'acumulado' &&
                              fechasCampeonato.map((f, i) => {
                                const numF = Number(f.numero_fecha) || i + 1;
                                return (
                                  <td key={f.id} className="py-2.5 px-2 text-center font-mono text-neutral-300">
                                    {fila.porFecha?.[numF] || 0}
                                  </td>
                                );
                              })}
                            <td className="py-2.5 px-3 text-right font-mono font-black text-[#38bdf8]">
                              {fila.total} PTS
                            </td>
                            {esAdmin && vistaTabla === 'fecha' && (
                              <td className="py-2.5 px-3 text-center">
                                <div className="flex items-center justify-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => iniciarEdicionFila(fila)}
                                    title="Editar puntos o aplicar sanción"
                                    className="text-amber-300 hover:text-amber-200 cursor-pointer"
                                  >
                                    ✏️
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => eliminarResultadoPiloto(fila.id)}
                                    title="Eliminar fila"
                                    className="text-red-400 hover:text-red-300 cursor-pointer"
                                  >
                                    🗑️
                                  </button>
                                </div>
                              </td>
                            )}
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>

      </div>

    </div>
  );
}