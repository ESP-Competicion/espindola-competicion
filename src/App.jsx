import { Fragment, useState, useEffect } from 'react';
import { api, db } from './api';
import PerfilModal from './PerfilModal';
import AuthModal from './AuthModal';
import CambiarPasswordModal from './CambiarPasswordModal';
import LiveTiming from './LiveTimingVistas';
import Campeonatos from './Campeonatos';
import SubirImagen from './SubirImagen';
import { descargarImagenSalonFama } from './exportarSalonFama';
import useResultadosEnVivo from './useResultadosEnVivo';
import useCierreSesion from './useCierreSesion';
import HerramientasAdmin from './HerramientasAdmin';
import MiCalendario from './MiCalendario';
import AutosPorCategoria, { autosDe, textoAutos } from './autos';

const fotosRally = [
  '/FondoTaller.png'
];

const ADMINS_EMAILS = [
  'leosimracingok@gmail.com',
  'lucashutter6@gmail.com'
];

const PESTANAS_PROTEGIDAS = new Set([
  'eventos',
  'livetiming',
  'resultados',
  'calendario',
  'campeonato'
]);

const NOMBRES_PESTANAS = {
  eventos: 'EVENTOS',
  livetiming: 'LIVETIMING',
  resultados: 'RESULTADOS',
  calendario: 'CALENDARIO',
  campeonato: 'PUNTOS CAMPEONATOS'
};

const FOTO_DEFAULT_FAMA = 'https://files.catbox.moe/f3xmld.png';

const CACHE_TTL_MS = 10 * 60 * 1000;
const SESION_STORAGE_KEY = 'esp_sesion_usuario';
const IMAGENES_EVENTOS_STORAGE_KEY = 'esp_imagenes_eventos_v1';
const RESULTADOS_EVENTOS_STORAGE_KEY = 'esp_resultados_eventos_v1';

const DEFAULT_INICIO_BADGE = 'TEMPORADA OFICIAL 2027 • 10 AÑOS DE ESPÍNDOLA COMPETICIÓN';
const DEFAULT_INICIO_TITULO = '';
const DEFAULT_FOOTER_TEXTO =
  'Temporada Oficial 2027 • 10 años de Espíndola Competición construyendo competencia, tramos de rally y comunidad.';

const SPONSORS_FOOTER_SVG = [
  { src: '/sponsors/estancia.svg', alt: 'Estancia' },
  { src: '/sponsors/corres.svg', alt: 'Corres' },
  { src: '/sponsors/lucashutter.svg', alt: 'Lucas Hutter Racing Films' },
  { src: '/sponsors/saldivar.svg', alt: 'Saldivar' },
  { src: '/sponsors/graphicdesign.svg', alt: 'Graphic Design' }
];

const PAISES_RALLY_OPCIONES = [
  { codigo: 'ES', nombre: 'ESPAÑA' },
  { codigo: 'AR', nombre: 'ARGENTINA' },
  { codigo: 'PE', nombre: 'PERÚ' },
  { codigo: 'BR', nombre: 'BRASIL' },
  { codigo: 'CL', nombre: 'CHILE' },
  { codigo: 'UY', nombre: 'URUGUAY' },
  { codigo: 'PY', nombre: 'PARAGUAY' },
  { codigo: 'CO', nombre: 'COLOMBIA' },
  { codigo: 'MX', nombre: 'MÉXICO' },
  { codigo: 'IC', nombre: 'ISLAS CANARIAS' },
  { codigo: 'IT', nombre: 'ITALIA' },
  { codigo: 'FR', nombre: 'FRANCIA' },
  { codigo: 'US', nombre: 'ESTADOS UNIDOS' }
];

const normalizarUrlImagen = (img) => {
  if (!img) return '';
  if (typeof img === 'string') return img.trim();
  if (typeof img === 'object') {
    const candidato =
      img.url ||
      img.imagen_url ||
      img.secure_url ||
      img.publicUrl ||
      img.public_url ||
      img.base64 ||
      img.dataUrl ||
      img.data ||
      img.src ||
      img.preview ||
      '';
    return typeof candidato === 'string' ? candidato.trim() : '';
  }
  return '';
};

const leerMapaImagenesEventos = () => {
  try {
    const raw = localStorage.getItem(IMAGENES_EVENTOS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
};

const guardarMapaImagenesEventos = (mapa) => {
  try {
    localStorage.setItem(IMAGENES_EVENTOS_STORAGE_KEY, JSON.stringify(mapa));
  } catch {
    // ignorar si excede cuota de localStorage
  }
};

const leerMapaResultadosEventos = () => {
  try {
    const raw = localStorage.getItem(RESULTADOS_EVENTOS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
};

const guardarMapaResultadosEventos = (mapa) => {
  try {
    localStorage.setItem(RESULTADOS_EVENTOS_STORAGE_KEY, JSON.stringify(mapa));
  } catch {
    // ignorar si excede cuota de localStorage
  }
};

const parsearTiempoSegundos = (valor) => {
  if (valor === null || valor === undefined || valor === '') return null;
  if (typeof valor === 'number' && !Number.isNaN(valor)) return valor;
  const str = String(valor).trim().replace(',', '.');
  if (!str) return null;

  if (/^\d+(\.\d+)?$/.test(str)) {
    return parseFloat(str);
  }

  const partes = str.split(':');
  if (partes.length === 2) {
    const mins = parseFloat(partes[0]);
    const secs = parseFloat(partes[1]);
    if (!Number.isNaN(mins) && !Number.isNaN(secs)) return mins * 60 + secs;
  }
  if (partes.length === 3) {
    const hrs = parseFloat(partes[0]);
    const mins = parseFloat(partes[1]);
    const secs = parseFloat(partes[2]);
    if (!Number.isNaN(hrs) && !Number.isNaN(mins) && !Number.isNaN(secs)) {
      return hrs * 3600 + mins * 60 + secs;
    }
  }

  const numMatch = str.match(/(\d+(?:\.\d+)?)/);
  return numMatch ? parseFloat(numMatch[1]) : null;
};

const formatearTiempoRally = (segundosTotales) => {
  if (segundosTotales === null || segundosTotales === undefined || Number.isNaN(segundosTotales)) {
    return '--:--.---';
  }
  const negativo = segundosTotales < 0;
  const absVal = Math.abs(segundosTotales);
  const horas = Math.floor(absVal / 3600);
  const minutos = Math.floor((absVal % 3600) / 60);
  const segundos = absVal % 60;
  const segEnteros = Math.floor(segundos);
  const milis = Math.round((segundos - segEnteros) * 1000);

  const segStr = `${String(segEnteros).padStart(2, '0')}.${String(milis).padStart(3, '0')}`;
  if (horas > 0) {
    return `${negativo ? '-' : ''}${horas}:${String(minutos).padStart(2, '0')}:${segStr}`;
  }
  return `${negativo ? '-' : ''}${String(minutos).padStart(2, '0')}:${segStr}`;
};

const crearDatosResultadoInicialEvento = (ev, inscriptosEvento = [], miembrosLista = []) => {
  const categoriasBase = (ev?.categorias || 'GENERAL')
    .split(',')
    .map((c) => c.trim().toUpperCase())
    .filter(Boolean);
  const categoriasFinales = categoriasBase.length > 0 ? categoriasBase : ['GENERAL'];

  const basePilotos = Array.isArray(inscriptosEvento)
    ? inscriptosEvento.map((ins, idx) => {
        const nombreP = (ins.nombre_piloto || `PILOTO ${idx + 1}`).trim().toUpperCase();
        const miembroMatch = miembrosLista.find(
          (m) => String(m.nombre_piloto || '').trim().toUpperCase() === nombreP
        );
        return {
          id: ins.id || `piloto-${idx + 1}`,
          piloto: nombreP,
          categoria: (ins.categoria_seleccionada || categoriasFinales[0]).trim().toUpperCase(),
          auto: (ins.auto_seleccionado || ev?.modelos_autos || 'RALLY CAR').trim().toUpperCase(),
          pais: (ins.pais_origen || miembroMatch?.nacionalidad || 'ARGENTINA').trim().toUpperCase(),
          foto: miembroMatch?.avatar_url || FOTO_DEFAULT_FAMA,
          tiempoBaseSeg: null,
          penalizacionSeg: 0,
          motivoSancion: '',
          tramosSeg: [],
          puntosAsignados: 0
        };
      })
    : [];

  return {
    finalizadoEn: null,
    puntosEnviados: false,
    puntosEnviadosEn: null,
    clasificacion: basePilotos,
    recordsTramos: [],
    sanciones: []
  };
};

const extraerHoraMinutos = (horarioTexto) => {
  if (!horarioTexto) return null;
  const limpio = String(horarioTexto).trim().toUpperCase();
  const match = limpio.match(/(\d{1,2})(?::(\d{2}))?/);
  if (!match) return null;
  let horas = parseInt(match[1], 10);
  const minutos = match[2] ? parseInt(match[2], 10) : 0;
  if (Number.isNaN(horas) || Number.isNaN(minutos) || horas > 23 || minutos > 59) return null;

  if (limpio.includes('PM') && horas < 12) horas += 12;
  if (limpio.includes('AM') && horas === 12) horas = 0;

  return { horas, minutos };
};

const obtenerOffsetMinutosEnZona = (dateObj, timeZone) => {
  try {
    const partes = new Intl.DateTimeFormat('en-US', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    }).formatToParts(dateObj);

    const mapa = {};
    for (const p of partes) {
      if (p.type !== 'literal') mapa[p.type] = parseInt(p.value, 10);
    }
    const horaAjustada = mapa.hour === 24 ? 0 : mapa.hour;
    const asUtc = Date.UTC(mapa.year, mapa.month - 1, mapa.day, horaAjustada, mapa.minute, mapa.second);
    return (asUtc - dateObj.getTime()) / 60000;
  } catch {
    return null;
  }
};

const convertirHorarioDesdeArgentina = (fechaStr, horarioTexto) => {
  const textoOriginal = (horarioTexto || '21:00 HS').trim().toUpperCase();
  const hm = extraerHoraMinutos(textoOriginal);
  if (!hm) {
    return {
      horaConvertida: textoOriginal,
      horaArgentina: textoOriginal,
      esMismaHora: true
    };
  }

  const zonaDetectada = Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/Argentina/Buenos_Aires';
  const zonaArgentina = 'America/Argentina/Buenos_Aires';

  const [yStr, mStr, dStr] = (fechaStr || '').split('-');
  const anio = parseInt(yStr, 10) || new Date().getFullYear();
  const mes = (parseInt(mStr, 10) || (new Date().getMonth() + 1)) - 1;
  const dia = parseInt(dStr, 10) || new Date().getDate();

  const instanteBase = new Date(Date.UTC(anio, mes, dia, hm.horas + 3, hm.minutos, 0));
  const offsetArgMin = obtenerOffsetMinutosEnZona(instanteBase, zonaArgentina) ?? -180;
  const instanteRealUtc = new Date(
    Date.UTC(anio, mes, dia, hm.horas, hm.minutos, 0) - offsetArgMin * 60000
  );

  const offsetDestinoMin = obtenerOffsetMinutosEnZona(instanteRealUtc, zonaDetectada);
  const diffMinutos = offsetDestinoMin !== null ? offsetDestinoMin - offsetArgMin : 0;

  let horaFormateada = textoOriginal;
  try {
    horaFormateada = new Intl.DateTimeFormat('es-AR', {
      timeZone: zonaDetectada,
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    }).format(instanteRealUtc);
  } catch {
    const totalMinDestino = (((hm.horas * 60 + hm.minutos + diffMinutos) % 1440) + 1440) % 1440;
    const hh = String(Math.floor(totalMinDestino / 60)).padStart(2, '0');
    const mm = String(totalMinDestino % 60).padStart(2, '0');
    horaFormateada = `${hh}:${mm}`;
  }

  const horaArgFormateada = `${String(hm.horas).padStart(2, '0')}:${String(hm.minutos).padStart(2, '0')}`;

  return {
    horaConvertida: `${horaFormateada} HS`,
    horaArgentina: `${horaArgFormateada} HS`,
    esMismaHora: diffMinutos === 0
  };
};

const leerCache = (clave) => {
  try {
    const raw = sessionStorage.getItem(clave);
    if (!raw) return null;
    const { ts, data } = JSON.parse(raw);
    if (Date.now() - ts > CACHE_TTL_MS) {
      sessionStorage.removeItem(clave);
      return null;
    }
    return data;
  } catch {
    return null;
  }
};

const guardarCache = (clave, data) => {
  try {
    sessionStorage.setItem(clave, JSON.stringify({ ts: Date.now(), data }));
  } catch {
    // ignorar si sessionStorage está lleno o bloqueado
  }
};

const leerSesionGuardada = () => {
  try {
    const raw = localStorage.getItem(SESION_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const resolverCodigoIsoPais = (pais) => {
  if (!pais) return 'ar';
  const p = String(pais).toUpperCase().trim();
  if (p.includes('ARGENTINA') || p === 'AR') return 'ar';
  if (p.includes('PERU') || p.includes('PERÚ') || p === 'PE') return 'pe';
  if (p.includes('BRASIL') || p.includes('BRAZIL') || p === 'BR') return 'br';
  if (p.includes('CHILE') || p === 'CL') return 'cl';
  if (p.includes('URUGUAY') || p === 'UY') return 'uy';
  if (p.includes('PARAGUAY') || p === 'PY') return 'py';
  if (p.includes('COLOMBIA') || p === 'CO') return 'co';
  if (p.includes('MEXICO') || p.includes('MÉXICO') || p === 'MX') return 'mx';
  if (p.includes('CANARIAS') || p.includes('ISLAS CANARIAS') || p === 'IC') return 'ic';
  if (p.includes('ESPAÑA') || p.includes('SPAIN') || p === 'ES') return 'es';
  if (p.includes('ESTADOS UNIDOS') || p.includes('USA') || p === 'EEUU' || p === 'US') return 'us';
  if (p.includes('ITALIA') || p === 'IT') return 'it';
  if (p.includes('FRANCIA') || p === 'FR') return 'fr';
  return 'ar';
};

const normalizarTextoPais = (paisRaw = '') =>
  String(paisRaw || '')
    .replace(/🇦🇷|🇧🇷|🇨🇱|🇺🇾|🇵🇾|🇨🇴|🇲🇽|🇪🇸|🇺🇸|🇮🇹|🇫🇷|🇵🇪|🇮🇨/g, '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toUpperCase();

const ordenarPorNacionalidad = (lista = []) => {
  const prioridadPais = (paisNorm) => {
    if (paisNorm === 'ARGENTINA' || paisNorm === 'AR') return 0;
    if (paisNorm === 'PERU' || paisNorm === 'PE') return 1;
    return 2;
  };

  return [...lista].sort((a, b) => {
    const paisA = normalizarTextoPais(a.nacionalidad || a.pais_origen);
    const paisB = normalizarTextoPais(b.nacionalidad || b.pais_origen);

    const prioA = prioridadPais(paisA);
    const prioB = prioridadPais(paisB);
    if (prioA !== prioB) return prioA - prioB;

    if (paisA !== paisB) {
      return paisA.localeCompare(paisB, 'es');
    }

    const nombreA = String(a.nombre_piloto || '').trim().toUpperCase();
    const nombreB = String(b.nombre_piloto || '').trim().toUpperCase();
    return nombreA.localeCompare(nombreB, 'es');
  });
};

const renderBanderaRally = (paisOrCodigo) => {
  if (!paisOrCodigo) return null;
  const iso = resolverCodigoIsoPais(paisOrCodigo);
  const opcionMatch = PAISES_RALLY_OPCIONES.find(
    (op) => op.codigo === iso || op.nombre === String(paisOrCodigo).toUpperCase().trim()
  );
  const etiqueta = opcionMatch ? opcionMatch.nombre : String(paisOrCodigo).toUpperCase().trim();

  return (
    <span className="inline-flex items-center gap-1 bg-black/85 border border-white/25 text-white font-wrc text-[9px] px-1.5 py-0.5 rounded shadow">
      <img
        src={`https://flagcdn.com/w40/${iso}.png`}
        alt={etiqueta}
        className="w-3 h-2 object-cover rounded-[1px] border border-white/20 shrink-0"
      />
      <span>{etiqueta}</span>
    </span>
  );
};

const obtenerBanderaPais = (pais) => {
  if (!pais) return <span className="inline-flex items-center gap-1.5">ARGENTINA <img src="https://flagcdn.com/w20/ar.png" alt="AR" className="w-4 h-3 object-cover rounded-[2px] shadow-sm inline-block align-middle" /></span>;

  const p = pais.toUpperCase().trim();
  const codigoIso = resolverCodigoIsoPais(p);

  let nombreLimpio = p.replace(/🇦🇷|🇧🇷|🇨🇱|🇺🇾|🇵🇾|🇨🇴|🇲🇽|🇪🇸|🇺🇸|🇮🇹|🇫🇷|🇵🇪|🇮🇨/g, '').trim();
  if (nombreLimpio === 'AR' || nombreLimpio === '') {
    nombreLimpio = 'ARGENTINA';
  }

  return (
    <span className="inline-flex items-center gap-1.5 align-middle">
      <span>{nombreLimpio}</span>
      <img
        src={`https://flagcdn.com/w40/${codigoIso}.png`}
        alt={codigoIso}
        className="w-4 h-3 object-cover rounded-[2px] shadow-sm inline-block align-middle border border-white/20"
      />
    </span>
  );
};

const extraerPaisEvento = (ev) => {
  if (ev?.pais) return String(ev.pais).trim().toUpperCase();
  const match = String(ev?.descripcion || '').match(/\[PAIS:([^\]]+)\]/i);
  return match ? match[1].trim().toUpperCase() : 'ARGENTINA';
};

const obtenerImagenEvento = (ev, mapaLocal = {}) => {
  const urlServidor = normalizarUrlImagen(ev?.imagen_url || ev?.imagen || ev?.foto || ev?.miniatura);
  if (urlServidor) return urlServidor;
  if (ev?.id && mapaLocal[String(ev.id)]) {
    return mapaLocal[String(ev.id)];
  }
  return '/FondoTaller.png';
};

const parsearOpcionesLista = (textoRaw, fallbackItems = []) => {
  const lista = String(textoRaw || '')
    .split(/[,;|\n]+/)
    .map((item) => item.trim().toUpperCase())
    .filter(Boolean);
  const unicos = Array.from(new Set(lista));
  if (unicos.length > 0) return unicos;
  return Array.from(new Set(fallbackItems.map((x) => String(x || '').trim().toUpperCase()).filter(Boolean)));
};

const obtenerPaisFijoPerfil = (perfilObj) => {
  const raw = String(perfilObj?.nacionalidad || perfilObj?.pais_origen || '').trim();
  if (!raw) return 'ARGENTINA';
  return raw.replace(/🇦🇷|🇧🇷|🇨🇱|🇺🇾|🇵🇾|🇨🇴|🇲🇽|🇪🇸|🇺🇸|🇮🇹|🇫🇷|🇵🇪|🇮🇨/g, '').trim().toUpperCase() || 'ARGENTINA';
};

// DNF: el peor tiempo de otro piloto en ese tramo + la penalización
const PENALIZACION_DNF_SEG = 30;

const aplicarPenalizacionDNF = (clasificacion = []) => {
  let cambio = false;
  const nueva = clasificacion.map((p) => {
    const marcados = Object.keys(p.dnfTramos || {}).map(Number);
    if (!marcados.length) return p;
    const tramosSeg = [...(p.tramosSeg || [])];
    let modificado = false;
    marcados.forEach((idx) => {
      const tiempos = clasificacion
        .filter((o) => o.id !== p.id && !o.dnfTramos?.[idx])
        .map((o) => o.tramosSeg?.[idx])
        .filter((t) => typeof t === 'number' && t > 0);
      const valor = tiempos.length
        ? Number((Math.max(...tiempos) + PENALIZACION_DNF_SEG).toFixed(3))
        : null;
      while (tramosSeg.length <= idx) tramosSeg.push(null);
      if (tramosSeg[idx] !== valor) {
        tramosSeg[idx] = valor;
        modificado = true;
      }
    });
    if (!modificado) return p;
    cambio = true;
    return { ...p, tramosSeg, tiempoBaseSeg: tramosSeg.reduce((a, v) => a + (v || 0), 0) };
  });
  return cambio ? nueva : null;
};

export default function App() {
  const [usuario, setUsuario] = useState(() => leerSesionGuardada());
  const [perfil, setPerfil] = useState(null);
  const [mostrarPerfilModal, setMostrarPerfilModal] = useState(false);
  const [mostrarAuthModal, setMostrarAuthModal] = useState(false);
  const [mostrarCambiarPasswordModal, setMostrarCambiarPasswordModal] = useState(false);
  const [pestanaActiva, setPestanaActiva] = useState('inicio');
  const [pestanaPendiente, setPestanaPendiente] = useState(null);
  const [avisoSesion, setAvisoSesion] = useState('');
  const [esAdmin, setEsAdmin] = useState(() => {
    const u = leerSesionGuardada();
    return Boolean(u?.isAdmin || ADMINS_EMAILS.includes((u?.email || '').toLowerCase().trim()));
  });
  const [vistaAdminActiva, setVistaAdminActiva] = useState(false);

  const esAdminEfectivo = esAdmin && vistaAdminActiva;

  const [fondoActual, setFondoActual] = useState(0);
  const [menuPrincipalAbierto, setMenuPrincipalAbierto] = useState(false);
  const [menuUsuarioAbierto, setMenuUsuarioAbierto] = useState(false);

  const [noticias, setNoticias] = useState([]);
  const [slideActual, setSlideActual] = useState(0);
  const [noticiaSeleccionadaPestana, setNoticiaSeleccionadaPestana] = useState(null);
  const [noticiaLecturaModal, setNoticiaLecturaModal] = useState(null);
  const [mostrarFormNoticia, setMostrarFormNoticia] = useState(false);
  const [editandoNoticiaId, setEditandoNoticiaId] = useState(null);
  const [guardandoNoticia, setGuardandoNoticia] = useState(false);
  const [formNoticia, setFormNoticia] = useState({
    titulo: '',
    fecha_texto: '',
    resumen: '',
    contenido: '',
    imagen_url: '',
    orden: 0
  });

  const [config, setConfig] = useState(() => ({
    instagram: 'https://instagram.com',
    discord: 'https://discord.gg',
    tiktok: 'https://tiktok.com',
    historia_texto: '',
    inicio_badge: DEFAULT_INICIO_BADGE,
    inicio_titulo: DEFAULT_INICIO_TITULO,
    ...(leerCache('esp_config') || {})
  }));
  const [editandoConfig, setEditandoConfig] = useState(false);

  const [eventos, setEventos] = useState([]);
  const [imagenesEventosLocales, setImagenesEventosLocales] = useState(() => leerMapaImagenesEventos());
  const [resultadosEventos, setResultadosEventos] = useState(() => leerMapaResultadosEventos());
  const [eventoResultadoAbierto, setEventoResultadoAbierto] = useState(null);
  const [eventoTiemposAbierto, setEventoTiemposAbierto] = useState(null);
  const [tramoActivoTiempos, setTramoActivoTiempos] = useState('TRAMO 1');
  const [filtroCategoriaTiempos, setFiltroCategoriaTiempos] = useState('TODAS');
  const [menuCatTiemposAbierto, setMenuCatTiemposAbierto] = useState(false);
  const [modoEdicionTiemposAdmin, setModoEdicionTiemposAdmin] = useState(false);
  const [autoEscaneoAssetto, setAutoEscaneoAssetto] = useState(false);
  const [fuenteTiempos, setFuenteTiempos] = useState('assetto'); // 'assetto' | 'script'
  const [mostrarHerramientas, setMostrarHerramientas] = useState(false);
  const [tramoBaseScript, setTramoBaseScript] = useState(0); // tramo donde cae PE1
  const [seccionIzquierdaResultado, setSeccionIzquierdaResultado] = useState('pilotos');
  const [menuCategoriasResultadoAbierto, setMenuCategoriasResultadoAbierto] = useState(false);
  const [filtroCategoriaResultado, setFiltroCategoriaResultado] = useState('GENERAL');
  const [modoFuenteResultado, setModoFuenteResultado] = useState('RALLY');
  const [panelAdminResultadoActivo, setPanelAdminResultadoActivo] = useState('sanciones');
  const [estadoGuardadoAdminResultado, setEstadoGuardadoAdminResultado] = useState('');
  // Recalcula los DNF cada vez que cambia algún tiempo
  useEffect(() => {
    const cambios = {};
    Object.entries(resultadosEventos).forEach(([evId, datos]) => {
      const clasificacion = aplicarPenalizacionDNF(datos.clasificacion);
      if (clasificacion) cambios[evId] = { ...datos, clasificacion };
    });
    if (Object.keys(cambios).length) {
      setResultadosEventos((prev) => {
        const siguiente = { ...prev, ...cambios };
        guardarMapaResultadosEventos(siguiente);
        return siguiente;
      });
    }
  }, [resultadosEventos]);

  useResultadosEnVivo({
    api,
    resultados: resultadosEventos,
    setResultados: setResultadosEventos,
    guardarLocal: guardarMapaResultadosEventos,
    esAdmin,
    activo: Boolean(eventoTiemposAbierto || eventoResultadoAbierto || mostrarHerramientas),
    onEstado: setEstadoGuardadoAdminResultado
  });
  const [formSancionAdmin, setFormSancionAdmin] = useState({
    pilotoId: '',
    tramo: 'TRAMO 1',
    segundos: '10',
    motivo: ''
  });
  const [formAgregarPilotoResultado, setFormAgregarPilotoResultado] = useState({
    piloto: '',
    categoria: 'GENERAL',
    auto: '',
    pais: 'ARGENTINA',
    tiempo: '04:05.000'
  });
  const [inscripciones, setInscripciones] = useState([]);
  const [eventoListaModal, setEventoListaModal] = useState(null);
  const [tabInfoModal, setTabInfoModal] = useState('inscriptos'); // 'inscriptos' | 'control' | 'carrera' | 'categorias'
  const [campeonatosDisponibles, setCampeonatosDisponibles] = useState([]);
  const [subVistaEventos, setSubVistaEventos] = useState('activos');
  const [filtroCampeonatoEvento, setFiltroCampeonatoEvento] = useState('TODOS');
  const [menuCampeonatoEventosAbierto, setMenuCampeonatoEventosAbierto] = useState(false);
  const [eventoEditandoModal, setEventoEditandoModal] = useState(null);
  const [formEditarEvento, setFormEditarEvento] = useState({
    titulo: '',
    pais: 'ARGENTINA',
    fecha: '',
    horario: '',
    categorias: '',
    modelos_autos: '',
    campeonato_id: '',
    numero_fecha: 1,
    imagen_url: ''
  });
  const [guardandoEdicionEvento, setGuardandoEdicionEvento] = useState(false);

  const [subVistaCalendario, setSubVistaCalendario] = useState('oficial');
  const [carrerasOficiales, setCarrerasOficiales] = useState([]);
  const [participacionesOficiales, setParticipacionesOficiales] = useState([]);
  const [carreraParticipantesModal, setCarreraParticipantesModal] = useState(null);
  const [carreraEditandoModal, setCarreraEditandoModal] = useState(null);
  const [formEditarCarrera, setFormEditarCarrera] = useState({
    titulo: '',
    subtitulo: '',
    pais: 'ESPAÑA',
    fecha: '',
    horario: '',
    descripcion: '',
    imagen_url: ''
  });
  const [guardandoEdicionCarrera, setGuardandoEdicionCarrera] = useState(false);
  const [nuevaCarreraOficial, setNuevaCarreraOficial] = useState({
    titulo: '',
    subtitulo: '',
    pais: 'ESPAÑA',
    fecha: '',
    horario: '',
    descripcion: '',
    imagen_url: ''
  });

  const [calendario, setCalendario] = useState([]);
  const [fechaActualCalendario, setFechaActualCalendario] = useState(new Date(2027, 0, 1));

  const [diaSeleccionadoModal, setDiaSeleccionadoModal] = useState(null);
  const [asistentesEvento, setAsistentesEvento] = useState([]);
  const [enviandoParticipacionCalendario, setEnviandoParticipacionCalendario] = useState(false);

  const [eventoModalActivo, setEventoModalActivo] = useState(null);
  const [formInscripcion, setFormInscripcion] = useState({
    nombre_piloto: '',
    categoria_seleccionada: '',
    auto_seleccionado: '',
    pais_origen: '',
    steam_id: ''
  });
  const [enviandoInscripcion, setEnviandoInscripcion] = useState(false);

  const [nuevoEvento, setNuevoEvento] = useState({
    titulo: '',
    pais: 'ARGENTINA',
    fecha: '',
    horario: '',
    categorias: '',
    modelos_autos: '',
    modo_tiempos: 'assetto',
    campeonato_id: '',
    numero_fecha: 1,
    imagen_url: ''
  });
  const [nuevoCalendario, setNuevoCalendario] = useState({
    titulo: '',
    fecha: '',
    descripcion: ''
  });

  const [hallFama, setHallFama] = useState([]);
  const [nuevoPilotoFama, setNuevoPilotoFama] = useState({
    nombre: '',
    nacionalidad: 'ARGENTINA',
    campeonatos: '',
    foto: ''
  });
  const [editandoId, setEditandoId] = useState(null);
  const [descargandoFamaFormato, setDescargandoFamaFormato] = useState('');
  const [menuDescargasFamaAbierto, setMenuDescargasFamaAbierto] = useState(false);

  const [miembros, setMiembros] = useState([]);
  const [miembroSeleccionadoAdmin, setMiembroSeleccionadoAdmin] = useState(null);
  const [formMiembroAdmin, setFormMiembroAdmin] = useState({
    nombre_piloto: '',
    email: '',
    telefono: '',
    steam_id: '',
    cumpleanos: '',
    nacionalidad: 'ARGENTINA 🇦🇷',
    provincia: '',
    equipo: 'ESPÍNDOLA COMPETICIÓN',
    es_oficial: 0,
    avatar_url: ''
  });
  const [guardandoMiembroAdmin, setGuardandoMiembroAdmin] = useState(false);

  const totalCampeonatosEquipo = hallFama.reduce((acc, piloto) => acc + (parseInt(piloto.campeonatos, 10) || 0), 0);

  const slidesActivos = noticias.filter((n) => Number(n.activa ?? 1) === 1);

  useEffect(() => {
    const intervaloFondo = setInterval(() => {
      setFondoActual((prev) => (prev + 1) % fotosRally.length);
    }, 9000);
    return () => clearInterval(intervaloFondo);
  }, []);

  useEffect(() => {
    cargarConfiguracion();
    cargarNoticias();
    cargarEventos();
    cargarInscripciones();
    cargarCampeonatosSelect();
    if (usuario) {
      verificarAdminYPerfil(usuario);
    }
  }, []);

  useEffect(() => {
    if (pestanaActiva !== 'inicio' || slidesActivos.length <= 1 || mostrarFormNoticia) {
      return;
    }
    const timer = setInterval(() => {
      setSlideActual((prev) => (prev + 1) % slidesActivos.length);
    }, 12000);
    return () => clearInterval(timer);
  }, [pestanaActiva, slidesActivos.length, mostrarFormNoticia]);

  useEffect(() => {
    if (slideActual >= slidesActivos.length) {
      setSlideActual(0);
    }
  }, [slidesActivos.length, slideActual]);

  useEffect(() => {
    if (!avisoSesion) return;
    const timer = setTimeout(() => {
      setAvisoSesion('');
    }, 4500);
    return () => clearTimeout(timer);
  }, [avisoSesion]);

  const irAPestana = (idPestana) => {
    setMenuPrincipalAbierto(false);
    setMenuUsuarioAbierto(false);
    setMenuCampeonatoEventosAbierto(false);
    setMenuDescargasFamaAbierto(false);

    if (PESTANAS_PROTEGIDAS.has(idPestana) && !usuario) {
      const nombreSeccion = NOMBRES_PESTANAS[idPestana] || 'ESTA SECCIÓN';
      setPestanaPendiente(idPestana);
      setAvisoSesion(`INICIÁ SESIÓN PARA VER ${nombreSeccion}`);
      setMostrarAuthModal(true);
      return;
    }

    if (idPestana !== 'resultados') {
      setEventoResultadoAbierto(null);
      setMenuCategoriasResultadoAbierto(false);
    }

    if (idPestana !== 'noticias') {
      setNoticiaSeleccionadaPestana(null);
    }

    setPestanaActiva(idPestana);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const abrirNoticiaEnPestana = (noticiaItem) => {
    if (!noticiaItem) return;
    setNoticiaSeleccionadaPestana(noticiaItem);
    setNoticiaLecturaModal(null);
    setMenuPrincipalAbierto(false);
    setMenuUsuarioAbierto(false);
    setMenuCampeonatoEventosAbierto(false);
    setMenuDescargasFamaAbierto(false);
    if (pestanaActiva !== 'resultados') {
      setEventoResultadoAbierto(null);
      setMenuCategoriasResultadoAbierto(false);
    }
    setPestanaActiva('noticias');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    if (PESTANAS_PROTEGIDAS.has(pestanaActiva) && !usuario) {
      return;
    }

    if (pestanaActiva === 'inicio' || pestanaActiva === 'noticias') {
      cargarNoticias();
    } else if (pestanaActiva === 'eventos') {
      cargarEventos();
      cargarInscripciones();
      cargarCampeonatosSelect();
    } else if (pestanaActiva === 'resultados') {
      cargarEventos();
      cargarInscripciones();
      cargarCampeonatosSelect();
      cargarMiembros();
    } else if (pestanaActiva === 'calendario') {
      cargarCalendario();
      cargarCalendarioOficial();
      cargarParticipacionesOficiales();
    } else if (pestanaActiva === 'fama') {
      cargarMiembros();
      cargarSalonDeLaFama();
    } else if (pestanaActiva === 'miembros') {
      cargarMiembros();
    } else if (pestanaActiva === 'historia') {
      cargarConfiguracion();
    }
  }, [pestanaActiva, esAdminEfectivo, usuario]);

  const exigirSesion = (mensaje = 'INICIÁ SESIÓN PARA CONTINUAR') => {
    if (!usuario) {
      setAvisoSesion(mensaje);
      setMostrarAuthModal(true);
      return false;
    }
    return true;
  };

  async function cargarNoticias() {
    const { data, error } = await api.from('noticias').select({
      order: 'orden.asc',
      limit: 30
    });
    if (!error && Array.isArray(data)) {
      setNoticias(data);
      setNoticiaSeleccionadaPestana((prev) => {
        if (!data.length || !prev) return null;
        return data.find((n) => String(n.id) === String(prev.id)) || null;
      });
    }
  }

  const abrirNuevaNoticia = () => {
    setEditandoNoticiaId(null);
    const hoyStr = new Date().toLocaleDateString('es-AR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    }).toUpperCase();
    setFormNoticia({
      titulo: '',
      fecha_texto: hoyStr,
      resumen: '',
      contenido: '',
      imagen_url: '',
      orden: noticias.length + 1
    });
    setMostrarFormNoticia(true);
  };

  const abrirEditarNoticia = (item) => {
    setEditandoNoticiaId(item.id);
    setFormNoticia({
      titulo: item.titulo || '',
      fecha_texto: item.fecha_texto || '',
      resumen: item.resumen || '',
      contenido: item.contenido || '',
      imagen_url: item.imagen_url || '',
      orden: item.orden ?? 0
    });
    setMostrarFormNoticia(true);
  };

  const handleGuardarNoticia = async (e) => {
    e.preventDefault();
    if (!esAdminEfectivo || !formNoticia.titulo.trim()) return;

    setGuardandoNoticia(true);
    try {
      const payload = {
        titulo: formNoticia.titulo.trim().toUpperCase(),
        fecha_texto: (formNoticia.fecha_texto || '').trim().toUpperCase() || 'NOVEDAD OFICIAL',
        resumen: (formNoticia.resumen || '').trim(),
        contenido: (formNoticia.contenido || '').trim() || (formNoticia.resumen || '').trim(),
        imagen_url: normalizarUrlImagen(formNoticia.imagen_url),
        orden: parseInt(formNoticia.orden, 10) || 0,
        activa: 1
      };

      const { error } = editandoNoticiaId
        ? await api.from('noticias').eq('id', editandoNoticiaId).update(payload)
        : await api.from('noticias').insert([{
            id: crypto.randomUUID(),
            ...payload,
            created_at: new Date().toISOString()
          }]);

      if (error) {
        alert('Error al guardar noticia: ' + error.message);
        return;
      }

      setMostrarFormNoticia(false);
      setEditandoNoticiaId(null);
      await cargarNoticias();
      setSlideActual(0);
    } finally {
      setGuardandoNoticia(false);
    }
  };

  const handleEliminarNoticia = async (id) => {
    if (!esAdminEfectivo) return;
    if (!confirm('¿Eliminar esta noticia del carrusel?')) return;
    const { error } = await api.from('noticias').eq('id', id).delete();
    if (error) {
      alert('Error al eliminar noticia: ' + error.message);
      return;
    }
    if (noticiaLecturaModal?.id === id) {
      setNoticiaLecturaModal(null);
    }
    await cargarNoticias();
  };

  const handleToggleVisibleNoticias = async (mostrar) => {
    if (!esAdminEfectivo || noticias.length === 0) return;
    const valor = mostrar ? 1 : 0;
    for (const n of noticias) {
      await api.from('noticias').eq('id', n.id).update({ activa: valor });
    }
    await cargarNoticias();
    setSlideActual(0);
  };

  const cambiarSlide = (dir) => {
    if (slidesActivos.length <= 1) return;
    setSlideActual((prev) => (prev + dir + slidesActivos.length) % slidesActivos.length);
  };

  async function cargarConfiguracion(forzar = false) {
    if (!forzar) {
      const cached = leerCache('esp_config');
      if (cached) {
        setConfig(prev => ({ ...prev, ...cached }));
        return;
      }
    }

    const { data } = await api
      .from('configuracion_equipo')
      .eq('id', 1)
      .single()
      .select();

    if (data) {
      const nuevaConfig = {
        instagram: data.instagram || 'https://instagram.com',
        discord: data.discord || 'https://discord.gg',
        tiktok: data.tiktok || 'https://tiktok.com',
        historia_texto: data.historia_texto || '',
        inicio_badge: data.inicio_badge || DEFAULT_INICIO_BADGE,
        inicio_titulo: data.inicio_titulo || DEFAULT_INICIO_TITULO
      };
      setConfig(nuevaConfig);
      guardarCache('esp_config', nuevaConfig);
    }
  }

  async function cargarEventos() {
    const mapaGuardado = leerMapaImagenesEventos();
    const { data } = await api.from('eventos').select({
      order: 'created_at.desc',
      limit: 60
    });
    if (Array.isArray(data)) {
      setEventos((prevEventos) => {
        const mapaPrevio = new Map(prevEventos.map((item) => [String(item.id), item]));
        return data.map((item) => {
          const anterior = mapaPrevio.get(String(item.id));
          const imgServidor = normalizarUrlImagen(item.imagen_url || item.imagen || item.foto || item.miniatura);
          const imgLocal = item.id ? mapaGuardado[String(item.id)] : '';
          const imgAnterior = normalizarUrlImagen(anterior?.imagen_url);
          return {
            ...anterior,
            ...item,
            imagen_url: imgServidor || imgLocal || imgAnterior || ''
          };
        });
      });
    }
  }

  async function cargarInscripciones() {
    const { data } = await api.from('inscripciones').select({
      order: 'created_at.desc'
    });
    if (Array.isArray(data)) setInscripciones(data);
  }

  async function cargarCampeonatosSelect() {
    const { data } = await api.from('campeonatos').select({
      order: 'nombre.asc'
    });
    if (Array.isArray(data)) setCampeonatosDisponibles(data);
  }

  async function cargarCalendario() {
    const { data } = await api.from('calendario').select({
      order: 'fecha.asc'
    });
    if (Array.isArray(data)) setCalendario(data);
  }

  async function cargarCalendarioOficial() {
    const { data, error } = await api.from('calendario_oficial').select({
      order: 'fecha.asc'
    });
    if (!error && Array.isArray(data)) {
      setCarrerasOficiales(data);
    }
  }

  async function cargarParticipacionesOficiales() {
    const { data, error } = await api.from('participaciones_calendario').select();
    if (!error && Array.isArray(data)) {
      setParticipacionesOficiales(data);
    }
  }

  const extraerPaisYDescripcionCarrera = (carrera) => {
    const rawDesc = String(carrera?.descripcion || '');
    const match = rawDesc.match(/\[PAIS:([^\]]+)\]\s*/i);
    const pais = match ? match[1].trim().toUpperCase() : (carrera?.pais ? String(carrera.pais).toUpperCase() : 'ESPAÑA');
    const descripcionLimpia = match ? rawDesc.replace(match[0], '').trim() : rawDesc.trim();
    return { pais, descripcionLimpia };
  };

  const handleCrearCarreraOficial = async (e) => {
    e.preventDefault();
    if (!esAdminEfectivo || !nuevaCarreraOficial.titulo.trim() || !nuevaCarreraOficial.fecha) return;

    const paisElegido = (nuevaCarreraOficial.pais || 'ESPAÑA').trim().toUpperCase();
    const descripcionConPais = (nuevaCarreraOficial.descripcion || '').trim().toUpperCase();

    const payload = {
      id: crypto.randomUUID(),
      titulo: nuevaCarreraOficial.titulo.trim().toUpperCase(),
      subtitulo: (nuevaCarreraOficial.subtitulo || 'RALLY OFICIAL').trim().toUpperCase(),
      fecha: nuevaCarreraOficial.fecha,
      horario: (nuevaCarreraOficial.horario || '21:00 HS').trim().toUpperCase(),
      descripcion: descripcionConPais
        ? `[PAIS:${paisElegido}] ${descripcionConPais}`
        : `[PAIS:${paisElegido}]`,
      imagen_url: normalizarUrlImagen(nuevaCarreraOficial.imagen_url)
    };

    const { error } = await api.from('calendario_oficial').insert([payload]);
    if (error) {
      alert('Error al crear carrera oficial: ' + error.message);
      return;
    }

    setNuevaCarreraOficial({
      titulo: '',
      subtitulo: '',
      pais: 'ESPAÑA',
      fecha: '',
      horario: '',
      descripcion: '',
      imagen_url: ''
    });
    await cargarCalendarioOficial();
  };

  const abrirEditarCarreraOficial = (carrera) => {
    if (!esAdminEfectivo || !carrera) return;
    const { pais, descripcionLimpia } = extraerPaisYDescripcionCarrera(carrera);
    setCarreraEditandoModal(carrera);
    setFormEditarCarrera({
      titulo: (carrera.titulo || '').toUpperCase(),
      subtitulo: (carrera.subtitulo || 'RALLY OFICIAL').toUpperCase(),
      pais: pais || 'ESPAÑA',
      fecha: carrera.fecha || '',
      horario: (carrera.horario || '21:00 HS').toUpperCase(),
      descripcion: descripcionLimpia.toUpperCase(),
      imagen_url: normalizarUrlImagen(carrera.imagen_url)
    });
  };

  const handleGuardarEdicionCarreraOficial = async (e) => {
    e.preventDefault();
    if (!esAdminEfectivo || !carreraEditandoModal?.id || !formEditarCarrera.titulo.trim() || !formEditarCarrera.fecha) {
      return;
    }

    setGuardandoEdicionCarrera(true);
    try {
      const paisElegido = (formEditarCarrera.pais || 'ESPAÑA').trim().toUpperCase();
      const descLimpia = (formEditarCarrera.descripcion || '').trim().toUpperCase();

      const payloadActualizacion = {
        titulo: formEditarCarrera.titulo.trim().toUpperCase(),
        subtitulo: (formEditarCarrera.subtitulo || 'RALLY OFICIAL').trim().toUpperCase(),
        fecha: formEditarCarrera.fecha,
        horario: (formEditarCarrera.horario || '21:00 HS').trim().toUpperCase(),
        descripcion: descLimpia ? `[PAIS:${paisElegido}] ${descLimpia}` : `[PAIS:${paisElegido}]`,
        imagen_url: normalizarUrlImagen(formEditarCarrera.imagen_url)
      };

      const { error } = await api
        .from('calendario_oficial')
        .eq('id', carreraEditandoModal.id)
        .update(payloadActualizacion);

      if (error) {
        alert('Error al actualizar carrera oficial: ' + error.message);
        return;
      }

      setCarrerasOficiales((prev) =>
        prev.map((item) => (item.id === carreraEditandoModal.id ? { ...item, ...payloadActualizacion } : item))
      );
      setCarreraEditandoModal(null);
      await cargarCalendarioOficial();
    } finally {
      setGuardandoEdicionCarrera(false);
    }
  };

  const handleEliminarCarreraOficial = async (id) => {
    if (!esAdminEfectivo) return;
    if (!confirm('¿Eliminar esta carrera del Calendario Oficial?')) return;
    const { error } = await api.from('calendario_oficial').eq('id', id).delete();
    if (error) {
      alert('Error al eliminar carrera oficial: ' + error.message);
      return;
    }
    await cargarCalendarioOficial();
  };

  const handleToggleParticipoOficial = async (carrera) => {
    if (!exigirSesion('INICIÁ SESIÓN PARA MARCAR PARTICIPACIÓN')) return;

    const pilotoNombre = (
      perfil?.nombre_piloto ||
      usuario?.email?.split('@')[0] ||
      'PILOTO'
    ).trim().toUpperCase();

    const existente = participacionesOficiales.find(
      (p) =>
        String(p.carrera_id) === String(carrera.id) &&
        String(p.piloto_nombre || '').trim().toUpperCase() === pilotoNombre
    );

    if (existente) {
      const { error } = await api
        .from('participaciones_calendario')
        .eq('id', existente.id)
        .delete();
      if (error) {
        alert('Error al quitar participación: ' + error.message);
        return;
      }
    } else {
      const { error } = await api.from('participaciones_calendario').insert([
        {
          id: crypto.randomUUID(),
          carrera_id: carrera.id,
          piloto_nombre: pilotoNombre,
          steam_id: perfil?.steam_id || '',
          pais_origen: perfil?.nacionalidad || 'ARGENTINA',
          equipo: perfil?.equipo || 'PILOTO INVITADO',
          email: usuario?.email || '',
          estado: 'participo',
          created_at: new Date().toISOString()
        }
      ]);
      if (error) {
        alert('Error al registrar participación: ' + error.message);
        return;
      }
    }

    await cargarParticipacionesOficiales();
  };

  async function cargarSalonDeLaFama() {
    const { data, error } = await api.from('salon_fama').select({
      order: 'campeonatos.desc'
    });
    if (error) {
      console.error('Error al cargar Salón de la Fama:', error);
      setHallFama([]);
      return;
    }
    if (Array.isArray(data)) {
      const listaConPuestos = data.map((p, idx) => ({ ...p, puesto: idx + 1 }));
      setHallFama(listaConPuestos);
    }
  }

  async function cargarMiembros() {
    const { data } = await api.from('perfiles').select();
    if (Array.isArray(data)) setMiembros(data);
  }

  const abrirModalMiembroAdmin = (miembro) => {
    const esOficialActual = Number(miembro.es_oficial) === 1 ? 1 : 0;
    setMiembroSeleccionadoAdmin(miembro);
    setFormMiembroAdmin({
      nombre_piloto: miembro.nombre_piloto || '',
      email: miembro.email || '',
      telefono: miembro.telefono || '',
      steam_id: miembro.steam_id || '',
      cumpleanos: miembro.cumpleanos || '',
      nacionalidad: miembro.nacionalidad || 'ARGENTINA 🇦🇷',
      provincia: miembro.provincia || '',
      equipo: miembro.equipo || (esOficialActual === 1 ? 'ESPÍNDOLA COMPETICIÓN' : 'INVITADO'),
      es_oficial: esOficialActual,
      avatar_url: miembro.avatar_url || ''
    });
  };

  const handleGuardarMiembroAdmin = async (e) => {
    e.preventDefault();
    if (!esAdminEfectivo || !miembroSeleccionadoAdmin?.id) return;

    setGuardandoMiembroAdmin(true);
    try {
      const nombreLimpio = (formMiembroAdmin.nombre_piloto || '').trim();
      const emailLimpio = (formMiembroAdmin.email || '').trim().toLowerCase();
      const fotoLimpia = normalizarUrlImagen(formMiembroAdmin.avatar_url) || null;
      const esOficialNum = Number(formMiembroAdmin.es_oficial) === 1 ? 1 : 0;
      const equipoIngresado = (formMiembroAdmin.equipo || '').trim().toUpperCase();
      const equipoFinal = esOficialNum === 1
        ? (equipoIngresado || 'ESPÍNDOLA COMPETICIÓN')
        : (equipoIngresado || 'INVITADO');

      const payloadActualizacion = {
        nombre_piloto: nombreLimpio,
        telefono: (formMiembroAdmin.telefono || '').trim(),
        steam_id: (formMiembroAdmin.steam_id || '').trim(),
        cumpleanos: (formMiembroAdmin.cumpleanos || '').trim() || null,
        nacionalidad: (formMiembroAdmin.nacionalidad || '').trim(),
        provincia: (formMiembroAdmin.provincia || '').trim(),
        equipo: equipoFinal,
        es_oficial: esOficialNum,
        avatar_url: fotoLimpia,
        updated_at: new Date().toISOString()
      };

      if (emailLimpio) {
        payloadActualizacion.email = emailLimpio;
      }

      const { error } = await api
        .from('perfiles')
        .eq('id', miembroSeleccionadoAdmin.id)
        .update(payloadActualizacion);

      if (error) {
        alert('Error al actualizar datos del miembro: ' + error.message);
        return;
      }

      if (usuario?.id && String(usuario.id) === String(miembroSeleccionadoAdmin.id)) {
        await verificarAdminYPerfil(usuario);
      }

      await cargarMiembros();
      alert('¡Datos del piloto actualizados con éxito!');
      setMiembroSeleccionadoAdmin(null);
    } catch (err) {
      console.error('Error al guardar datos de miembro en vista admin:', err);
      alert('Ocurrió un error inesperado al guardar los datos.');
    } finally {
      setGuardandoMiembroAdmin(false);
    }
  };

  async function cargarAsistentesCalendario(calendarioId) {
    const { data } = await api.from('asistencias_calendario').select({
      eq_calendario_id: calendarioId
    });
    if (Array.isArray(data)) setAsistentesEvento(data);
  }

  async function verificarAdminYPerfil(user) {
    if (!user) return null;
    const emailNormalizado = (user.email || '').toLowerCase().trim();
    const tienePermisoAdmin = Boolean(user.isAdmin) || ADMINS_EMAILS.includes(emailNormalizado);

    setEsAdmin(tienePermisoAdmin);

    if (user.id) {
      const { data } = await api
        .from('perfiles')
        .eq('id', user.id)
        .single()
        .select();
      if (data) {
        setPerfil(data);
        return data;
      }
    }
    return null;
  }

  const handleSesionConfirmada = (userObj) => {
    const emailNorm = (userObj?.email || '').toLowerCase().trim();
    const esAdminConfirmado = Boolean(userObj?.isAdmin) || ADMINS_EMAILS.includes(emailNorm);

    try {
      localStorage.setItem(SESION_STORAGE_KEY, JSON.stringify({
        ...userObj,
        isAdmin: esAdminConfirmado
      }));
    } catch {
      // ignorar error de storage
    }
    setUsuario(userObj);
    setEsAdmin(esAdminConfirmado);
    setAvisoSesion('');
    verificarAdminYPerfil({ ...userObj, isAdmin: esAdminConfirmado });

    if (pestanaPendiente) {
      setPestanaActiva(pestanaPendiente);
      setPestanaPendiente(null);
    }
  };

  const handleLogout = () => {
    if (typeof api.logout === 'function') {
      api.logout();
    }
    try {
      localStorage.removeItem(SESION_STORAGE_KEY);
    } catch {
      // ignorar error de storage
    }
    setUsuario(null);
    setPerfil(null);
    setEsAdmin(false);
    setVistaAdminActiva(false);
    setPestanaPendiente(null);
    setEventoResultadoAbierto(null);
    setMenuCategoriasResultadoAbierto(false);

    if (PESTANAS_PROTEGIDAS.has(pestanaActiva) || pestanaActiva === 'perfil') {
      setPestanaActiva('inicio');
    }
  };

  useCierreSesion({
    api,
    usuario,
    pausarInactividad: Boolean(autoEscaneoAssetto && eventoTiemposAbierto),
    onCerrar: handleLogout
  });

  const handleGuardarConfig = async (e) => {
    e.preventDefault();
    const normalizarUrl = (url) => {
      const limpio = (url || '').trim();
      if (!limpio) return '';
      if (limpio.startsWith('http://') || limpio.startsWith('https://')) return limpio;
      return `https://${limpio}`;
    };

    const configLimpia = {
      instagram: normalizarUrl(config.instagram),
      discord: normalizarUrl(config.discord),
      tiktok: normalizarUrl(config.tiktok),
      historia_texto: config.historia_texto,
      inicio_badge: (config.inicio_badge || '').trim().toUpperCase() || DEFAULT_INICIO_BADGE,
      inicio_titulo: (config.inicio_titulo || '').trim().toUpperCase()
    };

    const payload = {
      id: 1,
      ...configLimpia,
      updated_at: new Date().toISOString()
    };

    const { error } = await api.from('configuracion_equipo').insert(payload, { upsert: true });

    if (error) {
      alert('Error al guardar configuración: ' + error.message);
    } else {
      setConfig(configLimpia);
      guardarCache('esp_config', configLimpia);
      alert('¡Cambios guardados exitosamente!');
      setEditandoConfig(false);
    }
  };

 const handleCrearEvento = async (e) => {
    e.preventDefault();
    if (!nuevoEvento.titulo || !nuevoEvento.fecha) return;

    const paisElegido = (nuevoEvento.pais || 'ARGENTINA').trim().toUpperCase();
    const imagenElegida = normalizarUrlImagen(nuevoEvento.imagen_url);
    const tieneCampeonato = Boolean(nuevoEvento.campeonato_id);

    const datosInsertar = {
      titulo: nuevoEvento.titulo.trim().toUpperCase(),
      pais_origen: paisElegido,
      pais: paisElegido,
      fecha: String(nuevoEvento.fecha).trim(),
      horario: (nuevoEvento.horario || '21:00 HS').trim().toUpperCase(),
      categorias: (nuevoEvento.categorias || '').trim().toUpperCase(),
      modelos_autos: (nuevoEvento.modelos_autos || '').trim().toUpperCase(),
      modo_tiempos: nuevoEvento.modo_tiempos || 'assetto',
      campeonato_id: tieneCampeonato ? String(nuevoEvento.campeonato_id) : null,
      numero_fecha: tieneCampeonato ? (parseInt(nuevoEvento.numero_fecha, 10) || 1) : 1,
      imagen_url: imagenElegida,
      archivado: 0
    };

    const { data, error } = await api.from('eventos').insert([datosInsertar]);

    if (error) {
      alert('Error al guardar el evento en la base de datos: ' + error.message);
      return;
    }

    const creado = Array.isArray(data) ? data[0] : data;
    const idCreado = creado?.id;

    if (idCreado && imagenElegida) {
      setImagenesEventosLocales((prev) => {
        const siguiente = { ...prev, [String(idCreado)]: imagenElegida };
        guardarMapaImagenesEventos(siguiente);
        return siguiente;
      });
    }

    setNuevoEvento({
      titulo: '',
      pais: 'ARGENTINA',
      fecha: '',
      horario: '',
      categorias: '',
      modelos_autos: '',
      campeonato_id: '',
      numero_fecha: 1,
      imagen_url: ''
    });
    setSubVistaEventos('activos');
    await cargarEventos();
  };

  const actualizarResultadoDeEvento = (eventoId, updater) => {
    const key = String(eventoId);
    setResultadosEventos((prev) => {
      const evObj = eventos.find((e) => String(e.id) === key) || { id: eventoId };
      const insEv = inscripciones.filter((i) => String(i.evento_id) === key);
      const actual = prev[key] || crearDatosResultadoInicialEvento(evObj, insEv, miembros);
      const siguienteDato = typeof updater === 'function' ? updater(actual) : { ...actual, ...updater };
      const siguienteMapa = {
        ...prev,
        [key]: siguienteDato
      };
      guardarMapaResultadosEventos(siguienteMapa);
      return siguienteMapa;
    });
  };

  const handleFinalizarEvento = async (ev) => {
    if (!esAdminEfectivo || !ev) return;

    const evId = String(ev.id);
    const insEv = inscripciones.filter((i) => String(i.evento_id) === evId);
    const datosResultado = resultadosEventos[evId] || crearDatosResultadoInicialEvento(ev, insEv, miembros);

    setResultadosEventos((prev) => {
      const siguiente = {
        ...prev,
        [evId]: {
          ...datosResultado,
          finalizadoEn: new Date().toISOString()
        }
      };
      guardarMapaResultadosEventos(siguiente);
      return siguiente;
    });

    const { error } = await api
      .from('eventos')
      .eq('id', ev.id)
      .update({ finalizado: 1 });

    if (error) {
      console.error('Error al marcar evento como finalizado:', error.message);
    }

    setEventos((prev) =>
      prev.map((item) =>
        String(item.id) === evId ? { ...item, finalizado: 1 } : item
      )
    );

    setEventoResultadoAbierto(null);
    setFiltroCategoriaResultado('GENERAL');
    setMenuCategoriasResultadoAbierto(false);
    setPestanaActiva('resultados');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAplicarSancionResultado = (e, eventoId) => {
    e.preventDefault();
    if (!esAdminEfectivo || !eventoId) return;
    const segundosPen = parseFloat(formSancionAdmin.segundos) || 0;
    const tramoTexto = (formSancionAdmin.tramo || 'TRAMO 1').trim().toUpperCase();
    const motivoTexto = (formSancionAdmin.motivo || 'PENALIZACIÓN DE TIEMPO').trim().toUpperCase();

    actualizarResultadoDeEvento(eventoId, (actual) => {
      const objetivoId = formSancionAdmin.pilotoId || actual.clasificacion?.[0]?.id;
      let pilotoAfectado = null;

      const nuevaClasificacion = (actual.clasificacion || []).map((p) => {
        if (String(p.id) === String(objetivoId)) {
          pilotoAfectado = p.piloto;
          return {
            ...p,
            penalizacionSeg: (parseFloat(p.penalizacionSeg) || 0) + segundosPen,
            motivoSancion: `${tramoTexto} • ${motivoTexto}`
          };
        }
        return p;
      });

      const nuevasSanciones = pilotoAfectado
        ? [
            ...(actual.sanciones || []),
            {
              id: crypto.randomUUID(),
              piloto: pilotoAfectado,
              tramo: tramoTexto,
              segundos: segundosPen,
              motivo: motivoTexto,
              fecha: new Date().toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })
            }
          ]
        : actual.sanciones || [];

      return {
        ...actual,
        clasificacion: nuevaClasificacion,
        sanciones: nuevasSanciones
      };
    });

    setFormSancionAdmin((prev) => ({ ...prev, motivo: '' }));
    setEstadoGuardadoAdminResultado('SANCIÓN APLICADA Y GUARDADA');
  };

  const handleEliminarSancionResultado = (eventoId, sancionObj) => {
    if (!esAdminEfectivo || !eventoId || !sancionObj) return;
    if (!confirm(`¿Eliminar la sanción (+${parseFloat(sancionObj.segundos) || 0}s) a ${sancionObj.piloto}?`)) {
      return;
    }

    actualizarResultadoDeEvento(eventoId, (actual) => {
      const listaSancionesActual = Array.isArray(actual.sanciones) ? actual.sanciones : [];
      const sancionesRestantes = listaSancionesActual.filter((s) => {
        if (sancionObj.id && s.id) return String(s.id) !== String(sancionObj.id);
        return s !== sancionObj;
      });

      const segundosAQuitar = parseFloat(sancionObj.segundos) || 0;
      const nombrePilotoSancionado = String(sancionObj.piloto || '').trim().toUpperCase();

      const sancionesRestantesPiloto = sancionesRestantes.filter(
        (s) => String(s.piloto || '').trim().toUpperCase() === nombrePilotoSancionado
      );

      const nuevaClasificacion = (actual.clasificacion || []).map((p) => {
        if (String(p.piloto || '').trim().toUpperCase() !== nombrePilotoSancionado) {
          return p;
        }
        const penActual = parseFloat(p.penalizacionSeg) || 0;
        const penNueva = Math.max(0, Number((penActual - segundosAQuitar).toFixed(3)));
        const ultimaSancionPiloto = sancionesRestantesPiloto[sancionesRestantesPiloto.length - 1];

        return {
          ...p,
          penalizacionSeg: penNueva,
          motivoSancion:
            penNueva > 0 && ultimaSancionPiloto
              ? `${ultimaSancionPiloto.tramo || 'GENERAL'} • ${ultimaSancionPiloto.motivo || 'PENALIZACIÓN ADMIN'}`
              : ''
        };
      });

      return {
        ...actual,
        clasificacion: nuevaClasificacion,
        sanciones: sancionesRestantes
      };
    });

    setEstadoGuardadoAdminResultado('SANCIÓN ELIMINADA Y TIEMPO RESTAURADO');
  };

  const handleAjustarPenalizacionRapida = (eventoId, pilotoId, deltaSeg, tramoLabel = 'TRAMO GENERAL') => {
    if (!esAdminEfectivo) return;
    actualizarResultadoDeEvento(eventoId, (actual) => {
      let nombrePiloto = '';
      let penalizacionFinalPiloto = 0;

      const nuevaClasificacion = (actual.clasificacion || []).map((p) => {
        if (String(p.id) === String(pilotoId)) {
          nombrePiloto = p.piloto;
          const penActual = parseFloat(p.penalizacionSeg) || 0;
          const penNueva = Math.max(0, Number((penActual + deltaSeg).toFixed(3)));
          penalizacionFinalPiloto = penNueva;
          return {
            ...p,
            penalizacionSeg: penNueva,
            motivoSancion: penNueva > 0 ? (p.motivoSancion || `${tramoLabel} • PENALIZACIÓN ADMIN`) : ''
          };
        }
        return p;
      });

      let nuevasSanciones = Array.isArray(actual.sanciones) ? [...actual.sanciones] : [];
      if (deltaSeg > 0 && nombrePiloto) {
        nuevasSanciones.push({
          id: crypto.randomUUID(),
          piloto: nombrePiloto,
          tramo: tramoLabel,
          segundos: deltaSeg,
          motivo: `PENALIZACIÓN +${deltaSeg}S`,
          fecha: new Date().toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })
        });
      } else if (deltaSeg < 0 && nombrePiloto && penalizacionFinalPiloto === 0) {
        const nombreUpper = String(nombrePiloto).trim().toUpperCase();
        nuevasSanciones = nuevasSanciones.filter(
          (s) => String(s.piloto || '').trim().toUpperCase() !== nombreUpper
        );
      }

      return {
        ...actual,
        clasificacion: nuevaClasificacion,
        sanciones: nuevasSanciones
      };
    });
    setEstadoGuardadoAdminResultado('PENALIZACIÓN ACTUALIZADA');
  };

  const handleEditarTramoPiloto = (eventoId, pilotoId, tramoIdx, nuevoTiempoStr) => {
    if (!esAdminEfectivo) return;
    const nuevoSeg = parsearTiempoSegundos(nuevoTiempoStr);
    const borrar = !String(nuevoTiempoStr).trim();
    const esDNF = String(nuevoTiempoStr).trim().toUpperCase() === 'DNF';
    if (!borrar && !esDNF && nuevoSeg === null) return;

    actualizarResultadoDeEvento(eventoId, (actual) => {
      const nuevaClasificacion = (actual.clasificacion || []).map((p) => {
        if (String(p.id) !== String(pilotoId)) return p;
        const tramosActuales = Array.isArray(p.tramosSeg) ? [...p.tramosSeg] : [];
        while (tramosActuales.length <= tramoIdx) {
          tramosActuales.push(null);
        }
        const valorPrevio = tramosActuales[tramoIdx];
        // salir de la casilla sin cambiar nada no quita el DNF
        if (!borrar && !esDNF && typeof valorPrevio === 'number' && Math.abs(valorPrevio - nuevoSeg) < 0.001) return p;
        const dnfTramos = { ...p.dnfTramos };
        if (esDNF) dnfTramos[tramoIdx] = true;
        else delete dnfTramos[tramoIdx];
        tramosActuales[tramoIdx] = borrar || esDNF ? null : nuevoSeg;
        const nuevaSumaBase = tramosActuales.reduce(
          (acc, val) => (typeof val === 'number' && !Number.isNaN(val) ? acc + val : acc),
          0
        );
        return {
          ...p,
          dnfTramos,
          tramosSeg: tramosActuales,
          tiempoBaseSeg: nuevaSumaBase
        };
      });

      return {
        ...actual,
        clasificacion: nuevaClasificacion
      };
    });
    setEstadoGuardadoAdminResultado('TIEMPO DE TRAMO ACTUALIZADO');
  };

  const handleAgregarPilotoResultado = (e, eventoId) => {
    e.preventDefault();
    if (!esAdminEfectivo || !formAgregarPilotoResultado.piloto.trim()) return;
    const tiempoSeg = parsearTiempoSegundos(formAgregarPilotoResultado.tiempo);
    if (tiempoSeg === null) {
      setEstadoGuardadoAdminResultado('FORMATO INVÁLIDO: USÁ MM:SS.mmm');
      return;
    }

    actualizarResultadoDeEvento(eventoId, (actual) => {
      const nuevoPiloto = {
        id: crypto.randomUUID(),
        piloto: formAgregarPilotoResultado.piloto.trim().toUpperCase(),
        categoria: (formAgregarPilotoResultado.categoria || 'GENERAL').trim().toUpperCase(),
        auto: (formAgregarPilotoResultado.auto || 'RALLY CAR').trim().toUpperCase(),
        pais: (formAgregarPilotoResultado.pais || 'ARGENTINA').trim().toUpperCase(),
        foto: FOTO_DEFAULT_FAMA,
        tiempoBaseSeg: tiempoSeg,
        penalizacionSeg: 0,
        motivoSancion: '',
        tramosSeg: [tiempoSeg],
        puntosAsignados: 10
      };
      return {
        ...actual,
        clasificacion: [...(actual.clasificacion || []), nuevoPiloto]
      };
    });

    setFormAgregarPilotoResultado((prev) => ({ ...prev, piloto: '', auto: '' }));
    setEstadoGuardadoAdminResultado('TIEMPO MANUAL AGREGADO');
  };

  const handleEliminarPilotoResultado = (eventoId, pilotoObj) => {
    if (!esAdminEfectivo || !eventoId || !pilotoObj) return;
    const nombrePiloto = pilotoObj.piloto || 'ESTE PILOTO';
    if (!confirm(`¿Eliminar a ${nombrePiloto} junto con todos sus tiempos y sanciones de este evento?`)) {
      return;
    }

    actualizarResultadoDeEvento(eventoId, (actual) => {
      const nuevaClasificacion = (actual.clasificacion || []).filter(
        (p) => String(p.id) !== String(pilotoObj.id)
      );
      const nombreUpper = String(pilotoObj.piloto || '').trim().toUpperCase();
      const nuevasSanciones = (actual.sanciones || []).filter(
        (s) => String(s.piloto || '').trim().toUpperCase() !== nombreUpper
      );
      return {
        ...actual,
        clasificacion: nuevaClasificacion,
        sanciones: nuevasSanciones
      };
    });

    setEstadoGuardadoAdminResultado(`PILOTO "${nombrePiloto}" ELIMINADO JUNTO CON SUS TIEMPOS`);
  };

  const extraerTiempoSegundosJugadorApi = (jugador) => {
    if (!jugador || typeof jugador !== 'object') return null;

    const candidatosMs = [
      jugador?.lastLapMs,
      jugador?.bestLapMs,
      jugador?.lapTimeMs,
      jugador?.last_lap_ms,
      jugador?.best_lap_ms,
      jugador?.stageTimeMs,
      jugador?.stage_time_ms,
      jugador?.timeMs,
      jugador?.time_ms,
      jugador?.lastLap,
      jugador?.bestLap
    ];

    for (const raw of candidatosMs) {
      if (raw === null || raw === undefined || raw === '') continue;
      const num = Number(raw);
      if (!Number.isNaN(num) && num > 0) {
        const seg = num >= 1000 ? num / 1000 : num;
        return Number(seg.toFixed(3));
      }
      const parseado = parsearTiempoSegundos(raw);
      if (parseado !== null && !Number.isNaN(parseado) && parseado > 0) {
        return Number(parseado.toFixed(3));
      }
    }

    return null;
  };

  const sincronizarTiemposDesdeAssettoHosting = async (
    ev,
    { silencioso = false, tramoIdxOverride = null, sumarNuevoTramo = false } = {}
  ) => {
    if (!ev) return;
    const evId = String(ev.id);
    const apiBase = 'https://br.assettohosting.com:10314/api/v1';
    const token =
      import.meta.env.VITE_ASSETTO_API_TOKEN ||
      'ahsm_0a5fdc7e3c9fa77fdba10849c6f9855212f3c4c4d403577';

    if (!silencioso) {
      setEstadoGuardadoAdminResultado('CONSULTANDO ASSETTO HOSTING...');
    }

    let jugadoresApi = [];
    try {
      const res = await fetch(`${apiBase}/players`, {
        headers: {
          Accept: 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        }
      });
      if (res.ok) {
        const json = await res.json();
        if (Array.isArray(json)) {
          jugadoresApi = json;
        } else if (Array.isArray(json?.players)) {
          jugadoresApi = json.players;
        } else if (Array.isArray(json?.data)) {
          jugadoresApi = json.data;
        } else if (json && typeof json === 'object') {
          jugadoresApi = Object.values(json).filter((item) => item && typeof item === 'object');
        }
      }
    } catch {
      jugadoresApi = [];
    }

    const matchTramo = String(tramoActivoTiempos || formSancionAdmin?.tramo || 'TRAMO 1').match(/(\d+)/);
    const tramoIdxFallback = Math.max(0, (matchTramo ? parseInt(matchTramo[1], 10) : 1) - 1);

    let sincronizados = 0;
    let tramoUsadoNum = tramoIdxFallback + 1;

    setResultadosEventos((prev) => {
      const insEv = inscripciones.filter((i) => String(i.evento_id) === evId);
      const baseDato = prev[evId] || crearDatosResultadoInicialEvento(ev, insEv, miembros);
      const clasActual = Array.isArray(baseDato.clasificacion) ? [...baseDato.clasificacion] : [];
      const usadosApiIdx = new Set();

      const maxTramosExistentes = clasActual.reduce((maxLen, p) => {
        const len = Array.isArray(p.tramosSeg) ? p.tramosSeg.length : 0;
        return Math.max(maxLen, len);
      }, 0);

      let tramoIdx = tramoIdxFallback;
      if (typeof tramoIdxOverride === 'number' && !Number.isNaN(tramoIdxOverride) && tramoIdxOverride >= 0) {
        tramoIdx = tramoIdxOverride;
      } else if (sumarNuevoTramo) {
        tramoIdx = maxTramosExistentes;
      }
      tramoUsadoNum = tramoIdx + 1;

      const nuevaClasificacion = clasActual.map((pilotoItem) => {
        const nombreNorm = String(pilotoItem.piloto || '').trim().toUpperCase();
        const steamNorm = String(pilotoItem.steam_id || pilotoItem.steamId || '').trim();

        const matchIdx = jugadoresApi.findIndex((j, idx) => {
          if (usadosApiIdx.has(idx)) return false;
          const jSteam = String(j?.steamId ?? j?.steam_id ?? '').trim();
          if (steamNorm && jSteam && steamNorm === jSteam) return true;

          const jName = String(
            j?.name ?? j?.driverName ?? j?.player ?? j?.driver ?? ''
          )
            .trim()
            .toUpperCase();
          return (
            jName &&
            (jName === nombreNorm || jName.includes(nombreNorm) || nombreNorm.includes(jName))
          );
        });

        if (matchIdx === -1) return pilotoItem;

        const jugadorMatch = jugadoresApi[matchIdx];
        const tiempoSeg = extraerTiempoSegundosJugadorApi(jugadorMatch);
        if (tiempoSeg === null || tiempoSeg <= 0) return pilotoItem;

        usadosApiIdx.add(matchIdx);

        const tramosActuales = Array.isArray(pilotoItem.tramosSeg)
          ? [...pilotoItem.tramosSeg]
          : [];
        while (tramosActuales.length <= tramoIdx) {
          tramosActuales.push(null);
        }

        if (tramosActuales[tramoIdx] !== tiempoSeg) {
          sincronizados += 1;
        }

        tramosActuales[tramoIdx] = tiempoSeg;

        const valoresValidos = tramosActuales.filter(
          (v) => typeof v === 'number' && !Number.isNaN(v) && v > 0
        );
        const sumaBase =
          valoresValidos.length > 0
            ? Number(valoresValidos.reduce((acc, v) => acc + v, 0).toFixed(3))
            : null;

        return {
          ...pilotoItem,
          auto:
            String(jugadorMatch?.car?.name || jugadorMatch?.car || pilotoItem.auto || 'RALLY CAR')
              .trim()
              .toUpperCase(),
          tramosSeg: tramosActuales,
          tiempoBaseSeg: sumaBase
        };
      });

      jugadoresApi.forEach((j, idx) => {
        if (usadosApiIdx.has(idx)) return;
        const tiempoSeg = extraerTiempoSegundosJugadorApi(j);
        if (tiempoSeg === null || tiempoSeg <= 0) return;

        const nombreApi = String(
          j?.name ?? j?.driverName ?? j?.player ?? j?.driver ?? `PILOTO ${idx + 1}`
        )
          .trim()
          .toUpperCase();

        const miembroMatch = miembros.find(
          (m) => String(m.nombre_piloto || '').trim().toUpperCase() === nombreApi
        );

        const tramosNuevo = [];
        while (tramosNuevo.length <= tramoIdx) {
          tramosNuevo.push(null);
        }
        tramosNuevo[tramoIdx] = tiempoSeg;

        sincronizados += 1;
        nuevaClasificacion.push({
          id: `server-${j?.steamId || j?.steam_id || nombreApi}-${idx}`,
          piloto: nombreApi,
          steam_id: String(j?.steamId || j?.steam_id || ''),
          categoria: 'GENERAL',
          auto: String(j?.car?.name || j?.car || 'RALLY CAR').trim().toUpperCase(),
          pais: String(j?.nation || miembroMatch?.nacionalidad || 'ARGENTINA').trim().toUpperCase(),
          foto: miembroMatch?.avatar_url || FOTO_DEFAULT_FAMA,
          tiempoBaseSeg: tiempoSeg,
          penalizacionSeg: 0,
          motivoSancion: '',
          tramosSeg: tramosNuevo,
          puntosAsignados: 0
        });
      });

      const siguiente = {
        ...prev,
        [evId]: {
          ...baseDato,
          clasificacion: nuevaClasificacion,
          forzadoGuardadoEn: new Date().toISOString()
        }
      };
      guardarMapaResultadosEventos(siguiente);
      return siguiente;
    });

    if (!silencioso || sincronizados > 0) {
      const horaAhora = new Date().toLocaleTimeString('es-AR', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      });
      setEstadoGuardadoAdminResultado(
        sincronizados > 0
          ? `AUTO-GUARDADO: ${sincronizados} TIEMPO(S) REGISTRADOS EN TRAMO ${tramoUsadoNum} (${horaAhora})`
          : `ESCANEADO (${horaAhora}) • SIN TIEMPOS NUEVOS EN EL SERVER`
      );
    }
  };

  const sincronizarTiemposDesdeScript = async (ev, { silencioso = false } = {}) => {
    if (!ev) return;
    const evId = String(ev.id);
    const url =
      'https://script.google.com/macros/s/AKfycbxASsDLnkR_pc0f0pJWAqQhtCssKcZlEFq26z40mc8Mpt8CjP2MPcpgXFofD9O1pv8/exec';
    if (!silencioso) setEstadoGuardadoAdminResultado('CONSULTANDO SCRIPT DE TIEMPOS...');

    let filas;
    try {
      const res = await fetch(`${url}?action=json&t=${Date.now()}`, { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      filas = Array.isArray(data) ? data : data.rows || [];
    } catch (err) {
      setEstadoGuardadoAdminResultado(`SIN SEÑAL DEL SCRIPT (${err.message})`);
      return;
    }

    const normalizar = (v) => String(v || '').replace(/\+/g, ' ').replace(/\s+/g, ' ').trim().toUpperCase();
    const insEv = inscripciones.filter((i) => String(i.evento_id) === evId);
    const esDelPiloto = (fila, nombre, steam) =>
      (steam && String(fila.rallyid || '').trim() === steam) ||
      normalizar(fila.driver || fila.piloto) === normalizar(nombre);
    const tiemposDe = (nombre, steam) => {
      const tiempos = {};
      filas
        .filter((f) => esDelPiloto(f, nombre, steam))
        .forEach((f) => {
          ['pe1', 'pe2', 'pe3', 'pe4'].forEach((pe, n) => {
            const texto = String(f[pe] ?? '').trim();
            if (texto.toUpperCase() === 'DNF') {
              tiempos[tramoBaseScript + n] = 'DNF';
              return;
            }
            const seg = parsearTiempoSegundos(texto);
            if (seg !== null && !Number.isNaN(seg) && seg > 0) tiempos[tramoBaseScript + n] = seg;
          });
        });
      return tiempos;
    };
    const steamDe = (nombre) =>
      String(insEv.find((i) => normalizar(i.nombre_piloto) === normalizar(nombre))?.steam_id || '').trim();

    const conTiempo = insEv.filter((i) =>
      Object.keys(tiemposDe(i.nombre_piloto, String(i.steam_id || '').trim())).length
    ).length;

    setResultadosEventos((prev) => {
      const baseDato = prev[evId] || crearDatosResultadoInicialEvento(ev, insEv, miembros);
      const actuales = baseDato.clasificacion || [];
      const nombres = new Set(actuales.map((p) => normalizar(p.piloto)));
      const nuevos = crearDatosResultadoInicialEvento(ev, insEv, miembros).clasificacion.filter(
        (p) => !nombres.has(normalizar(p.piloto))
      );
      const clasificacion = [...actuales, ...nuevos].map((p) => {
        const tiempos = tiemposDe(p.piloto, steamDe(p.piloto));
        if (!Object.keys(tiempos).length) return p;
        const tramosSeg = Array.isArray(p.tramosSeg) ? [...p.tramosSeg] : [];
        const dnfTramos = { ...p.dnfTramos };
        Object.entries(tiempos).forEach(([idx, seg]) => {
          while (tramosSeg.length <= Number(idx)) tramosSeg.push(null);
          if (seg === 'DNF') {
            if (!dnfTramos[idx]) tramosSeg[Number(idx)] = null;
            dnfTramos[idx] = true;
          } else {
            delete dnfTramos[idx];
            tramosSeg[Number(idx)] = seg;
          }
        });
        return { ...p, dnfTramos, tramosSeg, tiempoBaseSeg: tramosSeg.reduce((a, v) => a + (v || 0), 0) };
      });
      const siguiente = {
        ...prev,
        [evId]: { ...baseDato, clasificacion, forzadoGuardadoEn: new Date().toISOString() }
      };
      guardarMapaResultadosEventos(siguiente);
      return siguiente;
    });

    setEstadoGuardadoAdminResultado(
      `SCRIPT: ${conTiempo} DE ${insEv.length} INSCRIPTOS CON TIEMPO (${new Date().toLocaleTimeString('es-AR')})`
    );
  };

  const handleForzarGuardadoSesionResultado = async (ev, datosResultado) => {
    if (!esAdminEfectivo || !ev) return;
    if (fuenteTiempos === 'script') {
      await sincronizarTiemposDesdeScript(ev);
      return;
    }
    const evId = String(ev.id);
    const insEv = inscripciones.filter((i) => String(i.evento_id) === evId);
    const resActual =
      datosResultado ||
      resultadosEventos[evId] ||
      crearDatosResultadoInicialEvento(ev, insEv, miembros);
    const clasActual = Array.isArray(resActual.clasificacion) ? resActual.clasificacion : [];
    const maxTramos = clasActual.reduce((maxLen, p) => {
      const len = Array.isArray(p.tramosSeg) ? p.tramosSeg.length : 0;
      return Math.max(maxLen, len);
    }, 0);
    const siguienteIdx = maxTramos;
    const etiquetaNuevoTramo = `TRAMO ${siguienteIdx + 1}`;
    setTramoActivoTiempos(etiquetaNuevoTramo);
    setFormSancionAdmin((prev) => ({ ...prev, tramo: etiquetaNuevoTramo }));
    await sincronizarTiemposDesdeAssettoHosting(ev, {
      silencioso: false,
      tramoIdxOverride: siguienteIdx
    });
  };

  useEffect(() => {
    if (!autoEscaneoAssetto || !esAdmin || !eventoTiemposAbierto || modoEdicionTiemposAdmin) return;

    const evActual =
      eventos.find((e) => String(e.id) === String(eventoTiemposAbierto.id)) ||
      eventoTiemposAbierto;

    if (esEventoFinalizado(evActual)) return;
    // Assetto escribe en el tramo elegido: no escanear mirando la general
    if (fuenteTiempos === 'assetto' && tramoActivoTiempos === 'TIEMPO GENERAL') return;

    const sincronizar =
      fuenteTiempos === 'script' ? sincronizarTiemposDesdeScript : sincronizarTiemposDesdeAssettoHosting;
    sincronizar(evActual, { silencioso: true });
    const intervalo = setInterval(() => sincronizar(evActual, { silencioso: true }), 5000);

    return () => clearInterval(intervalo);
  }, [autoEscaneoAssetto, esAdminEfectivo, eventoTiemposAbierto, tramoActivoTiempos, eventos, inscripciones, miembros, fuenteTiempos, tramoBaseScript, esAdmin, modoEdicionTiemposAdmin]);

  const handleResetearResultadoEvento = (ev) => {
    if (!esAdminEfectivo || !ev) return;
    if (!confirm(`¿Resetear todos los tiempos, sanciones y registros de "${ev.titulo}" a los valores iniciales?`)) {
      return;
    }
    const evId = String(ev.id);
    const insEv = inscripciones.filter((i) => String(i.evento_id) === evId);
    const inicial = crearDatosResultadoInicialEvento(ev, insEv, miembros);

    setResultadosEventos((prev) => {
      const siguiente = {
        ...prev,
        [evId]: inicial
      };
      guardarMapaResultadosEventos(siguiente);
      return siguiente;
    });
    setEstadoGuardadoAdminResultado('RESULTADOS RESETEADOS');
  };

  const handleDescargarPdfResultado = (ev, datosResultado, clasificacionGeneral = [], categorias = []) => {
    if (!ev) return;

    const logoUrl = `${window.location.origin}/logo.svg`;
    const nombreCamp = obtenerNombreCampeonato(ev.campeonato_id);
    const subtituloEvento = nombreCamp
      ? `${nombreCamp}${ev.numero_fecha ? ` • FECHA ${ev.numero_fecha}` : ''}`
      : 'EVENTO OFICIAL ESPÍNDOLA COMPETICIÓN';

    const escaparHtml = (valor) =>
      String(valor ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');

    const totalTramosColumnas = Math.max(
      4,
      ...(clasificacionGeneral.map((p) => {
        const arr = Array.isArray(p.tramosArr) ? p.tramosArr : p.tramosSeg;
        return Array.isArray(arr) ? arr.length : 0;
      }))
    );

    const headersTramosHtml = Array.from(
      { length: totalTramosColumnas },
      (_, idx) => `<th style="width:74px;text-align:right;">TRAMO ${idx + 1}</th>`
    ).join('');

    const mejorGeneralSeg = clasificacionGeneral[0]?.tiempoTotalSeg ?? 0;

    const renderTablaClasificacion = (lista, mostrarColumnaCat = true) => {
      if (!lista || lista.length === 0) {
        return `<div class="vacio">Sin pilotos clasificados en esta división.</div>`;
      }
      const mejorSeg = lista[0]?.tiempoTotalSeg ?? 0;

      const mejoresPorTramo = Array.from({ length: totalTramosColumnas }, (_, tIdx) => {
        let minVal = Infinity;
        for (const p of lista) {
          const arr = Array.isArray(p.tramosArr) ? p.tramosArr : p.tramosSeg;
          const val = arr?.[tIdx];
          if (typeof val === 'number' && !Number.isNaN(val) && val < minVal) {
            minVal = val;
          }
        }
        return minVal === Infinity ? null : minVal;
      });

      const rows = lista
        .map((f, idx) => {
          const pen = parseFloat(f.penalizacionSeg) || 0;
          const difSeg = idx === 0 ? 0 : Math.max(0, (f.tiempoTotalSeg || 0) - mejorSeg);
          const difTexto = idx === 0 ? 'LÍDER' : `+${formatearTiempoRally(difSeg)}`;
          const badgePosClass =
            idx === 0 ? 'pos-1' : idx === 1 ? 'pos-2' : idx === 2 ? 'pos-3' : 'pos-n';

          const tramosPiloto = Array.isArray(f.tramosArr)
            ? f.tramosArr
            : Array.isArray(f.tramosSeg)
              ? f.tramosSeg
              : [];

          const celdasTramos = Array.from({ length: totalTramosColumnas }, (_, tIdx) => {
            const segTramo = tramosPiloto[tIdx];
            const mejorTramo = mejoresPorTramo[tIdx];
            const esScratch =
              typeof segTramo === 'number' &&
              !Number.isNaN(segTramo) &&
              typeof mejorTramo === 'number' &&
              Math.abs(segTramo - mejorTramo) < 0.0001;

            const textoTramo =
              typeof segTramo === 'number' && !Number.isNaN(segTramo)
                ? formatearTiempoRally(segTramo)
                : '--:--.---';

            return `<td class="mono tramo-cell ${esScratch ? 'scratch-cell' : ''}">${textoTramo}</td>`;
          }).join('');

          return `
            <tr class="${idx % 2 === 1 ? 'fila-alt' : ''}">
              <td><span class="pos-badge ${badgePosClass}">#${idx + 1}</span></td>
              <td class="piloto-cell">${escaparHtml(f.piloto)}</td>
              ${mostrarColumnaCat ? `<td><span class="cat-pill">${escaparHtml(f.categoria || 'GENERAL')}</span></td>` : ''}
              <td class="auto-cell">${escaparHtml(f.auto || '-')}</td>
              ${celdasTramos}
              <td class="mono ${pen > 0 ? 'pen-activa' : 'pen-cero'}">${pen > 0 ? `+${pen}s` : '0s'}</td>
              <td class="mono dif-cell">${difTexto}</td>
              <td class="mono total-cell">${formatearTiempoRally(f.tiempoTotalSeg)}</td>
            </tr>
          `;
        })
        .join('');

      return `
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th style="width:48px;">POS</th>
                <th>PILOTO</th>
                ${mostrarColumnaCat ? '<th style="width:82px;">CAT.</th>' : ''}
                <th>AUTO</th>
                ${headersTramosHtml}
                <th style="width:56px;text-align:right;">PEN.</th>
                <th style="width:88px;text-align:right;">DIF.</th>
                <th style="width:98px;text-align:right;">TOTAL</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      `;
    };

    const top3General = clasificacionGeneral.slice(0, 3);
    const podioHtml =
      top3General.length > 0
        ? `
        <div class="podio-grid">
          ${[
            { idx: 1, label: '🥈 2º PUESTO', cls: 'podio-2' },
            { idx: 0, label: '🥇 1º PUESTO • GANADOR', cls: 'podio-1' },
            { idx: 2, label: '🥉 3º PUESTO', cls: 'podio-3' }
          ]
            .map(({ idx, label, cls }) => {
              const p = top3General[idx];
              if (!p) {
                return `<div class="podio-card podio-vacio"><div class="podio-rank">${label}</div><div class="podio-name">SIN PILOTO</div></div>`;
              }
              const dif =
                idx === 0
                  ? 'TIEMPO DE REFERENCIA'
                  : `+${formatearTiempoRally(Math.max(0, p.tiempoTotalSeg - mejorGeneralSeg))}`;
              return `
                <div class="podio-card ${cls}">
                  <div class="podio-rank">${label}</div>
                  <div class="podio-name">${escaparHtml(p.piloto)}</div>
                  <div class="podio-meta">${escaparHtml(p.categoria || 'GENERAL')} • ${escaparHtml(p.auto || '-')}</div>
                  <div class="podio-time">${formatearTiempoRally(p.tiempoTotalSeg)}</div>
                  <div class="podio-dif">${dif}</div>
                </div>
              `;
            })
            .join('')}
        </div>
      `
        : '';

    const categoriasUnicas = (categorias || []).filter((c) => c && c !== 'GENERAL');
    const seccionesCategoriasHtml = categoriasUnicas
      .map((cat) => {
        const pilotosCat = clasificacionGeneral.filter(
          (p) => String(p.categoria || 'GENERAL').toUpperCase() === cat
        );
        return `
          <div class="bloque">
            <div class="bloque-header">
              <div class="bloque-titulo">
                <span class="accent-bar"></span>
                CLASIFICACIÓN CATEGORÍA • ${escaparHtml(cat)}
              </div>
              <span class="bloque-count">${pilotosCat.length} PILOTOS</span>
            </div>
            ${renderTablaClasificacion(pilotosCat, false)}
          </div>
        `;
      })
      .join('');

    const listaSanciones = Array.isArray(datosResultado?.sanciones) ? datosResultado.sanciones : [];
    const sancionesHtml =
      listaSanciones.length === 0
        ? `<div class="vacio-ok">✓ No se registraron sanciones ni penalizaciones oficiales en este evento.</div>`
        : `
        <table>
          <thead>
            <tr>
              <th>PILOTO SANCIONADO</th>
              <th style="width:120px;">TRAMO</th>
              <th>MOTIVO DE LA SANCIÓN</th>
              <th style="width:95px;text-align:right;">PENALIZACIÓN</th>
            </tr>
          </thead>
          <tbody>
            ${listaSanciones
              .map(
                (s, i) => `
                <tr class="${i % 2 === 1 ? 'fila-alt' : ''}">
                  <td class="piloto-cell">${escaparHtml(s.piloto)}</td>
                  <td><span class="tramo-pill">${escaparHtml(s.tramo || 'GENERAL')}</span></td>
                  <td class="auto-cell">${escaparHtml(s.motivo || 'PENALIZACIÓN DE TIEMPO')}</td>
                  <td class="mono pen-activa">+${parseFloat(s.segundos) || 0}s</td>
                </tr>
              `
              )
              .join('')}
          </tbody>
        </table>
      `;

    const ventana = window.open('', '_blank', 'width=1180,height=840');
    if (!ventana) {
      alert('Permití las ventanas emergentes para descargar/imprimir el PDF.');
      return;
    }

    ventana.document.write(`
      <!DOCTYPE html>
      <html lang="es">
        <head>
          <meta charset="UTF-8" />
          <title>${escaparHtml(ev.titulo)} - Resultados Oficiales</title>
          <link rel="preconnect" href="https://fonts.googleapis.com" />
          <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
          <link href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700;800;900&family=Inter:wght@400;600;700&display=swap" rel="stylesheet" />
          <style>
            @page {
              size: A4 landscape;
              margin: 8mm;
            }
            * {
              box-sizing: border-box;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }
            body {
              margin: 0;
              padding: 18px;
              background: #050811;
              color: #f8fafc;
              font-family: 'Inter', Arial, sans-serif;
            }
            .sheet {
              max-width: 1180px;
              margin: 0 auto;
              background: linear-gradient(180deg, #0b1220 0%, #070b14 100%);
              border: 1px solid rgba(56, 189, 248, 0.35);
              border-radius: 16px;
              padding: 20px 22px;
              box-shadow: 0 20px 50px rgba(0, 0, 0, 0.65);
            }
            .header {
              display: flex;
              align-items: center;
              justify-content: space-between;
              gap: 16px;
              padding-bottom: 14px;
              border-bottom: 2px solid rgba(56, 189, 248, 0.3);
              margin-bottom: 16px;
            }
            .header-left {
              display: flex;
              align-items: center;
              gap: 16px;
            }
            .logo {
              height: 50px;
              width: auto;
              object-fit: contain;
            }
            .kicker {
              font-family: 'Barlow Condensed', sans-serif;
              font-weight: 800;
              font-size: 12px;
              letter-spacing: 0.16em;
              color: #38bdf8;
              text-transform: uppercase;
            }
            h1 {
              font-family: 'Barlow Condensed', sans-serif;
              font-weight: 900;
              font-size: 28px;
              line-height: 1.05;
              margin: 2px 0 4px;
              color: #ffffff;
              text-transform: uppercase;
              letter-spacing: 0.02em;
            }
            .sub {
              font-family: 'Barlow Condensed', sans-serif;
              font-weight: 700;
              font-size: 12px;
              color: #94a3b8;
              letter-spacing: 0.06em;
              text-transform: uppercase;
            }
            .meta-box {
              background: rgba(56, 189, 248, 0.1);
              border: 1px solid rgba(56, 189, 248, 0.4);
              border-radius: 12px;
              padding: 9px 14px;
              text-align: right;
              min-width: 170px;
            }
            .meta-label {
              font-family: 'Barlow Condensed', sans-serif;
              font-size: 11px;
              font-weight: 800;
              letter-spacing: 0.12em;
              color: #94a3b8;
            }
            .meta-val {
              font-family: 'Barlow Condensed', sans-serif;
              font-size: 17px;
              font-weight: 900;
              color: #38bdf8;
              margin-top: 2px;
            }
            .podio-grid {
              display: grid;
              grid-template-columns: repeat(3, 1fr);
              gap: 12px;
              margin-bottom: 16px;
              align-items: stretch;
            }
            .podio-card {
              background: rgba(15, 23, 42, 0.85);
              border: 1px solid rgba(255, 255, 255, 0.14);
              border-radius: 12px;
              padding: 10px 12px;
              text-align: center;
            }
            .podio-1 {
              background: linear-gradient(180deg, rgba(56, 189, 248, 0.22) 0%, rgba(10, 16, 28, 0.95) 100%);
              border: 1.5px solid #38bdf8;
            }
            .podio-2 {
              border-color: rgba(226, 232, 240, 0.45);
            }
            .podio-3 {
              border-color: rgba(245, 158, 11, 0.45);
            }
            .podio-rank {
              font-family: 'Barlow Condensed', sans-serif;
              font-size: 12px;
              font-weight: 900;
              letter-spacing: 0.1em;
              color: #38bdf8;
              margin-bottom: 3px;
            }
            .podio-2 .podio-rank { color: #e2e8f0; }
            .podio-3 .podio-rank { color: #fbbf24; }
            .podio-name {
              font-family: 'Barlow Condensed', sans-serif;
              font-size: 19px;
              font-weight: 900;
              color: #ffffff;
              text-transform: uppercase;
            }
            .podio-meta {
              font-size: 10px;
              font-weight: 600;
              color: #94a3b8;
              margin: 2px 0 5px;
              text-transform: uppercase;
            }
            .podio-time {
              font-family: monospace;
              font-size: 13px;
              font-weight: 800;
              color: #7dd3fc;
            }
            .podio-dif {
              font-family: 'Barlow Condensed', sans-serif;
              font-size: 11px;
              font-weight: 700;
              color: #cbd5e1;
              margin-top: 2px;
            }
            .bloque {
              margin-top: 14px;
              border: 1px solid rgba(255, 255, 255, 0.12);
              border-radius: 12px;
              overflow: hidden;
              background: rgba(6, 10, 18, 0.85);
              break-inside: avoid;
            }
            .bloque-sanciones {
              border-color: rgba(248, 113, 113, 0.38);
            }
            .bloque-header {
              display: flex;
              align-items: center;
              justify-content: space-between;
              padding: 8px 14px;
              background: linear-gradient(90deg, rgba(56, 189, 248, 0.16) 0%, rgba(15, 23, 42, 0.9) 100%);
              border-bottom: 1px solid rgba(255, 255, 255, 0.1);
            }
            .bloque-sanciones .bloque-header {
              background: linear-gradient(90deg, rgba(239, 68, 68, 0.22) 0%, rgba(15, 23, 42, 0.9) 100%);
            }
            .bloque-titulo {
              display: flex;
              align-items: center;
              gap: 8px;
              font-family: 'Barlow Condensed', sans-serif;
              font-size: 15px;
              font-weight: 900;
              letter-spacing: 0.06em;
              color: #ffffff;
              text-transform: uppercase;
            }
            .accent-bar {
              display: inline-block;
              width: 4px;
              height: 15px;
              border-radius: 2px;
              background: #38bdf8;
            }
            .accent-red {
              background: #f87171;
            }
            .bloque-count {
              font-family: 'Barlow Condensed', sans-serif;
              font-size: 12px;
              font-weight: 800;
              color: #7dd3fc;
              letter-spacing: 0.08em;
            }
            .table-wrap {
              width: 100%;
              overflow-x: auto;
            }
            table {
              width: 100%;
              border-collapse: collapse;
              font-size: 11px;
            }
            th {
              font-family: 'Barlow Condensed', sans-serif;
              font-size: 11px;
              font-weight: 800;
              letter-spacing: 0.06em;
              text-align: left;
              padding: 7px 9px;
              background: #0f172a;
              color: #38bdf8;
              border-bottom: 1px solid rgba(56, 189, 248, 0.25);
              white-space: nowrap;
            }
            td {
              padding: 7px 9px;
              border-bottom: 1px solid rgba(255, 255, 255, 0.07);
              color: #e2e8f0;
              white-space: nowrap;
            }
            .fila-alt {
              background: rgba(255, 255, 255, 0.025);
            }
            .pos-badge {
              display: inline-block;
              padding: 2px 7px;
              border-radius: 6px;
              font-family: 'Barlow Condensed', sans-serif;
              font-weight: 900;
              font-size: 12px;
            }
            .pos-1 { background: #38bdf8; color: #051324; }
            .pos-2 { background: #e2e8f0; color: #0f172a; }
            .pos-3 { background: #d97706; color: #ffffff; }
            .pos-n { background: rgba(255, 255, 255, 0.08); color: #cbd5e1; }
            .piloto-cell {
              font-family: 'Barlow Condensed', sans-serif;
              font-size: 14px;
              font-weight: 800;
              color: #ffffff;
              letter-spacing: 0.03em;
              text-transform: uppercase;
            }
            .cat-pill, .tramo-pill {
              display: inline-block;
              padding: 2px 7px;
              border-radius: 999px;
              font-family: 'Barlow Condensed', sans-serif;
              font-size: 10px;
              font-weight: 800;
              background: rgba(56, 189, 248, 0.14);
              border: 1px solid rgba(56, 189, 248, 0.35);
              color: #7dd3fc;
              text-transform: uppercase;
            }
            .auto-cell {
              font-size: 10px;
              color: #cbd5e1;
              text-transform: uppercase;
            }
            .mono {
              font-family: monospace;
              text-align: right;
              font-size: 11px;
            }
            .tramo-cell {
              color: #cbd5e1;
              font-size: 10px;
            }
            .scratch-cell {
              color: #34d399;
              font-weight: 800;
              background: rgba(52, 211, 153, 0.12);
            }
            .pen-cero { color: #64748b; }
            .pen-activa { color: #f87171; font-weight: 800; }
            .dif-cell { color: #94a3b8; }
            .total-cell { color: #38bdf8; font-weight: 800; font-size: 12px; }
            .vacio, .vacio-ok {
              padding: 12px;
              text-align: center;
              font-size: 12px;
              color: #94a3b8;
            }
            .vacio-ok {
              color: #6ee7b7;
            }
            .footer {
              margin-top: 16px;
              padding-top: 10px;
              border-top: 1px solid rgba(255, 255, 255, 0.1);
              display: flex;
              justify-content: space-between;
              font-family: 'Barlow Condensed', sans-serif;
              font-size: 11px;
              font-weight: 700;
              letter-spacing: 0.1em;
              color: #64748b;
              text-transform: uppercase;
            }
            @media print {
              body { padding: 0; background: #050811; }
              .sheet { border-radius: 0; box-shadow: none; max-width: 100%; }
            }
          </style>
        </head>
        <body>
          <div class="sheet">
            <div class="header">
              <div class="header-left">
                <img src="${logoUrl}" alt="Espíndola Competición" class="logo" onerror="this.style.display='none'" />
                <div>
                  <div class="kicker">${escaparHtml(subtituloEvento)}</div>
                  <h1>${escaparHtml(ev.titulo)}</h1>
                  <div class="sub">PLANILLA OFICIAL DE RESULTADOS • FECHA: ${escaparHtml(ev.fecha || '-')} • MODO: ${escaparHtml(modoFuenteResultado)}</div>
                </div>
              </div>
              <div class="meta-box">
                <div class="meta-label">CLASIFICADOS</div>
                <div class="meta-val">${clasificacionGeneral.length} PILOTOS</div>
                <div class="meta-label" style="margin-top:4px;">TRAMOS: ${totalTramosColumnas} • SANCIONES: ${listaSanciones.length}</div>
              </div>
            </div>

            ${podioHtml}

            <div class="bloque">
              <div class="bloque-header">
                <div class="bloque-titulo">
                  <span class="accent-bar"></span>
                  CLASIFICACIÓN GENERAL OFICIAL
                </div>
                <span class="bloque-count">${clasificacionGeneral.length} PILOTOS</span>
              </div>
              ${renderTablaClasificacion(clasificacionGeneral, true)}
            </div>

            ${seccionesCategoriasHtml}

            <div class="bloque bloque-sanciones">
              <div class="bloque-header">
                <div class="bloque-titulo">
                  <span class="accent-bar accent-red"></span>
                  SANCIONES Y PENALIZACIONES APLICADAS
                </div>
                <span class="bloque-count" style="color:#fca5a5;">${listaSanciones.length} REGISTROS</span>
              </div>
              ${sancionesHtml}
            </div>

            <div class="footer">
              <span>ESPÍNDOLA COMPETICIÓN • DOCUMENTO OFICIAL DE CARRERA</span>
              <span>GENERADO EL ${new Date().toLocaleDateString('es-AR')}</span>
            </div>
          </div>
          <script>
            window.onload = function () {
              setTimeout(function () {
                window.focus();
                window.print();
              }, 350);
            };
          </script>
        </body>
      </html>
    `);
    ventana.document.close();
  };

  const handleEnviarPuntosCampeonato = async (ev, datosResultado) => {
    if (!esAdminEfectivo || !ev) return;

    const ordenada = [...(datosResultado?.clasificacion || [])].sort((a, b) => {
      const totalA = (parseFloat(a.tiempoBaseSeg) || 0) + (parseFloat(a.penalizacionSeg) || 0);
      const totalB = (parseFloat(b.tiempoBaseSeg) || 0) + (parseFloat(b.penalizacionSeg) || 0);
      return totalA - totalB;
    });

    const puntosEscala = [25, 20, 16, 13, 11, 9, 7, 5, 3, 1];

    try {
      for (let i = 0; i < ordenada.length; i++) {
        const fila = ordenada[i];
        const pts = parseInt(fila.puntosAsignados, 10) || puntosEscala[i] || 1;
        if (ev.campeonato_id) {
          await api.from('puntos_campeonato').insert([
            {
              id: crypto.randomUUID(),
              campeonato_id: ev.campeonato_id,
              evento_id: ev.id,
              numero_fecha: ev.numero_fecha || 1,
              piloto: fila.piloto,
              categoria: fila.categoria || 'GENERAL',
              auto: fila.auto || '',
              posicion: i + 1,
              puntos: pts,
              created_at: new Date().toISOString()
            }
          ]);
        }
      }
    } catch {
      // Si la tabla puntos_campeonato usa otra estructura, conservamos confirmación local
    }

    actualizarResultadoDeEvento(ev.id, (actual) => ({
      ...actual,
      puntosEnviados: true,
      puntosEnviadosEn: new Date().toISOString()
    }));

    alert(`¡Puntos de "${ev.titulo}" enviados al campeonato con éxito! 🏆`);
  };

  const abrirEditarEvento = (ev) => {
    if (!esAdminEfectivo || !ev) return;
    setEventoEditandoModal(ev);
    const fotoActual = obtenerImagenEvento(ev, imagenesEventosLocales);
    setFormEditarEvento({
      titulo: (ev.titulo || '').toUpperCase(),
      pais: extraerPaisEvento(ev),
      fecha: ev.fecha || '',
      horario: (ev.horario || '').toUpperCase(),
      categorias: (ev.categorias || '').toUpperCase(),
      modelos_autos: (ev.modelos_autos || '').toUpperCase(),
      modo_tiempos: ev.modo_tiempos || 'assetto',
      campeonato_id: ev.campeonato_id ? String(ev.campeonato_id) : '',
      numero_fecha: ev.numero_fecha || 1,
      imagen_url: fotoActual === '/FondoTaller.png' ? '' : fotoActual
    });
  };

  const handleGuardarEdicionEvento = async (e) => {
    e.preventDefault();
    if (!esAdminEfectivo || !eventoEditandoModal?.id || !formEditarEvento.titulo.trim() || !formEditarEvento.fecha) {
      return;
    }

    setGuardandoEdicionEvento(true);
    try {
      const paisElegido = (formEditarEvento.pais || 'ARGENTINA').trim().toUpperCase();
      const imagenElegida = normalizarUrlImagen(formEditarEvento.imagen_url);

      const payloadActualizacion = {
        titulo: formEditarEvento.titulo.trim().toUpperCase(),
        pais: paisElegido,
        fecha: formEditarEvento.fecha,
        horario: (formEditarEvento.horario || '').trim().toUpperCase(),
        categorias: (formEditarEvento.categorias || '').trim().toUpperCase(),
        modelos_autos: (formEditarEvento.modelos_autos || '').trim().toUpperCase(),
        modo_tiempos: formEditarEvento.modo_tiempos || 'assetto',
        campeonato_id: formEditarEvento.campeonato_id ? formEditarEvento.campeonato_id : null,
        numero_fecha: formEditarEvento.campeonato_id ? (parseInt(formEditarEvento.numero_fecha, 10) || 1) : null,
        imagen_url: imagenElegida
      };

      const { error } = await api
        .from('eventos')
        .eq('id', eventoEditandoModal.id)
        .update(payloadActualizacion);

      if (error) {
        alert('Error al actualizar el evento: ' + error.message);
        return;
      }

      setImagenesEventosLocales((prev) => {
        const siguiente = { ...prev };
        if (imagenElegida) {
          siguiente[String(eventoEditandoModal.id)] = imagenElegida;
        } else {
          delete siguiente[String(eventoEditandoModal.id)];
        }
        guardarMapaImagenesEventos(siguiente);
        return siguiente;
      });

      setEventos((prev) =>
        prev.map((item) =>
          String(item.id) === String(eventoEditandoModal.id)
            ? { ...item, ...payloadActualizacion }
            : item
        )
      );
      setEventoEditandoModal(null);
      await cargarEventos();
    } finally {
      setGuardandoEdicionEvento(false);
    }
  };

  const handleToggleArchivarEvento = async (ev) => {
    if (!esAdminEfectivo) return;
    const estaArchivado = Number(ev.archivado) === 1;

    if (estaArchivado) {
      const { error } = await api
        .from('eventos')
        .eq('id', ev.id)
        .update({ archivado: 0, finalizado: 0 });
      if (error) {
        await api.from('eventos').eq('id', ev.id).update({ archivado: 0 });
      }
      setEventos((prev) =>
        prev.map((item) =>
          item.id === ev.id ? { ...item, archivado: 0, finalizado: 0 } : item
        )
      );
      setSubVistaEventos('activos');
      await cargarEventos();
      return;
    }

    const evId = String(ev.id);
    const insEv = inscripciones.filter((i) => String(i.evento_id) === evId);
    setResultadosEventos((prev) => {
      if (prev[evId]) return prev;
      const siguiente = {
        ...prev,
        [evId]: crearDatosResultadoInicialEvento(ev, insEv, miembros)
      };
      guardarMapaResultadosEventos(siguiente);
      return siguiente;
    });

    const { error } = await api
      .from('eventos')
      .eq('id', ev.id)
      .update({ archivado: 1, finalizado: 1 });
    if (error) {
      await api.from('eventos').eq('id', ev.id).update({ archivado: 1 });
    }
    setEventos((prev) =>
      prev.map((item) =>
        item.id === ev.id ? { ...item, archivado: 1, finalizado: 1 } : item
      )
    );
    await cargarEventos();
  };

  const handleEliminarEvento = async (id) => {
    if (!confirm('¿Seguro de eliminar este evento?')) return;
    const { error } = await api
      .from('eventos')
      .eq('id', id)
      .delete();
    if (error) {
      alert('Error al eliminar evento: ' + error.message);
      return;
    }
    setImagenesEventosLocales((prev) => {
      const siguiente = { ...prev };
      delete siguiente[String(id)];
      guardarMapaImagenesEventos(siguiente);
      return siguiente;
    });
    setEventos((prev) => prev.filter((item) => item.id !== id));
    await cargarEventos();
  };

  const abrirModalEvento = async (ev) => {
    if (!exigirSesion('INICIÁ SESIÓN PARA INSCRIBIRTE AL EVENTO')) {
      return;
    }

    let perfilActual = perfil;
    if (!perfilActual && usuario) {
      perfilActual = await verificarAdminYPerfil(usuario);
    }

    const categoriasLista = parsearOpcionesLista(ev?.categorias);
    const autosLista = autosDe(ev?.modelos_autos, categoriasLista[0]);

    const nombrePerfil = (perfilActual?.nombre_piloto || usuario?.email?.split('@')[0] || 'PILOTO').trim().toUpperCase();
    const paisPerfil = obtenerPaisFijoPerfil(perfilActual);
    const steamPerfil = (perfilActual?.steam_id || '').trim();

    setEventoModalActivo(ev);
    setFormInscripcion({
      nombre_piloto: nombrePerfil,
      categoria_seleccionada: categoriasLista[0] || '',
      auto_seleccionado: autosLista[0] || '',
      pais_origen: paisPerfil,
      steam_id: steamPerfil
    });
  };

  const handleEnviarInscripcion = async (e) => {
    e.preventDefault();
    if (!exigirSesion('INICIÁ SESIÓN PARA CONFIRMAR LA INSCRIPCIÓN')) {
      return;
    }
    if (!eventoModalActivo) return;

    const categoriasDisponiblesEvento = parsearOpcionesLista(eventoModalActivo?.categorias);
    const autosDisponiblesEvento = autosDe(
      eventoModalActivo?.modelos_autos,
      formInscripcion.categoria_seleccionada || parsearOpcionesLista(eventoModalActivo?.categorias)[0]
    );

    const categoriaElegida = (formInscripcion.categoria_seleccionada || categoriasDisponiblesEvento[0] || '').trim().toUpperCase();
    const autoElegido = (formInscripcion.auto_seleccionado || autosDisponiblesEvento[0] || '').trim().toUpperCase();

    if (categoriasDisponiblesEvento.length > 0 && !categoriaElegida) {
      alert('Seleccioná una categoría disponible para inscribirte.');
      return;
    }
    if (autosDisponiblesEvento.length > 0 && !autoElegido) {
      alert('Seleccioná un modelo de auto disponible para inscribirte.');
      return;
    }

    setEnviandoInscripcion(true);

    const nombreFijoPerfil = (perfil?.nombre_piloto || usuario?.email?.split('@')[0] || 'PILOTO').trim().toUpperCase();
    const paisFijoPerfil = obtenerPaisFijoPerfil(perfil);
    const steamFijoPerfil = (perfil?.steam_id || '').trim();

    const { error } = await api.from('inscripciones').insert([{
      evento_id: eventoModalActivo.id,
      nombre_piloto: nombreFijoPerfil,
      categoria_seleccionada: categoriaElegida || 'GENERAL',
      auto_seleccionado: autoElegido || 'LIBRE',
      pais_origen: paisFijoPerfil,
      steam_id: steamFijoPerfil
    }]);
    setEnviandoInscripcion(false);
    if (error) {
      alert('Error al inscribirse: ' + error.message);
    } else {
      alert('¡Inscripción confirmada con éxito! 🏁');
      setEventoModalActivo(null);
      await cargarInscripciones();
    }
  };

  const handleToggleParticipoCalendario = async () => {
    if (!exigirSesion('INICIÁ SESIÓN PARA MARCAR PARTICIPACIÓN')) {
      return;
    }
    if (!diaSeleccionadoModal) return;

    const nombrePilotoActual = (
      perfil?.nombre_piloto ||
      usuario?.email?.split('@')[0] ||
      'PILOTO'
    ).trim().toUpperCase();

    const yaParticipa = asistentesEvento.find(
      (a) => String(a.piloto_nombre || '').trim().toUpperCase() === nombrePilotoActual
    );

    setEnviandoParticipacionCalendario(true);
    try {
      if (yaParticipa) {
        const { error } = await api
          .from('asistencias_calendario')
          .eq('id', yaParticipa.id)
          .delete();
        if (error) {
          alert('No se pudo quitar la participación: ' + error.message);
          return;
        }
      } else {
        const { error } = await api.from('asistencias_calendario').insert([{
          calendario_id: diaSeleccionadoModal.id,
          piloto_nombre: nombrePilotoActual,
          estado: 'participo'
        }]);
        if (error) {
          alert('No se pudo registrar la participación: ' + error.message);
          return;
        }
      }
      await cargarAsistentesCalendario(diaSeleccionadoModal.id);
    } finally {
      setEnviandoParticipacionCalendario(false);
    }
  };

  const handleCrearCalendario = async (e) => {
    e.preventDefault();
    if (!nuevoCalendario.titulo || !nuevoCalendario.fecha) return;

    const { error } = await api.from('calendario').insert([nuevoCalendario]);

    if (error) {
      alert('Error al crear fecha de calendario: ' + error.message);
    } else {
      setNuevoCalendario({ titulo: '', fecha: '', descripcion: '' });
      await cargarCalendario();
    }
  };

  const handleEliminarCalendario = async (id) => {
    if (!confirm('¿Eliminar esta fecha del calendario?')) return;
    const { error } = await api
      .from('calendario')
      .eq('id', id)
      .delete();
    if (error) {
      alert('Error al eliminar fecha del calendario: ' + error.message);
      return;
    }
    setCalendario((prev) => prev.filter((item) => item.id !== id));
    await cargarCalendario();
  };

  const obtenerFotoFama = (piloto) => {
    const fotoGuardada = String(piloto?.foto || '').trim();
    const esFotoManual = fotoGuardada && fotoGuardada !== FOTO_DEFAULT_FAMA;

    if (esFotoManual) return fotoGuardada;

    const nombreBuscado = String(piloto?.nombre || '').trim().toUpperCase();
    if (nombreBuscado) {
      const miembroMatch = miembros.find(
        (m) => String(m.nombre_piloto || '').trim().toUpperCase() === nombreBuscado
      );
      if (miembroMatch?.avatar_url) return miembroMatch.avatar_url;
    }

    return FOTO_DEFAULT_FAMA;
  };

  const obtenerUbicacionFama = (piloto) => {
    const nombreBuscado = String(piloto?.nombre || '').trim().toUpperCase();
    const miembroMatch = miembros.find(
      (m) => String(m.nombre_piloto || '').trim().toUpperCase() === nombreBuscado
    );
    const provincia = (piloto?.provincia || miembroMatch?.provincia || '').trim().toUpperCase();
    const pais = (piloto?.nacionalidad || miembroMatch?.nacionalidad || 'ARGENTINA').trim().toUpperCase();
    return {
      texto: provincia || pais,
      pais
    };
  };

  const handleDescargarSalonFamaPng = async (formato) => {
    if (!hallFama.length || descargandoFamaFormato) return;
    setDescargandoFamaFormato(formato);
    try {
      await descargarImagenSalonFama({
        hallFama,
        totalTitulos: totalCampeonatosEquipo,
        obtenerFoto: obtenerFotoFama,
        formato
      });
    } catch (err) {
      console.error('Error al exportar Salón de la Fama:', err);
      alert('No se pudo generar la imagen PNG del Salón de la Fama.');
    } finally {
      setDescargandoFamaFormato('');
    }
  };

  const handleGuardarPilotoFama = async (e) => {
    e.preventDefault();
    if (!nuevoPilotoFama.nombre.trim()) return;

    const nombreLimpio = nuevoPilotoFama.nombre.trim().toUpperCase();
    const fotoIngresada = normalizarUrlImagen(nuevoPilotoFama.foto);
    const miembroMatch = miembros.find(
      (m) => String(m.nombre_piloto || '').trim().toUpperCase() === nombreLimpio
    );

    const esIgualAPerfil = miembroMatch?.avatar_url && fotoIngresada === miembroMatch.avatar_url;
    const fotoParaGuardar =
      !fotoIngresada || fotoIngresada === FOTO_DEFAULT_FAMA || esIgualAPerfil
        ? ''
        : fotoIngresada;

    const datosPiloto = {
      nombre: nombreLimpio,
      nacionalidad: (nuevoPilotoFama.nacionalidad || 'ARGENTINA').trim().toUpperCase(),
      campeonatos: parseInt(nuevoPilotoFama.campeonatos, 10) || 0,
      foto: fotoParaGuardar
    };

    const { error } = editandoId !== null
      ? await api.from('salon_fama').eq('id', editandoId).update(datosPiloto)
      : await api.from('salon_fama').insert([datosPiloto]);

    if (error) {
      alert('Error al guardar en Salón de la Fama: ' + error.message);
      return;
    }

    setEditandoId(null);
    setNuevoPilotoFama({ nombre: '', nacionalidad: 'ARGENTINA', campeonatos: '', foto: '' });
    await cargarSalonDeLaFama();
  };

  const handleEditarPilotoFama = (piloto) => {
    setEditandoId(piloto.id);
    const fotoGuardada = String(piloto?.foto || '').trim();
    setNuevoPilotoFama({
      nombre: piloto.nombre || '',
      nacionalidad: piloto.nacionalidad || 'ARGENTINA',
      campeonatos: piloto.campeonatos ?? '',
      foto: fotoGuardada !== FOTO_DEFAULT_FAMA ? fotoGuardada : ''
    });
    window.scrollTo({ top: 300, behavior: 'smooth' });
  };

  const handleEliminarPilotoFama = async (id) => {
    if (!confirm('¿Eliminar del Salón de la Fama?')) return;
    const { error } = await api
      .from('salon_fama')
      .eq('id', id)
      .delete();
    if (error) {
      alert('Error al eliminar del Salón de la Fama: ' + error.message);
      return;
    }
    await cargarSalonDeLaFama();
  };

  const cambiarMes = (direccion) => {
    const nuevo = new Date(fechaActualCalendario);
    nuevo.setMonth(nuevo.getMonth() + direccion);
    if (nuevo.getFullYear() >= 2027) {
      setFechaActualCalendario(nuevo);
    }
  };

  const obtenerDiasDelMes = () => {
    const año = fechaActualCalendario.getFullYear();
    const mes = fechaActualCalendario.getMonth();
    const primerDiaIndex = new Date(año, mes, 1).getDay();
    const totalDias = new Date(año, mes + 1, 0).getDate();

    const dias = [];
    for (let i = 0; i < (primerDiaIndex === 0 ? 6 : primerDiaIndex - 1); i++) {
      dias.push(null);
    }
    for (let d = 1; d <= totalDias; d++) {
      const mesStr = String(mes + 1).padStart(2, '0');
      const diaStr = String(d).padStart(2, '0');
      const fechaFormato = `${año}-${mesStr}-${diaStr}`;

      const eventosDelDia = calendario.filter(c => c.fecha === fechaFormato);
      dias.push({ dia: d, fecha: fechaFormato, eventos: eventosDelDia });
    }
    return dias;
  };

  const nombresMeses = [
    'ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO',
    'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'
  ];

  const restoPilotos = hallFama.slice(3);

  const inicialUsuario = perfil?.nombre_piloto
    ? perfil.nombre_piloto.charAt(0).toUpperCase()
    : usuario?.email
      ? usuario.email.charAt(0).toUpperCase()
      : 'E';

  const nombrePilotoActualNormalizado = (
    perfil?.nombre_piloto ||
    usuario?.email?.split('@')[0] ||
    ''
  ).trim().toUpperCase();

  const usuarioYaParticipaEnDia = Boolean(
    usuario &&
    asistentesEvento.some(
      (a) => String(a.piloto_nombre || '').trim().toUpperCase() === nombrePilotoActualNormalizado
    )
  );

  const inscriptosModalEvento = eventoListaModal
    ? inscripciones.filter((ins) => String(ins.evento_id) === String(eventoListaModal.id))
    : [];

  const participantesCarreraModal = carreraParticipantesModal
    ? participacionesOficiales.filter((p) => String(p.carrera_id) === String(carreraParticipantesModal.id))
    : [];

  const esEventoFinalizado = (ev) =>
    Number(ev.finalizado) === 1 || Boolean(resultadosEventos[String(ev.id)]?.finalizadoEn);

  const eventosActivos = eventos.filter((ev) => Number(ev.archivado) !== 1 && !esEventoFinalizado(ev));
  const eventosArchivados = eventos.filter((ev) => Number(ev.archivado) === 1 && !esEventoFinalizado(ev));
  const eventosFinalizados = eventos.filter((ev) => esEventoFinalizado(ev));

  const eventosFiltrados = (subVistaEventos === 'activos' ? eventosActivos : eventosArchivados).filter((ev) => {
    if (filtroCampeonatoEvento === 'TODOS') return true;
    if (filtroCampeonatoEvento === 'SIN_CAMPEONATO') return !ev.campeonato_id;
    return String(ev.campeonato_id) === String(filtroCampeonatoEvento);
  });

  const obtenerNombreCampeonato = (campeonatoId) => {
    if (!campeonatoId) return null;
    const found = campeonatosDisponibles.find((c) => String(c.id) === String(campeonatoId));
    return found?.nombre || null;
  };

  const etiquetaFiltroCampeonatoActual =
    filtroCampeonatoEvento === 'TODOS'
      ? 'CAMPEONATO'
      : filtroCampeonatoEvento === 'SIN_CAMPEONATO'
        ? 'EVENTOS SUELTOS'
        : obtenerNombreCampeonato(filtroCampeonatoEvento) || 'CAMPEONATO';

  const abrirVistaResultadoEvento = (ev) => {
    if (!ev) return;
    const evId = String(ev.id);
    const insEv = inscripciones.filter((i) => String(i.evento_id) === evId);
    const datoRes = resultadosEventos[evId] || crearDatosResultadoInicialEvento(ev, insEv, miembros);

    if (!resultadosEventos[evId]) {
      setResultadosEventos((prev) => {
        const siguiente = { ...prev, [evId]: datoRes };
        guardarMapaResultadosEventos(siguiente);
        return siguiente;
      });
    }

    setSeccionIzquierdaResultado('pilotos');
    setFiltroCategoriaResultado('GENERAL');
    setMenuCategoriasResultadoAbierto(false);
    setModoFuenteResultado('RALLY');
    setPanelAdminResultadoActivo('sanciones');
    setEstadoGuardadoAdminResultado('');
    setFormSancionAdmin({
      pilotoId: datoRes.clasificacion?.[0]?.id || '',
      tramo: 'TRAMO 1',
      segundos: '10',
      motivo: ''
    });
    setEventoResultadoAbierto(ev);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleVerTiemposEvento = (ev) => {
    if (!ev) return;
    const evId = String(ev.id);
    const insEv = inscripciones.filter((i) => String(i.evento_id) === evId);
    const datoRes = resultadosEventos[evId] || crearDatosResultadoInicialEvento(ev, insEv, miembros);

    if (!resultadosEventos[evId]) {
      setResultadosEventos((prev) => {
        const siguiente = { ...prev, [evId]: datoRes };
        guardarMapaResultadosEventos(siguiente);
        return siguiente;
      });
    }

    setSeccionIzquierdaResultado('pilotos');
    setFiltroCategoriaResultado('GENERAL');
    setMenuCategoriasResultadoAbierto(false);
    setModoFuenteResultado('RALLY');
    setEventoResultadoAbierto(ev);
    setPestanaActiva('resultados');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  const handleAbrirTiemposEvento = (ev) => {
    if (!ev) return;
    const evId = String(ev.id);
    const insEv = inscripciones.filter((i) => String(i.evento_id) === evId);
    const datoRes = resultadosEventos[evId] || crearDatosResultadoInicialEvento(ev, insEv, miembros);

    if (!resultadosEventos[evId]) {
      setResultadosEventos((prev) => {
        const siguiente = { ...prev, [evId]: datoRes };
        guardarMapaResultadosEventos(siguiente);
        return siguiente;
      });
    }

    setTramoActivoTiempos('TRAMO 1');
    setFiltroCategoriaTiempos('TODAS');
    setMenuCatTiemposAbierto(false);
    setModoEdicionTiemposAdmin(false);
    const evFresco = eventos.find((e) => String(e.id) === evId) || ev;
    setFuenteTiempos(evFresco.modo_tiempos === 'script' ? 'script' : 'assetto');
    setTramoBaseScript(0);
    setAutoEscaneoAssetto(evFresco.modo_tiempos === 'script');
    setEstadoGuardadoAdminResultado('');
    setFormSancionAdmin((prev) => ({
      ...prev,
      pilotoId: datoRes.clasificacion?.[0]?.id || '',
      tramo: 'TRAMO 1'
    }));
    setEventoTiemposAbierto(ev);
  };;

  const pilotosOficiales = ordenarPorNacionalidad(
    miembros.filter((m) => Number(m.es_oficial) === 1)
  );
  const pilotosInvitados = ordenarPorNacionalidad(
    miembros.filter((m) => Number(m.es_oficial) !== 1)
  );

  const renderTarjetaMiembro = (m, esOficialTarjeta) => {
    const nombrePiloto = (m.nombre_piloto || 'PILOTO SIN NOMBRE').toUpperCase();
    const inicial = m.nombre_piloto ? m.nombre_piloto.charAt(0).toUpperCase() : 'E';
    const provinciaTexto = (m.provincia || '').toString().trim().toUpperCase();
    const equipoTexto = (
      m.equipo || (esOficialTarjeta ? 'ESPÍNDOLA COMPETICIÓN' : 'PILOTO INVITADO')
    ).toString().trim().toUpperCase();

    return (
      <div
        key={m.id}
        className={`backdrop-blur-md border rounded-lg px-2.5 py-2 shadow-md flex items-center justify-between gap-2 ${
          esOficialTarjeta
            ? 'bg-neutral-900/75 border-[#38bdf8]/35'
            : 'bg-neutral-900/55 border-white/10'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-full bg-neutral-800 border border-[#38bdf8]/50 flex items-center justify-center overflow-hidden font-wrc text-[#38bdf8] text-xs flex-shrink-0">
            {m.avatar_url ? (
              <img
                src={m.avatar_url}
                alt=""
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                  if (e.currentTarget.nextSibling) {
                    e.currentTarget.nextSibling.style.display = 'flex';
                  }
                }}
                className="w-full h-full object-cover"
              />
            ) : null}
            <span
              style={{ display: m.avatar_url ? 'none' : 'flex' }}
              className="w-full h-full items-center justify-center"
            >
              {inicial}
            </span>
          </div>

          <div className="overflow-hidden leading-tight">
            <div className="flex items-center gap-1 min-w-0">
              <h3 className="font-wrc text-xs text-white truncate">{nombrePiloto}</h3>
              {esOficialTarjeta && (
                <span className="text-[7px] font-wrc bg-[#38bdf8]/20 text-[#38bdf8] border border-[#38bdf8]/40 px-1 py-0.2 rounded shrink-0">
                  OFICIAL
                </span>
              )}
            </div>
            <p className="text-[9px] font-wrc uppercase truncate text-neutral-300">
              <span className="text-[#38bdf8]">EQUIPO:</span> {equipoTexto}
            </p>
            <p className="text-[9px] font-wrc uppercase truncate text-white">
              <span className="text-[#38bdf8]">PAÍS:</span>{' '}
              {obtenerBanderaPais(m.nacionalidad || m.pais_origen)}
            </p>
            {provinciaTexto && (
              <p className="text-[9px] font-wrc uppercase truncate text-neutral-300">
                <span className="text-[#38bdf8]">PROV:</span> {provinciaTexto}
              </p>
            )}
          </div>
        </div>

        {esAdminEfectivo && (
          <button
            type="button"
            onClick={() => abrirModalMiembroAdmin(m)}
            className="bg-[#38bdf8]/15 hover:bg-[#38bdf8] text-[#38bdf8] hover:text-slate-950 border border-[#38bdf8]/40 font-wrc text-[9px] font-black px-2 py-1 rounded transition cursor-pointer shrink-0"
          >
            EDITAR
          </button>
        )}
      </div>
    );
  };

  const renderIconosRedes = () => (
    <div className="flex items-center gap-3">
      {config.instagram && (
        <a
          href={config.instagram}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Instagram"
          title="Instagram"
          className="text-white/85 hover:text-[#38bdf8] transition transform hover:scale-110"
        >
          <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
            <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
          </svg>
        </a>
      )}
      {config.tiktok && (
        <a
          href={config.tiktok}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="TikTok"
          title="TikTok"
          className="text-white/85 hover:text-[#38bdf8] transition transform hover:scale-110"
        >
          <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
            <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
          </svg>
        </a>
      )}
      {config.discord && (
        <a
          href={config.discord}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Discord"
          title="Discord"
          className="text-white/85 hover:text-[#38bdf8] transition transform hover:scale-110"
        >
          <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
            <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994.021-.041.001-.09-.041-.106a13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
          </svg>
        </a>
      )}
    </div>
  );

  const slideActualData = slidesActivos[slideActual] || null;
  const textoResumenSlide = slideActualData
    ? (slideActualData.resumen || slideActualData.contenido || '').trim()
    : '';

  const categoriasModalEvento = eventoModalActivo
    ? parsearOpcionesLista(eventoModalActivo.categorias)
    : [];
  const autosModalEvento = eventoModalActivo
    ? autosDe(
        eventoModalActivo.modelos_autos,
        formInscripcion.categoria_seleccionada || parsearOpcionesLista(eventoModalActivo.categorias)[0]
      )
    : [];
  const nombreBloqueadoModal = eventoModalActivo
    ? (perfil?.nombre_piloto || formInscripcion.nombre_piloto || usuario?.email?.split('@')[0] || 'PILOTO').trim().toUpperCase()
    : '';
  const paisBloqueadoModal = eventoModalActivo
    ? (perfil ? obtenerPaisFijoPerfil(perfil) : (formInscripcion.pais_origen || 'ARGENTINA')).toUpperCase()
    : '';
  const steamBloqueadoModal = eventoModalActivo
    ? (perfil?.steam_id ?? formInscripcion.steam_id ?? '')
    : '';

  const formEvento = (
    <form
                onSubmit={handleCrearEvento}
                className="bg-neutral-900/65 backdrop-blur-md border border-[#38bdf8]/35 rounded-xl p-3.5 space-y-2.5 shadow-lg"
              >
                <h3 className="font-wrc text-xs md:text-sm text-[#38bdf8]">
                  + PUBLICAR NUEVO EVENTO
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                  <input
                    type="text"
                    placeholder="TÍTULO DEL EVENTO"
                    value={nuevoEvento.titulo}
                    onChange={(e) => setNuevoEvento({ ...nuevoEvento, titulo: e.target.value })}
                    className="bg-neutral-950 border border-white/15 rounded-lg px-3 py-1.5 text-xs text-white outline-none focus:border-[#38bdf8]"
                    required
                  />
                  <select
                    value={nuevoEvento.pais}
                    onChange={(e) => setNuevoEvento({ ...nuevoEvento, pais: e.target.value })}
                    className="bg-neutral-950 border border-white/15 rounded-lg px-3 py-1.5 text-xs text-white outline-none focus:border-[#38bdf8]"
                  >
                    {PAISES_RALLY_OPCIONES.map((p) => (
                      <option key={p.codigo} value={p.nombre}>
                        {p.nombre}
                      </option>
                    ))}
                  </select>
                  <input
                    type="date"
                    value={nuevoEvento.fecha}
                    onChange={(e) => setNuevoEvento({ ...nuevoEvento, fecha: e.target.value })}
                    className="bg-neutral-950 border border-white/15 rounded-lg px-3 py-1.5 text-xs text-white outline-none focus:border-[#38bdf8]"
                    required
                  />
                  <input
                    type="text"
                    placeholder="HORARIO (EJ: 21:00 HS)"
                    value={nuevoEvento.horario}
                    onChange={(e) => setNuevoEvento({ ...nuevoEvento, horario: e.target.value })}
                    className="bg-neutral-950 border border-white/15 rounded-lg px-3 py-1.5 text-xs text-white outline-none focus:border-[#38bdf8]"
                  />
                  <select
                    value={nuevoEvento.modo_tiempos || 'assetto'}
                    onChange={(e) => setNuevoEvento({ ...nuevoEvento, modo_tiempos: e.target.value })}
                    aria-label="Sistema de tiempos"
                    className="w-full bg-neutral-950 border border-white/15 rounded-lg px-3 py-1.5 text-xs text-white outline-none focus:border-[#38bdf8]"
                  >
                    <option value="assetto">TIEMPOS: ASSETTO HOSTING (TRAMO NORMAL)</option>
                    <option value="script">TIEMPOS: SISTEMA NUEVO (2 TIEMPOS)</option>
                  </select>
                  <input
                    type="text"
                    placeholder="CATEGORÍAS (EJ: RC2, R5)"
                    value={nuevoEvento.categorias}
                    onChange={(e) => setNuevoEvento({ ...nuevoEvento, categorias: e.target.value })}
                    className="bg-neutral-950 border border-white/15 rounded-lg px-3 py-1.5 text-xs text-white outline-none focus:border-[#38bdf8]"
                  />
                  <AutosPorCategoria
                    categorias={nuevoEvento.categorias}
                    value={nuevoEvento.modelos_autos}
                    onChange={(v) => setNuevoEvento({ ...nuevoEvento, modelos_autos: v })}
                  />
                  <select
                    value={nuevoEvento.campeonato_id}
                    onChange={(e) => setNuevoEvento({ ...nuevoEvento, campeonato_id: e.target.value })}
                    className="bg-neutral-950 border border-white/15 rounded-lg px-3 py-1.5 text-xs text-white outline-none focus:border-[#38bdf8]"
                  >
                    <option value="">SIN CAMPEONATO (EVENTO SUELTO)</option>
                    {campeonatosDisponibles.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nombre}
                      </option>
                    ))}
                  </select>
                  {nuevoEvento.campeonato_id && (
                    <input
                      type="number"
                      min="1"
                      placeholder="N° DE FECHA"
                      value={nuevoEvento.numero_fecha}
                      onChange={(e) => setNuevoEvento({ ...nuevoEvento, numero_fecha: e.target.value })}
                      className="bg-neutral-950 border border-white/15 rounded-lg px-3 py-1.5 text-xs text-white outline-none focus:border-[#38bdf8]"
                    />
                  )}
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 pt-1">
                  <div className="flex-1">
                    <SubirImagen
                      valorActual={nuevoEvento.imagen_url}
                      onImagenSubida={(url) => setNuevoEvento({ ...nuevoEvento, imagen_url: url })}
                      carpeta="eventos"
                    />
                  </div>
                  <button
                    type="submit"
                    className="bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-wrc text-xs font-black px-5 py-2 rounded-lg transition cursor-pointer shrink-0"
                  >
                    CREAR EVENTO
                  </button>
                </div>
              </form>
  );

  const formCarrera = (
    <form
                    onSubmit={handleCrearCarreraOficial}
                    className="bg-neutral-900/65 backdrop-blur-md border border-[#38bdf8]/35 rounded-xl p-3.5 space-y-2.5"
                  >
                    <h3 className="font-wrc text-xs md:text-sm text-[#38bdf8]">
                      + AGREGAR FECHA AL CALENDARIO OFICIAL
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                      <input
                        type="text"
                        placeholder="TÍTULO DEL RALLY / FECHA"
                        value={nuevaCarreraOficial.titulo}
                        onChange={(e) => setNuevaCarreraOficial({ ...nuevaCarreraOficial, titulo: e.target.value })}
                        className="bg-neutral-950 border border-white/15 rounded-lg px-3 py-1.5 text-xs text-white outline-none focus:border-[#38bdf8]"
                        required
                      />
                      <input
                        type="text"
                        placeholder="SUBTÍTULO (EJ: WRC / CAMPEONATO)"
                        value={nuevaCarreraOficial.subtitulo}
                        onChange={(e) => setNuevaCarreraOficial({ ...nuevaCarreraOficial, subtitulo: e.target.value })}
                        className="bg-neutral-950 border border-white/15 rounded-lg px-3 py-1.5 text-xs text-white outline-none focus:border-[#38bdf8]"
                      />
                      <select
                        value={nuevaCarreraOficial.pais}
                        onChange={(e) => setNuevaCarreraOficial({ ...nuevaCarreraOficial, pais: e.target.value })}
                        className="bg-neutral-950 border border-white/15 rounded-lg px-3 py-1.5 text-xs text-white outline-none focus:border-[#38bdf8]"
                      >
                        {PAISES_RALLY_OPCIONES.map((p) => (
                          <option key={p.codigo} value={p.nombre}>
                            {p.nombre}
                          </option>
                        ))}
                      </select>
                      <input
                        type="date"
                        value={nuevaCarreraOficial.fecha}
                        onChange={(e) => setNuevaCarreraOficial({ ...nuevaCarreraOficial, fecha: e.target.value })}
                        className="bg-neutral-950 border border-white/15 rounded-lg px-3 py-1.5 text-xs text-white outline-none focus:border-[#38bdf8]"
                        required
                      />
                      <input
                        type="text"
                        placeholder="HORARIO ARG (EJ: 21:00 HS)"
                        value={nuevaCarreraOficial.horario}
                        onChange={(e) => setNuevaCarreraOficial({ ...nuevaCarreraOficial, horario: e.target.value })}
                        className="bg-neutral-950 border border-white/15 rounded-lg px-3 py-1.5 text-xs text-white outline-none focus:border-[#38bdf8]"
                      />
                      <input
                        type="text"
                        placeholder="DESCRIPCIÓN / TRAMOS"
                        value={nuevaCarreraOficial.descripcion}
                        onChange={(e) => setNuevaCarreraOficial({ ...nuevaCarreraOficial, descripcion: e.target.value })}
                        className="sm:col-span-2 lg:col-span-3 bg-neutral-950 border border-white/15 rounded-lg px-3 py-1.5 text-xs text-white outline-none focus:border-[#38bdf8]"
                      />
                    </div>
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2">
                      <div className="flex-1">
                        <SubirImagen
                          valorActual={nuevaCarreraOficial.imagen_url}
                          onImagenSubida={(url) => setNuevaCarreraOficial({ ...nuevaCarreraOficial, imagen_url: url })}
                          carpeta="calendario"
                        />
                      </div>
                      <button
                        type="submit"
                        className="bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-wrc text-xs font-black px-5 py-2 rounded-lg transition cursor-pointer shrink-0"
                      >
                        GUARDAR FECHA
                      </button>
                    </div>
                  </form>
  );

  const formCalendario = (
    <form
                    onSubmit={handleCrearCalendario}
                    className="bg-neutral-900/65 backdrop-blur-md border border-[#38bdf8]/35 rounded-xl p-3 grid grid-cols-1 sm:grid-cols-4 gap-2"
                  >
                    <input
                      type="text"
                      placeholder="EVENTO / ACTIVIDAD"
                      value={nuevoCalendario.titulo}
                      onChange={(e) => setNuevoCalendario({ ...nuevoCalendario, titulo: e.target.value })}
                      className="bg-neutral-950 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white outline-none focus:border-[#38bdf8]"
                      required
                    />
                    <input
                      type="date"
                      value={nuevoCalendario.fecha}
                      onChange={(e) => setNuevoCalendario({ ...nuevoCalendario, fecha: e.target.value })}
                      className="bg-neutral-950 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white outline-none focus:border-[#38bdf8]"
                      required
                    />
                    <input
                      type="text"
                      placeholder="DETALLE / NOTA"
                      value={nuevoCalendario.descripcion}
                      onChange={(e) => setNuevoCalendario({ ...nuevoCalendario, descripcion: e.target.value })}
                      className="bg-neutral-950 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white outline-none focus:border-[#38bdf8]"
                    />
                    <button
                      type="submit"
                      className="bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-wrc text-xs font-black px-3 py-1.5 rounded-lg transition cursor-pointer"
                    >
                      AGREGAR AL MES
                    </button>
                  </form>
  );

  const formFama = (
    <form
                onSubmit={handleGuardarPilotoFama}
                className="bg-neutral-900/65 backdrop-blur-md border border-[#38bdf8]/35 rounded-xl p-3 space-y-2"
              >
                <h3 className="font-wrc text-xs text-[#38bdf8]">
                  {editandoId !== null ? 'EDITAR PILOTO DEL SALÓN DE LA FAMA' : '+ AGREGAR PILOTO AL SALÓN DE LA FAMA'}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    type="text"
                    placeholder="NOMBRE DEL PILOTO"
                    value={nuevoPilotoFama.nombre}
                    onChange={(e) => setNuevoPilotoFama({ ...nuevoPilotoFama, nombre: e.target.value })}
                    className="bg-neutral-950 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white outline-none focus:border-[#38bdf8]"
                    required
                  />
                  <select
                    value={nuevoPilotoFama.nacionalidad}
                    onChange={(e) => setNuevoPilotoFama({ ...nuevoPilotoFama, nacionalidad: e.target.value })}
                    className="bg-neutral-950 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white outline-none focus:border-[#38bdf8]"
                  >
                    {PAISES_RALLY_OPCIONES.map((p) => (
                      <option key={p.codigo} value={p.nombre}>
                        {p.nombre}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min="0"
                    placeholder="CANTIDAD DE CAMPEONATOS"
                    value={nuevoPilotoFama.campeonatos}
                    onChange={(e) => setNuevoPilotoFama({ ...nuevoPilotoFama, campeonatos: e.target.value })}
                    className="bg-neutral-950 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white outline-none focus:border-[#38bdf8]"
                    required
                  />
                </div>
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2">
                  <div className="flex-1">
                    <SubirImagen
                      valorActual={nuevoPilotoFama.foto}
                      onImagenSubida={(url) => setNuevoPilotoFama({ ...nuevoPilotoFama, foto: url })}
                      carpeta="salon_fama"
                    />
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      className="bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-wrc text-xs font-black px-4 py-1.5 rounded-lg transition cursor-pointer"
                    >
                      {editandoId !== null ? 'GUARDAR CAMBIOS' : 'AGREGAR'}
                    </button>
                    {editandoId !== null && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditandoId(null);
                          setNuevoPilotoFama({ nombre: '', nacionalidad: 'ARGENTINA', campeonatos: '', foto: '' });
                        }}
                        className="bg-neutral-800 text-neutral-300 font-wrc text-xs px-3 py-1.5 rounded-lg cursor-pointer"
                      >
                        CANCELAR
                      </button>
                    )}
                  </div>
                </div>
              </form>
  );

  const formConfig = (
    <form onSubmit={handleGuardarConfig} className="w-full max-w-2xl space-y-3">
                  <textarea
                    rows="6"
                    value={config.historia_texto || ''}
                    onChange={(e) => setConfig({ ...config, historia_texto: e.target.value })}
                    className="w-full bg-neutral-950 border border-white/15 rounded-xl p-3 text-xs text-white outline-none focus:border-[#38bdf8]"
                    placeholder="Escribí la historia del equipo..."
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      type="text"
                      value={config.instagram || ''}
                      onChange={(e) => setConfig({ ...config, instagram: e.target.value })}
                      placeholder="URL INSTAGRAM"
                      className="bg-neutral-950 border border-white/15 rounded-lg px-3 py-1.5 text-xs text-white outline-none focus:border-[#38bdf8]"
                    />
                    <input
                      type="text"
                      value={config.discord || ''}
                      onChange={(e) => setConfig({ ...config, discord: e.target.value })}
                      placeholder="URL DISCORD"
                      className="bg-neutral-950 border border-white/15 rounded-lg px-3 py-1.5 text-xs text-white outline-none focus:border-[#38bdf8]"
                    />
                    <input
                      type="text"
                      value={config.tiktok || ''}
                      onChange={(e) => setConfig({ ...config, tiktok: e.target.value })}
                      placeholder="URL TIKTOK"
                      className="bg-neutral-950 border border-white/15 rounded-lg px-3 py-1.5 text-xs text-white outline-none focus:border-[#38bdf8]"
                    />
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      className="bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-wrc text-xs font-black px-5 py-2 rounded-lg transition cursor-pointer"
                    >
                      GUARDAR HISTORIA
                    </button>
                  </div>
                </form>
  );

  const guardarControlHorario = (ev, controlHorario) => {
    const evId = String(ev.id);
    const insEv = inscripciones.filter((i) => String(i.evento_id) === evId);
    setResultadosEventos((prev) => {
      const baseDato = prev[evId] || crearDatosResultadoInicialEvento(ev, insEv, miembros);
      const siguiente = { ...prev, [evId]: { ...baseDato, controlHorario } };
      guardarMapaResultadosEventos(siguiente);
      return siguiente;
    });
  };

const agregarInscriptoManual = async (ev, datosPiloto) => {
  const { error } = await api.from('inscripciones').insert([{
    evento_id: ev.id,
    nombre_piloto: datosPiloto.nombre_piloto,
    categoria_seleccionada: datosPiloto.categoria_seleccionada,
    auto_seleccionado: datosPiloto.auto_seleccionado,
    pais_origen: datosPiloto.pais_origen || 'ARGENTINA',
    steam_id: ''
  }]);
  if (error) {
    alert('No se pudo agregar el piloto: ' + error.message);
    return;
  }
  await cargarInscripciones();
};

const guardarInfoCarrera = async (ev, info) => {
  const { error } = await api.from('eventos').eq('id', ev.id).update(info);
  if (error) {
    alert('No se pudo guardar la información: ' + error.message);
    return;
  }
  setEventos((prev) =>
    prev.map((item) => (String(item.id) === String(ev.id) ? { ...item, ...info } : item))
  );
  await cargarEventos();
  alert('Información de carrera actualizada.');
};

  const cambiarInscripto = async (ins, cambios) => {
    const { error } = await api.from('inscripciones').eq('id', ins.id).update(cambios);
    if (error) {
      alert('No se pudo guardar: ' + error.message);
      return;
    }
    const evId = String(ins.evento_id);
    setResultadosEventos((prev) => {
      if (!prev[evId]) return prev;
      const clasificacion = (prev[evId].clasificacion || []).map((p) =>
        p.piloto === String(ins.nombre_piloto).trim().toUpperCase()
          ? {
              ...p,
              categoria: cambios.categoria_seleccionada || p.categoria,
              auto: cambios.auto_seleccionado || p.auto
            }
          : p
      );
      const siguiente = { ...prev, [evId]: { ...prev[evId], clasificacion } };
      guardarMapaResultadosEventos(siguiente);
      return siguiente;
    });
    await cargarInscripciones();
  };

  const quitarInscripto = async (ins) => {
    if (!confirm(`¿Quitar la inscripción de ${ins.nombre_piloto}?`)) return;
    const { error } = await api.from('inscripciones').eq('id', ins.id).delete();
    if (error) alert('No se pudo quitar: ' + error.message);
    await cargarInscripciones();
  };

  if (new URLSearchParams(window.location.search).has('calendario2027')) {
    return usuario ? (
      <MiCalendario usuario={usuario} />
    ) : (
      <p className="min-h-screen bg-black text-white font-wrc p-8 text-center">
        <a href={window.location.pathname}>INICIÁ SESIÓN EN LA WEB Y VOLVÉ A ABRIR EL CALENDARIO</a>
      </p>
    );
  }

  return (
    <div className="min-h-screen bg-[#050505] text-white font-sans relative overflow-x-hidden selection:bg-sky-400 selection:text-slate-950 flex flex-col justify-between uppercase text-xs md:text-sm">

      <div className="fixed inset-0 pointer-events-none z-0">
        {fotosRally.map((foto, index) => (
          <div
            key={index}
            className={`absolute inset-0 bg-cover bg-center transition-opacity duration-1000 ease-in-out ${
              index === fondoActual ? 'opacity-75 scale-105' : 'opacity-0 scale-100'
            }`}
            style={{ backgroundImage: `url(${foto})` }}
          />
        ))}
        <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/15 to-black/85 pointer-events-none"></div>
      </div>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Barlow+Condensed:ital,wght@0,700;0,800;0,900;1,700&display=swap');

        .font-wrc {
          font-family: 'Barlow Condensed', sans-serif !important;
          letter-spacing: 0.05em;
          text-transform: uppercase;
          font-weight: 800;
        }

        .scroll-sutil-panel {
          scrollbar-width: thin;
          scrollbar-color: rgba(56, 189, 248, 0.35) transparent;
        }

        .scroll-sutil-panel::-webkit-scrollbar {
          width: 4px;
          height: 4px;
        }

        .scroll-sutil-panel::-webkit-scrollbar-track {
          background: transparent;
        }

        .scroll-sutil-panel::-webkit-scrollbar-thumb {
          background: rgba(56, 189, 248, 0.25);
          border-radius: 9999px;
        }

        .scroll-sutil-panel:hover::-webkit-scrollbar-thumb {
          background: rgba(56, 189, 248, 0.65);
        }
      `}</style>

      {avisoSesion && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-[60] bg-neutral-950/95 border border-[#38bdf8] text-white px-4 py-2.5 rounded-2xl shadow-[0_0_25px_rgba(56,189,248,0.4)] backdrop-blur-xl flex items-center gap-3">
          <span className="font-wrc text-xs md:text-sm text-[#38bdf8] tracking-wider">
            {avisoSesion}
          </span>
          <button
            type="button"
            onClick={() => setAvisoSesion('')}
            className="text-neutral-400 hover:text-white text-xs pl-1 cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      <header className="relative z-50 w-full max-w-[1400px] mx-auto px-4 pt-4 flex flex-wrap items-center justify-between gap-3">

        <button
          onClick={() => irAPestana('inicio')}
          className="cursor-pointer group flex items-center focus:outline-none"
          title="Ir al inicio"
        >
          <img
            src="/logo.svg"
            alt="Logo Espíndola Competición"
            onError={(e) => { e.target.src = 'https://files.catbox.moe/f3xmld.png'; }}
            className="h-7 md:h-8 w-auto object-contain group-hover:scale-105 transition drop-shadow-[0_2px_6px_rgba(0,0,0,0.6)] opacity-90"
          />
        </button>

        <div className="relative">
          <nav className="flex items-center gap-3 md:gap-5 px-4 md:px-6 py-2 rounded-full bg-black/50 backdrop-blur-md border border-white/30 shadow-[0_4px_20px_rgba(0,0,0,0.5)]">
            {[
              { id: 'historia', label: 'HISTORIA' },
              { id: 'eventos', label: `EVENTOS${esAdminEfectivo ? ' ⚙️' : ''}` },
              { id: 'livetiming', label: 'LIVETIMING' },
              { id: 'resultados', label: `RESULTADOS${esAdminEfectivo ? ' ⚙️' : ''}` },
              { id: 'calendario', label: 'CALENDARIO' }
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => irAPestana(item.id)}
                className={`text-[11px] md:text-xs font-wrc tracking-wider transition cursor-pointer ${
                  pestanaActiva === item.id ? 'text-[#38bdf8]' : 'text-white hover:text-white/75'
                }`}
              >
                {item.label}
              </button>
            ))}

            <button
              onClick={() => {
                setMenuPrincipalAbierto(!menuPrincipalAbierto);
                setMenuUsuarioAbierto(false);
              }}
              className="pl-1 text-white hover:text-[#38bdf8] transition cursor-pointer focus:outline-none"
              aria-label="Más secciones"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
          </nav>

          {menuPrincipalAbierto && (
            <div className="absolute right-0 mt-2 w-52 rounded-xl bg-black/85 backdrop-blur-xl border border-white/30 shadow-2xl py-3 px-4 flex flex-col items-center gap-2.5 z-50">
              <button
                onClick={() => irAPestana('noticias')}
                className={`text-xs font-wrc tracking-wider transition cursor-pointer ${pestanaActiva === 'noticias' ? 'text-[#38bdf8]' : 'text-white hover:text-sky-300'}`}
              >
                NOTICIAS
              </button>
              <button
                onClick={() => irAPestana('fama')}
                className={`text-xs font-wrc tracking-wider transition cursor-pointer ${pestanaActiva === 'fama' ? 'text-[#38bdf8]' : 'text-white hover:text-sky-300'}`}
              >
                SALON DE LA FAMA
              </button>
              <button
                onClick={() => irAPestana('campeonato')}
                className={`text-xs font-wrc tracking-wider transition cursor-pointer ${pestanaActiva === 'campeonato' ? 'text-[#38bdf8]' : 'text-white hover:text-sky-300'}`}
              >
                PUNTOS CAMPEONATOS 🏆
              </button>
              <button
                onClick={() => irAPestana('miembros')}
                className={`text-xs font-wrc tracking-wider transition cursor-pointer ${pestanaActiva === 'miembros' ? 'text-[#38bdf8]' : 'text-white hover:text-sky-300'}`}
              >
                MIEMBROS
              </button>
              <button
                type="button"
                onClick={() => window.open(`${window.location.pathname}?calendario2027`, '_blank')}
                className="text-xs font-wrc tracking-wider transition cursor-pointer text-white hover:text-sky-300"
              >
                MI CALENDARIO
              </button>
            </div>
          )}
        </div>

        <div className="relative">
          {usuario ? (
            <div className="flex items-center gap-2.5 pl-2 pr-4 py-1 rounded-full bg-black/50 backdrop-blur-md border border-white/30 shadow-[0_4px_20px_rgba(0,0,0,0.5)]">
              <button
                onClick={() => setMostrarPerfilModal(true)}
                className="flex items-center gap-2 group cursor-pointer focus:outline-none"
              >
                <div className="w-7 h-7 rounded-full bg-neutral-900 border border-[#38bdf8]/50 flex items-center justify-center overflow-hidden font-wrc text-[#38bdf8] text-[11px]">
                  {perfil?.avatar_url ? (
                    <img
                      src={perfil.avatar_url}
                      alt=""
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                        if (e.currentTarget.nextSibling) {
                          e.currentTarget.nextSibling.style.display = 'flex';
                        }
                      }}
                      className="w-full h-full object-cover"
                    />
                  ) : null}
                  <span
                    style={{ display: perfil?.avatar_url ? 'none' : 'flex' }}
                    className="w-full h-full items-center justify-center"
                  >
                    {inicialUsuario}
                  </span>
                </div>
                <span className="font-wrc text-[11px] md:text-xs tracking-wider text-white group-hover:text-[#38bdf8] transition">
                  {(perfil?.nombre_piloto || usuario.email.split('@')[0]).toUpperCase()}
                </span>
              </button>

              <button
                onClick={() => {
                  setMenuUsuarioAbierto(!menuUsuarioAbierto);
                  setMenuPrincipalAbierto(false);
                }}
                className="pl-1 text-white hover:text-[#38bdf8] transition cursor-pointer focus:outline-none"
                aria-label="Menú de usuario"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              </button>
            </div>
          ) : (
            <button
              onClick={() => setMostrarAuthModal(true)}
              className="bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-wrc text-xs px-4 py-2 rounded-full transition shadow-md shadow-[#38bdf8]/20 tracking-wider cursor-pointer font-black"
            >
              ACCEDER
            </button>
          )}

          {usuario && menuUsuarioAbierto && (
            <div className="absolute right-0 mt-2 w-48 rounded-xl bg-black/85 backdrop-blur-xl border border-white/30 shadow-2xl py-3 px-4 flex flex-col items-center gap-2.5 z-50">
              <button
                onClick={() => irAPestana('perfil')}
                className="text-xs font-wrc tracking-wider transition text-white hover:text-sky-300 cursor-pointer"
              >
                MI PERFIL
              </button>
              {esAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    setVistaAdminActiva(true);
                    setMostrarHerramientas(true);
                    setMenuUsuarioAbierto(false);
                  }}
                  className="text-xs font-wrc tracking-wider transition text-[#38bdf8] hover:text-sky-300 cursor-pointer"
                >
                  HERRAMIENTAS ADMIN
                </button>
              )}
              <button
                onClick={() => { setMostrarPerfilModal(true); setMenuUsuarioAbierto(false); }}
                className="text-xs font-wrc tracking-wider transition text-white hover:text-sky-300 cursor-pointer"
              >
                CONFIGURACION
              </button>
              <button
                onClick={() => { handleLogout(); setMenuUsuarioAbierto(false); }}
                className="text-xs font-wrc tracking-wider transition text-red-400 hover:text-red-300 cursor-pointer"
              >
                SALIR
              </button>
            </div>
          )}
        </div>

      </header>

      <main className="relative z-10 max-w-[1360px] mx-auto px-4 py-4 min-h-[105vh] flex-1 w-full flex flex-col justify-between">

        {pestanaActiva === 'inicio' && (
          <div className="flex flex-col justify-center h-[calc(100vh-92px)] space-y-4">
            {esAdminEfectivo && (
              <div className="flex flex-wrap justify-end gap-2">
                {noticias.length > 0 && (
                  <button
                    type="button"
                    onClick={() => handleToggleVisibleNoticias(slidesActivos.length === 0)}
                    className={`font-wrc text-xs font-black px-4 py-2 rounded-xl transition shadow-lg cursor-pointer border ${
                      slidesActivos.length > 0
                        ? 'bg-neutral-900/90 hover:bg-neutral-800 text-amber-300 border-amber-400/40'
                        : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 border-emerald-400'
                    }`}
                  >
                    {slidesActivos.length > 0
                      ? '🙈 OCULTAR NOTICIAS AL PÚBLICO'
                      : `👁️ MOSTRAR NOTICIAS (${noticias.length})`}
                  </button>
                )}

                <button
                  type="button"
                  onClick={abrirNuevaNoticia}
                  className="bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-wrc text-xs font-black px-4 py-2 rounded-xl transition shadow-lg cursor-pointer"
                >
                  + PUBLICAR NOTICIA
                </button>
              </div>
            )}

            {slidesActivos.length > 0 && slideActualData && (
              <section className="relative w-full max-w-6xl mx-auto min-h-[380px] sm:h-[460px] md:h-[520px] flex items-center justify-center select-none overflow-hidden">
                <div
                  className="pointer-events-none absolute inset-0"
                  style={{
                    WebkitMaskImage:
                      'radial-gradient(ellipse 84% 80% at 50% 50%, #000 45%, rgba(0,0,0,0.62) 72%, transparent 98%)',
                    maskImage:
                      'radial-gradient(ellipse 84% 80% at 50% 50%, #000 45%, rgba(0,0,0,0.62) 72%, transparent 98%)'
                  }}
                >
                  <img
                    src={slideActualData.imagen_url || '/FondoTaller.png'}
                    alt={slideActualData.titulo}
                    className="w-full h-full object-cover object-top transition-all duration-700"
                  />
                  <div
                    className="absolute inset-0"
                    style={{
                      background:
                        'radial-gradient(circle at 50% 50%, rgba(5,5,5,0.54) 0%, rgba(5,5,5,0.74) 72%, rgba(5,5,5,0.90) 100%)'
                    }}
                  />
                </div>

                <div className="relative z-10 w-full flex flex-col items-center justify-center text-center px-11 sm:px-20 py-8 space-y-2.5">
                  {slideActualData.fecha_texto && (
                    <span className="font-wrc text-[10px] sm:text-xs tracking-[0.18em] text-[#38bdf8] bg-black/80 border border-[#38bdf8]/45 px-3 py-1 rounded-full backdrop-blur-sm shadow-lg">
                      {slideActualData.fecha_texto}
                    </span>
                  )}

                  <h2
                    className="font-wrc text-xl sm:text-4xl md:text-5xl font-black text-white max-w-4xl leading-tight sm:leading-[1.05] break-words px-3 py-1 rounded-xl bg-black/35"
                    style={{ textShadow: '0 2px 18px rgba(0,0,0,1), 0 0 30px rgba(0,0,0,0.9)' }}
                  >
                    {slideActualData.titulo}
                  </h2>

                  {textoResumenSlide && (
                    <p
                      className="text-neutral-100 text-xs sm:text-sm max-w-2xl line-clamp-2 sm:line-clamp-3 normal-case font-medium px-3 py-1 rounded-lg bg-black/40"
                      style={{ textShadow: '0 2px 14px rgba(0,0,0,1)' }}
                    >
                      {textoResumenSlide}
                    </p>
                  )}

                  <div className="pt-2 flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => abrirNoticiaEnPestana(slideActualData)}
                      className="bg-black/85 hover:bg-[#38bdf8] text-white hover:text-slate-950 border border-white/75 hover:border-[#38bdf8] font-wrc text-xs sm:text-sm px-5 py-2 rounded-lg transition tracking-widest cursor-pointer backdrop-blur-sm shadow-lg"
                    >
                      LEER NOTICIA
                    </button>

                    {esAdminEfectivo && (
                      <>
                        <button
                          type="button"
                          onClick={() => abrirEditarNoticia(slideActualData)}
                          className="bg-neutral-900/90 hover:bg-neutral-800 text-[#38bdf8] border border-[#38bdf8]/40 font-wrc text-[11px] px-3 py-2 rounded-lg transition cursor-pointer"
                        >
                          EDITAR
                        </button>
                        <button
                          type="button"
                          onClick={() => handleEliminarNoticia(slideActualData.id)}
                          className="bg-red-950/85 hover:bg-red-900 text-red-300 border border-red-500/40 font-wrc text-[11px] px-3 py-2 rounded-lg transition cursor-pointer"
                        >
                          BORRAR
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {slidesActivos.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() => cambiarSlide(-1)}
                      aria-label="Noticia anterior"
                      className="absolute left-2 sm:left-3 top-1/2 -translate-y-1/2 z-20 w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-black/75 hover:bg-[#38bdf8] text-white hover:text-slate-950 border border-white/30 flex items-center justify-center transition cursor-pointer"
                    >
                      ←
                    </button>
                    <button
                      type="button"
                      onClick={() => cambiarSlide(1)}
                      aria-label="Siguiente noticia"
                      className="absolute right-2 sm:right-3 top-1/2 -translate-y-1/2 z-20 w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-black/75 hover:bg-[#38bdf8] text-white hover:text-slate-950 border border-white/30 flex items-center justify-center transition cursor-pointer"
                    >
                      →
                    </button>

                    <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2">
                      {slidesActivos.map((item, idx) => (
                        <button
                          key={item.id || idx}
                          type="button"
                          onClick={() => setSlideActual(idx)}
                          aria-label={`Ir a noticia ${idx + 1}`}
                          className={`h-1.5 rounded-full transition-all cursor-pointer ${
                            idx === slideActual
                              ? 'w-7 bg-[#38bdf8]'
                              : 'w-2.5 bg-white/50 hover:bg-white/80'
                          }`}
                        />
                      ))}
                    </div>
                  </>
                )}
              </section>
            )}
          </div>
        )}

        {pestanaActiva === 'noticias' && (() => {
          const listaNoticiasVista = esAdminEfectivo ? noticias : slidesActivos;
          const noticiaActiva =
            (noticiaSeleccionadaPestana &&
              listaNoticiasVista.find((n) => String(n.id) === String(noticiaSeleccionadaPestana.id))) ||
            null;

          return (
            <div className="space-y-6 w-full max-w-6xl mx-auto">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
                <div>
                  <h2 className="font-wrc text-xl md:text-2xl text-[#38bdf8] tracking-wide">
                    {noticiaActiva ? noticiaActiva.titulo : 'NOTICIAS Y NOVEDADES'}
                  </h2>
                  <p className="text-neutral-300 text-[11px] font-wrc">
                    {noticiaActiva
                      ? 'LECTURA COMPLETA • ESPÍNDOLA COMPETICIÓN'
                      : 'ELEGÍ UNA TARJETA PARA LEER LA NOTICIA EN GRANDE'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {noticiaActiva && (
                    <button
                      type="button"
                      onClick={() => {
                        setNoticiaSeleccionadaPestana(null);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="bg-neutral-900 hover:bg-neutral-800 text-white border border-white/20 font-wrc text-xs px-4 py-2 rounded-xl transition cursor-pointer"
                    >
                      ← VER TODAS LAS NOTICIAS
                    </button>
                  )}

                  {esAdminEfectivo && (
                    <button
                      type="button"
                      onClick={abrirNuevaNoticia}
                      className="bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-wrc text-xs font-black px-4 py-2 rounded-xl transition shadow-lg cursor-pointer"
                    >
                      + PUBLICAR NOTICIA
                    </button>
                  )}
                </div>
              </div>

              {noticiaActiva ? (
                <article className="bg-neutral-900/75 backdrop-blur-md border border-[#38bdf8]/35 rounded-2xl overflow-hidden shadow-2xl">
                  <div className="relative w-full h-64 sm:h-80 md:h-[440px] bg-black overflow-hidden border-b border-white/10">
                    <img
                      src={normalizarUrlImagen(noticiaActiva.imagen_url) || '/FondoTaller.png'}
                      alt={noticiaActiva.titulo}
                      className="w-full h-full object-cover object-top"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black via-black/30 to-transparent" />
                    {noticiaActiva.fecha_texto && (
                      <span className="absolute top-4 left-4 font-wrc text-[11px] tracking-[0.16em] text-[#38bdf8] bg-black/85 border border-[#38bdf8]/45 px-3 py-1 rounded-full">
                        {noticiaActiva.fecha_texto}
                      </span>
                    )}
                  </div>

                  <div className="p-5 sm:p-8 space-y-4 normal-case">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-3">
                      <h1 className="font-wrc text-2xl sm:text-3xl md:text-4xl text-white uppercase leading-tight">
                        {noticiaActiva.titulo}
                      </h1>

                      {esAdminEfectivo && (
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => abrirEditarNoticia(noticiaActiva)}
                            className="bg-neutral-800 hover:bg-neutral-700 text-[#38bdf8] border border-[#38bdf8]/40 font-wrc text-[11px] px-3 py-1.5 rounded-lg transition cursor-pointer"
                          >
                            EDITAR
                          </button>
                          <button
                            type="button"
                            onClick={() => handleEliminarNoticia(noticiaActiva.id)}
                            className="bg-red-950/85 hover:bg-red-900 text-red-300 border border-red-500/40 font-wrc text-[11px] px-3 py-1.5 rounded-lg transition cursor-pointer"
                          >
                            BORRAR
                          </button>
                        </div>
                      )}
                    </div>

                    {noticiaActiva.resumen && noticiaActiva.contenido && noticiaActiva.resumen !== noticiaActiva.contenido && (
                      <p className="text-sky-200/95 font-medium text-sm sm:text-base leading-relaxed">
                        {noticiaActiva.resumen}
                      </p>
                    )}

                    <div className="text-neutral-200 text-sm sm:text-base leading-relaxed whitespace-pre-line">
                      {noticiaActiva.contenido || noticiaActiva.resumen}
                    </div>
                  </div>
                </article>
              ) : listaNoticiasVista.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {listaNoticiasVista.map((item) => {
                    const textoTarjeta = (item.resumen || item.contenido || '').trim();

                    return (
                      <div
                        key={item.id}
                        onClick={() => {
                          setNoticiaSeleccionadaPestana(item);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="bg-neutral-900/65 backdrop-blur-md border border-white/15 hover:border-[#38bdf8]/60 rounded-xl overflow-hidden shadow-lg flex flex-col justify-between transition cursor-pointer"
                      >
                        <div>
                          <div className="relative h-40 bg-neutral-950 overflow-hidden">
                            <img
                              src={normalizarUrlImagen(item.imagen_url) || '/FondoTaller.png'}
                              alt={item.titulo}
                              className="w-full h-full object-cover object-top"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black via-black/35 to-transparent" />
                            {item.fecha_texto && (
                              <span className="absolute top-2 left-2 bg-black/85 text-[#38bdf8] border border-[#38bdf8]/35 font-wrc text-[9px] px-2 py-0.5 rounded">
                                {item.fecha_texto}
                              </span>
                            )}
                          </div>

                          <div className="p-3.5 space-y-1.5 normal-case">
                            <h4 className="font-wrc text-base text-white uppercase line-clamp-2 leading-snug">
                              {item.titulo}
                            </h4>
                            {textoTarjeta && (
                              <p className="text-xs text-neutral-300 line-clamp-3 leading-relaxed">
                                {textoTarjeta}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="px-3.5 pb-3.5 pt-1 flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setNoticiaSeleccionadaPestana(item);
                              window.scrollTo({ top: 0, behavior: 'smooth' });
                            }}
                            className="flex-1 bg-neutral-800 hover:bg-[#38bdf8] text-white hover:text-slate-950 border border-white/15 font-wrc text-[11px] font-black py-1.5 rounded-lg transition cursor-pointer"
                          >
                            LEER NOTICIA
                          </button>

                          {esAdminEfectivo && (
                            <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                              <button
                                type="button"
                                onClick={() => abrirEditarNoticia(item)}
                                className="bg-neutral-800 hover:bg-neutral-700 text-[#38bdf8] border border-white/15 font-wrc text-[10px] px-2 py-1.5 rounded-lg transition cursor-pointer"
                              >
                                EDITAR
                              </button>
                              <button
                                type="button"
                                onClick={() => handleEliminarNoticia(item.id)}
                                className="bg-red-950/80 hover:bg-red-900 text-red-300 border border-red-500/40 font-wrc text-[10px] px-2 py-1.5 rounded-lg transition cursor-pointer"
                              >
                                ✕
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="bg-neutral-900/65 backdrop-blur-md border border-white/15 rounded-2xl p-8 text-center">
                  <p className="font-wrc text-sm text-neutral-300">
                    NO HAY NOTICIAS PUBLICADAS EN ESTE MOMENTO.
                  </p>
                </div>
              )}
            </div>
          );
        })()}

        {pestanaActiva === 'resultados' && usuario && (
          <div className="space-y-4 w-full max-w-[1340px] mx-auto">
            {eventoResultadoAbierto ? (() => {
              const evAbierto =
                eventos.find((e) => String(e.id) === String(eventoResultadoAbierto.id)) ||
                eventoResultadoAbierto;
              const evId = String(evAbierto.id);
              const insEv = inscripciones.filter((i) => String(i.evento_id) === evId);
              const datosRes =
                resultadosEventos[evId] || crearDatosResultadoInicialEvento(evAbierto, insEv, miembros);

              const categoriasDelEvento = Array.from(
                new Set([
                  ...(evAbierto.categorias || '')
                    .split(',')
                    .map((c) => c.trim().toUpperCase())
                    .filter(Boolean),
                  ...(datosRes.clasificacion || []).map((p) => (p.categoria || 'GENERAL').toUpperCase())
                ])
              ).filter((c) => c !== 'GENERAL');

              const opcionesFiltroCategorias = ['GENERAL', ...categoriasDelEvento];

              const todosClasificadosOrdenados = [...(datosRes.clasificacion || [])]
                .map((p) => {
                  const tramosArr = Array.isArray(p.tramosSeg) ? p.tramosSeg : [];
                  const sumaTramos = tramosArr.reduce(
                    (acc, val) => (typeof val === 'number' && !Number.isNaN(val) ? acc + val : acc),
                    0
                  );
                  const base = sumaTramos > 0 ? sumaTramos : (parseFloat(p.tiempoBaseSeg) || 0);
                  const pen = parseFloat(p.penalizacionSeg) || 0;
                  const factorModo = modoFuenteResultado === 'SERVER' ? 1.015 : 1;
                  return {
                    ...p,
                    tramosArr,
                    tiempoTotalSeg: (base + pen) * factorModo
                  };
                })
                .sort((a, b) => a.tiempoTotalSeg - b.tiempoTotalSeg);

              const filasFiltradasCategoria = todosClasificadosOrdenados.filter((p) =>
                filtroCategoriaResultado === 'GENERAL'
                  ? true
                  : String(p.categoria || 'GENERAL').toUpperCase() === filtroCategoriaResultado
              );

              const tramosLabels = Array.from(
                {
                  length: Math.max(
                    4,
                    ...(filasFiltradasCategoria.map((p) =>
                      Array.isArray(p.tramosArr) ? p.tramosArr.length : 0
                    )),
                    ...(todosClasificadosOrdenados.map((p) =>
                      Array.isArray(p.tramosArr) ? p.tramosArr.length : 0
                    ))
                  )
                },
                (_, i) => `TRAMO ${i + 1}`
              );

              const scratchPorIndiceTramo = tramosLabels.map((nombreTramo, tIdx) => {
                let mejor = null;
                filasFiltradasCategoria.forEach((p) => {
                  const seg = p.tramosArr?.[tIdx];
                  if (typeof seg === 'number' && !Number.isNaN(seg) && (!mejor || seg < mejor.seg)) {
                    mejor = {
                      tramo: nombreTramo,
                      piloto: p.piloto,
                      auto: p.auto,
                      categoria: p.categoria || 'GENERAL',
                      seg
                    };
                  }
                });
                return mejor || datosRes.recordsTramos?.[tIdx] || null;
              });

              const conteoVictoriasTramo = {};
              tramosLabels.forEach((_, tIdx) => {
                let mejorPiloto = null;
                let mejorSeg = Infinity;
                todosClasificadosOrdenados.forEach((p) => {
                  const seg = p.tramosArr?.[tIdx];
                  if (typeof seg === 'number' && !Number.isNaN(seg) && seg < mejorSeg) {
                    mejorSeg = seg;
                    mejorPiloto = p;
                  }
                });
                if (mejorPiloto) {
                  const key = mejorPiloto.piloto;
                  if (!conteoVictoriasTramo[key]) {
                    conteoVictoriasTramo[key] = {
                      piloto: mejorPiloto.piloto,
                      auto: mejorPiloto.auto,
                      foto: mejorPiloto.foto,
                      pais: mejorPiloto.pais,
                      tramosGanados: []
                    };
                  }
                  conteoVictoriasTramo[key].tramosGanados.push(tramosLabels[tIdx]);
                }
              });

              const rankingMasTramos = Object.values(conteoVictoriasTramo).sort(
                (a, b) => b.tramosGanados.length - a.tramosGanados.length
              );

              const scratchPorCategoria = opcionesFiltroCategorias
                .filter((cat) => cat !== 'GENERAL')
                .map((cat) => {
                  const pilotosCat = todosClasificadosOrdenados.filter(
                    (p) => String(p.categoria || 'GENERAL').toUpperCase() === cat
                  );
                  const tramosCat = tramosLabels.map((nombreTramo, tIdx) => {
                    let mejor = null;
                    pilotosCat.forEach((p) => {
                      const seg = p.tramosArr?.[tIdx];
                      if (typeof seg === 'number' && !Number.isNaN(seg) && (!mejor || seg < mejor.seg)) {
                        mejor = { tramo: nombreTramo, piloto: p.piloto, auto: p.auto, seg };
                      }
                    });
                    return mejor;
                  }).filter(Boolean);

                  return { categoria: cat, tramos: tramosCat };
                });

              const mejorTiempoReferencia = filasFiltradasCategoria[0]?.tiempoTotalSeg ?? 0;

              return (
                <section className="space-y-3 normal-case">
                  <div className="rounded-xl border border-white/15 bg-[#0d1420]/90 px-4 py-3 shadow-xl flex flex-col justify-between gap-2.5 sm:flex-row sm:items-center">
                    <div>
                      <div className="text-[10px] font-wrc tracking-[0.16em] text-[#38bdf8]">
                        RESULTADO OFICIAL DEL EVENTO • {evAbierto.fecha}
                      </div>
                      <h2 className="mt-0.5 font-wrc text-lg sm:text-xl text-white leading-tight">
                        {evAbierto.titulo}
                      </h2>
                      <p className="text-[10px] font-wrc text-neutral-400">
                        {obtenerNombreCampeonato(evAbierto.campeonato_id)
                          ? `${obtenerNombreCampeonato(evAbierto.campeonato_id)}${evAbierto.numero_fecha ? ` • FECHA ${evAbierto.numero_fecha}` : ''}`
                          : 'EVENTO OFICIAL'}{' '}
                        • <span className="text-sky-300">{todosClasificadosOrdenados.length} PILOTOS CLASIFICADOS</span>
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {esAdmin && (
                        <button
                          type="button"
                          onClick={() => setVistaAdminActiva(!vistaAdminActiva)}
                          className={`font-wrc text-[11px] font-black px-3 py-1.5 rounded-lg border transition cursor-pointer ${
                            vistaAdminActiva
                              ? 'bg-[#38bdf8] text-slate-950 border-[#38bdf8]'
                              : 'bg-neutral-900 hover:bg-neutral-800 text-[#38bdf8] border-[#38bdf8]/45'
                          }`}
                        >
                          {vistaAdminActiva ? '✓ VISTA ADMIN ACTIVA' : 'VISTA ADMIN'}
                        </button>
                      )}

                      {esAdminEfectivo && (
                        <button
                          type="button"
                          onClick={() => handleEnviarPuntosCampeonato(evAbierto, datosRes)}
                          className={`font-wrc text-[11px] font-black px-3 py-1.5 rounded-lg border transition cursor-pointer ${
                            datosRes.puntosEnviados
                              ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/50'
                              : 'bg-emerald-400 hover:bg-emerald-300 text-slate-950 border-emerald-300'
                          }`}
                        >
                          {datosRes.puntosEnviados ? '✓ PUNTOS ENVIADOS' : '🏆 MANDAR PUNTOS'}
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          setEventoResultadoAbierto(null);
                          setMenuCategoriasResultadoAbierto(false);
                        }}
                        className="bg-neutral-900 hover:bg-neutral-800 text-white border border-white/20 font-wrc text-[11px] px-3 py-1.5 rounded-lg transition cursor-pointer"
                      >
                        ← VOLVER A RESULTADOS
                      </button>
                    </div>
                  </div>

                  {esAdminEfectivo && (
                    <div className="rounded-2xl border border-white/15 bg-[#0a0f18]/95 p-3.5 shadow-2xl space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setModoFuenteResultado('SERVER')}
                            className={`font-wrc text-xs font-black px-4 py-2 rounded-xl border transition cursor-pointer ${
                              modoFuenteResultado === 'SERVER'
                                ? 'bg-[#38bdf8] text-slate-950 border-[#38bdf8]'
                                : 'bg-neutral-900 text-neutral-200 border-white/15 hover:border-[#38bdf8]/40'
                            }`}
                          >
                            RESULTADOS SERVER
                          </button>
                          <button
                            type="button"
                            onClick={() => setModoFuenteResultado('RALLY')}
                            className={`font-wrc text-xs font-black px-4 py-2 rounded-xl border transition cursor-pointer ${
                              modoFuenteResultado === 'RALLY'
                                ? 'bg-[#38bdf8] text-slate-950 border-[#38bdf8]'
                                : 'bg-neutral-900 text-neutral-200 border-white/15 hover:border-[#38bdf8]/40'
                            }`}
                          >
                            RESULTADOS RALLY
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleDescargarPdfResultado(
                                evAbierto,
                                datosRes,
                                todosClasificadosOrdenados,
                                categoriasDelEvento
                              )
                            }
                            className="bg-sky-950/70 hover:bg-sky-900 text-sky-200 border border-sky-400/35 font-wrc text-xs font-black px-4 py-2 rounded-xl transition cursor-pointer"
                          >
                            📄 DESCARGAR PDF
                          </button>
                        </div>

                        {estadoGuardadoAdminResultado && (
                          <span className="font-wrc text-[10px] text-emerald-300 bg-emerald-500/15 border border-emerald-400/35 px-3 py-1 rounded-full">
                            ✓ {estadoGuardadoAdminResultado}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-white/10">
                        <button
                          type="button"
                          onClick={() =>
                            setPanelAdminResultadoActivo(
                              panelAdminResultadoActivo === 'sanciones' ? null : 'sanciones'
                            )
                          }
                          className={`font-wrc text-xs font-black px-3.5 py-2 rounded-xl border transition cursor-pointer ${
                            panelAdminResultadoActivo === 'sanciones'
                              ? 'bg-amber-400 text-slate-950 border-amber-300'
                              : 'bg-amber-950/50 hover:bg-amber-900/60 text-amber-200 border-amber-500/40'
                          }`}
                        >
                          ⚖️ EDITAR RESULTADOS
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            setPanelAdminResultadoActivo(
                              panelAdminResultadoActivo === 'manual' ? null : 'manual'
                            )
                          }
                          className={`font-wrc text-xs font-black px-3.5 py-2 rounded-xl border transition cursor-pointer ${
                            panelAdminResultadoActivo === 'manual'
                              ? 'bg-[#38bdf8] text-slate-950 border-[#38bdf8]'
                              : 'bg-sky-950/60 hover:bg-sky-900/70 text-sky-200 border-sky-400/40'
                          }`}
                        >
                          ✍️ CARGAR TIEMPO MANUAL
                        </button>

                        <button
                          type="button"
                          onClick={() => handleForzarGuardadoSesionResultado(evAbierto, datosRes)}
                          className="bg-red-950/75 hover:bg-red-900/85 text-red-200 border border-red-500/45 font-wrc text-xs font-black px-3.5 py-2 rounded-xl transition cursor-pointer"
                        >
                          ⚡ FORZAR GUARDADO DE SESIÓN
                        </button>

                        <button
                          type="button"
                          onClick={() => handleResetearResultadoEvento(evAbierto)}
                          className="bg-neutral-900 hover:bg-red-950/70 text-red-300 border border-red-500/35 font-wrc text-xs font-black px-3.5 py-2 rounded-xl transition cursor-pointer"
                        >
                          🗑️ RESETEAR TODO
                        </button>
                      </div>

                      {panelAdminResultadoActivo === 'sanciones' && (
                        <form
                          onSubmit={(e) => handleAplicarSancionResultado(e, evAbierto.id)}
                          className="grid grid-cols-1 sm:grid-cols-5 gap-2 pt-2 border-t border-white/10"
                        >
                          <select
                            value={formSancionAdmin.pilotoId}
                            onChange={(e) => setFormSancionAdmin({ ...formSancionAdmin, pilotoId: e.target.value })}
                            className="bg-neutral-950 border border-white/15 rounded-lg px-2.5 py-1.5 text-[11px] text-white outline-none focus:border-[#38bdf8]"
                          >
                            {(datosRes.clasificacion || []).map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.piloto}
                              </option>
                            ))}
                          </select>

                          <select
                            value={formSancionAdmin.tramo}
                            onChange={(e) => setFormSancionAdmin({ ...formSancionAdmin, tramo: e.target.value })}
                            className="bg-neutral-950 border border-white/15 rounded-lg px-2.5 py-1.5 text-[11px] text-white outline-none focus:border-[#38bdf8]"
                          >
                            {tramosLabels.map((tr) => (
                              <option key={tr} value={tr}>
                                {tr}
                              </option>
                            ))}
                          </select>

                          <input
                            type="number"
                            placeholder="SEGUNDOS (EJ: 10)"
                            value={formSancionAdmin.segundos}
                            onChange={(e) => setFormSancionAdmin({ ...formSancionAdmin, segundos: e.target.value })}
                            className="bg-neutral-950 border border-white/15 rounded-lg px-2.5 py-1.5 text-[11px] text-white outline-none focus:border-[#38bdf8]"
                            required
                          />

                          <input
                            type="text"
                            placeholder="MOTIVO DE SANCIÓN"
                            value={formSancionAdmin.motivo}
                            onChange={(e) => setFormSancionAdmin({ ...formSancionAdmin, motivo: e.target.value })}
                            className="bg-neutral-950 border border-white/15 rounded-lg px-2.5 py-1.5 text-[11px] text-white outline-none focus:border-[#38bdf8]"
                          />

                          <button
                            type="submit"
                            className="bg-amber-400 hover:bg-amber-300 text-slate-950 font-wrc text-[10px] font-black px-3 py-1.5 rounded-lg transition cursor-pointer"
                          >
                            + APLICAR SANCIÓN
                          </button>
                        </form>
                      )}

                      {panelAdminResultadoActivo === 'manual' && (
                        <form
                          onSubmit={(e) => handleAgregarPilotoResultado(e, evAbierto.id)}
                          className="grid grid-cols-1 sm:grid-cols-5 gap-2 pt-2 border-t border-white/10"
                        >
                          <input
                            type="text"
                            placeholder="PILOTO"
                            value={formAgregarPilotoResultado.piloto}
                            onChange={(e) => setFormAgregarPilotoResultado({ ...formAgregarPilotoResultado, piloto: e.target.value })}
                            className="bg-neutral-950 border border-white/15 rounded-lg px-2.5 py-1.5 text-[11px] text-white outline-none focus:border-[#38bdf8]"
                            required
                          />
                          <input
                            type="text"
                            placeholder="CATEGORÍA"
                            value={formAgregarPilotoResultado.categoria}
                            onChange={(e) => setFormAgregarPilotoResultado({ ...formAgregarPilotoResultado, categoria: e.target.value })}
                            className="bg-neutral-950 border border-white/15 rounded-lg px-2.5 py-1.5 text-[11px] text-white outline-none focus:border-[#38bdf8]"
                          />
                          <input
                            type="text"
                            placeholder="AUTO"
                            value={formAgregarPilotoResultado.auto}
                            onChange={(e) => setFormAgregarPilotoResultado({ ...formAgregarPilotoResultado, auto: e.target.value })}
                            className="bg-neutral-950 border border-white/15 rounded-lg px-2.5 py-1.5 text-[11px] text-white outline-none focus:border-[#38bdf8]"
                          />
                          <input
                            type="text"
                            placeholder="TIEMPO (MM:SS.mmm)"
                            value={formAgregarPilotoResultado.tiempo}
                            onChange={(e) => setFormAgregarPilotoResultado({ ...formAgregarPilotoResultado, tiempo: e.target.value })}
                            className="bg-neutral-950 border border-white/15 rounded-lg px-2.5 py-1.5 text-[11px] text-white font-mono outline-none focus:border-[#38bdf8]"
                          />
                          <button
                            type="submit"
                            className="bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-wrc text-[10px] font-black px-3 py-1.5 rounded-lg transition cursor-pointer"
                          >
                            + AGREGAR TIEMPO
                          </button>
                        </form>
                      )}
                    </div>
                  )}

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-start">
                    <div className="lg:col-span-4 space-y-2.5">
                      <div className="rounded-xl border border-white/15 bg-[#0d1420]/90 p-1.5 shadow-lg">
                        <div className="grid grid-cols-4 gap-1">
                          {[
                            { id: 'pilotos', label: 'PILOTOS' },
                            { id: 'podio', label: 'PODIO' },
                            { id: 'sanciones', label: 'SANCIONES' },
                            { id: 'records', label: 'RÉCORDS' }
                          ].map((btn) => {
                            const activo = seccionIzquierdaResultado === btn.id;
                            return (
                              <button
                                key={btn.id}
                                type="button"
                                onClick={() => setSeccionIzquierdaResultado(btn.id)}
                                className={`font-wrc text-[10px] sm:text-[11px] font-black py-1.5 px-1 rounded-lg border transition cursor-pointer text-center truncate ${
                                  activo
                                    ? 'bg-[#38bdf8] text-slate-950 border-[#38bdf8] shadow-md shadow-[#38bdf8]/20'
                                    : 'bg-neutral-950/85 text-white border-white/15 hover:border-[#38bdf8]/50 hover:text-[#38bdf8]'
                                }`}
                              >
                                {btn.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="rounded-xl border border-white/15 bg-[#0d1420]/95 p-3 shadow-xl max-h-[500px] overflow-y-auto scroll-sutil-panel">
                        {seccionIzquierdaResultado === 'pilotos' && (
                          <div className="space-y-2">
                            <div className="flex items-center justify-between border-b border-white/10 pb-1.5">
                              <h3 className="font-wrc text-xs text-[#38bdf8]">
                                PILOTOS ANOTADOS
                              </h3>
                              <span className="font-wrc text-[10px] text-neutral-400">
                                {todosClasificadosOrdenados.length} PILOTOS
                              </span>
                            </div>

                            {todosClasificadosOrdenados.length === 0 ? (
                              <p className="text-xs text-neutral-400 font-wrc py-6 text-center">
                                NO HAY PILOTOS REGISTRADOS EN ESTE EVENTO.
                              </p>
                            ) : (
                              <div className="space-y-1.5">
                                {todosClasificadosOrdenados.map((pil) => (
                                  <div
                                    key={pil.id}
                                    className="bg-neutral-950/80 border border-white/10 rounded-lg p-2 flex items-center justify-between gap-2"
                                  >
                                    <div className="flex items-center gap-2 min-w-0">
                                      <img
                                        src={pil.foto || FOTO_DEFAULT_FAMA}
                                        alt={pil.piloto}
                                        className="w-8 h-8 rounded-full object-cover border border-[#38bdf8]/50 bg-neutral-900 shrink-0"
                                      />
                                      <div className="min-w-0 leading-tight space-y-0.5">
                                        <p className="font-wrc text-xs text-white truncate">
                                          {pil.piloto}
                                        </p>
                                        <div className="flex flex-wrap items-center gap-1">
                                          {renderBanderaRally(pil.pais || 'ARGENTINA')}
                                          <span className="text-[9px] font-wrc text-sky-300 bg-sky-500/10 border border-sky-400/25 px-1.5 py-0.5 rounded">
                                            {pil.categoria || 'GENERAL'}
                                          </span>
                                        </div>
                                      </div>
                                    </div>
                                    <span className="text-[9px] font-wrc text-neutral-400 truncate max-w-[85px] text-right">
                                      {pil.auto || 'RALLY CAR'}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        )}

                        {seccionIzquierdaResultado === 'podio' && (
                          <div className="space-y-3">
                            <div className="flex items-center justify-between border-b border-white/10 pb-1.5">
                              <h3 className="font-wrc text-xs text-[#38bdf8]">
                                PODIOS TOP 3 POR CATEGORÍA
                              </h3>
                              <span className="font-wrc text-[10px] text-neutral-400">
                                {opcionesFiltroCategorias.length} PODIOS
                              </span>
                            </div>

                            {opcionesFiltroCategorias.map((cat) => {
                              const pilotosPodioCat =
                                cat === 'GENERAL'
                                  ? todosClasificadosOrdenados
                                  : todosClasificadosOrdenados.filter(
                                      (p) => String(p.categoria || 'GENERAL').toUpperCase() === cat
                                    );

                              const top3 = pilotosPodioCat.slice(0, 3);
                              const escalones = [
                                { idx: 1, puestoTexto: '2º', etiqueta: '2º PUESTO', altura: 'h-14', borde: 'border-slate-300/40' },
                                { idx: 0, puestoTexto: '1º', etiqueta: '1º PUESTO', altura: 'h-20', borde: 'border-[#38bdf8]' },
                                { idx: 2, puestoTexto: '3º', etiqueta: '3º PUESTO', altura: 'h-11', borde: 'border-amber-500/40' }
                              ];

                              return (
                                <div
                                  key={cat}
                                  className="rounded-xl border border-white/10 bg-neutral-950/75 p-2.5 space-y-2"
                                >
                                  <div className="flex items-center justify-between">
                                    <span className="font-wrc text-[11px] text-[#38bdf8]">{cat}</span>
                                    <span className="font-wrc text-[9px] text-neutral-400">
                                      {pilotosPodioCat.length > 0
                                        ? `${Math.min(3, pilotosPodioCat.length)} DE 3`
                                        : 'VACÍO'}
                                    </span>
                                  </div>

                                  <div className="grid grid-cols-3 gap-1.5 items-end pt-0.5">
                                    {escalones.map(({ idx, puestoTexto, etiqueta, altura, borde }) => {
                                      const pil = top3[idx];
                                      return (
                                        <div key={etiqueta} className="flex flex-col items-center text-center">
                                          {pil ? (
                                            <div className="mb-1 flex flex-col items-center space-y-0.5 w-full">
                                              <img
                                                src={pil.foto || FOTO_DEFAULT_FAMA}
                                                alt={pil.piloto}
                                                className="w-8 h-8 rounded-full object-cover border border-[#38bdf8]/60 bg-neutral-900"
                                              />
                                              <p className="font-wrc text-[9px] text-white truncate w-full px-0.5">
                                                {pil.piloto}
                                              </p>
                                              <div className="scale-[0.82]">
                                                {renderBanderaRally(pil.pais || 'ARGENTINA')}
                                              </div>
                                            </div>
                                          ) : (
                                            <div className="mb-1 flex flex-col items-center justify-center h-[62px] w-full rounded-lg border border-dashed border-white/10 bg-black/30">
                                              <span className="font-wrc text-[9px] text-neutral-500">
                                                VACÍO
                                              </span>
                                            </div>
                                          )}

                                          <div
                                            className={`w-full ${altura} rounded-t-lg border-t border-x ${borde} bg-gradient-to-b from-[#38bdf8]/20 to-neutral-900 flex flex-col items-center justify-center px-1`}
                                          >
                                            <span className="font-wrc text-xs text-white leading-none">
                                              {puestoTexto}
                                            </span>
                                            <span className="font-wrc text-[8px] text-neutral-300 mt-0.5 truncate max-w-full">
                                              {pil ? formatearTiempoRally(pil.tiempoTotalSeg) : 'SIN PILOTO'}
                                            </span>
                                          </div>
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {seccionIzquierdaResultado === 'sanciones' && (
                          <div className="space-y-2">
                            <div className="flex items-center justify-between border-b border-white/10 pb-1.5">
                              <h3 className="font-wrc text-xs text-amber-300">
                                SANCIONES Y PENALIZACIONES
                              </h3>
                              <span className="font-wrc text-[10px] text-neutral-400">
                                {(datosRes.sanciones || []).length} SANCIONES
                              </span>
                            </div>

                            {(datosRes.sanciones || []).length === 0 ? (
                              <div className="rounded-lg border border-dashed border-white/15 bg-neutral-950/50 p-5 text-center text-xs text-neutral-400">
                                No se aplicaron sanciones en este evento.
                              </div>
                            ) : (
                              <div className="space-y-1.5">
                                {(datosRes.sanciones || []).map((sanc, sIdx) => (
                                  <div
                                    key={sanc.id || sIdx}
                                    className="rounded-lg border border-red-500/35 bg-red-950/25 p-2 space-y-0.5"
                                  >
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="font-wrc text-xs text-white truncate">
                                        {sanc.piloto}
                                      </span>
                                      <div className="flex items-center gap-1.5 shrink-0">
                                        <span className="font-mono text-[10px] font-bold text-red-300">
                                          +{sanc.segundos}s
                                        </span>
                                        {esAdminEfectivo && (
                                          <button
                                            type="button"
                                            onClick={() => handleEliminarSancionResultado(evAbierto.id, sanc)}
                                            title="Eliminar sanción"
                                            className="bg-red-900/75 hover:bg-red-700 text-red-100 border border-red-400/40 font-wrc text-[9px] px-1.5 py-0.5 rounded transition cursor-pointer"
                                          >
                                            ELIMINAR
                                          </button>
                                        )}
                                      </div>
                                    </div>
                                    <p className="font-wrc text-[9px] text-[#38bdf8]">
                                      TRAMO: {sanc.tramo || 'GENERAL'}
                                    </p>
                                    <p className="text-[11px] text-red-100/90">
                                      MOTIVO: {sanc.motivo || 'PENALIZACIÓN DE TIEMPO'}
                                    </p>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        )}

                        {seccionIzquierdaResultado === 'records' && (
                          <div className="space-y-2.5">
                            <div className="flex items-center justify-between border-b border-white/10 pb-1.5">
                              <h3 className="font-wrc text-xs text-emerald-400">
                                RÉCORDS Y SCRATCHS
                              </h3>
                              <span className="font-wrc text-[10px] text-neutral-400">
                                {tramosLabels.length} TRAMOS
                              </span>
                            </div>

                            <div className="rounded-lg border border-emerald-400/30 bg-emerald-500/10 p-2 space-y-1">
                              <p className="font-wrc text-[9px] text-emerald-300">
                                MÁS TRAMOS GANADOS
                              </p>
                              {rankingMasTramos.length > 0 ? (
                                <div className="space-y-1">
                                  {rankingMasTramos.map((item, idx) => (
                                    <div
                                      key={item.piloto}
                                      className="flex items-center justify-between gap-1.5 bg-black/40 rounded px-2 py-1"
                                    >
                                      <div className="flex items-center gap-1.5 min-w-0">
                                        <span className="font-wrc text-[11px] text-emerald-300">
                                          #{idx + 1}
                                        </span>
                                        <span className="font-wrc text-[11px] text-white truncate">
                                          {item.piloto}
                                        </span>
                                      </div>
                                      <span className="font-wrc text-[9px] text-emerald-300 shrink-0">
                                        {item.tramosGanados.length}T ({item.tramosGanados.join(', ')})
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              ) : (
                                <p className="text-[11px] text-neutral-300">Sin datos de tramos.</p>
                              )}
                            </div>

                            <div className="space-y-1">
                              <p className="font-wrc text-[9px] text-[#38bdf8]">
                                SCRATCHS POR TRAMO ({filtroCategoriaResultado})
                              </p>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                                {scratchPorIndiceTramo.map((rec, idx) => (
                                  <div
                                    key={rec?.tramo || idx}
                                    className="rounded border border-white/10 bg-neutral-950/80 px-2 py-1 flex items-center justify-between gap-1.5"
                                  >
                                    <div className="min-w-0 leading-tight">
                                      <span className="font-wrc text-[8px] text-neutral-400 block">
                                        {rec?.tramo || `TRAMO ${idx + 1}`}
                                      </span>
                                      <span className="font-wrc text-[10px] text-white truncate block">
                                        {rec?.piloto || 'SIN REGISTRO'}
                                      </span>
                                    </div>
                                    <span className="font-mono text-[9px] font-bold text-emerald-400 shrink-0">
                                      {rec ? formatearTiempoRally(rec.seg ?? rec.tiempoSeg) : '--:--.---'}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </div>

                            {scratchPorCategoria.length > 0 && (
                              <div className="space-y-1.5 pt-0.5">
                                <p className="font-wrc text-[9px] text-sky-300">
                                  SCRATCHS POR CATEGORÍA
                                </p>
                                {scratchPorCategoria.map((grupo) => (
                                  <div
                                    key={grupo.categoria}
                                    className="rounded-lg border border-white/10 bg-neutral-950/75 p-2 space-y-1"
                                  >
                                    <span className="font-wrc text-[10px] text-[#38bdf8] block">
                                      {grupo.categoria}
                                    </span>
                                    {grupo.tramos.length === 0 ? (
                                      <span className="text-[10px] text-neutral-500">Sin pilotos</span>
                                    ) : (
                                      grupo.tramos.map((tr) => (
                                        <div
                                          key={`${grupo.categoria}-${tr.tramo}`}
                                          className="flex items-center justify-between text-[9px] font-mono text-neutral-200"
                                        >
                                          <span className="font-wrc text-neutral-400">{tr.tramo}:</span>
                                          <span className="font-wrc text-white truncate mx-1">{tr.piloto}</span>
                                          <span className="text-emerald-400 font-bold">
                                            {formatearTiempoRally(tr.seg)}
                                          </span>
                                        </div>
                                      ))
                                    )}
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="lg:col-span-8 space-y-3">
                      <div className="rounded-xl border border-[#38bdf8]/40 bg-[#0d1420]/95 shadow-xl">
                        <div className="px-4 py-2.5 bg-white/[0.04] border-b border-white/10 rounded-t-xl flex flex-wrap items-center justify-between gap-2 relative z-20">
                          <div>
                            <h3 className="font-wrc text-sm sm:text-base text-white">
                              TABLA DE TIEMPO —{' '}
                              <span className="text-[#38bdf8]">{filtroCategoriaResultado}</span>
                            </h3>
                            <p className="text-[10px] text-neutral-400">
                              Tiempos por tramo seguidos de la sumatoria total general ({modoFuenteResultado}).
                            </p>
                          </div>

                          <div className="relative z-30">
                            <button
                              type="button"
                              onClick={() => setMenuCategoriasResultadoAbierto(!menuCategoriasResultadoAbierto)}
                              className="bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-wrc text-[11px] font-black px-3.5 py-1.5 rounded-lg transition cursor-pointer flex items-center gap-1.5"
                            >
                              <span>CATEGORÍAS ({filtroCategoriaResultado})</span>
                              <span>▾</span>
                            </button>

                            {menuCategoriasResultadoAbierto && (
                              <div className="absolute right-0 mt-1.5 min-w-[200px] rounded-xl bg-neutral-950 border border-[#38bdf8]/50 shadow-2xl py-1.5 z-50">
                                {opcionesFiltroCategorias.map((cat) => (
                                  <button
                                    key={cat}
                                    type="button"
                                    onClick={() => {
                                      setFiltroCategoriaResultado(cat);
                                      setMenuCategoriasResultadoAbierto(false);
                                    }}
                                    className={`w-full text-left px-3.5 py-2 font-wrc text-[11px] whitespace-nowrap transition cursor-pointer flex items-center justify-between gap-2 ${
                                      filtroCategoriaResultado === cat
                                        ? 'bg-[#38bdf8]/20 text-[#38bdf8] font-black'
                                        : 'text-white hover:bg-white/10'
                                    }`}
                                  >
                                    <span>{cat === 'GENERAL' ? 'GENERAL (TODOS)' : cat}</span>
                                    {filtroCategoriaResultado === cat && <span>✓</span>}
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="overflow-x-auto scroll-sutil-panel rounded-b-xl">
                          <table className="w-full text-left border-collapse text-[11px]">
                            <thead>
                              <tr className="border-b border-white/10 text-[10px] font-wrc text-neutral-400 bg-black/45">
                                <th className="py-2 px-2">POS</th>
                                <th className="py-2 px-2">PILOTO</th>
                                <th className="py-2 px-1.5">CAT.</th>
                                <th className="py-2 px-1.5">AUTO</th>
                                {tramosLabels.map((tr, idx) => (
                                  <th key={tr} className="py-2 px-1.5 text-right font-mono text-sky-300">
                                    T{idx + 1}
                                  </th>
                                ))}
                                <th className="py-2 px-1.5 text-right">PEN.</th>
                                <th className="py-2 px-2 text-right text-[#38bdf8]">TOTAL GENERAL</th>
                                <th className="py-2 px-2 text-right">DIF 1º</th>
                                {esAdminEfectivo && <th className="py-2 px-2 text-right">ADMIN</th>}
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-white/[0.07]">
                              {filasFiltradasCategoria.length === 0 ? (
                                <tr>
                                  <td
                                    colSpan={7 + tramosLabels.length + (esAdminEfectivo ? 1 : 0)}
                                    className="px-4 py-8 text-center text-xs text-neutral-400 font-wrc"
                                  >
                                    NO HAY PILOTOS EN ESTA CATEGORÍA.
                                  </td>
                                </tr>
                              ) : (
                                filasFiltradasCategoria.map((fila, idx) => {
                                  const difPrimero = idx === 0 ? 0 : fila.tiempoTotalSeg - mejorTiempoReferencia;
                                  const penSeg = parseFloat(fila.penalizacionSeg) || 0;

                                  return (
                                    <tr key={fila.id || idx} className="hover:bg-white/[0.04] transition">
                                      <td className="py-2 px-2 font-mono text-[11px] font-black text-[#38bdf8]">
                                        #{idx + 1}
                                      </td>
                                      <td className="py-2 px-2">
                                        <div className="flex items-center gap-1.5">
                                          <img
                                            src={fila.foto || FOTO_DEFAULT_FAMA}
                                            alt={fila.piloto}
                                            className="w-5 h-5 rounded-full object-cover border border-white/15 shrink-0"
                                          />
                                          <span className="whitespace-nowrap font-wrc text-[11px] text-white">
                                            {fila.piloto}
                                          </span>
                                        </div>
                                      </td>
                                      <td className="whitespace-nowrap py-2 px-1.5 text-[10px] font-wrc text-neutral-300">
                                        {fila.categoria || 'GENERAL'}
                                      </td>
                                      <td className="whitespace-nowrap py-2 px-1.5 text-[10px] text-neutral-300">
                                        {fila.auto || '-'}
                                      </td>
                                      {tramosLabels.map((tr, tIdx) => {
                                        const segTramo = fila.tramosArr?.[tIdx];
                                        const mejorTramoSeg = scratchPorIndiceTramo[tIdx]?.seg;
                                        const esScratch =
                                          typeof segTramo === 'number' &&
                                          !Number.isNaN(segTramo) &&
                                          typeof mejorTramoSeg === 'number' &&
                                          Math.abs(segTramo - mejorTramoSeg) < 0.0001;

                                        return (
                                          <td
                                            key={tr}
                                            className={`whitespace-nowrap py-2 px-1.5 text-right font-mono text-[10px] ${
                                              esScratch
                                                ? 'bg-emerald-400/10 font-extrabold text-emerald-400'
                                                : 'text-neutral-300'
                                            }`}
                                          >
                                            {esAdminEfectivo ? (
                                              <input
                                                type="text"
                                                defaultValue={
                                                  typeof segTramo === 'number' && !Number.isNaN(segTramo)
                                                    ? formatearTiempoRally(segTramo)
                                                    : ''
                                                }
                                                onBlur={(e) =>
                                                  handleEditarTramoPiloto(evAbierto.id, fila.id, tIdx, e.target.value)
                                                }
                                                className="w-16 bg-neutral-950 border border-white/15 rounded px-1 py-0.5 text-right font-mono text-[10px] text-white focus:border-[#38bdf8] outline-none"
                                              />
                                            ) : typeof segTramo === 'number' && !Number.isNaN(segTramo) ? (
                                              formatearTiempoRally(segTramo)
                                            ) : (
                                              '--:--.---'
                                            )}
                                          </td>
                                        );
                                      })}
                                      <td className="whitespace-nowrap py-2 px-1.5 text-right font-mono text-[10px]">
                                        {penSeg > 0 ? (
                                          <span className="text-red-400 font-bold">+{penSeg}s</span>
                                        ) : (
                                          <span className="text-neutral-500">0s</span>
                                        )}
                                      </td>
                                      <td className="whitespace-nowrap py-2 px-2 text-right font-mono text-[11px] font-black text-[#38bdf8]">
                                        {formatearTiempoRally(fila.tiempoTotalSeg)}
                                      </td>
                                      <td className="whitespace-nowrap py-2 px-2 text-right font-mono text-[10px] text-neutral-400">
                                        {idx === 0 ? '-' : `+${formatearTiempoRally(difPrimero)}`}
                                      </td>
                                      {esAdminEfectivo && (
                                        <td className="whitespace-nowrap py-2 px-2 text-right">
                                          <div className="inline-flex items-center gap-1">
                                            <button
                                              type="button"
                                              onClick={() => handleAjustarPenalizacionRapida(evAbierto.id, fila.id, 5)}
                                              className="bg-red-500/20 hover:bg-red-500/35 text-red-300 border border-red-500/40 font-mono text-[9px] px-1.5 py-0.5 rounded cursor-pointer"
                                            >
                                              +5s
                                            </button>
                                            <button
                                              type="button"
                                              onClick={() => handleAjustarPenalizacionRapida(evAbierto.id, fila.id, 10)}
                                              className="bg-red-500/20 hover:bg-red-500/35 text-red-300 border border-red-500/40 font-mono text-[9px] px-1.5 py-0.5 rounded cursor-pointer"
                                            >
                                              +10s
                                            </button>
                                            {penSeg > 0 && (
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  handleAjustarPenalizacionRapida(evAbierto.id, fila.id, -penSeg)
                                                }
                                                className="bg-neutral-800 hover:bg-neutral-700 text-neutral-200 border border-white/15 font-mono text-[9px] px-1.5 py-0.5 rounded cursor-pointer"
                                              >
                                                0s
                                              </button>
                                            )}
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
                      </div>
                    </div>
                  </div>
                </section>
              );
            })() : (
              <div className="w-full max-w-6xl mx-auto space-y-4">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-2">
                  <div>
                    <h2 className="font-wrc text-xl md:text-2xl text-[#38bdf8] tracking-wide">
                      RESULTADOS DE EVENTOS FINALIZADOS
                    </h2>
                    <p className="text-neutral-300 text-[11px] font-wrc">
                      SELECCIONÁ UN EVENTO FINALIZADO PARA VER SU CLASIFICACIÓN POR TRAMOS, PODIO, RÉCORDS Y SANCIONES.
                    </p>
                  </div>
                  {esAdminEfectivo && (
                    <span className="text-[10px] font-wrc px-2.5 py-1 rounded-full bg-[#38bdf8]/15 border border-[#38bdf8]/40 text-[#38bdf8]">
                      ⚙️ MODO ADMIN ACTIVO
                    </span>
                  )}
                </div>

                {eventosFinalizados.length === 0 ? (
                  <div className="bg-neutral-900/60 border border-white/10 rounded-xl p-6 text-center space-y-1">
                    <p className="font-wrc text-xs text-neutral-300">
                      NO HAY EVENTOS FINALIZADOS TODAVÍA.
                    </p>
                    <p className="text-[11px] text-neutral-400 normal-case">
                      {esAdminEfectivo
                        ? 'Andá a la pestaña EVENTOS y tocá "FINALIZAR EVENTO" para enviarlo automáticamente acá.'
                        : 'Cuando finalice un evento oficial, su tarjeta aparecerá aquí con el botón "VER RESULTADO".'}
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                    {eventosFinalizados.map((ev) => {
                      const nombreCamp = obtenerNombreCampeonato(ev.campeonato_id);
                      const datosEvRes = resultadosEventos[String(ev.id)];
                      const cantidadPilotosRes = datosEvRes?.clasificacion?.length || 0;

                      return (
                        <div
                          key={ev.id}
                          className="bg-neutral-900/65 backdrop-blur-md border border-white/15 rounded-xl overflow-hidden shadow-lg flex flex-col justify-between"
                        >
                          <div>
                            <div className="relative h-32 bg-neutral-950 overflow-hidden">
                              <img
                                src={obtenerImagenEvento(ev, imagenesEventosLocales)}
                                alt={ev.titulo}
                                className="w-full h-full object-cover"
                              />
                              <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />
                              <div className="absolute top-2 left-2 flex flex-wrap gap-1.5">
                                {renderBanderaRally(extraerPaisEvento(ev))}
                                <span className="bg-black/80 text-[#38bdf8] border border-[#38bdf8]/35 font-wrc text-[9px] px-2 py-0.5 rounded">
                                  {nombreCamp
                                    ? `${nombreCamp}${ev.numero_fecha ? ` • F${ev.numero_fecha}` : ''}`
                                    : 'FINALIZADO'}
                                </span>
                              </div>
                              <div className="absolute bottom-2 left-3 right-3">
                                <h3 className="font-wrc text-base text-white truncate">{ev.titulo}</h3>
                                <p className="text-[10px] font-wrc text-sky-300">
                                  {ev.fecha} {ev.horario ? `• ${ev.horario}` : ''}
                                </p>
                              </div>
                            </div>

                            <div className="p-3 space-y-1.5">
                              {ev.categorias && (
                                <p className="text-[11px] font-wrc text-neutral-300 truncate">
                                  CATEGORÍAS: {ev.categorias}
                                </p>
                              )}
                              <p className="text-[10px] font-wrc text-[#38bdf8]">
                                PILOTOS CLASIFICADOS ({cantidadPilotosRes})
                              </p>
                            </div>
                          </div>

                          <div className="p-3 pt-0">
                            <button
                              type="button"
                              onClick={() => abrirVistaResultadoEvento(ev)}
                              className="w-full bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-wrc text-[11px] font-black py-1.5 rounded-lg transition cursor-pointer"
                            >
                              VER RESULTADO
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {pestanaActiva === 'livetiming' && usuario && (
          <div className="space-y-4 w-full max-w-6xl mx-auto">
            <LiveTiming
              esAdmin={esAdminEfectivo}
              usuario={usuario}
              perfil={perfil}
              eventos={eventos}
              inscripciones={inscripciones}
            />
          </div>
        )}

        {pestanaActiva === 'eventos' && usuario && (
          <div className="space-y-4 w-full max-w-6xl mx-auto">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
              <div>
                <h2 className="font-wrc text-xl md:text-2xl text-[#38bdf8] tracking-wide">
                  EVENTOS DEL EQUIPO
                </h2>
                <p className="text-neutral-300 text-[11px] font-wrc">
                  CONVOCATORIAS, RALLIES Y COMPETENCIAS OFICIALES DE ESPÍNDOLA COMPETICIÓN
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {campeonatosDisponibles.length > 0 && (
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setMenuCampeonatoEventosAbierto(!menuCampeonatoEventosAbierto)}
                      className={`px-3.5 py-1.5 rounded-full font-wrc text-xs transition cursor-pointer flex items-center gap-1.5 border ${
                        filtroCampeonatoEvento !== 'TODOS'
                          ? 'bg-[#38bdf8] text-slate-950 border-[#38bdf8] font-black'
                          : 'bg-neutral-900/70 text-white border-white/20 hover:border-[#38bdf8]/60'
                      }`}
                    >
                      <span>{etiquetaFiltroCampeonatoActual}</span>
                      <span>▾</span>
                    </button>

                    {menuCampeonatoEventosAbierto && (
                      <div className="absolute right-0 mt-1.5 min-w-[210px] rounded-xl bg-neutral-950 border border-[#38bdf8]/45 shadow-2xl py-1.5 z-40">
                        <button
                          type="button"
                          onClick={() => {
                            setFiltroCampeonatoEvento('TODOS');
                            setMenuCampeonatoEventosAbierto(false);
                          }}
                          className={`w-full text-left px-3.5 py-2 font-wrc text-[11px] transition cursor-pointer flex items-center justify-between ${
                            filtroCampeonatoEvento === 'TODOS'
                              ? 'bg-[#38bdf8]/20 text-[#38bdf8] font-black'
                              : 'text-white hover:bg-white/10'
                          }`}
                        >
                          <span>TODOS LOS CAMPEONATOS</span>
                          {filtroCampeonatoEvento === 'TODOS' && <span>✓</span>}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setFiltroCampeonatoEvento('SIN_CAMPEONATO');
                            setMenuCampeonatoEventosAbierto(false);
                          }}
                          className={`w-full text-left px-3.5 py-2 font-wrc text-[11px] transition cursor-pointer flex items-center justify-between ${
                            filtroCampeonatoEvento === 'SIN_CAMPEONATO'
                              ? 'bg-[#38bdf8]/20 text-[#38bdf8] font-black'
                              : 'text-white hover:bg-white/10'
                          }`}
                        >
                          <span>EVENTOS SUELTOS</span>
                          {filtroCampeonatoEvento === 'SIN_CAMPEONATO' && <span>✓</span>}
                        </button>
                        {campeonatosDisponibles.map((camp) => (
                          <button
                            key={camp.id}
                            type="button"
                            onClick={() => {
                              setFiltroCampeonatoEvento(String(camp.id));
                              setMenuCampeonatoEventosAbierto(false);
                            }}
                            className={`w-full text-left px-3.5 py-2 font-wrc text-[11px] transition cursor-pointer flex items-center justify-between ${
                              String(filtroCampeonatoEvento) === String(camp.id)
                                ? 'bg-[#38bdf8]/20 text-[#38bdf8] font-black'
                                : 'text-white hover:bg-white/10'
                            }`}
                          >
                            <span>{camp.nombre}</span>
                            {String(filtroCampeonatoEvento) === String(camp.id) && <span>✓</span>}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setSubVistaEventos('activos')}
                  className={`px-3.5 py-1.5 rounded-full font-wrc text-xs transition cursor-pointer ${
                    subVistaEventos === 'activos'
                      ? 'bg-[#38bdf8] text-slate-950 font-black'
                      : 'bg-neutral-900/70 text-white border border-white/20 hover:border-[#38bdf8]/60'
                  }`}
                >
                  EVENTOS ACTIVOS ({eventosActivos.length})
                </button>
                <button
                  type="button"
                  onClick={() => setSubVistaEventos('archivados')}
                  className={`px-3.5 py-1.5 rounded-full font-wrc text-xs transition cursor-pointer ${
                    subVistaEventos === 'archivados'
                      ? 'bg-[#38bdf8] text-slate-950 font-black'
                      : 'bg-neutral-900/70 text-white border border-white/20 hover:border-[#38bdf8]/60'
                  }`}
                >
                  ARCHIVADOS ({eventosArchivados.length})
                </button>
              </div>
            </div>

            {esAdminEfectivo && (
              formEvento
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {eventosFiltrados.map((ev) => {
                const nombreCamp = obtenerNombreCampeonato(ev.campeonato_id);
                const estaArchivado = Number(ev.archivado) === 1;
                const finalizado = esEventoFinalizado(ev);
                const miSteam = String(perfil?.steam_id || '').trim();
                const estaInscripto = Boolean(usuario) && inscripciones.some(
                  (ins) =>
                    String(ins.evento_id) === String(ev.id) &&
                    ((miSteam && String(ins.steam_id || '').trim() === miSteam) ||
                      String(ins.nombre_piloto || '').trim().toUpperCase() === nombrePilotoActualNormalizado)
                );

                return (
                  <div
                    key={ev.id}
                    className="bg-neutral-900/65 backdrop-blur-md border border-white/15 rounded-xl overflow-hidden shadow-lg flex flex-col justify-between"
                  >
                    <div>
                      <div className="relative h-32 bg-neutral-950 overflow-hidden">
                        <img
                          src={obtenerImagenEvento(ev, imagenesEventosLocales)}
                          alt={ev.titulo}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />
                        <div className="absolute top-2 left-2 flex flex-wrap gap-1.5">
                          {estaInscripto && (
                            <span className="bg-[#38bdf8] text-slate-950 font-wrc text-[9px] font-black px-2 py-0.5 rounded">
                              ✓ INSCRIPTO
                            </span>
                          )}
                          {nombreCamp && (
                            <span className="bg-black/80 text-[#38bdf8] border border-[#38bdf8]/35 font-wrc text-[9px] px-2 py-0.5 rounded">
                              {nombreCamp}{ev.numero_fecha ? ` • F${ev.numero_fecha}` : ''}
                            </span>
                          )}
                          {finalizado && (
                            <span className="bg-emerald-500 text-slate-950 font-wrc text-[9px] font-black px-2 py-0.5 rounded">
                              FINALIZADO
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="p-3">
                        <h3 className="font-wrc text-base text-white truncate">{ev.titulo}</h3>
                      </div>
                    </div>

                    <div className="p-3 pt-0 flex flex-wrap items-center gap-1.5">
                      {estaInscripto ? (
                        <button
                          type="button"
                          onClick={() => handleAbrirTiemposEvento(ev)}
                          className="flex-1 bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-wrc text-[11px] font-black py-1.5 rounded-lg transition cursor-pointer"
                        >
                          TIEMPOS
                        </button>
                      ) : !estaArchivado && !finalizado && (
                        <button
                          type="button"
                          onClick={() => abrirModalEvento(ev)}
                          className="flex-1 bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-wrc text-[11px] font-black py-1.5 rounded-lg transition cursor-pointer"
                        >
                          INSCRIBIRSE
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => setEventoListaModal(ev)}
                        className="bg-sky-950/80 hover:bg-sky-900 text-sky-200 border border-sky-400/40 font-wrc text-[10px] font-black px-2.5 py-1.5 rounded-lg transition cursor-pointer"
                      >
                        MÁS INFORMACIÓN
                      </button>

                      {esAdmin && !estaInscripto && (
                        <button
                          type="button"
                          onClick={() => handleAbrirTiemposEvento(ev)}
                          className="bg-amber-950/60 text-amber-200 border border-amber-500/40 font-wrc text-[10px] px-2 py-1.5 rounded-lg cursor-pointer"
                        >
                          TIEMPOS (ADMIN)
                        </button>
                      )}

                      {finalizado && (
                        <button
                          type="button"
                          onClick={() => handleVerTiemposEvento(ev)}
                          className="flex-1 bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-wrc text-[11px] font-black py-1.5 rounded-lg transition cursor-pointer"
                        >
                          VER RESULTADO
                        </button>
                      )}

                      {esAdminEfectivo && (
                        <>
                          {!estaArchivado && !finalizado && (
                            <button
                              type="button"
                              onClick={() => handleFinalizarEvento(ev)}
                              className="bg-emerald-500/20 hover:bg-emerald-500/35 text-emerald-300 border border-emerald-400/50 font-wrc text-[10px] px-2 py-1.5 rounded-lg transition cursor-pointer"
                            >
                              FINALIZAR EVENTO
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => abrirEditarEvento(ev)}
                            className="bg-neutral-800 hover:bg-neutral-700 text-[#38bdf8] border border-white/15 font-wrc text-[10px] px-2 py-1.5 rounded-lg transition cursor-pointer"
                          >
                            EDITAR
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleArchivarEvento(ev)}
                            className="bg-neutral-800 hover:bg-neutral-700 text-amber-300 border border-white/15 font-wrc text-[10px] px-2 py-1.5 rounded-lg transition cursor-pointer"
                          >
                            {estaArchivado ? 'ACTIVAR' : 'ARCHIVAR'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleEliminarEvento(ev.id)}
                            className="bg-red-950/80 hover:bg-red-900 text-red-300 border border-red-500/40 font-wrc text-[10px] px-2 py-1.5 rounded-lg transition cursor-pointer"
                          >
                            ✕
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {pestanaActiva === 'campeonato' && usuario && (
          <div className="space-y-4 w-full max-w-6xl mx-auto">
            <Campeonatos
              esAdmin={esAdminEfectivo}
              usuario={usuario}
              perfil={perfil}
              eventos={eventos}
              inscripciones={inscripciones}
            />
          </div>
        )}

        {pestanaActiva === 'calendario' && usuario && (
          <div className="space-y-4 w-full max-w-6xl mx-auto">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
              <div>
                <h2 className="font-wrc text-xl md:text-2xl text-[#38bdf8] tracking-wide">
                  {subVistaCalendario === 'mensual' ? 'CALENDARIO DE CARRERAS' : 'CALENDARIO DE COMPETENCIA'}
                </h2>
                <p className="text-neutral-300 text-[11px] font-wrc">
                  {subVistaCalendario === 'mensual'
                    ? 'NAVEGÁ POR LOS MESES DEL 2027 EN ADELANTE Y CONFIRMÁ TU PARTICIPACIÓN.'
                    : 'FECHAS OFICIALES Y CRONOGRAMA MENSUAL DEL EQUIPO'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {subVistaCalendario === 'mensual' && (
                  <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-black/60 border border-white/20">
                    <button
                      type="button"
                      onClick={() => cambiarMes(-1)}
                      className="text-[#38bdf8] hover:text-white font-wrc text-[11px] cursor-pointer"
                    >
                      ◄ ANTERIOR
                    </button>
                    <span className="font-wrc text-xs text-white px-2">
                      {nombresMeses[fechaActualCalendario.getMonth()]} {fechaActualCalendario.getFullYear()}
                    </span>
                    <button
                      type="button"
                      onClick={() => cambiarMes(1)}
                      className="text-[#38bdf8] hover:text-white font-wrc text-[11px] cursor-pointer"
                    >
                      SIGUIENTE ►
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setSubVistaCalendario('oficial')}
                  className={`px-3.5 py-1.5 rounded-full font-wrc text-xs transition cursor-pointer ${
                    subVistaCalendario === 'oficial'
                      ? 'bg-[#38bdf8] text-slate-950 font-black'
                      : 'bg-neutral-900/70 text-white border border-white/20'
                  }`}
                >
                  CALENDARIO OFICIAL
                </button>
                <button
                  type="button"
                  onClick={() => setSubVistaCalendario('mensual')}
                  className={`px-3.5 py-1.5 rounded-full font-wrc text-xs transition cursor-pointer ${
                    subVistaCalendario === 'mensual'
                      ? 'bg-[#38bdf8] text-slate-950 font-black'
                      : 'bg-neutral-900/70 text-white border border-white/20'
                  }`}
                >
                  VISTA MENSUAL
                </button>
              </div>
            </div>

            {subVistaCalendario === 'oficial' ? (
              <div className="space-y-4">
                {esAdminEfectivo && (
                  formCarrera
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                  {carrerasOficiales.map((carrera) => {
                    const { pais, descripcionLimpia } = extraerPaisYDescripcionCarrera(carrera);
                    const horarioInfo = convertirHorarioDesdeArgentina(carrera.fecha, carrera.horario);
                    const participantesDeCarrera = participacionesOficiales.filter(
                      (p) => String(p.carrera_id) === String(carrera.id)
                    );
                    const yoParticipo = participantesDeCarrera.some(
                      (p) => String(p.piloto_nombre || '').trim().toUpperCase() === nombrePilotoActualNormalizado
                    );

                    return (
                      <div
                        key={carrera.id}
                        className="bg-neutral-900/65 backdrop-blur-md border border-white/15 rounded-xl overflow-hidden shadow-lg flex flex-col justify-between"
                      >
                        <div>
                          <div className="relative h-32 bg-neutral-950 overflow-hidden">
                            <img
                              src={normalizarUrlImagen(carrera.imagen_url) || '/FondoTaller.png'}
                              alt={carrera.titulo}
                              className="w-full h-full object-cover"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />
                            <div className="absolute top-2 left-2 flex gap-1.5">
                              {renderBanderaRally(pais)}
                              {carrera.subtitulo && (
                                <span className="bg-black/80 text-[#38bdf8] border border-[#38bdf8]/35 font-wrc text-[9px] px-2 py-0.5 rounded">
                                  {carrera.subtitulo}
                                </span>
                              )}
                            </div>
                            <div className="absolute bottom-2 left-3 right-3">
                              <h3 className="font-wrc text-base text-white truncate">{carrera.titulo}</h3>
                              <p className="text-[10px] font-wrc text-sky-300">
                                {carrera.fecha} • {horarioInfo.horaConvertida}
                                {!horarioInfo.esMismaHora && (
                                  <span className="text-neutral-400 ml-1">({horarioInfo.horaArgentina} ARG)</span>
                                )}
                              </p>
                            </div>
                          </div>

                          <div className="p-3 space-y-1.5">
                            {descripcionLimpia && (
                              <p className="text-[11px] font-wrc text-neutral-300 truncate">
                                {descripcionLimpia}
                              </p>
                            )}
                            <button
                              type="button"
                              onClick={() => setCarreraParticipantesModal(carrera)}
                              className="text-[10px] font-wrc text-[#38bdf8] hover:underline cursor-pointer"
                            >
                              VER PILOTOS ANOTADOS ({participantesDeCarrera.length})
                            </button>
                          </div>
                        </div>

                        <div className="p-3 pt-0 flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleToggleParticipoOficial(carrera)}
                            className={`flex-1 font-wrc text-[11px] font-black py-1.5 rounded-lg transition cursor-pointer ${
                              yoParticipo
                                ? 'bg-emerald-500 text-slate-950'
                                : 'bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950'
                            }`}
                          >
                            {yoParticipo ? '✓ PARTICIPANDO' : 'PARTICIPO'}
                          </button>

                          {esAdminEfectivo && (
                            <>
                              <button
                                type="button"
                                onClick={() => abrirEditarCarreraOficial(carrera)}
                                className="bg-neutral-800 hover:bg-neutral-700 text-[#38bdf8] border border-white/15 font-wrc text-[10px] px-2 py-1.5 rounded-lg transition cursor-pointer"
                              >
                                EDITAR
                              </button>
                              <button
                                type="button"
                                onClick={() => handleEliminarCarreraOficial(carrera.id)}
                                className="bg-red-950/80 hover:bg-red-900 text-red-300 border border-red-500/40 font-wrc text-[10px] px-2 py-1.5 rounded-lg transition cursor-pointer"
                              >
                                ✕
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="max-w-3xl mx-auto space-y-3">
                {esAdminEfectivo && (
                  formCalendario
                )}

                <div className="bg-[#070b12]/80 backdrop-blur-md border border-white/15 rounded-2xl p-3.5 shadow-2xl space-y-2">
                  <div className="grid grid-cols-7 gap-1.5 text-center font-wrc text-[10px] text-[#38bdf8]">
                    {['LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB', 'DOM'].map((d) => (
                      <div key={d} className="py-1">{d}</div>
                    ))}
                  </div>

                  <div className="grid grid-cols-7 gap-1.5">
                    {obtenerDiasDelMes().map((celda, idx) => {
                      if (!celda) {
                        return <div key={`empty-${idx}`} className="h-14 sm:h-16 rounded-lg bg-black/25" />;
                      }
                      const tieneEvento = celda.eventos && celda.eventos.length > 0;
                      return (
                        <div
                          key={celda.fecha}
                          onClick={() => {
                            if (tieneEvento) {
                              const evDia = celda.eventos[0];
                              setDiaSeleccionadoModal(evDia);
                              cargarAsistentesCalendario(evDia.id);
                            }
                          }}
                          className={`h-14 sm:h-16 rounded-lg p-1.5 border flex flex-col justify-between transition ${
                            tieneEvento
                              ? 'bg-[#38bdf8]/15 border-[#38bdf8] cursor-pointer hover:bg-[#38bdf8]/25 shadow-[0_0_12px_rgba(56,189,248,0.2)]'
                              : 'bg-black/45 border-white/10'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className={`font-wrc text-[11px] ${tieneEvento ? 'text-[#38bdf8]' : 'text-neutral-300'}`}>
                              {celda.dia}
                            </span>
                            {esAdminEfectivo && tieneEvento && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleEliminarCalendario(celda.eventos[0].id);
                                }}
                                className="text-red-400 hover:text-red-200 text-[9px] cursor-pointer"
                              >
                                ✕
                              </button>
                            )}
                          </div>
                          <div className="space-y-0.5 overflow-hidden">
                            {celda.eventos.map((item) => (
                              <div
                                key={item.id}
                                className="bg-[#38bdf8]/20 border border-[#38bdf8]/40 text-white font-wrc text-[8px] px-1 py-0.5 rounded truncate"
                              >
                                {item.titulo}
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {pestanaActiva === 'fama' && (
          <div className="space-y-6 w-full max-w-6xl mx-auto">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
              <div>
                <h2 className="font-wrc text-2xl md:text-3xl text-[#38bdf8] tracking-wide leading-none">
                  SALÓN DE LA FAMA
                </h2>
                <p className="text-neutral-200 text-[11px] font-wrc mt-1 tracking-wider">
                  CAMPEONES Y PILOTOS HISTÓRICOS
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {hallFama.length > 0 && (
                  <div className="relative">
                    <button
                      type="button"
                      disabled={Boolean(descargandoFamaFormato)}
                      onClick={() => setMenuDescargasFamaAbierto((prev) => !prev)}
                      className="bg-[#38bdf8] hover:bg-[#7dd3fc] disabled:opacity-60 text-slate-950 font-wrc text-xs font-black px-5 py-2 rounded-full transition cursor-pointer shadow-lg shadow-[#38bdf8]/20 flex items-center gap-2"
                    >
                      <span>
                        {descargandoFamaFormato
                          ? `GENERANDO ${descargandoFamaFormato}...`
                          : 'DESCARGAR'}
                      </span>
                      <span className="text-[10px]">
                        {menuDescargasFamaAbierto ? '▲' : '▼'}
                      </span>
                    </button>

                    {menuDescargasFamaAbierto && (
                      <div className="absolute right-0 mt-2 w-52 rounded-xl bg-[#08101c]/95 backdrop-blur-xl border border-[#38bdf8]/40 shadow-2xl p-1.5 flex flex-col gap-1 z-40">
                        <button
                          type="button"
                          disabled={Boolean(descargandoFamaFormato)}
                          onClick={() => {
                            setMenuDescargasFamaAbierto(false);
                            handleDescargarSalonFamaPng('16:9');
                          }}
                          className="w-full text-left px-3 py-2 rounded-lg hover:bg-[#38bdf8] text-white hover:text-slate-950 font-wrc text-xs font-black transition cursor-pointer flex items-center justify-between"
                        >
                          <span>16:9 PNG (HORIZONTAL)</span>
                          <span>🖼️</span>
                        </button>

                        <button
                          type="button"
                          disabled={Boolean(descargandoFamaFormato)}
                          onClick={() => {
                            setMenuDescargasFamaAbierto(false);
                            handleDescargarSalonFamaPng('9:16');
                          }}
                          className="w-full text-left px-3 py-2 rounded-lg hover:bg-[#38bdf8] text-white hover:text-slate-950 font-wrc text-xs font-black transition cursor-pointer flex items-center justify-between"
                        >
                          <span>9:16 PNG (HISTORIA)</span>
                          <span>📱</span>
                        </button>
                      </div>
                    )}
                  </div>
                )}

                <div className="rounded-xl bg-[#070b12]/90 backdrop-blur-md border border-[#38bdf8]/35 px-4 py-1.5 text-right shadow-lg">
                  <span className="block font-wrc text-[9px] tracking-widest text-neutral-400">
                    CAMPEONATOS EN TOTAL
                  </span>
                  <div className="flex items-center justify-end gap-1.5 font-wrc text-sm md:text-base font-black text-[#38bdf8] leading-tight">
                    <span>
                      {totalCampeonatosEquipo} {totalCampeonatosEquipo === 1 ? 'TÍTULO' : 'TÍTULOS'}
                    </span>
                    <span>🏆</span>
                  </div>
                </div>
              </div>
            </div>

            {esAdminEfectivo && (
              formFama
            )}

            {hallFama.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-5 items-end pt-4">
                {[
                  {
                    piloto: hallFama[1],
                    puestoLabel: '🥈 2º PUESTO',
                    badgeClass: 'bg-slate-200 text-slate-900 shadow-md',
                    cardClass:
                      'order-2 md:order-1 bg-[#080c14]/90 border border-white/15 md:min-h-[250px]',
                    avatarClass: 'w-20 h-20 border-2 border-slate-200/80',
                    nameClass: 'text-xl text-white',
                    titulosLabel: 'TÍTULOS:',
                    titulosBoxClass:
                      'bg-black/65 border border-white/15 px-3.5 py-1.5 rounded-lg text-xs text-white'
                  },
                  {
                    piloto: hallFama[0],
                    puestoLabel: '🥇 1º PUESTO',
                    badgeClass: 'bg-[#38bdf8] text-slate-950 shadow-lg shadow-[#38bdf8]/30',
                    cardClass:
                      'order-1 md:order-2 bg-gradient-to-b from-[#0d1f33]/95 via-[#09121e]/95 to-[#060a12]/95 border-2 border-[#38bdf8] md:min-h-[290px] shadow-[0_0_35px_rgba(56,189,248,0.22)]',
                    avatarClass: 'w-24 h-24 border-2 border-[#38bdf8]',
                    nameClass: 'text-2xl text-[#38bdf8]',
                    titulosLabel: 'TÍTULOS ABSOLUTOS:',
                    titulosBoxClass:
                      'bg-black/75 border border-[#38bdf8]/45 px-4 py-1.5 rounded-lg text-xs text-white'
                  },
                  {
                    piloto: hallFama[2],
                    puestoLabel: '🥉 3º PUESTO',
                    badgeClass: 'bg-amber-500 text-slate-950 shadow-md',
                    cardClass:
                      'order-3 md:order-3 bg-[#080c14]/90 border border-white/15 md:min-h-[250px]',
                    avatarClass: 'w-20 h-20 border-2 border-amber-500/80',
                    nameClass: 'text-xl text-white',
                    titulosLabel: 'TÍTULOS:',
                    titulosBoxClass:
                      'bg-black/65 border border-white/15 px-3.5 py-1.5 rounded-lg text-xs text-white'
                  }
                ].map((slot) => {
                  if (!slot.piloto) return null;
                  const p = slot.piloto;
                  const ubicacion = obtenerUbicacionFama(p);
                  const isoPais = resolverCodigoIsoPais(ubicacion.pais);

                  return (
                    <div
                      key={p.id}
                      className={`relative rounded-2xl p-6 pt-7 flex flex-col items-center justify-center text-center backdrop-blur-md transition ${slot.cardClass}`}
                    >
                      <span
                        className={`absolute -top-3.5 left-1/2 -translate-x-1/2 font-wrc text-[11px] font-black px-3.5 py-1 rounded-full tracking-wider whitespace-nowrap ${slot.badgeClass}`}
                      >
                        {slot.puestoLabel}
                      </span>

                      <div
                        className={`rounded-full overflow-hidden bg-neutral-950 mb-3.5 shrink-0 shadow-lg ${slot.avatarClass}`}
                      >
                        <img
                          src={obtenerFotoFama(p)}
                          alt={p.nombre}
                          className="w-full h-full object-cover"
                        />
                      </div>

                      <h3 className={`font-wrc font-black tracking-wide leading-tight ${slot.nameClass}`}>
                        {p.nombre}
                      </h3>

                      <div className="mt-1 mb-3.5 flex items-center justify-center gap-1.5 font-wrc text-[10px] text-neutral-300 tracking-wider">
                        <span>{ubicacion.texto}</span>
                        <img
                          src={`https://flagcdn.com/w40/${isoPais}.png`}
                          alt={isoPais}
                          className="w-4 h-3 object-cover rounded-[2px] border border-white/20 shrink-0"
                        />
                      </div>

                      <div className={`inline-flex items-center gap-1.5 font-wrc ${slot.titulosBoxClass}`}>
                        <span className="text-neutral-200">{slot.titulosLabel}</span>
                        <span className="text-[#38bdf8] font-black text-sm">{p.campeonatos}</span>
                        <span>🏆</span>
                      </div>

                      {esAdminEfectivo && (
                        <div className="mt-3 flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleEditarPilotoFama(p)}
                            className="bg-neutral-800 hover:bg-neutral-700 text-[#38bdf8] border border-white/15 font-wrc text-[9px] px-2.5 py-1 rounded cursor-pointer"
                          >
                            EDITAR
                          </button>
                          <button
                            type="button"
                            onClick={() => handleEliminarPilotoFama(p.id)}
                            className="bg-red-950/85 hover:bg-red-900 text-red-300 border border-red-500/40 font-wrc text-[9px] px-2.5 py-1 rounded cursor-pointer"
                          >
                            BORRAR
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {restoPilotos.length > 0 && (
              <div className="rounded-2xl bg-[#070b12]/85 backdrop-blur-md border border-white/15 overflow-hidden shadow-2xl">
                <div className="px-5 py-3.5 bg-white/[0.03] border-b border-white/10 flex items-center justify-between">
                  <h3 className="font-wrc text-sm md:text-base text-[#38bdf8] tracking-wider">
                    RANKING COMPLETO DEL SALÓN DE LA FAMA
                  </h3>
                  <span className="font-wrc text-[11px] text-neutral-300">
                    {hallFama.length} PILOTOS
                  </span>
                </div>

                <div className="divide-y divide-white/[0.08]">
                  {restoPilotos.map((piloto, idx) => {
                    const puesto = idx + 4;
                    const ubicacion = obtenerUbicacionFama(piloto);
                    const isoPais = resolverCodigoIsoPais(ubicacion.pais);

                    return (
                      <div
                        key={piloto.id}
                        className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-white/[0.03] transition"
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          <span className="font-wrc text-sm md:text-base text-[#38bdf8] w-7 shrink-0">
                            #{puesto}
                          </span>

                          <img
                            src={obtenerFotoFama(piloto)}
                            alt={piloto.nombre}
                            className="w-10 h-10 rounded-full object-cover border border-white/20 bg-neutral-950 shrink-0"
                          />

                          <div className="min-w-0 leading-tight">
                            <h4 className="font-wrc text-sm md:text-base text-white truncate">
                              {piloto.nombre}
                            </h4>
                            <div className="flex items-center gap-1.5 font-wrc text-[10px] text-neutral-400">
                              <span className="truncate">{ubicacion.texto}</span>
                              <img
                                src={`https://flagcdn.com/w40/${isoPais}.png`}
                                alt={isoPais}
                                className="w-3.5 h-2.5 object-cover rounded-[2px] border border-white/20 shrink-0"
                              />
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <div className="flex items-center gap-1.5 font-wrc text-xs md:text-sm text-white">
                            <span>
                              {piloto.campeonatos} TÍTULO{Number(piloto.campeonatos) === 1 ? '' : 'S'}
                            </span>
                            <span>🏆</span>
                          </div>

                          {esAdminEfectivo && (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleEditarPilotoFama(piloto)}
                                className="bg-neutral-800 hover:bg-neutral-700 text-[#38bdf8] border border-white/15 font-wrc text-[9px] px-2 py-1 rounded cursor-pointer"
                              >
                                EDITAR
                              </button>
                              <button
                                type="button"
                                onClick={() => handleEliminarPilotoFama(piloto.id)}
                                className="bg-red-950/85 hover:bg-red-900 text-red-300 border border-red-500/40 font-wrc text-[9px] px-2 py-1 rounded cursor-pointer"
                              >
                                BORRAR
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {pestanaActiva === 'miembros' && (
          <div className="space-y-4 w-full max-w-6xl mx-auto">
            <div>
              <h2 className="font-wrc text-xl md:text-2xl text-[#38bdf8] tracking-wide">
                MIEMBROS Y PILOTOS DEL EQUIPO
              </h2>
              <p className="text-neutral-300 text-[11px] font-wrc">
                PLANTILLA OFICIAL DE ESPÍNDOLA COMPETICIÓN Y PILOTOS INVITADOS REGISTRADOS
              </p>
            </div>

            {pilotosOficiales.length > 0 && (
              <div className="space-y-2">
                <h3 className="font-wrc text-xs text-[#38bdf8] tracking-wider">
                  PILOTOS OFICIALES ({pilotosOficiales.length})
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5">
                  {pilotosOficiales.map((m) => renderTarjetaMiembro(m, true))}
                </div>
              </div>
            )}

            <div className="space-y-2">
              <h3 className="font-wrc text-xs text-neutral-300 tracking-wider">
                PILOTOS INVITADOS ({pilotosInvitados.length})
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5">
                {pilotosInvitados.map((m) => renderTarjetaMiembro(m, false))}
              </div>
            </div>
          </div>
        )}

        {pestanaActiva === 'historia' && (
          <div className="w-full max-w-5xl mx-auto">
            <div className="relative flex flex-col items-center justify-center rounded-2xl bg-[#070b12]/75 backdrop-blur-md border border-white/15 p-5 md:p-7 shadow-2xl space-y-4">
              <h2 className="font-wrc text-xl md:text-2xl text-[#38bdf8] tracking-wide">
                NUESTRA HISTORIA
              </h2>

              {esAdminEfectivo && (
                <button
                  type="button"
                  onClick={() => setEditandoConfig(!editandoConfig)}
                  className="bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-wrc text-xs font-black px-4 py-1.5 rounded-lg transition cursor-pointer"
                >
                  {editandoConfig ? 'CANCELAR EDICIÓN' : 'EDITAR HISTORIA Y REDES'}
                </button>
              )}

              {editandoConfig && esAdminEfectivo ? (
                formConfig
              ) : (
                <p className="text-neutral-200 text-xs sm:text-sm leading-relaxed whitespace-pre-line text-center max-w-3xl normal-case">
                  {config.historia_texto || 'Espíndola Competición nació con la pasión por el rally virtual, la camaradería y la competencia leal en cada tramo.'}
                </p>
              )}
            </div>
          </div>
        )}

        {pestanaActiva === 'perfil' && usuario && (
          <div className="w-full max-w-4xl mx-auto">
            <div className="bg-neutral-900/75 backdrop-blur-md border border-white/15 rounded-2xl p-5 md:p-7 shadow-2xl space-y-5">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-b border-white/10 pb-4">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-full bg-neutral-950 border-2 border-[#38bdf8] flex items-center justify-center overflow-hidden font-wrc text-xl text-[#38bdf8]">
                    {perfil?.avatar_url ? (
                      <img src={perfil.avatar_url} alt="" className="w-full h-full object-cover" />
                    ) : (
                      inicialUsuario
                    )}
                  </div>
                  <div>
                    <h2 className="font-wrc text-xl text-white">
                      {(perfil?.nombre_piloto || usuario.email.split('@')[0]).toUpperCase()}
                    </h2>
                    <p className="text-xs text-[#38bdf8] font-wrc">
                      {perfil?.equipo || 'PILOTO DE RALLY'} • {perfil?.nacionalidad || 'ARGENTINA'}
                    </p>
                    <p className="text-[11px] text-neutral-400 normal-case">{usuario.email}</p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setMostrarPerfilModal(true)}
                    className="bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-wrc text-xs font-black px-4 py-2 rounded-xl transition cursor-pointer"
                  >
                    EDITAR PERFIL
                  </button>
                  <button
                    type="button"
                    onClick={() => setMostrarCambiarPasswordModal(true)}
                    className="bg-neutral-800 hover:bg-neutral-700 text-white border border-white/15 font-wrc text-xs px-4 py-2 rounded-xl transition cursor-pointer"
                  >
                    CONTRASEÑA
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="bg-black/50 border border-white/10 rounded-xl p-3">
                  <span className="block font-wrc text-[10px] text-neutral-400">STEAM ID</span>
                  <span className="font-mono text-white">{perfil?.steam_id || 'NO REGISTRADO'}</span>
                </div>
                <div className="bg-black/50 border border-white/10 rounded-xl p-3">
                  <span className="block font-wrc text-[10px] text-neutral-400">PROVINCIA</span>
                  <span className="font-wrc text-white">{perfil?.provincia || 'NO ESPECIFICADA'}</span>
                </div>
                <div className="bg-black/50 border border-white/10 rounded-xl p-3">
                  <span className="block font-wrc text-[10px] text-neutral-400">TELÉFONO</span>
                  <span className="font-wrc text-white">{perfil?.telefono || 'NO REGISTRADO'}</span>
                </div>
              </div>
            </div>
          </div>
        )}

      </main>

      <footer className="relative z-10 w-full mt-[25vh] pt-10 pb-6 px-6 sm:px-10 border-t border-white/10 bg-gradient-to-t from-black via-black/95 to-black/75 backdrop-blur-md">
        <div className="max-w-[1360px] mx-auto flex flex-col gap-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Columna izquierda: Logo del equipo, Temporada, Descripción y Redes */}
            <div className="lg:col-span-5 flex flex-col items-start gap-3">
              <img
                src="/logo.svg"
                alt="Logo Espíndola Competición"
                onError={(e) => {
                  e.currentTarget.src = 'https://files.catbox.moe/f3xmld.png';
                }}
                className="h-9 sm:h-10 w-auto object-contain opacity-95"
              />

              <span className="font-wrc text-[11px] font-black tracking-wider text-[#38bdf8] uppercase mt-1">
                TEMPORADA OFICIAL 2027
              </span>

              <p className="text-xs sm:text-[13px] text-neutral-300 leading-relaxed max-w-md normal-case">
                {DEFAULT_FOOTER_TEXTO}
              </p>

              <div className="pt-1">
                {renderIconosRedes()}
              </div>
            </div>

            {/* Columna derecha: Enlaces y Secciones + Sponsors debajo */}
            <div className="lg:col-span-7 flex flex-col gap-5">
              <div>
                <h4 className="font-wrc text-[11px] font-black tracking-wider text-[#38bdf8] uppercase mb-3">
                  ENLACES Y SECCIONES
                </h4>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-2.5 text-xs text-neutral-200 normal-case">
                  <button
                    type="button"
                    onClick={() => {
                      irAPestana('inicio');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="text-left hover:text-[#38bdf8] transition cursor-pointer"
                  >
                    Inicio
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      irAPestana('historia');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="text-left hover:text-[#38bdf8] transition cursor-pointer"
                  >
                    Historia
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      irAPestana('eventos');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="text-left hover:text-[#38bdf8] transition cursor-pointer"
                  >
                    Eventos
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      irAPestana('livetiming');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="text-left hover:text-[#38bdf8] transition cursor-pointer"
                  >
                    LiveTiming
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      irAPestana('resultados');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="text-left hover:text-[#38bdf8] transition cursor-pointer"
                  >
                    Resultados
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      irAPestana('calendario');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="text-left hover:text-[#38bdf8] transition cursor-pointer"
                  >
                    Calendario
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      irAPestana('campeonato');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="text-left hover:text-[#38bdf8] transition cursor-pointer"
                  >
                    Puntos Campeonatos
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      irAPestana('fama');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="text-left hover:text-[#38bdf8] transition cursor-pointer"
                  >
                    Salón de la Fama
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      irAPestana('noticias');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="text-left hover:text-[#38bdf8] transition cursor-pointer"
                  >
                    Noticias
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      irAPestana('miembros');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="text-left hover:text-[#38bdf8] transition cursor-pointer"
                  >
                    Miembros
                  </button>
                </div>
              </div>

              {/* Sponsors (archivo /public/sponsor.svg) debajo de Enlaces y Secciones */}
              <div className="pt-4 border-t border-white/10 flex items-center justify-start">
                <img
                  src="/sponsor.svg"
                  alt="Sponsors Oficiales Espíndola Competición"
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = 'https://files.catbox.moe/f3xmld.png';
                  }}
                  className="h-6 sm:h-7 w-auto max-w-full object-contain opacity-90 hover:opacity-100 transition"
                />
              </div>
            </div>
          </div>

          {/* Barra inferior de Copyright */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-2 pt-4 border-t border-white/10 text-[11px] text-neutral-400 normal-case">
            <span>© 2026–2027 Espíndola Competición. Todos los derechos reservados.</span>
            <span>Temporada Oficial 2027 • 10 Años de Espíndola Competición</span>
          </div>
        </div>
      </footer>

      {mostrarHerramientas && esAdmin && (
        <HerramientasAdmin
          onClose={() => {
            setMostrarHerramientas(false);
            setVistaAdminActiva(false);
          }}
          datos={{ eventos, inscripciones, noticias, carreras: carrerasOficiales, calendario, hallFama, miembros, resultados: resultadosEventos }}
          formularios={{
            historia: formConfig,
            evento: formEvento,
            carrera: formCarrera,
            calendario: formCalendario,
            fama: formFama
          }}
          campeonatos={
            <Campeonatos
              esAdmin={esAdminEfectivo}
              usuario={usuario}
              perfil={perfil}
              eventos={eventos}
              inscripciones={inscripciones}
            />
          }
          liveTiming={<LiveTiming />}
          acciones={{
            cambiarInscripto,
            guardarControlHorario,
            quitarInscripto,
            agregarInscriptoManual,
            guardarInfoCarrera,
            tiempos: handleAbrirTiemposEvento,
            resultado: (ev) => {
              setMostrarHerramientas(false);
              handleVerTiemposEvento(ev);
            },
            editarEvento: abrirEditarEvento,
            finalizarEvento: handleFinalizarEvento,
            archivarEvento: handleToggleArchivarEvento,
            eliminarEvento: handleEliminarEvento,
            editarCarrera: abrirEditarCarreraOficial,
            eliminarCarrera: handleEliminarCarreraOficial,
            eliminarCalendario: handleEliminarCalendario,
            nuevaNoticia: abrirNuevaNoticia,
            editarNoticia: abrirEditarNoticia,
            eliminarNoticia: handleEliminarNoticia,
            editarFama: handleEditarPilotoFama,
            eliminarFama: handleEliminarPilotoFama,
            editarMiembro: abrirModalMiembroAdmin
          }}
        />
      )}

      {eventoModalActivo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
          <div className="bg-neutral-900 border border-[#38bdf8]/40 rounded-2xl w-full max-w-md p-6 shadow-2xl relative">
            <button
              type="button"
              onClick={() => setEventoModalActivo(null)}
              className="absolute top-4 right-4 text-neutral-400 hover:text-white cursor-pointer"
            >
              ✕
            </button>
            <h3 className="font-wrc text-lg text-[#38bdf8] mb-1">INSCRIPCIÓN AL EVENTO</h3>
            <p className="font-wrc text-xs text-white mb-4">{eventoModalActivo.titulo}</p>

            <form onSubmit={handleEnviarInscripcion} className="space-y-3">
              <div>
                <label className="block font-wrc text-[10px] text-[#38bdf8] mb-1">
                  CATEGORÍA
                </label>
                {categoriasModalEvento.length > 0 ? (
                  <select
                    value={formInscripcion.categoria_seleccionada}
                    onChange={(e) =>
                      setFormInscripcion({
                        ...formInscripcion,
                        categoria_seleccionada: e.target.value,
                        auto_seleccionado: autosDe(eventoModalActivo?.modelos_autos, e.target.value)[0] || ''
                      })
                    }
                    className="w-full bg-neutral-950 border border-white/15 rounded-xl px-3.5 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                    required
                  >
                    <option value="" disabled>
                      ELEGÍ UNA CATEGORÍA
                    </option>
                    {categoriasModalEvento.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                ) : (
                  <select
                    value={formInscripcion.categoria_seleccionada || 'GENERAL'}
                    onChange={(e) =>
                      setFormInscripcion({
                        ...formInscripcion,
                        categoria_seleccionada: e.target.value,
                        auto_seleccionado: autosDe(eventoModalActivo?.modelos_autos, e.target.value)[0] || ''
                      })
                    }
                    className="w-full bg-neutral-950 border border-white/15 rounded-xl px-3.5 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                  >
                    <option value="GENERAL">GENERAL</option>
                  </select>
                )}
              </div>

              <div>
                <label className="block font-wrc text-[10px] text-[#38bdf8] mb-1">
                  MODELO DE AUTO
                </label>
                {autosModalEvento.length > 0 ? (
                  <select
                    value={formInscripcion.auto_seleccionado}
                    onChange={(e) =>
                      setFormInscripcion({ ...formInscripcion, auto_seleccionado: e.target.value })
                    }
                    className="w-full bg-neutral-950 border border-white/15 rounded-xl px-3.5 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                    required
                  >
                    <option value="" disabled>
                      ELEGÍ UN MODELO DE AUTO
                    </option>
                    {autosModalEvento.map((auto) => (
                      <option key={auto} value={auto}>
                        {auto}
                      </option>
                    ))}
                  </select>
                ) : (
                  <select
                    value={formInscripcion.auto_seleccionado || 'AUTO LIBRE'}
                    onChange={(e) =>
                      setFormInscripcion({ ...formInscripcion, auto_seleccionado: e.target.value })
                    }
                    className="w-full bg-neutral-950 border border-white/15 rounded-xl px-3.5 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                  >
                    <option value="AUTO LIBRE">AUTO LIBRE</option>
                  </select>
                )}
              </div>

              <div>
                <label className="block font-wrc text-[10px] text-[#38bdf8] mb-1">
                  PAÍS
                </label>
                <input
                  type="text"
                  value={paisBloqueadoModal}
                  readOnly
                  disabled
                  className="w-full bg-neutral-950/70 border border-white/10 rounded-xl px-3.5 py-2 text-xs text-neutral-300 uppercase cursor-not-allowed select-none"
                />
              </div>

              <div>
                <label className="block font-wrc text-[10px] text-[#38bdf8] mb-1">
                  NOMBRE DEL PILOTO
                </label>
                <input
                  type="text"
                  value={nombreBloqueadoModal}
                  readOnly
                  disabled
                  className="w-full bg-neutral-950/70 border border-white/10 rounded-xl px-3.5 py-2 text-xs text-neutral-300 uppercase cursor-not-allowed select-none"
                />
              </div>

              <div>
                <label className="block font-wrc text-[10px] text-[#38bdf8] mb-1">
                  STEAM ID
                </label>
                <input
                  type="text"
                  value={steamBloqueadoModal || 'NO REGISTRADO EN PERFIL'}
                  readOnly
                  disabled
                  className="w-full bg-neutral-950/70 border border-white/10 rounded-xl px-3.5 py-2 text-xs text-neutral-400 font-mono cursor-not-allowed select-none"
                />
              </div>

              <button
                type="submit"
                disabled={enviandoInscripcion}
                className="w-full bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-wrc text-xs font-black py-2.5 rounded-xl transition cursor-pointer mt-2"
              >
                {enviandoInscripcion ? 'INSCRIBIENDO...' : 'CONFIRMAR INSCRIPCIÓN'}
              </button>
            </form>
          </div>
        </div>
      )}

      {eventoListaModal && (() => {
  const evInfo =
    eventos.find((e) => String(e.id) === String(eventoListaModal.id)) ||
    eventoListaModal;
  const evInfoId = String(evInfo.id);
  const controlHorarioData = resultadosEventos[evInfoId]?.controlHorario || [];
  const categoriasInfo = parsearOpcionesLista(evInfo.categorias);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
      <div className="bg-neutral-900 border border-[#38bdf8]/40 rounded-2xl w-[98vw] max-w-[1680px] p-4 md:p-6 shadow-2xl relative max-h-[92vh] overflow-y-auto scroll-sutil-panel">
        <button
          type="button"
          onClick={() => setEventoListaModal(null)}
          className="absolute top-4 right-4 text-neutral-400 hover:text-white cursor-pointer"
        >
          ✕
        </button>

        <h3 className="font-wrc text-lg text-[#38bdf8] mb-0.5">MÁS INFORMACIÓN</h3>
        <p className="font-wrc text-sm text-white mb-4">{evInfo.titulo}</p>

        {/* Botones de navegación */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-4">
          {[
            { id: 'inscriptos', label: `LISTA DE INSCRIPTOS (${inscriptosModalEvento.length})` },
            { id: 'control', label: 'CONTROL HORARIO' },
            { id: 'carrera', label: 'INFORMACIÓN CARRERA' },
            { id: 'categorias', label: 'CATEGORÍAS DISPONIBLES' }
          ].map((btn) => (
            <button
              key={btn.id}
              type="button"
              onClick={() => setTabInfoModal(btn.id)}
              className={`font-wrc text-[10px] font-black py-2 px-2 rounded-xl border transition cursor-pointer ${
                tabInfoModal === btn.id
                  ? 'bg-[#38bdf8] text-slate-950 border-[#38bdf8]'
                  : 'bg-neutral-950/80 text-neutral-200 border-white/15 hover:border-[#38bdf8]/50'
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>

        {/* 1. LISTA DE INSCRIPTOS */}
        {tabInfoModal === 'inscriptos' && (
          <div className="space-y-2 max-h-80 overflow-y-auto scroll-sutil-panel pr-1">
            {inscriptosModalEvento.length === 0 ? (
              <p className="text-xs text-neutral-400 font-wrc py-6 text-center">
                AÚN NO HAY PILOTOS ANOTADOS EN ESTE EVENTO.
              </p>
            ) : (
              inscriptosModalEvento.map((ins, idx) => (
                <div
                  key={ins.id || idx}
                  className="bg-neutral-950/80 border border-white/10 rounded-xl p-3 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="font-wrc text-xs text-white truncate">
                      #{idx + 1} • {ins.nombre_piloto}
                    </p>
                    <p className="text-[10px] font-wrc text-[#38bdf8] truncate">
                      {ins.categoria_seleccionada} • {ins.auto_seleccionado}
                    </p>
                  </div>
                  <div className="shrink-0">
                    {renderBanderaRally(ins.pais_origen || 'ARGENTINA')}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* 2. CONTROL HORARIO */}
       {tabInfoModal === 'control' && (() => {
  const rawControl = resultadosEventos[evInfoId]?.controlHorario;
  const controlObj = rawControl && typeof rawControl === 'object' && !Array.isArray(rawControl) ? rawControl : {};
  const inscriptosEv = inscripciones.filter((i) => String(i.evento_id) === String(evInfoId));
  const tramos = [1, 2, 3, 4].filter((n) => controlObj[n]?.hora || (Array.isArray(controlObj[n]?.orden) && controlObj[n].orden.length));

  const sumarMin = (hora, min) => {
    if (!/^\d{2}:\d{2}/.test(hora || '')) return '--:--';
    const [h, m] = hora.split(':').map(Number);
    const total = (((h * 60 + m + min) % 1440) + 1440) % 1440;
    return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
  };

  // 1. AQUÍ VA resolverPaisPiloto (justo antes del return)
  const resolverPaisPiloto = (pil) => {
    const match = miembros.find(
      (m) =>
        String(m.nombre_piloto || '').trim().toUpperCase() ===
        String(pil.nombre_piloto || '').trim().toUpperCase()
    );
    return pil.pais_origen || pil.nacionalidad || match?.nacionalidad || match?.pais_origen || 'ARGENTINA';
  };

  if (!tramos.length || !inscriptosEv.length) {
    return (
      <div className="bg-neutral-950/80 border border-white/10 rounded-xl p-6">
        <p className="text-xs text-neutral-400 font-wrc text-center">
          EL ADMIN TODAVÍA NO CARGÓ EL CONTROL HORARIO DE ESTE EVENTO.
        </p>
      </div>
    );
  }

  const ordenBase = Array.isArray(controlObj[tramos[0]]?.orden)
    ? controlObj[tramos[0]].orden.map(String)
    : [];

  const pilotosOrdenados = [...inscriptosEv].sort((a, b) => {
    const pa = ordenBase.indexOf(String(a.id));
    const pb = ordenBase.indexOf(String(b.id));
    return (pa === -1 ? 9999 : pa) - (pb === -1 ? 9999 : pb);
  });

  return (
    <div className="overflow-auto max-h-[65vh] rounded-xl border border-white/15 bg-[#070c14]">
      <table className="w-full border-collapse text-left font-wrc">
        <thead>
          <tr className="bg-[#111b2e] border-b border-white/15">
            <th rowSpan={2} className="sticky left-0 z-20 bg-[#111b2e] px-3 py-2.5 text-xs text-[#38bdf8] border-r border-white/15 w-[235px] min-w-[210px]">
              PILOTO / AUTO
            </th>
            {tramos.map((n) => (
              <th key={n} colSpan={2} className="px-2 py-2 text-center text-xs text-white border-r border-white/15 bg-[#162440]">
                TRAMO {n}
              </th>
            ))}
          </tr>
          <tr className="bg-neutral-950 border-b border-white/15 text-[10px] font-mono">
            {tramos.map((n) => (
              <Fragment key={n}>
                <th className="px-1.5 py-1.5 text-center bg-amber-400/15 text-amber-300 border-r border-white/10 w-[62px]">C.H</th>
                <th className="px-1.5 py-1.5 text-center bg-emerald-400/15 text-emerald-300 border-r border-white/15 w-[66px]">SALIDA</th>
              </Fragment>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-white/10 text-xs">
          {pilotosOrdenados.map((pil, idx) => (
            <tr key={pil.id || idx} className="hover:bg-white/[0.03]">
              <td className="sticky left-0 z-10 bg-[#0b1220] px-3 py-2 border-r border-white/15">
                <div className="flex items-center gap-2">
                  <span className="text-[#38bdf8] font-mono font-bold w-6">#{idx + 1}</span>
                  {/* 2. AQUÍ VA LA BANDERA DEL PILOTO */}
                  {renderBanderaRally(resolverPaisPiloto(pil))}
                  <div className="min-w-0">
                    <p className="text-white truncate">{pil.nombre_piloto}</p>
                    <p className="text-[10px] text-neutral-400 truncate">
                      {pil.categoria_seleccionada} • {pil.auto_seleccionado}
                    </p>
                  </div>
                </div>
              </td>
              {tramos.map((n) => {
                const tData = controlObj[n] || {};
                const ordT = Array.isArray(tData.orden) ? tData.orden.map(String) : ordenBase;
                const posT = ordT.indexOf(String(pil.id));
                const slot = posT === -1 ? idx : posT;
                const offsetCH = Number.isFinite(Number(tData.chOffsetMin)) ? Number(tData.chOffsetMin) : 1;
                const salida = sumarMin(tData.hora, slot);
                const ch = salida === '--:--' ? '--:--' : sumarMin(tData.hora, slot - offsetCH);
                return (
                  <Fragment key={n}>
                    <td className="px-1.5 py-2 text-center font-mono text-amber-300 bg-amber-400/[0.04] border-r border-white/10">
                      {ch}
                    </td>
                    <td className="px-1.5 py-2 text-center font-mono font-bold text-[#38bdf8] bg-[#38bdf8]/[0.05] border-r border-white/15">
                      {salida}
                    </td>
                  </Fragment>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  if (Array.isArray(rawControl) && rawControl.length > 0) {
    return (
      <div className="bg-neutral-950/80 border border-white/10 rounded-xl p-4 space-y-1.5 max-h-80 overflow-y-auto scroll-sutil-panel">
        {rawControl.map((fila, idx) => (
          <div key={idx} className="flex items-center justify-between gap-2 bg-neutral-900/90 border border-white/10 rounded-lg px-3 py-2 text-xs font-wrc">
            <span className="text-white">{fila.piloto || fila.tramo || fila.titulo || `ORDEN ${idx + 1}`}</span>
            <span className="text-[#38bdf8] font-mono">{fila.hora || fila.horario || fila.salida || '--:--'}</span>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="bg-neutral-950/80 border border-white/10 rounded-xl p-4">
      <p className="text-xs text-neutral-400 font-wrc py-6 text-center">
        EL ADMIN TODAVÍA NO CARGÓ EL CONTROL HORARIO DE ESTE EVENTO.
      </p>
    </div>
  );
})()}

        {/* 3. INFORMACIÓN CARRERA */}
        {tabInfoModal === 'carrera' && (
          <div className="bg-neutral-950/80 border border-white/10 rounded-xl p-4 space-y-2.5 font-wrc text-xs text-neutral-200">
            <div className="flex justify-between border-b border-white/10 pb-1.5">
              <span className="text-[#38bdf8]">FECHA Y HORA</span>
              <span>{evInfo.fecha || '-'} {evInfo.horario || ''}</span>
            </div>
            <div className="flex justify-between border-b border-white/10 pb-1.5">
              <span className="text-[#38bdf8]">MODALIDAD</span>
              <span>{evInfo.modalidad || evInfo.tipo_carrera || 'RALLY'}</span>
            </div>
            {(evInfo.autodromo || (evInfo.modalidad || '').toUpperCase().includes('CIRCUITO')) ? (
              <div className="flex justify-between border-b border-white/10 pb-1.5">
                <span className="text-[#38bdf8]">AUTÓDROMO</span>
                <span>{evInfo.autodromo || 'A CONFIRMAR'}</span>
              </div>
            ) : (
              <>
                <div className="flex justify-between border-b border-white/10 pb-1.5">
                  <span className="text-[#38bdf8]">SUPERFICIE</span>
                  <span>{evInfo.superficie || 'ASFALTO / TIERRA'}</span>
                </div>
                <div className="flex justify-between border-b border-white/10 pb-1.5">
                  <span className="text-[#38bdf8]">CANTIDAD DE TRAMOS</span>
                  <span>{evInfo.cantidad_tramos || '4'}</span>
                </div>
              </>
            )}
            {evInfo.descripcion && (
              <div className="pt-1">
                <span className="block text-[#38bdf8] mb-1">MÁS DATOS</span>
                <p className="text-neutral-300 font-sans normal-case text-xs leading-relaxed">
                  {evInfo.descripcion}
                </p>
              </div>
            )}
          </div>
        )}

        {/* 4. CATEGORÍAS DISPONIBLES */}
        {tabInfoModal === 'categorias' && (
          <div className="space-y-2 max-h-80 overflow-y-auto scroll-sutil-panel">
            {categoriasInfo.length === 0 ? (
              <p className="text-xs text-neutral-400 font-wrc py-6 text-center">
                NO HAY CATEGORÍAS CARGADAS PARA ESTE EVENTO.
              </p>
            ) : (
              categoriasInfo.map((cat) => {
                const autosCat = autosDe(evInfo.modelos_autos, cat);
                return (
                  <div
                    key={cat}
                    className="bg-neutral-950/80 border border-white/10 rounded-xl p-3 space-y-1"
                  >
                    <p className="font-wrc text-xs text-[#38bdf8]">{cat}</p>
                    <p className="font-wrc text-[10px] text-neutral-300">
                      {autosCat.length > 0 ? autosCat.join(', ') : textoAutos(evInfo.modelos_autos) || 'AUTOS LIBRES'}
                    </p>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    </div>
  );
})()}

      {eventoEditandoModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
          <div className="bg-neutral-900 border border-[#38bdf8]/40 rounded-2xl w-full max-w-lg p-6 shadow-2xl relative max-h-[90vh] overflow-y-auto scroll-sutil-panel">
            <button
              type="button"
              onClick={() => setEventoEditandoModal(null)}
              className="absolute top-4 right-4 text-neutral-400 hover:text-white cursor-pointer"
            >
              ✕
            </button>
            <h3 className="font-wrc text-lg text-[#38bdf8] mb-4">EDITAR EVENTO</h3>

            <form onSubmit={handleGuardarEdicionEvento} className="space-y-3">
              <div>
                <label className="block font-wrc text-[10px] text-[#38bdf8] mb-1">TÍTULO</label>
                <input
                  type="text"
                  value={formEditarEvento.titulo}
                  onChange={(e) => setFormEditarEvento({ ...formEditarEvento, titulo: e.target.value })}
                  className="w-full bg-neutral-950 border border-white/15 rounded-xl px-3.5 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-wrc text-[10px] text-[#38bdf8] mb-1">PAÍS</label>
                  <select
                    value={formEditarEvento.pais}
                    onChange={(e) => setFormEditarEvento({ ...formEditarEvento, pais: e.target.value })}
                    className="w-full bg-neutral-950 border border-white/15 rounded-xl px-3.5 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                  >
                    {PAISES_RALLY_OPCIONES.map((p) => (
                      <option key={p.codigo} value={p.nombre}>
                        {p.nombre}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-wrc text-[10px] text-[#38bdf8] mb-1">FECHA</label>
                  <input
                    type="date"
                    value={formEditarEvento.fecha}
                    onChange={(e) => setFormEditarEvento({ ...formEditarEvento, fecha: e.target.value })}
                    className="w-full bg-neutral-950 border border-white/15 rounded-xl px-3.5 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-wrc text-[10px] text-[#38bdf8] mb-1">HORARIO</label>
                  <input
                    type="text"
                    value={formEditarEvento.horario}
                    onChange={(e) => setFormEditarEvento({ ...formEditarEvento, horario: e.target.value })}
                    className="w-full bg-neutral-950 border border-white/15 rounded-xl px-3.5 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                  />
                </div>
                <div>
                  <label className="block font-wrc text-[10px] text-[#38bdf8] mb-1">SISTEMA DE TIEMPOS</label>
                  <select
                    value={formEditarEvento.modo_tiempos || 'assetto'}
                    onChange={(e) => setFormEditarEvento({ ...formEditarEvento, modo_tiempos: e.target.value })}
                    aria-label="Sistema de tiempos"
                    className="w-full bg-neutral-950 border border-white/15 rounded-lg px-3 py-1.5 text-xs text-white outline-none focus:border-[#38bdf8]"
                  >
                    <option value="assetto">TIEMPOS: ASSETTO HOSTING (TRAMO NORMAL)</option>
                    <option value="script">TIEMPOS: SISTEMA NUEVO (2 TIEMPOS)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-wrc text-[10px] text-[#38bdf8] mb-1">CATEGORÍAS</label>
                  <input
                    type="text"
                    value={formEditarEvento.categorias}
                    onChange={(e) => setFormEditarEvento({ ...formEditarEvento, categorias: e.target.value })}
                    className="w-full bg-neutral-950 border border-white/15 rounded-xl px-3.5 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-wrc text-[10px] text-[#38bdf8] mb-1">MODELOS DE AUTOS</label>
                <AutosPorCategoria
                  categorias={formEditarEvento.categorias}
                  value={formEditarEvento.modelos_autos}
                  onChange={(v) => setFormEditarEvento({ ...formEditarEvento, modelos_autos: v })}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-wrc text-[10px] text-[#38bdf8] mb-1">CAMPEONATO</label>
                  <select
                    value={formEditarEvento.campeonato_id}
                    onChange={(e) => setFormEditarEvento({ ...formEditarEvento, campeonato_id: e.target.value })}
                    className="w-full bg-neutral-950 border border-white/15 rounded-xl px-3.5 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                  >
                    <option value="">SIN CAMPEONATO</option>
                    {campeonatosDisponibles.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nombre}
                      </option>
                    ))}
                  </select>
                </div>
                {formEditarEvento.campeonato_id && (
                  <div>
                    <label className="block font-wrc text-[10px] text-[#38bdf8] mb-1">N° DE FECHA</label>
                    <input
                      type="number"
                      min="1"
                      value={formEditarEvento.numero_fecha}
                      onChange={(e) => setFormEditarEvento({ ...formEditarEvento, numero_fecha: e.target.value })}
                      className="w-full bg-neutral-950 border border-white/15 rounded-xl px-3.5 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                    />
                  </div>
                )}
              </div>

              <SubirImagen
                valorActual={formEditarEvento.imagen_url}
                onImagenSubida={(url) => setFormEditarEvento({ ...formEditarEvento, imagen_url: url })}
                carpeta="eventos"
              />

              <button
                type="submit"
                disabled={guardandoEdicionEvento}
                className="w-full bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-wrc text-xs font-black py-2.5 rounded-xl transition cursor-pointer"
              >
                {guardandoEdicionEvento ? 'GUARDANDO...' : 'GUARDAR CAMBIOS'}
              </button>
            </form>
          </div>
        </div>
      )}

      {carreraEditandoModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
          <div className="bg-neutral-900 border border-[#38bdf8]/40 rounded-2xl w-full max-w-lg p-6 shadow-2xl relative max-h-[90vh] overflow-y-auto scroll-sutil-panel">
            <button
              type="button"
              onClick={() => setCarreraEditandoModal(null)}
              className="absolute top-4 right-4 text-neutral-400 hover:text-white cursor-pointer"
            >
              ✕
            </button>
            <h3 className="font-wrc text-lg text-[#38bdf8] mb-4">EDITAR FECHA OFICIAL</h3>

            <form onSubmit={handleGuardarEdicionCarreraOficial} className="space-y-3">
              <div>
                <label className="block font-wrc text-[10px] text-[#38bdf8] mb-1">TÍTULO</label>
                <input
                  type="text"
                  value={formEditarCarrera.titulo}
                  onChange={(e) => setFormEditarCarrera({ ...formEditarCarrera, titulo: e.target.value })}
                  className="w-full bg-neutral-950 border border-white/15 rounded-xl px-3.5 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-wrc text-[10px] text-[#38bdf8] mb-1">SUBTÍTULO</label>
                  <input
                    type="text"
                    value={formEditarCarrera.subtitulo}
                    onChange={(e) => setFormEditarCarrera({ ...formEditarCarrera, subtitulo: e.target.value })}
                    className="w-full bg-neutral-950 border border-white/15 rounded-xl px-3.5 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                  />
                </div>
                <div>
                  <label className="block font-wrc text-[10px] text-[#38bdf8] mb-1">PAÍS</label>
                  <select
                    value={formEditarCarrera.pais}
                    onChange={(e) => setFormEditarCarrera({ ...formEditarCarrera, pais: e.target.value })}
                    className="w-full bg-neutral-950 border border-white/15 rounded-xl px-3.5 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                  >
                    {PAISES_RALLY_OPCIONES.map((p) => (
                      <option key={p.codigo} value={p.nombre}>
                        {p.nombre}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-wrc text-[10px] text-[#38bdf8] mb-1">FECHA</label>
                  <input
                    type="date"
                    value={formEditarCarrera.fecha}
                    onChange={(e) => setFormEditarCarrera({ ...formEditarCarrera, fecha: e.target.value })}
                    className="w-full bg-neutral-950 border border-white/15 rounded-xl px-3.5 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                    required
                  />
                </div>
                <div>
                  <label className="block font-wrc text-[10px] text-[#38bdf8] mb-1">HORARIO ARG</label>
                  <input
                    type="text"
                    value={formEditarCarrera.horario}
                    onChange={(e) => setFormEditarCarrera({ ...formEditarCarrera, horario: e.target.value })}
                    className="w-full bg-neutral-950 border border-white/15 rounded-xl px-3.5 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-wrc text-[10px] text-[#38bdf8] mb-1">DESCRIPCIÓN</label>
                <input
                  type="text"
                  value={formEditarCarrera.descripcion}
                  onChange={(e) => setFormEditarCarrera({ ...formEditarCarrera, descripcion: e.target.value })}
                  className="w-full bg-neutral-950 border border-white/15 rounded-xl px-3.5 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                />
              </div>

              <SubirImagen
                valorActual={formEditarCarrera.imagen_url}
                onImagenSubida={(url) => setFormEditarCarrera({ ...formEditarCarrera, imagen_url: url })}
                carpeta="calendario"
              />

              <button
                type="submit"
                disabled={guardandoEdicionCarrera}
                className="w-full bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-wrc text-xs font-black py-2.5 rounded-xl transition cursor-pointer"
              >
                {guardandoEdicionCarrera ? 'GUARDANDO...' : 'GUARDAR CAMBIOS'}
              </button>
            </form>
          </div>
        </div>
      )}

      {carreraParticipantesModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
          <div className="bg-neutral-900 border border-[#38bdf8]/40 rounded-2xl w-full max-w-md p-6 shadow-2xl relative">
            <button
              type="button"
              onClick={() => setCarreraParticipantesModal(null)}
              className="absolute top-4 right-4 text-neutral-400 hover:text-white cursor-pointer"
            >
              ✕
            </button>
            <h3 className="font-wrc text-lg text-[#38bdf8] mb-1">
              PILOTOS ANOTADOS ({participantesCarreraModal.length})
            </h3>
            <p className="font-wrc text-xs text-white mb-4">{carreraParticipantesModal.titulo}</p>

            {participantesCarreraModal.length === 0 ? (
              <p className="text-xs text-neutral-400 font-wrc py-6 text-center">
                NADIE MARCÓ PARTICIPACIÓN TODAVÍA.
              </p>
            ) : (
              <div className="space-y-2 max-h-72 overflow-y-auto scroll-sutil-panel">
                {participantesCarreraModal.map((p, i) => (
                  <div
                    key={p.id || i}
                    className="bg-neutral-950/80 border border-white/10 rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2"
                  >
                    <span className="font-wrc text-xs text-white truncate">
                      {p.piloto_nombre}
                    </span>
                    {renderBanderaRally(p.pais_origen || 'ARGENTINA')}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {diaSeleccionadoModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
          <div className="bg-neutral-900 border border-[#38bdf8]/40 rounded-2xl w-full max-w-md p-6 shadow-2xl relative space-y-4">
            <button
              type="button"
              onClick={() => setDiaSeleccionadoModal(null)}
              className="absolute top-4 right-4 text-neutral-400 hover:text-white cursor-pointer"
            >
              ✕
            </button>
            <div>
              <span className="font-wrc text-[10px] text-[#38bdf8]">{diaSeleccionadoModal.fecha}</span>
              <h3 className="font-wrc text-lg text-white">{diaSeleccionadoModal.titulo}</h3>
              {diaSeleccionadoModal.descripcion && (
                <p className="text-xs text-neutral-300 mt-1 normal-case">{diaSeleccionadoModal.descripcion}</p>
              )}
            </div>

            <button
              type="button"
              disabled={enviandoParticipacionCalendario}
              onClick={handleToggleParticipoCalendario}
              className={`w-full font-wrc text-xs font-black py-2.5 rounded-xl transition cursor-pointer ${
                usuarioYaParticipaEnDia
                  ? 'bg-emerald-500 text-slate-950'
                  : 'bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950'
              }`}
            >
              {enviandoParticipacionCalendario
                ? 'ACTUALIZANDO...'
                : usuarioYaParticipaEnDia
                  ? '✓ YA MARCASTE PARTICIPACIÓN (CLIC PARA QUITAR)'
                  : 'CONFIRMAR PARTICIPACIÓN'}
            </button>

            <div className="space-y-1.5">
              <p className="font-wrc text-[10px] text-[#38bdf8]">
                PILOTOS CONFIRMADOS ({asistentesEvento.length})
              </p>
              {asistentesEvento.length === 0 ? (
                <p className="text-xs text-neutral-400 font-wrc">SIN PILOTOS CONFIRMADOS AÚN.</p>
              ) : (
                <div className="space-y-1 max-h-40 overflow-y-auto scroll-sutil-panel">
                  {asistentesEvento.map((as, idx) => (
                    <div
                      key={as.id || idx}
                      className="bg-neutral-950 border border-white/10 rounded-lg px-3 py-1.5 font-wrc text-xs text-white"
                    >
                      {as.piloto_nombre}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {mostrarFormNoticia && esAdminEfectivo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
          <div className="bg-neutral-900 border border-[#38bdf8]/40 rounded-2xl w-full max-w-lg p-6 shadow-2xl relative max-h-[90vh] overflow-y-auto scroll-sutil-panel">
            <button
              type="button"
              onClick={() => {
                setMostrarFormNoticia(false);
                setEditandoNoticiaId(null);
              }}
              className="absolute top-4 right-4 text-neutral-400 hover:text-white cursor-pointer"
            >
              ✕
            </button>
            <h3 className="font-wrc text-lg text-[#38bdf8] mb-4">
              {editandoNoticiaId ? 'EDITAR NOTICIA' : 'PUBLICAR NOTICIA'}
            </h3>

            <form onSubmit={handleGuardarNoticia} className="space-y-3">
              <div>
                <label className="block font-wrc text-[10px] text-[#38bdf8] mb-1">TÍTULO</label>
                <input
                  type="text"
                  value={formNoticia.titulo}
                  onChange={(e) => setFormNoticia({ ...formNoticia, titulo: e.target.value })}
                  className="w-full bg-neutral-950 border border-white/15 rounded-xl px-3.5 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                  required
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-wrc text-[10px] text-[#38bdf8] mb-1">ETIQUETA / FECHA</label>
                  <input
                    type="text"
                    value={formNoticia.fecha_texto}
                    onChange={(e) => setFormNoticia({ ...formNoticia, fecha_texto: e.target.value })}
                    className="w-full bg-neutral-950 border border-white/15 rounded-xl px-3.5 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                  />
                </div>
                <div>
                  <label className="block font-wrc text-[10px] text-[#38bdf8] mb-1">ORDEN</label>
                  <input
                    type="number"
                    value={formNoticia.orden}
                    onChange={(e) => setFormNoticia({ ...formNoticia, orden: e.target.value })}
                    className="w-full bg-neutral-950 border border-white/15 rounded-xl px-3.5 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                  />
                </div>
              </div>
              <div>
                <label className="block font-wrc text-[10px] text-[#38bdf8] mb-1">RESUMEN</label>
                <textarea
                  rows="2"
                  value={formNoticia.resumen}
                  onChange={(e) => setFormNoticia({ ...formNoticia, resumen: e.target.value })}
                  className="w-full bg-neutral-950 border border-white/15 rounded-xl px-3.5 py-2 text-xs text-white outline-none focus:border-[#38bdf8] normal-case"
                />
              </div>
              <div>
                <label className="block font-wrc text-[10px] text-[#38bdf8] mb-1">CONTENIDO COMPLETO</label>
                <textarea
                  rows="4"
                  value={formNoticia.contenido}
                  onChange={(e) => setFormNoticia({ ...formNoticia, contenido: e.target.value })}
                  className="w-full bg-neutral-950 border border-white/15 rounded-xl px-3.5 py-2 text-xs text-white outline-none focus:border-[#38bdf8] normal-case"
                />
              </div>

              <SubirImagen
                valorActual={formNoticia.imagen_url}
                onImagenSubida={(url) => setFormNoticia({ ...formNoticia, imagen_url: url })}
                carpeta="noticias"
              />

              <button
                type="submit"
                disabled={guardandoNoticia}
                className="w-full bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-wrc text-xs font-black py-2.5 rounded-xl transition cursor-pointer"
              >
                {guardandoNoticia ? 'GUARDANDO...' : 'GUARDAR NOTICIA'}
              </button>
            </form>
          </div>
        </div>
      )}

      {noticiaLecturaModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4">
          <div className="bg-neutral-900 border border-[#38bdf8]/40 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl relative max-h-[90vh] overflow-y-auto scroll-sutil-panel">
            <button
              type="button"
              onClick={() => setNoticiaLecturaModal(null)}
              className="absolute top-4 right-4 z-10 bg-black/70 text-white hover:text-[#38bdf8] w-8 h-8 rounded-full flex items-center justify-center cursor-pointer"
            >
              ✕
            </button>
            <img
              src={normalizarUrlImagen(noticiaLecturaModal.imagen_url) || '/FondoTaller.png'}
              alt={noticiaLecturaModal.titulo}
              className="w-full h-56 object-cover object-top"
            />
            <div className="p-6 space-y-3 normal-case">
              {noticiaLecturaModal.fecha_texto && (
                <span className="font-wrc text-[10px] text-[#38bdf8]">{noticiaLecturaModal.fecha_texto}</span>
              )}
              <h3 className="font-wrc text-xl text-white uppercase">{noticiaLecturaModal.titulo}</h3>
              <p className="text-sm text-neutral-200 leading-relaxed whitespace-pre-line">
                {noticiaLecturaModal.contenido || noticiaLecturaModal.resumen}
              </p>
            </div>
          </div>
        </div>
      )}

      {miembroSeleccionadoAdmin && esAdminEfectivo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
          <div className="bg-neutral-900 border border-[#38bdf8]/40 rounded-2xl w-full max-w-lg p-6 shadow-2xl relative max-h-[90vh] overflow-y-auto scroll-sutil-panel">
            <button
              type="button"
              onClick={() => setMiembroSeleccionadoAdmin(null)}
              className="absolute top-4 right-4 text-neutral-400 hover:text-white cursor-pointer"
            >
              ✕
            </button>
            <h3 className="font-wrc text-lg text-[#38bdf8] mb-4">EDITAR DATOS DEL MIEMBRO</h3>

            <form onSubmit={handleGuardarMiembroAdmin} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-wrc text-[10px] text-[#38bdf8] mb-1">NOMBRE PILOTO</label>
                  <input
                    type="text"
                    value={formMiembroAdmin.nombre_piloto}
                    onChange={(e) => setFormMiembroAdmin({ ...formMiembroAdmin, nombre_piloto: e.target.value })}
                    className="w-full bg-neutral-950 border border-white/15 rounded-xl px-3.5 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                    required
                  />
                </div>
                <div>
                  <label className="block font-wrc text-[10px] text-[#38bdf8] mb-1">EMAIL</label>
                  <input
                    type="email"
                    value={formMiembroAdmin.email}
                    onChange={(e) => setFormMiembroAdmin({ ...formMiembroAdmin, email: e.target.value })}
                    className="w-full bg-neutral-950 border border-white/15 rounded-xl px-3.5 py-2 text-xs text-white outline-none focus:border-[#38bdf8] normal-case"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-wrc text-[10px] text-[#38bdf8] mb-1">STEAM ID</label>
                  <input
                    type="text"
                    value={formMiembroAdmin.steam_id}
                    onChange={(e) => setFormMiembroAdmin({ ...formMiembroAdmin, steam_id: e.target.value })}
                    className="w-full bg-neutral-950 border border-white/15 rounded-xl px-3.5 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                  />
                </div>
                <div>
                  <label className="block font-wrc text-[10px] text-[#38bdf8] mb-1">NACIONALIDAD</label>
                  <input
                    type="text"
                    value={formMiembroAdmin.nacionalidad}
                    onChange={(e) => setFormMiembroAdmin({ ...formMiembroAdmin, nacionalidad: e.target.value })}
                    className="w-full bg-neutral-950 border border-white/15 rounded-xl px-3.5 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-wrc text-[10px] text-[#38bdf8] mb-1">PROVINCIA</label>
                  <input
                    type="text"
                    value={formMiembroAdmin.provincia}
                    onChange={(e) => setFormMiembroAdmin({ ...formMiembroAdmin, provincia: e.target.value })}
                    className="w-full bg-neutral-950 border border-white/15 rounded-xl px-3.5 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                  />
                </div>
                <div>
                  <label className="block font-wrc text-[10px] text-[#38bdf8] mb-1">EQUIPO</label>
                  <input
                    type="text"
                    value={formMiembroAdmin.equipo}
                    onChange={(e) => setFormMiembroAdmin({ ...formMiembroAdmin, equipo: e.target.value })}
                    className="w-full bg-neutral-950 border border-white/15 rounded-xl px-3.5 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between bg-neutral-950 border border-white/10 rounded-xl px-3.5 py-2.5">
                <span className="font-wrc text-xs text-white">PILOTO OFICIAL DEL EQUIPO</span>
                <input
                  type="checkbox"
                  checked={Number(formMiembroAdmin.es_oficial) === 1}
                  onChange={(e) =>
                    setFormMiembroAdmin({
                      ...formMiembroAdmin,
                      es_oficial: e.target.checked ? 1 : 0,
                      equipo: e.target.checked ? 'ESPÍNDOLA COMPETICIÓN' : 'INVITADO'
                    })
                  }
                  className="w-4 h-4 accent-[#38bdf8] cursor-pointer"
                />
              </div>

              <SubirImagen
                valorActual={formMiembroAdmin.avatar_url}
                onImagenSubida={(url) => setFormMiembroAdmin({ ...formMiembroAdmin, avatar_url: url })}
                carpeta="avatars"
              />

              <button
                type="submit"
                disabled={guardandoMiembroAdmin}
                className="w-full bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-wrc text-xs font-black py-2.5 rounded-xl transition cursor-pointer"
              >
                {guardandoMiembroAdmin ? 'GUARDANDO...' : 'GUARDAR MIEMBRO'}
              </button>
            </form>
          </div>
        </div>
      )}

      {eventoTiemposAbierto && (() => {
        const evT =
          eventos.find((e) => String(e.id) === String(eventoTiemposAbierto.id)) ||
          eventoTiemposAbierto;
        const evTId = String(evT.id);
        const insT = inscripciones.filter((i) => String(i.evento_id) === evTId);
        const resT =
          resultadosEventos[evTId] || crearDatosResultadoInicialEvento(evT, insT, miembros);

        const categoriasDisponiblesT = [
          'TODAS',
          ...Array.from(
            new Set([
              ...(evT.categorias || '')
                .split(',')
                .map((c) => c.trim().toUpperCase())
                .filter(Boolean),
              ...(resT.clasificacion || []).map((p) => (p.categoria || 'GENERAL').toUpperCase())
            ])
          )
        ];

        const maxTramosGuardados = Math.max(
          0,
          ...(resT.clasificacion || []).map((p) =>
            Array.isArray(p.tramosSeg) ? p.tramosSeg.length : 0
          )
        );
        const totalTramosMostrar = Math.max(1, maxTramosGuardados);
        const pestanasTramo = [
          ...Array.from({ length: totalTramosMostrar }, (_, i) => `TRAMO ${i + 1}`),
          'TIEMPO GENERAL'
        ];
        const esGeneral = tramoActivoTiempos === 'TIEMPO GENERAL';
        const matchTr = String(tramoActivoTiempos).match(/(\d+)/);
        const idxTramoActual = matchTr ? Math.max(0, parseInt(matchTr[1], 10) - 1) : 0;
        const etiquetaTramoCorto = esGeneral ? 'GENERAL' : `TRAMO 0${idxTramoActual + 1}`;

        const pilotosFiltrados = (resT.clasificacion || []).filter((p) =>
          filtroCategoriaTiempos === 'TODAS'
            ? true
            : String(p.categoria || 'GENERAL').toUpperCase() === filtroCategoriaTiempos
        );

        const filasTramo = pilotosFiltrados
          .map((p) => {
            const tramosArr = Array.isArray(p.tramosSeg) ? p.tramosSeg : [];
            const valTramo = tramosArr[idxTramoActual];
            const pen = parseFloat(p.penalizacionSeg) || 0;
            const tieneTiempo = typeof valTramo === 'number' && !Number.isNaN(valTramo) && valTramo > 0;
            return {
              ...p,
              tramosArr,
              pen,
              tieneTiempo,
              valorOrden: tieneTiempo ? valTramo + (idxTramoActual === 0 ? pen : 0) : Infinity
            };
          })
          .sort((a, b) => a.valorOrden - b.valorOrden);

        const mejorTramoSeg = filasTramo.find((f) => f.tieneTiempo)?.valorOrden ?? null;

        const filasGeneral = pilotosFiltrados
          .map((p) => {
            const tramosArr = Array.isArray(p.tramosSeg) ? p.tramosSeg : [];
            const limiteTramos = esGeneral ? tramosArr.length : idxTramoActual + 1;
            const tramosHastaAqui = tramosArr.slice(0, limiteTramos);
            const validos = tramosHastaAqui.filter(
              (v) => typeof v === 'number' && !Number.isNaN(v) && v > 0
            );
            const pen = parseFloat(p.penalizacionSeg) || 0;
            const totalSeg =
              validos.length > 0
                ? validos.reduce((acc, v) => acc + v, 0) + pen
                : pen > 0
                  ? pen
                  : null;
            return {
              ...p,
              tramosArr,
              pen,
              totalSeg,
              completados: validos.length,
              valorOrden: totalSeg !== null ? totalSeg : Infinity
            };
          })
          .sort((a, b) => b.completados - a.completados || a.valorOrden - b.valorOrden);

        const mejorGeneralSeg = filasGeneral.find((f) => f.totalSeg !== null)?.totalSeg ?? null;

        const filasExportPdf = (resT.clasificacion || []).map((p) => {
          const tramosArr = Array.isArray(p.tramosSeg) ? p.tramosSeg : [];
          const validos = tramosArr.filter((v) => typeof v === 'number' && !Number.isNaN(v) && v > 0);
          const pen = parseFloat(p.penalizacionSeg) || 0;
          const totalSeg =
            validos.length > 0 ? validos.reduce((acc, v) => acc + v, 0) + pen : pen;
          return {
            ...p,
            tramosArr,
            tiempoTotalSeg: totalSeg
          };
        });

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-3 sm:p-5">
            <div className="bg-[#070b12]/95 border border-[#38bdf8]/45 rounded-2xl w-[98vw] max-w-[1720px] p-4 sm:p-6 shadow-2xl relative max-h-[92vh] overflow-y-auto scroll-sutil-panel space-y-4 normal-case">
              <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-3">
                <div>
                  <span className="font-wrc text-[10px] tracking-[0.16em] text-[#38bdf8]">
                    TIEMPOS EN VIVO DEL RALLY • {esAdminEfectivo ? 'VISTA ADMIN' : 'EN VIVO'}
                  </span>
                  <h3 className="font-wrc text-lg sm:text-xl text-white">
                    {evT.titulo}
                  </h3>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {esAdmin && (
                    <button
                      type="button"
                      onClick={() => setVistaAdminActiva((prev) => !prev)}
                      className={`font-wrc text-[11px] font-black px-3 py-1.5 rounded-lg border transition cursor-pointer ${
                        vistaAdminActiva
                          ? 'bg-[#38bdf8] text-slate-950 border-[#38bdf8]'
                          : 'bg-neutral-900 hover:bg-neutral-800 text-[#38bdf8] border-[#38bdf8]/45'
                      }`}
                    >
                      {vistaAdminActiva ? '✓ FUNCIONES ADMIN' : '⚙️ FUNCIONES ADMIN'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setEventoTiemposAbierto(null);
                      setMenuCatTiemposAbierto(false);
                    }}
                    className="text-neutral-400 hover:text-white text-sm px-2 py-1 rounded-lg bg-neutral-900 border border-white/10 cursor-pointer"
                  >
                    ✕
                  </button>
                </div>
              </div>

              {esAdminEfectivo && (
                <div className="rounded-2xl border border-white/15 bg-[#0a0f18] p-3.5 space-y-3">
                  <div className="flex flex-wrap items-center gap-2 border-b border-white/10 pb-3">
                    <span className="font-wrc text-[11px] text-neutral-300">TOMA DE TIEMPOS:</span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={fuenteTiempos === 'script'}
                      aria-label="Usar sistema de 2 tiempos"
                      onClick={() => {
                        const nueva = fuenteTiempos === 'script' ? 'assetto' : 'script';
                        setFuenteTiempos(nueva);
                        setAutoEscaneoAssetto(nueva === 'script');
                      }}
                      className={`relative w-11 h-6 rounded-full cursor-pointer transition ${fuenteTiempos === 'script' ? 'bg-[#38bdf8]' : 'bg-neutral-700'}`}
                    >
                      <span className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-white transition-transform ${fuenteTiempos === 'script' ? 'translate-x-5' : ''}`} />
                    </button>
                    <span className="font-wrc text-xs text-white">
                      {fuenteTiempos === 'script' ? 'TRAMO DE 2 TIEMPOS (SCRIPT GOOGLE)' : 'TRAMO NORMAL (ASSETTO HOSTING)'}
                    </span>
                    {fuenteTiempos === 'script' && (
                      <select
                        value={tramoBaseScript}
                        onChange={(e) => setTramoBaseScript(Number(e.target.value))}
                        className="bg-neutral-900 border border-white/15 rounded-lg px-2 py-1 font-wrc text-[11px] text-white"
                      >
                        {[0, 1, 2, 3].map((n) => (
                          <option key={n} value={n}>PE1 EN TRAMO {n + 1}, PE2 EN TRAMO {n + 2}</option>
                        ))}
                      </select>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setModoEdicionTiemposAdmin(!modoEdicionTiemposAdmin)}
                        className={`font-wrc text-xs font-black px-3.5 py-2 rounded-xl border transition cursor-pointer ${
                          modoEdicionTiemposAdmin
                            ? 'bg-amber-400 text-slate-950 border-amber-300'
                            : 'bg-amber-950/60 hover:bg-amber-900/70 text-amber-200 border-amber-500/40'
                        }`}
                      >
                        ✏️ {modoEdicionTiemposAdmin ? 'CERRAR EDICIÓN MANUAL' : 'EDITAR TIEMPOS (1 X 1)'}
                      </button>

                      <button
                        type="button"
                        onClick={() => setAutoEscaneoAssetto((prev) => !prev)}
                        className={`font-wrc text-xs font-black px-3.5 py-2 rounded-xl border transition cursor-pointer ${
                          autoEscaneoAssetto
                            ? 'bg-emerald-400 text-slate-950 border-emerald-300 shadow-md shadow-emerald-400/20'
                            : 'bg-neutral-900 hover:bg-neutral-800 text-emerald-300 border-emerald-500/40'
                        }`}
                      >
                        {autoEscaneoAssetto ? '🟢 AUTO-ESCANEO 5S: ON' : '⏱️ AUTO-ESCANEO 5S: OFF'}
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          handleDescargarPdfResultado(
                            evT,
                            resT,
                            filasExportPdf,
                            categoriasDisponiblesT.filter((c) => c !== 'TODAS')
                          )
                        }
                        className="bg-sky-950/75 hover:bg-sky-900 text-sky-200 border border-sky-400/40 font-wrc text-xs font-black px-3.5 py-2 rounded-xl transition cursor-pointer"
                      >
                        📄 DESCARGAR PDF
                      </button>

                      <button
                        type="button"
                        onClick={() => handleForzarGuardadoSesionResultado(evT, resT)}
                        className="bg-red-600 hover:bg-red-500 text-white border border-red-400/60 font-wrc text-xs font-black px-3.5 py-2 rounded-xl transition cursor-pointer shadow-lg shadow-red-600/20"
                      >
                        ⚡ FORZAR GUARDADO DE SESIÓN
                      </button>
                    </div>

                    {estadoGuardadoAdminResultado && (
                      <span className="font-wrc text-[10px] text-emerald-300 bg-emerald-500/15 border border-emerald-400/35 px-3 py-1 rounded-full">
                        ✓ {estadoGuardadoAdminResultado}
                      </span>
                    )}
                  </div>

                  {modoEdicionTiemposAdmin && (
                    <div className="rounded-xl border border-amber-400/35 bg-neutral-950/90 p-3 space-y-3 pt-3 border-t border-white/10">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-wrc text-xs text-amber-300">
                          GRILLA MANUAL POR PILOTO Y TRAMO (SE GUARDA AUTOMÁTICAMENTE AL SALIR DEL CAMPO)
                        </span>
                        <span className="font-mono text-[10px] text-neutral-400">
                          FORMATO: MM:SS.mmm (EJ: 01:33.672) O SEGUNDOS (93.672)
                        </span>
                      </div>

                      <form
                        onSubmit={(e) => handleAgregarPilotoResultado(e, evT.id)}
                        className="grid grid-cols-1 sm:grid-cols-5 gap-2"
                      >
                        <input
                          type="text"
                          placeholder="NUEVO PILOTO"
                          value={formAgregarPilotoResultado.piloto}
                          onChange={(e) =>
                            setFormAgregarPilotoResultado({ ...formAgregarPilotoResultado, piloto: e.target.value })
                          }
                          className="bg-neutral-900 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white outline-none focus:border-[#38bdf8]"
                          required
                        />
                        <input
                          type="text"
                          placeholder="CATEGORÍA (EJ: RC2)"
                          value={formAgregarPilotoResultado.categoria}
                          onChange={(e) =>
                            setFormAgregarPilotoResultado({ ...formAgregarPilotoResultado, categoria: e.target.value })
                          }
                          className="bg-neutral-900 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white outline-none focus:border-[#38bdf8]"
                        />
                        <input
                          type="text"
                          placeholder="AUTO"
                          value={formAgregarPilotoResultado.auto}
                          onChange={(e) =>
                            setFormAgregarPilotoResultado({ ...formAgregarPilotoResultado, auto: e.target.value })
                          }
                          className="bg-neutral-900 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white outline-none focus:border-[#38bdf8]"
                        />
                        <input
                          type="text"
                          placeholder="TIEMPO T1 (01:33.672)"
                          value={formAgregarPilotoResultado.tiempo}
                          onChange={(e) =>
                            setFormAgregarPilotoResultado({ ...formAgregarPilotoResultado, tiempo: e.target.value })
                          }
                          className="bg-neutral-900 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white font-mono outline-none focus:border-[#38bdf8]"
                          required
                        />
                        <button
                          type="submit"
                          className="bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-wrc text-xs font-black px-3 py-1.5 rounded-lg transition cursor-pointer"
                        >
                          + AGREGAR PILOTO
                        </button>
                      </form>

                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-[11px]">
                          <thead>
                            <tr className="border-b border-white/10 font-wrc text-[10px] text-amber-300">
                              <th className="py-1.5 px-2">PILOTO</th>
                              <th className="py-1.5 px-2">CAT / AUTO</th>
                              <th className="py-1.5 px-2 text-center">TRAMO 1</th>
                              <th className="py-1.5 px-2 text-center">TRAMO 2</th>
                              <th className="py-1.5 px-2 text-center">TRAMO 3</th>
                              <th className="py-1.5 px-2 text-center">TRAMO 4</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-white/[0.06]">
                            {(resT.clasificacion || []).length === 0 ? (
                              <tr>
                                <td colSpan={6} className="py-4 text-center font-wrc text-xs text-neutral-400">
                                  AGREGÁ UN PILOTO ARRIBA PARA CARGAR SUS TIEMPOS 1 POR 1
                                </td>
                              </tr>
                            ) : (
                              (resT.clasificacion || []).map((pil) => {
                                const arrTr = Array.isArray(pil.tramosSeg) ? pil.tramosSeg : [];
                                return (
                                  <tr key={pil.id} className="hover:bg-white/[0.03]">
                                    <td className="py-1.5 px-2 font-wrc text-xs text-white whitespace-nowrap">
                                      <button
                                        type="button"
                                        onClick={() => handleEliminarPilotoResultado(evT.id, pil)}
                                        aria-label={`Eliminar a ${pil.piloto}`}
                                        className="mr-2 text-red-400 hover:text-red-300 cursor-pointer"
                                      >
                                        ✕
                                      </button>
                                      {pil.piloto}
                                    </td>
                                    <td className="py-1.5 px-2 font-wrc text-[10px] text-neutral-400 whitespace-nowrap">
                                      {pil.categoria || 'GENERAL'} • {pil.auto || '-'}
                                    </td>
                                    {[0, 1, 2, 3].map((tIdx) => {
                                      const valActual =
                                        typeof arrTr[tIdx] === 'number' && !Number.isNaN(arrTr[tIdx]) && arrTr[tIdx] > 0
                                          ? formatearTiempoRally(arrTr[tIdx])
                                          : '';
                                      return (
                                        <td key={`${pil.id}-t${tIdx}`} className="py-1.5 px-1.5 text-center">
                                          <input
                                            type="text"
                                            key={`${pil.id}-t${tIdx}-${valActual}`}
                                            defaultValue={valActual}
                                            placeholder="--:--.---"
                                            onBlur={(e) => {
                                              const raw = e.target.value.trim();
                                              if (!raw) {
                                                if (valActual) handleEditarTramoPiloto(evT.id, pil.id, tIdx, '');
                                                return;
                                              }
                                              const seg = parsearTiempoSegundos(raw);
                                              if (seg === null && raw.toUpperCase() !== 'DNF') {
                                                setEstadoGuardadoAdminResultado(
                                                  `FORMATO INVÁLIDO EN ${pil.piloto} (T${tIdx + 1}): USÁ MM:SS.mmm`
                                                );
                                                return;
                                              }
                                              handleEditarTramoPiloto(evT.id, pil.id, tIdx, raw);
                                            }}
                                            onKeyDown={(e) => {
                                              if (e.key === 'Enter') {
                                                e.currentTarget.blur();
                                              }
                                            }}
                                            className="w-24 bg-neutral-900 border border-white/15 focus:border-amber-400 rounded-lg px-2 py-1 text-center font-mono text-[11px] text-white outline-none"
                                          />
                                        </td>
                                      );
                                    })}
                                  </tr>
                                );
                              })
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="rounded-2xl border border-[#38bdf8]/40 bg-[#0d1420]/95 shadow-xl overflow-visible">
                <div className="px-4 py-3 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
                  <div className="relative z-30">
                    <button
                      type="button"
                      onClick={() => setMenuCatTiemposAbierto(!menuCatTiemposAbierto)}
                      className="bg-neutral-950 hover:bg-neutral-900 text-white border border-[#38bdf8]/50 font-wrc text-xs font-black px-4 py-2 rounded-xl transition cursor-pointer flex items-center gap-2"
                    >
                      <span>CAT: {filtroCategoriaTiempos}</span>
                      <span>▾</span>
                    </button>

                    {menuCatTiemposAbierto && (
                      <div className="absolute left-0 mt-1.5 min-w-[180px] rounded-xl bg-neutral-950 border border-[#38bdf8]/50 shadow-2xl py-1.5 z-50">
                        {categoriasDisponiblesT.map((cat) => (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => {
                              setFiltroCategoriaTiempos(cat);
                              setMenuCatTiemposAbierto(false);
                            }}
                            className={`w-full text-left px-3.5 py-2 font-wrc text-[11px] transition cursor-pointer flex items-center justify-between ${
                              filtroCategoriaTiempos === cat
                                ? 'bg-[#38bdf8]/20 text-[#38bdf8] font-black'
                                : 'text-white hover:bg-white/10'
                            }`}
                          >
                            <span>{cat}</span>
                            {filtroCategoriaTiempos === cat && <span>✓</span>}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 bg-neutral-950/90 p-1.5 rounded-xl border border-white/10">
                    {pestanasTramo.map((tab) => {
                      const activa = tramoActivoTiempos === tab;
                      return (
                        <button
                          key={tab}
                          type="button"
                          onClick={() => {
                            setTramoActivoTiempos(tab);
                            setFormSancionAdmin((prev) => ({
                              ...prev,
                              tramo: tab === 'TIEMPO GENERAL' ? 'TRAMO 1' : tab
                            }));
                          }}
                          className={`font-wrc text-[11px] font-black px-3.5 py-1.5 rounded-lg transition cursor-pointer ${
                            activa
                              ? 'bg-[#38bdf8] text-slate-950 shadow'
                              : 'text-neutral-300 hover:text-white hover:bg-white/5'
                          }`}
                        >
                          {tab}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-white/10">
                  <div className="p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between border-b border-white/10 pb-2">
                      <span className="font-wrc text-xs text-[#38bdf8] flex items-center gap-1.5">
                        <span>⏱️</span>
                        <span>TIEMPO {etiquetaTramoCorto}</span>
                      </span>
                      <span className="font-wrc text-[10px] text-neutral-400">
                        FILTRO: {filtroCategoriaTiempos}
                      </span>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-[11px]">
                        <thead>
                          <tr className="border-b border-white/10 text-[10px] font-wrc text-neutral-400">
                            <th className="py-1.5 px-2">POS</th>
                            <th className="py-1.5 px-2">PILOTO / AUTO</th>
                            <th className="py-1.5 px-2 text-right">TIEMPO</th>
                            <th className="py-1.5 px-2 text-right">PENALIZACIÓN</th>
                            <th className="py-1.5 px-2 text-right">DIF 1º</th>
                            <th className="py-1.5 px-2 text-right">DIF ANT</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/[0.06]">
                          {filasTramo.length === 0 ? (
                            <tr>
                              <td colSpan={6} className="py-6 text-center font-wrc text-xs text-neutral-400">
                                SIN PILOTOS REGISTRADOS
                              </td>
                            </tr>
                          ) : (
                            filasTramo.map((fila, idx) => {
                              const esDNFTramo = Boolean(fila.dnfTramos?.[idxTramoActual]);
                              const tiempoMostrar = fila.tieneTiempo ? fila.valorOrden : null;
                              const dif1 =
                                tiempoMostrar !== null && mejorTramoSeg !== null && idx > 0
                                  ? `+${formatearTiempoRally(Math.max(0, tiempoMostrar - mejorTramoSeg))}`
                                  : '00:00.000';
                              const prevFila = idx > 0 ? filasTramo[idx - 1] : null;
                              const difAnt =
                                tiempoMostrar !== null &&
                                prevFila &&
                                prevFila.tieneTiempo &&
                                idx > 0
                                  ? `+${formatearTiempoRally(Math.max(0, tiempoMostrar - prevFila.valorOrden))}`
                                  : '-';

                              return (
                                <tr key={fila.id || idx} className="hover:bg-white/[0.03]">
                                  <td className="py-2 px-2 font-mono font-black text-[#38bdf8]">
                                    #{idx + 1}
                                  </td>
                                  <td className="py-2 px-2 leading-tight">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <span className="font-wrc text-xs text-white">{fila.piloto}</span>
                                      {esDNFTramo && (
                                        <span className="font-wrc text-[10px] text-red-400">DNF</span>
                                      )}
                                      {fila.pen > 0 && (
                                        <span className="font-wrc text-[10px] text-amber-400">
                                          (+{fila.pen}S)
                                        </span>
                                      )}
                                    </div>
                                    <span className="block font-wrc text-[9px] text-neutral-400">
                                      {fila.auto} - [{fila.categoria || 'GENERAL'}]
                                    </span>
                                  </td>
                                  <td className="py-2 px-2 text-right font-mono font-bold text-white">
                                    {esAdminEfectivo && modoEdicionTiemposAdmin && !esGeneral ? (
                                      <input
                                        type="text"
                                        placeholder="MM:SS.mmm"
                                        defaultValue={
                                          typeof fila.tramosArr?.[idxTramoActual] === 'number' &&
                                          fila.tramosArr[idxTramoActual] > 0
                                            ? formatearTiempoRally(fila.tramosArr[idxTramoActual])
                                            : ''
                                        }
                                        onBlur={(e) =>
                                          handleEditarTramoPiloto(
                                            evT.id,
                                            fila.id,
                                            idxTramoActual,
                                            e.target.value
                                          )
                                        }
                                        className="w-24 bg-neutral-950 border border-[#38bdf8]/50 rounded px-1.5 py-0.5 text-right font-mono text-[11px] text-white outline-none"
                                      />
                                    ) : tiempoMostrar !== null ? (
                                      formatearTiempoRally(tiempoMostrar)
                                    ) : (
                                      <span className="text-neutral-500">--:--.---</span>
                                    )}
                                  </td>
                                  <td className="py-2 px-2 text-right font-mono text-red-400">
{(() => {
 const seg = (fila.dnfTramos?.[idxTramoActual] ? PENALIZACION_DNF_SEG : 0) + (idxTramoActual === 0 ? fila.pen : 0);
 return seg ? `+${seg}s` : '-';
 })()}
</td>
                                  <td className="py-2 px-2 text-right font-mono text-[#38bdf8]">
                                    {tiempoMostrar !== null ? dif1 : '-'}
                                  </td>
                                  <td className="py-2 px-2 text-right font-mono text-neutral-400">
                                    {tiempoMostrar !== null ? difAnt : '-'}
                                  </td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className="p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between border-b border-white/10 pb-2">
                      <span className="font-wrc text-xs text-amber-300 flex items-center gap-1.5">
                        <span>🏆</span>
                        <span>CLASIFICACIÓN GENERAL ACUMULADA</span>
                      </span>
                      <span className="font-wrc text-[10px] text-neutral-400">
                        HASTA {etiquetaTramoCorto}
                      </span>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-[11px]">
                        <thead>
                          <tr className="border-b border-white/10 text-[10px] font-wrc text-neutral-400">
                            <th className="py-1.5 px-2">POS</th>
                            <th className="py-1.5 px-2">PILOTO / AUTO</th>
                            <th className="py-1.5 px-2 text-right">TOTAL</th>
                            <th className="py-1.5 px-2 text-right">PENALIZACIÓN</th>
                            <th className="py-1.5 px-2 text-right">DIF 1º</th>
                            <th className="py-1.5 px-2 text-right">DIF ANT</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/[0.06]">
                          {filasGeneral.length === 0 ? (
                            <tr>
                              <td colSpan={6} className="py-6 text-center font-wrc text-xs text-neutral-400">
                                SIN PILOTOS REGISTRADOS
                              </td>
                            </tr>
                          ) : (
                            filasGeneral.map((fila, idx) => {
                              const totalMostrar = fila.totalSeg !== null ? fila.totalSeg : null;
                              const dif1 =
                                totalMostrar !== null && mejorGeneralSeg !== null && idx > 0
                                  ? `+${formatearTiempoRally(Math.max(0, totalMostrar - mejorGeneralSeg))}`
                                  : '00:00.000';
                              const prevFila = idx > 0 ? filasGeneral[idx - 1] : null;
                              const difAnt =
                                totalMostrar !== null &&
                                prevFila &&
                                prevFila.totalSeg !== null &&
                                idx > 0
                                  ? `+${formatearTiempoRally(Math.max(0, totalMostrar - prevFila.totalSeg))}`
                                  : '-';

                              return (
                                <tr key={fila.id || idx} className="hover:bg-white/[0.03]">
                                  <td className="py-2 px-2 font-mono font-black text-[#38bdf8]">
                                    #{idx + 1}
                                  </td>
                                  <td className="py-2 px-2 leading-tight">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <span className="font-wrc text-xs text-white">{fila.piloto}</span>
                                      {fila.pen > 0 && (
                                        <span className="font-wrc text-[10px] text-amber-400">
                                          (+{fila.pen}S)
                                        </span>
                                      )}
                                    </div>
                                    <span className="block font-wrc text-[9px] text-neutral-400">
                                      {fila.auto} - [{fila.categoria || 'GENERAL'}]
                                    </span>
                                  </td>
                                  <td className="py-2 px-2 text-right font-mono font-bold text-[#38bdf8]">
                                    {totalMostrar !== null ? (
                                      formatearTiempoRally(totalMostrar)
                                    ) : (
                                      <span className="text-neutral-500">--:--.---</span>
                                    )}
                                  </td>
                                  <td className="py-2 px-2 text-right font-mono text-red-400">
{(() => {
 const limite = esGeneral ? fila.tramosArr.length : idxTramoActual + 1;
 const dnf = Object.keys(fila.dnfTramos || {}).filter((i) => Number(i) < limite).length;
 const seg = dnf * PENALIZACION_DNF_SEG + fila.pen;
 return seg ? `+${seg}s` : '-';
 })()}
</td>
                                  <td className="py-2 px-2 text-right font-mono text-[#38bdf8]">
                                    {totalMostrar !== null ? dif1 : '-'}
                                  </td>
                                  <td className="py-2 px-2 text-right font-mono text-neutral-400">
                                    {totalMostrar !== null ? difAnt : '-'}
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
            </div>
          </div>
        );
      })()}

    {mostrarAuthModal && (
        <AuthModal
          onClose={() => {
            setMostrarAuthModal(false);
            setPestanaPendiente(null);
          }}
          onLoginSuccess={handleSesionConfirmada}
          onLoginExitoso={handleSesionConfirmada}
          onAuthSuccess={handleSesionConfirmada}
        />
      )}

      {mostrarPerfilModal && usuario && (
        <PerfilModal
          usuario={usuario}
          perfilActual={perfil}
          onClose={() => setMostrarPerfilModal(false)}
          onGuardado={async () => {
            await verificarAdminYPerfil(usuario);
            await cargarMiembros();
          }}
        />
      )}

      {mostrarCambiarPasswordModal && usuario && (
        <CambiarPasswordModal
          usuario={usuario}
          onClose={() => setMostrarCambiarPasswordModal(false)}
        />
      )}
    </div>
  );
}