import { useState, useEffect } from 'react';
import { api, db } from './api';
import PerfilModal from './PerfilModal';
import AuthModal from './AuthModal';
import CambiarPasswordModal from './CambiarPasswordModal';
import LiveTiming from './LiveTiming';
import ResultadosRallyServer from './ResultadosRallyServer';
import Campeonatos from './Campeonatos';
import SubirImagen from './SubirImagen';
import { descargarImagenSalonFama } from './exportarSalonFama';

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

  const basePilotos = inscriptosEvento.length > 0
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
          tiempoBaseSeg: 240 + idx * 7.45,
          penalizacionSeg: 0,
          motivoSancion: '',
          tramosSeg: [60 + idx * 1.8, 58 + idx * 2.1, 62 + idx * 1.5, 60 + idx * 2.05],
          puntosAsignados: Math.max(1, 25 - idx * 3)
        };
      })
    : [
        {
          id: 'p-1',
          piloto: 'LEO ESPÍNDOLA',
          categoria: categoriasFinales[0],
          auto: 'VW GOL TREND',
          pais: 'ARGENTINA',
          foto: FOTO_DEFAULT_FAMA,
          tiempoBaseSeg: 238.42,
          penalizacionSeg: 0,
          motivoSancion: '',
          tramosSeg: [59.1, 58.6, 60.4, 60.32],
          puntosAsignados: 25
        },
        {
          id: 'p-2',
          piloto: 'PEDRO LANINHA',
          categoria: categoriasFinales[0],
          auto: 'CLIO RALLY5',
          pais: 'BRASIL',
          foto: FOTO_DEFAULT_FAMA,
          tiempoBaseSeg: 242.85,
          penalizacionSeg: 0,
          motivoSancion: '',
          tramosSeg: [60.2, 59.8, 61.5, 61.35],
          puntosAsignados: 20
        },
        {
          id: 'p-3',
          piloto: 'PILOTO INVITADO #3',
          categoria: categoriasFinales[0],
          auto: 'PEUGEOT 208',
          pais: 'ARGENTINA',
          foto: FOTO_DEFAULT_FAMA,
          tiempoBaseSeg: 246.19,
          penalizacionSeg: 0,
          motivoSancion: '',
          tramosSeg: [61.0, 61.2, 62.1, 61.89],
          puntosAsignados: 16
        }
      ];

  const recordsTramos = [0, 1, 2, 3].map((tramoIdx) => {
    let mejorPiloto = basePilotos[0];
    let mejorSeg = mejorPiloto?.tramosSeg?.[tramoIdx] ?? 60;
    for (const p of basePilotos) {
      const seg = p.tramosSeg?.[tramoIdx];
      if (typeof seg === 'number' && seg < mejorSeg) {
        mejorSeg = seg;
        mejorPiloto = p;
      }
    }
    return {
      tramo: `TRAMO ${tramoIdx + 1}`,
      piloto: mejorPiloto?.piloto || 'PILOTO',
      auto: mejorPiloto?.auto || 'RALLY CAR',
      tiempoSeg: mejorSeg
    };
  });

  return {
    finalizadoEn: new Date().toISOString(),
    puntosEnviados: false,
    puntosEnviadosEn: null,
    clasificacion: basePilotos,
    recordsTramos,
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
    <span className="inline-flex items-center gap-1 bg-black/85 border border-white/25 text-white font-wrc text-[9px] px-2 py-0.5 rounded shadow">
      <img
        src={`https://flagcdn.com/w40/${iso}.png`}
        alt={etiqueta}
        className="w-3.5 h-2.5 object-cover rounded-[1px] border border-white/20 shrink-0"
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
  const [filtroCategoriaResultado, setFiltroCategoriaResultado] = useState('TODAS');
  const [formSancionAdmin, setFormSancionAdmin] = useState({
    pilotoId: '',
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
  const [eventoHistorialModal, setEventoHistorialModal] = useState(null);
  const [eventoResultadoPestana, setEventoResultadoPestana] = useState(null);
  const [campeonatosDisponibles, setCampeonatosDisponibles] = useState([]);
  const [subVistaEventos, setSubVistaEventos] = useState('activos');
  const [filtroCampeonatoEvento, setFiltroCampeonatoEvento] = useState('TODOS');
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
    pais_origen: 'ARGENTINA',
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
    if (pestanaActiva !== 'inicio' || slidesActivos.length <= 1 || noticiaLecturaModal || mostrarFormNoticia) {
      return;
    }
    const timer = setInterval(() => {
      setSlideActual((prev) => (prev + 1) % slidesActivos.length);
    }, 12000);
    return () => clearInterval(timer);
  }, [pestanaActiva, slidesActivos.length, noticiaLecturaModal, mostrarFormNoticia]);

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

    if (PESTANAS_PROTEGIDAS.has(idPestana) && !usuario) {
      const nombreSeccion = NOMBRES_PESTANAS[idPestana] || 'ESTA SECCIÓN';
      setPestanaPendiente(idPestana);
      setAvisoSesion(`INICIÁ SESIÓN PARA VER ${nombreSeccion}`);
      setMostrarAuthModal(true);
      return;
    }

    if (idPestana !== 'resultados') {
      setEventoResultadoPestana(null);
      setEventoResultadoAbierto(null);
    }

    setPestanaActiva(idPestana);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    if (PESTANAS_PROTEGIDAS.has(pestanaActiva) && !usuario) {
      return;
    }

    if (pestanaActiva === 'inicio') {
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
      limit: 20
    });
    if (!error && Array.isArray(data)) {
      setNoticias(data);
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
    try {
      localStorage.setItem(SESION_STORAGE_KEY, JSON.stringify(userObj));
    } catch {
      // ignorar error de storage
    }
    setUsuario(userObj);
    setAvisoSesion('');
    verificarAdminYPerfil(userObj);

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
    setEventoResultadoPestana(null);
    setEventoResultadoAbierto(null);

    if (PESTANAS_PROTEGIDAS.has(pestanaActiva) || pestanaActiva === 'perfil') {
      setPestanaActiva('inicio');
    }
  };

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
    const idNuevoEvento = crypto.randomUUID();

    const datosInsertar = {
      id: idNuevoEvento,
      titulo: nuevoEvento.titulo.trim().toUpperCase(),
      pais: paisElegido,
      fecha: nuevoEvento.fecha,
      horario: (nuevoEvento.horario || '21:00 HS').trim().toUpperCase(),
      categorias: (nuevoEvento.categorias || '').trim().toUpperCase(),
      modelos_autos: (nuevoEvento.modelos_autos || '').trim().toUpperCase(),
      campeonato_id: nuevoEvento.campeonato_id ? nuevoEvento.campeonato_id : null,
      numero_fecha: nuevoEvento.campeonato_id ? (parseInt(nuevoEvento.numero_fecha, 10) || 1) : null,
      imagen_url: imagenElegida,
      archivado: 0,
      finalizado: 0
    };

    const { error } = await api.from('eventos').insert([datosInsertar]);

    if (error) {
      alert('Error al guardar el evento en la base de datos: ' + error.message);
      return;
    }

    setImagenesEventosLocales((prev) => {
      const siguiente = { ...prev };
      if (imagenElegida) {
        siguiente[String(idNuevoEvento)] = imagenElegida;
      } else {
        delete siguiente[String(idNuevoEvento)];
      }
      guardarMapaImagenesEventos(siguiente);
      return siguiente;
    });

    setEventos((prev) => [datosInsertar, ...prev]);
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
      .update({ finalizado: 1, archivado: 1 });

    if (error) {
      // Si la columna "finalizado" no existe en tabla externa, marcar archivado=1 y conservar estado local
      await api.from('eventos').eq('id', ev.id).update({ archivado: 1 });
    }

    setEventos((prev) =>
      prev.map((item) =>
        String(item.id) === evId ? { ...item, finalizado: 1, archivado: 1 } : item
      )
    );

    setEventoResultadoAbierto(null);
    setFiltroCategoriaResultado('TODAS');
    setPestanaActiva('resultados');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAplicarSancionResultado = (e, eventoId) => {
    e.preventDefault();
    if (!esAdminEfectivo || !eventoId) return;
    const segundosPen = parseFloat(formSancionAdmin.segundos) || 0;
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
            motivoSancion: motivoTexto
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
  };

  const handleAjustarPenalizacionRapida = (eventoId, pilotoId, deltaSeg) => {
    if (!esAdminEfectivo) return;
    actualizarResultadoDeEvento(eventoId, (actual) => {
      let nombrePiloto = '';
      const nuevaClasificacion = (actual.clasificacion || []).map((p) => {
        if (String(p.id) === String(pilotoId)) {
          nombrePiloto = p.piloto;
          const penActual = parseFloat(p.penalizacionSeg) || 0;
          const penNueva = Math.max(0, penActual + deltaSeg);
          return {
            ...p,
            penalizacionSeg: penNueva,
            motivoSancion: penNueva > 0 ? (p.motivoSancion || 'PENALIZACIÓN ADMIN') : ''
          };
        }
        return p;
      });

      const nuevasSanciones =
        deltaSeg > 0 && nombrePiloto
          ? [
              ...(actual.sanciones || []),
              {
                id: crypto.randomUUID(),
                piloto: nombrePiloto,
                segundos: deltaSeg,
                motivo: `PENALIZACIÓN +${deltaSeg}S`,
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
  };

  const handleAgregarPilotoResultado = (e, eventoId) => {
    e.preventDefault();
    if (!esAdminEfectivo || !formAgregarPilotoResultado.piloto.trim()) return;
    const tiempoSeg = parsearTiempoSegundos(formAgregarPilotoResultado.tiempo) ?? 245;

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
        tramosSeg: [tiempoSeg / 4, tiempoSeg / 4, tiempoSeg / 4, tiempoSeg / 4],
        puntosAsignados: 10
      };
      return {
        ...actual,
        clasificacion: [...(actual.clasificacion || []), nuevoPiloto]
      };
    });

    setFormAgregarPilotoResultado((prev) => ({ ...prev, piloto: '', auto: '' }));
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
    const estaFinalizado = Number(ev.finalizado) === 1 || Boolean(resultadosEventos[String(ev.id)]);
    const nuevoArchivado = Number(ev.archivado) === 1 ? 0 : 1;
    const nuevoFinalizado = nuevoArchivado === 0 ? 0 : (estaFinalizado ? 1 : 0);

    if (nuevoFinalizado === 1) {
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
    }

    const { error } = await api
      .from('eventos')
      .eq('id', ev.id)
      .update({ archivado: nuevoArchivado, finalizado: nuevoFinalizado });
    if (error) {
      await api.from('eventos').eq('id', ev.id).update({ archivado: nuevoArchivado });
    }
    setEventos((prev) =>
      prev.map((item) =>
        item.id === ev.id ? { ...item, archivado: nuevoArchivado, finalizado: nuevoFinalizado } : item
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

    const categoriasLista = ev.categorias
      ? ev.categorias.split(',').map((c) => c.trim().toUpperCase()).filter(Boolean)
      : [];
    const autosLista = ev.modelos_autos
      ? ev.modelos_autos.split(',').map((m) => m.trim().toUpperCase()).filter(Boolean)
      : [];

    const nombrePerfil = (perfilActual?.nombre_piloto || usuario?.email?.split('@')[0] || '').trim().toUpperCase();
    const paisPerfil = (perfilActual?.nacionalidad || perfilActual?.pais_origen || 'ARGENTINA').trim().toUpperCase();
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
    if (!eventoModalActivo || !formInscripcion.nombre_piloto.trim()) return;
    setEnviandoInscripcion(true);

    const nombreFinal = (perfil?.nombre_piloto || formInscripcion.nombre_piloto).trim().toUpperCase();
    const paisFinal = (perfil?.nacionalidad || formInscripcion.pais_origen || 'ARGENTINA').trim().toUpperCase();
    const steamFinal = (perfil?.steam_id || formInscripcion.steam_id || '').trim();

    const { error } = await api.from('inscripciones').insert([{
      evento_id: eventoModalActivo.id,
      nombre_piloto: nombreFinal,
      categoria_seleccionada: (formInscripcion.categoria_seleccionada || 'GENERAL').trim().toUpperCase(),
      auto_seleccionado: (formInscripcion.auto_seleccionado || 'LIBRE').trim().toUpperCase(),
      pais_origen: paisFinal,
      steam_id: steamFinal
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
    Number(ev?.finalizado) === 1 || Boolean(resultadosEventos[String(ev?.id)]);

  const eventosActivos = eventos.filter(
    (ev) => Number(ev.archivado) !== 1 && !esEventoFinalizado(ev)
  );
  const eventosArchivados = eventos.filter((ev) => Number(ev.archivado) === 1);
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

    setFiltroCategoriaResultado('TODAS');
    setFormSancionAdmin({
      pilotoId: datoRes.clasificacion?.[0]?.id || '',
      segundos: '10',
      motivo: ''
    });
    setEventoResultadoAbierto(ev);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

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
        className={`backdrop-blur-md border rounded-xl p-3 shadow-lg flex items-center justify-between gap-2.5 ${
          esOficialTarjeta
            ? 'bg-neutral-900/70 border-[#38bdf8]/35'
            : 'bg-neutral-900/50 border-white/10'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-10 h-10 rounded-full bg-neutral-800 border border-[#38bdf8]/50 flex items-center justify-center overflow-hidden font-wrc text-[#38bdf8] text-sm flex-shrink-0">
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

          <div className="space-y-0.5 overflow-hidden leading-tight">
            <div className="flex items-center gap-1.5 min-w-0">
              <h3 className="font-wrc text-sm text-white truncate">{nombrePiloto}</h3>
              {esOficialTarjeta && (
                <span className="text-[8px] font-wrc bg-[#38bdf8]/20 text-[#38bdf8] border border-[#38bdf8]/40 px-1.5 py-0.5 rounded shrink-0">
                  OFICIAL
                </span>
              )}
            </div>
            <p className="text-[10px] font-wrc uppercase truncate">
              <span className="text-[#38bdf8]">EQUIPO:</span>{' '}
              <span className={esOficialTarjeta ? 'text-sky-200 font-bold' : 'text-neutral-200'}>
                {equipoTexto}
              </span>
            </p>
            <p className="text-[10px] font-wrc uppercase truncate">
              <span className="text-[#38bdf8]">PAÍS:</span>{' '}
              <span className="text-white">{obtenerBanderaPais(m.nacionalidad || m.pais_origen)}</span>
            </p>
            {provinciaTexto && (
              <p className="text-[10px] font-wrc uppercase truncate">
                <span className="text-[#38bdf8]">PROVINCIA:</span>{' '}
                <span className="text-neutral-200">{provinciaTexto}</span>
              </p>
            )}
          </div>
        </div>

        {esAdminEfectivo && (
          <button
            type="button"
            onClick={() => abrirModalMiembroAdmin(m)}
            className="bg-[#38bdf8]/15 hover:bg-[#38bdf8] text-[#38bdf8] hover:text-slate-950 border border-[#38bdf8]/40 font-wrc text-[10px] font-black px-2.5 py-1.5 rounded-lg transition cursor-pointer shrink-0"
          >
            VER / EDITAR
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
                  onClick={() => { setVistaAdminActiva(!vistaAdminActiva); setMenuUsuarioAbierto(false); }}
                  className="text-xs font-wrc tracking-wider transition text-[#38bdf8] hover:text-sky-200 cursor-pointer"
                >
                  {vistaAdminActiva ? 'VER COMO PILOTO' : 'CAMBIAR A VISTA ADMIN'}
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

      <main className="relative z-10 max-w-6xl mx-auto px-4 py-4 min-h-[82vh] flex-1 w-full flex flex-col justify-between">

        {pestanaActiva === 'inicio' && (
          <div className="flex-1 flex flex-col justify-center min-h-[calc(100vh-92px)] space-y-4">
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
                      onClick={() => setNoticiaLecturaModal(slideActualData)}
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
                          className="bg-red-950/85 hover:bg-red-900/95 text-red-300 border border-red-500/40 font-wrc text-[11px] px-3 py-2 rounded-lg transition cursor-pointer"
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

        {pestanaActiva === 'resultados' && usuario && (
          <div className="space-y-5 w-full max-w-[1360px] mx-auto">
            {eventoResultadoAbierto ? (() => {
              const evAbierto =
                eventos.find((e) => String(e.id) === String(eventoResultadoAbierto.id)) ||
                eventoResultadoAbierto;
              const evId = String(evAbierto.id);
              const insEv = inscripciones.filter((i) => String(i.evento_id) === evId);
              const datosRes =
                resultadosEventos[evId] || crearDatosResultadoInicialEvento(evAbierto, insEv, miembros);

              const categoriasEnResultado = Array.from(
                new Set([
                  ...(evAbierto.categorias || '')
                    .split(',')
                    .map((c) => c.trim().toUpperCase())
                    .filter(Boolean),
                  ...(datosRes.clasificacion || []).map((p) => (p.categoria || 'GENERAL').toUpperCase())
                ])
              );
              const listaCategorias = categoriasEnResultado.length > 0 ? categoriasEnResultado : ['GENERAL'];

              const filasFiltradasCategoria = (datosRes.clasificacion || []).filter((p) =>
                filtroCategoriaResultado === 'TODAS'
                  ? true
                  : String(p.categoria || 'GENERAL').toUpperCase() === filtroCategoriaResultado
              );

              const clasificacionOrdenada = [...filasFiltradasCategoria]
                .map((p) => {
                  const base = parseFloat(p.tiempoBaseSeg) || 0;
                  const pen = parseFloat(p.penalizacionSeg) || 0;
                  return {
                    ...p,
                    tiempoTotalSeg: base + pen
                  };
                })
                .sort((a, b) => a.tiempoTotalSeg - b.tiempoTotalSeg);

              const ganadorGeneral = clasificacionOrdenada[0] || null;
              const top3General = clasificacionOrdenada.slice(0, 3);
              const mejorTiempoReferencia = clasificacionOrdenada[0]?.tiempoTotalSeg ?? 0;

              return (
                <section className="space-y-5 normal-case">
                  <div className="flex flex-wrap items-center justify-between gap-3 bg-neutral-950/90 backdrop-blur-md border border-[#38bdf8]/40 rounded-2xl p-4 sm:p-5 shadow-2xl">
                    <div className="space-y-1">
                      <span className="text-[10px] font-wrc tracking-widest text-[#38bdf8]">
                        RESULTADO OFICIAL DEL EVENTO • {evAbierto.fecha}
                      </span>
                      <h2 className="font-wrc text-2xl sm:text-3xl text-white uppercase leading-tight">
                        {evAbierto.titulo}
                      </h2>
                      <p className="text-xs text-neutral-300">
                        {obtenerNombreCampeonato(evAbierto.campeonato_id)
                          ? `${obtenerNombreCampeonato(evAbierto.campeonato_id)}${evAbierto.numero_fecha ? ` • FECHA ${evAbierto.numero_fecha}` : ''}`
                          : 'EVENTO OFICIAL'}
                        {' • '}
                        <span className="text-sky-300 font-semibold">
                          {clasificacionOrdenada.length} PILOTOS CLASIFICADOS
                        </span>
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {esAdminEfectivo && (
                        <button
                          type="button"
                          onClick={() => handleEnviarPuntosCampeonato(evAbierto, datosRes)}
                          className={`font-wrc text-xs font-black px-4 py-2 rounded-xl transition cursor-pointer shadow-lg ${
                            datosRes.puntosEnviados
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/50'
                              : 'bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950'
                          }`}
                        >
                          {datosRes.puntosEnviados ? '✓ PUNTOS ENVIADOS AL CAMPEONATO' : '🏆 MANDAR PUNTOS AL CAMPEONATO'}
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => setEventoResultadoAbierto(null)}
                        className="bg-neutral-900 hover:bg-neutral-800 text-white border border-white/20 font-wrc text-xs px-4 py-2 rounded-xl transition cursor-pointer"
                      >
                        ← VOLVER A RESULTADOS
                      </button>
                    </div>
                  </div>

                  {/* Filtro por categoría */}
                  <div className="flex flex-wrap items-center justify-between gap-2 bg-neutral-900/70 border border-white/10 rounded-xl px-4 py-2.5">
                    <span className="font-wrc text-xs text-neutral-300">FILTRAR CATEGORÍA:</span>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => setFiltroCategoriaResultado('TODAS')}
                        className={`px-3 py-1 rounded-lg font-wrc text-[10px] transition cursor-pointer ${
                          filtroCategoriaResultado === 'TODAS'
                            ? 'bg-[#38bdf8] text-slate-950 font-black'
                            : 'bg-neutral-950 text-neutral-300 border border-white/10 hover:text-white'
                        }`}
                      >
                        TODAS
                      </button>
                      {listaCategorias.map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setFiltroCategoriaResultado(cat)}
                          className={`px-3 py-1 rounded-lg font-wrc text-[10px] transition cursor-pointer ${
                            filtroCategoriaResultado === cat
                              ? 'bg-[#38bdf8] text-slate-950 font-black'
                              : 'bg-neutral-950 text-neutral-300 border border-white/10 hover:text-white'
                          }`}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Estadísticas generales + Ganador del rally */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="bg-gradient-to-br from-[#38bdf8]/20 via-neutral-950/90 to-neutral-950/95 border border-[#38bdf8]/50 rounded-2xl p-4 shadow-xl flex items-center gap-3.5">
                      <img
                        src={ganadorGeneral?.foto || FOTO_DEFAULT_FAMA}
                        alt={ganadorGeneral?.piloto || 'Ganador'}
                        className="w-14 h-14 rounded-full object-cover border-2 border-[#38bdf8] bg-neutral-900 shrink-0"
                      />
                      <div className="min-w-0">
                        <span className="text-[10px] font-wrc text-[#38bdf8] block">🏁 GANADOR DEL RALLY</span>
                        <h3 className="font-wrc text-xl text-white truncate">
                          {ganadorGeneral?.piloto || 'SIN REGISTRO'}
                        </h3>
                        <p className="text-[11px] text-neutral-300 truncate">
                          {ganadorGeneral?.auto || 'RALLY CAR'} •{' '}
                          <span className="font-mono text-[#38bdf8] font-bold">
                            {ganadorGeneral ? formatearTiempoRally(ganadorGeneral.tiempoTotalSeg) : '--:--.---'}
                          </span>
                        </p>
                      </div>
                    </div>

                    <div className="bg-neutral-950/85 border border-white/15 rounded-2xl p-4 shadow-xl flex flex-col justify-between">
                      <span className="text-[10px] font-wrc text-[#38bdf8]">📊 ESTADÍSTICAS DEL EVENTO</span>
                      <div className="grid grid-cols-3 gap-2 pt-2 text-center">
                        <div className="bg-neutral-900/80 rounded-xl p-2 border border-white/5">
                          <span className="block font-wrc text-lg text-white">{clasificacionOrdenada.length}</span>
                          <span className="text-[9px] font-wrc text-neutral-400">PILOTOS</span>
                        </div>
                        <div className="bg-neutral-900/80 rounded-xl p-2 border border-white/5">
                          <span className="block font-wrc text-lg text-[#38bdf8]">{listaCategorias.length}</span>
                          <span className="text-[9px] font-wrc text-neutral-400">CATEGORÍAS</span>
                        </div>
                        <div className="bg-neutral-900/80 rounded-xl p-2 border border-white/5">
                          <span className="block font-wrc text-lg text-amber-300">
                            {(datosRes.sanciones || []).length}
                          </span>
                          <span className="text-[9px] font-wrc text-neutral-400">SANCIONES</span>
                        </div>
                      </div>
                    </div>

                    <div className="bg-neutral-950/85 border border-white/15 rounded-2xl p-4 shadow-xl flex flex-col justify-between">
                      <span className="text-[10px] font-wrc text-[#38bdf8]">🏆 ESTADO DE CAMPEONATO</span>
                      <p className="text-xs text-neutral-200 mt-1">
                        {datosRes.puntosEnviados
                          ? 'Los puntos de esta fecha ya fueron enviados y cargados al campeonato.'
                          : 'Clasificación lista para revisión y envío de puntos al campeonato.'}
                      </p>
                      <span className="text-[10px] font-wrc text-emerald-300 mt-2">
                        {datosRes.puntosEnviados ? '✓ PUNTOS CARGADOS' : 'PENDIENTE DE ENVÍO'}
                      </span>
                    </div>
                  </div>

                  {/* Podio Top 3 en forma de escalones con fotos por categoría */}
                  <div className="bg-neutral-950/85 border border-white/15 rounded-2xl p-4 sm:p-6 shadow-xl space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                      <h3 className="font-wrc text-lg sm:text-xl text-[#38bdf8]">
                        🥇🥈🥉 PODIO TOP 3 — {filtroCategoriaResultado === 'TODAS' ? 'GENERAL / CATEGORÍAS' : filtroCategoriaResultado}
                      </h3>
                      <span className="text-[10px] font-wrc text-neutral-400">ESCALONES OFICIALES CON FOTO</span>
                    </div>

                    {top3General.length === 0 ? (
                      <p className="text-xs text-neutral-400 text-center py-4 font-wrc">
                        NO HAY PILOTOS EN ESTA CATEGORÍA.
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end pt-4">
                        {/* 2do escalón */}
                        <div className="order-2 md:order-1 bg-neutral-900/80 border border-neutral-400/40 rounded-2xl p-4 text-center flex flex-col items-center justify-end min-h-[210px] shadow-lg">
                          {top3General[1] ? (
                            <>
                              <span className="bg-neutral-300 text-slate-950 font-wrc text-[10px] font-black px-3 py-0.5 rounded-full mb-2">
                                🥈 2º PUESTO
                              </span>
                              <img
                                src={top3General[1].foto || FOTO_DEFAULT_FAMA}
                                alt={top3General[1].piloto}
                                className="w-16 h-16 rounded-full object-cover border-2 border-neutral-300 bg-neutral-950 mb-2"
                              />
                              <p className="font-wrc text-base text-white truncate max-w-full">{top3General[1].piloto}</p>
                              <p className="text-[10px] text-neutral-300">{top3General[1].categoria} • {top3General[1].auto}</p>
                              <p className="font-mono text-xs text-neutral-200 mt-1">
                                {formatearTiempoRally(top3General[1].tiempoTotalSeg)}
                              </p>
                              <div className="w-full mt-3 h-8 bg-neutral-400/20 border-t-2 border-neutral-300 rounded-t-lg flex items-center justify-center font-wrc text-xs text-neutral-200">
                                ESCALÓN #2
                              </div>
                            </>
                          ) : (
                            <span className="text-xs font-wrc text-neutral-500">2º PUESTO VACANTE</span>
                          )}
                        </div>

                        {/* 1er escalón */}
                        <div className="order-1 md:order-2 bg-gradient-to-b from-[#38bdf8]/20 to-neutral-900/90 border-2 border-[#38bdf8] rounded-2xl p-5 text-center flex flex-col items-center justify-end min-h-[250px] shadow-[0_0_25px_rgba(56,189,248,0.2)]">
                          {top3General[0] && (
                            <>
                              <span className="bg-[#38bdf8] text-slate-950 font-wrc text-[10px] font-black px-3 py-0.5 rounded-full mb-2">
                                🥇 1º PUESTO • GANADOR
                              </span>
                              <img
                                src={top3General[0].foto || FOTO_DEFAULT_FAMA}
                                alt={top3General[0].piloto}
                                className="w-20 h-20 rounded-full object-cover border-2 border-[#38bdf8] bg-neutral-950 mb-2 shadow-[0_0_15px_rgba(56,189,248,0.35)]"
                              />
                              <p className="font-wrc text-lg text-[#38bdf8] truncate max-w-full">{top3General[0].piloto}</p>
                              <p className="text-[10px] text-neutral-200">{top3General[0].categoria} • {top3General[0].auto}</p>
                              <p className="font-mono text-sm text-white font-bold mt-1">
                                {formatearTiempoRally(top3General[0].tiempoTotalSeg)}
                              </p>
                              <div className="w-full mt-3 h-12 bg-[#38bdf8]/25 border-t-2 border-[#38bdf8] rounded-t-lg flex items-center justify-center font-wrc text-xs text-[#38bdf8]">
                                ESCALÓN #1
                              </div>
                            </>
                          )}
                        </div>

                        {/* 3er escalón */}
                        <div className="order-3 bg-neutral-900/80 border border-amber-600/40 rounded-2xl p-4 text-center flex flex-col items-center justify-end min-h-[190px] shadow-lg">
                          {top3General[2] ? (
                            <>
                              <span className="bg-amber-600 text-white font-wrc text-[10px] font-black px-3 py-0.5 rounded-full mb-2">
                                🥉 3º PUESTO
                              </span>
                              <img
                                src={top3General[2].foto || FOTO_DEFAULT_FAMA}
                                alt={top3General[2].piloto}
                                className="w-14 h-14 rounded-full object-cover border-2 border-amber-500 bg-neutral-950 mb-2"
                              />
                              <p className="font-wrc text-base text-white truncate max-w-full">{top3General[2].piloto}</p>
                              <p className="text-[10px] text-neutral-300">{top3General[2].categoria} • {top3General[2].auto}</p>
                              <p className="font-mono text-xs text-neutral-200 mt-1">
                                {formatearTiempoRally(top3General[2].tiempoTotalSeg)}
                              </p>
                              <div className="w-full mt-3 h-6 bg-amber-600/20 border-t-2 border-amber-500 rounded-t-lg flex items-center justify-center font-wrc text-xs text-amber-300">
                                ESCALÓN #3
                              </div>
                            </>
                          ) : (
                            <span className="text-xs font-wrc text-neutral-500">3º PUESTO VACANTE</span>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Podios por cada categoría */}
                    {listaCategorias.length > 1 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-3 border-t border-white/10">
                        {listaCategorias.map((catNombre) => {
                          const podCat = (datosRes.clasificacion || [])
                            .filter((p) => String(p.categoria || 'GENERAL').toUpperCase() === catNombre)
                            .map((p) => ({
                              ...p,
                              tiempoTotalSeg: (parseFloat(p.tiempoBaseSeg) || 0) + (parseFloat(p.penalizacionSeg) || 0)
                            }))
                            .sort((a, b) => a.tiempoTotalSeg - b.tiempoTotalSeg)
                            .slice(0, 3);

                          return (
                            <div key={catNombre} className="bg-neutral-900/70 border border-white/10 rounded-xl p-3 space-y-2">
                              <h4 className="font-wrc text-xs text-[#38bdf8] border-b border-white/10 pb-1">
                                PODIO CATEGORÍA: {catNombre}
                              </h4>
                              {podCat.length === 0 ? (
                                <p className="text-[11px] text-neutral-400">Sin pilotos en esta categoría.</p>
                              ) : (
                                podCat.map((pil, idx) => (
                                  <div key={pil.id || idx} className="flex items-center justify-between gap-2 text-xs">
                                    <div className="flex items-center gap-2 min-w-0">
                                      <span className="font-wrc text-xs text-amber-300">
                                        {idx === 0 ? '🥇' : idx === 1 ? '🥈' : '🥉'}
                                      </span>
                                      <img
                                        src={pil.foto || FOTO_DEFAULT_FAMA}
                                        alt={pil.piloto}
                                        className="w-6 h-6 rounded-full object-cover border border-white/20 shrink-0"
                                      />
                                      <span className="font-wrc text-white truncate">{pil.piloto}</span>
                                    </div>
                                    <span className="font-mono text-[11px] text-sky-300 shrink-0">
                                      {formatearTiempoRally(pil.tiempoTotalSeg)}
                                    </span>
                                  </div>
                                ))
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Tabla de tiempo total */}
                  <div className="bg-neutral-950/90 border border-white/15 rounded-2xl overflow-hidden shadow-xl">
                    <div className="px-4 py-3 bg-white/5 border-b border-white/10 flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-wrc text-base sm:text-lg text-[#38bdf8]">
                        ⏱️ TABLA DE TIEMPO TOTAL DEL RALLY
                      </h3>
                      <span className="text-[10px] font-mono text-neutral-400">
                        INCLUYE PENALIZACIONES APLICADAS
                      </span>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-white/10 text-[10px] font-wrc text-neutral-400 bg-black/40">
                            <th className="py-2.5 px-3">POS</th>
                            <th className="py-2.5 px-3">PILOTO</th>
                            <th className="py-2.5 px-3">CATEGORÍA</th>
                            <th className="py-2.5 px-3">AUTO</th>
                            <th className="py-2.5 px-3">PENALIZACIÓN</th>
                            <th className="py-2.5 px-3">TIEMPO TOTAL</th>
                            <th className="py-2.5 px-3">DIF 1º</th>
                            {esAdminEfectivo && <th className="py-2.5 px-3 text-right">ADMIN</th>}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/10 text-xs">
                          {clasificacionOrdenada.map((fila, idx) => {
                            const difPrimero = idx === 0 ? 0 : fila.tiempoTotalSeg - mejorTiempoReferencia;
                            const penSeg = parseFloat(fila.penalizacionSeg) || 0;

                            return (
                              <tr key={fila.id || idx} className="hover:bg-white/5 transition">
                                <td className="py-2.5 px-3 font-wrc text-sm text-[#38bdf8]">#{idx + 1}</td>
                                <td className="py-2.5 px-3 font-wrc text-sm text-white">
                                  <div className="flex items-center gap-2">
                                    <img
                                      src={fila.foto || FOTO_DEFAULT_FAMA}
                                      alt={fila.piloto}
                                      className="w-7 h-7 rounded-full object-cover border border-white/20 shrink-0"
                                    />
                                    <span>{fila.piloto}</span>
                                  </div>
                                </td>
                                <td className="py-2.5 px-3 text-neutral-300">{fila.categoria || 'GENERAL'}</td>
                                <td className="py-2.5 px-3 text-neutral-300">{fila.auto || '-'}</td>
                                <td className="py-2.5 px-3 font-mono">
                                  {penSeg > 0 ? (
                                    <span className="text-red-400 font-bold">+{penSeg}s</span>
                                  ) : (
                                    <span className="text-neutral-500">0s</span>
                                  )}
                                </td>
                                <td className="py-2.5 px-3 font-mono font-bold text-white">
                                  {formatearTiempoRally(fila.tiempoTotalSeg)}
                                </td>
                                <td className="py-2.5 px-3 font-mono text-sky-300">
                                  {idx === 0 ? '—' : `+${difPrimero.toFixed(3)}s`}
                                </td>
                                {esAdminEfectivo && (
                                  <td className="py-2.5 px-3 text-right whitespace-nowrap">
                                    <div className="inline-flex items-center gap-1">
                                      <button
                                        type="button"
                                        onClick={() => handleAjustarPenalizacionRapida(evAbierto.id, fila.id, 5)}
                                        className="bg-red-500/20 hover:bg-red-500/35 text-red-300 border border-red-500/40 font-mono text-[10px] px-2 py-0.5 rounded cursor-pointer"
                                      >
                                        +5s
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleAjustarPenalizacionRapida(evAbierto.id, fila.id, 10)}
                                        className="bg-red-500/20 hover:bg-red-500/35 text-red-300 border border-red-500/40 font-mono text-[10px] px-2 py-0.5 rounded cursor-pointer"
                                      >
                                        +10s
                                      </button>
                                      {penSeg > 0 && (
                                        <button
                                          type="button"
                                          onClick={() =>
                                            handleAjustarPenalizacionRapida(evAbierto.id, fila.id, -penSeg)
                                          }
                                          className="bg-neutral-800 hover:bg-neutral-700 text-neutral-200 border border-white/15 font-mono text-[10px] px-2 py-0.5 rounded cursor-pointer"
                                        >
                                          0s
                                        </button>
                                      )}
                                    </div>
                                  </td>
                                )}
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Récords de tiempo en los tramos y sanciones */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <div className="bg-neutral-950/85 border border-white/15 rounded-2xl p-4 sm:p-5 shadow-xl space-y-3">
                      <h3 className="font-wrc text-base sm:text-lg text-[#38bdf8]">
                        ⚡ RÉCORDS DE TIEMPO EN LOS TRAMOS (SCRATCH)
                      </h3>
                      <div className="space-y-2">
                        {(datosRes.recordsTramos || []).map((rec, idx) => (
                          <div
                            key={rec.tramo || idx}
                            className="bg-neutral-900/80 border border-white/10 rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2"
                          >
                            <div>
                              <span className="font-wrc text-xs text-[#38bdf8] block">{rec.tramo}</span>
                              <span className="font-wrc text-sm text-white">{rec.piloto}</span>
                              {rec.auto && <span className="text-[11px] text-neutral-400 ml-2">({rec.auto})</span>}
                            </div>
                            <span className="font-mono text-xs sm:text-sm font-bold text-emerald-300">
                              {formatearTiempoRally(rec.tiempoSeg)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="bg-neutral-950/85 border border-white/15 rounded-2xl p-4 sm:p-5 shadow-xl space-y-3">
                      <h3 className="font-wrc text-base sm:text-lg text-amber-300">
                        🚨 SANCIONES Y PENALIZACIONES REGISTRADAS
                      </h3>

                      {(datosRes.sanciones || []).length === 0 ? (
                        <p className="text-xs text-neutral-400 bg-neutral-900/60 border border-white/5 rounded-xl p-4 text-center">
                          No se registraron sanciones en este evento finalizado.
                        </p>
                      ) : (
                        <div className="space-y-2">
                          {(datosRes.sanciones || []).map((sanc) => (
                            <div
                              key={sanc.id}
                              className="bg-red-950/25 border border-red-500/30 rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2"
                            >
                              <div>
                                <span className="font-wrc text-sm text-white block">{sanc.piloto}</span>
                                <span className="text-xs text-red-200">{sanc.motivo}</span>
                              </div>
                              <span className="font-mono text-xs font-bold text-red-300 shrink-0">
                                +{sanc.segundos}s
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Panel de administración de resultados y penalizaciones */}
                  {esAdminEfectivo && (
                    <div className="bg-neutral-900/85 border border-[#38bdf8]/40 rounded-2xl p-4 sm:p-5 shadow-2xl space-y-4">
                      <h3 className="font-wrc text-base text-[#38bdf8]">
                        ⚙️ PANEL ADMIN DE RESULTADOS — PENALIZACIONES, TIEMPOS Y PUNTOS
                      </h3>

                      <form onSubmit={(e) => handleAplicarSancionResultado(e, evAbierto.id)} className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                        <select
                          value={formSancionAdmin.pilotoId}
                          onChange={(e) => setFormSancionAdmin({ ...formSancionAdmin, pilotoId: e.target.value })}
                          className="bg-neutral-950 border border-white/15 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                        >
                          {(datosRes.clasificacion || []).map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.piloto}
                            </option>
                          ))}
                        </select>

                        <input
                          type="number"
                          placeholder="SEGUNDOS (EJ: 10)"
                          value={formSancionAdmin.segundos}
                          onChange={(e) => setFormSancionAdmin({ ...formSancionAdmin, segundos: e.target.value })}
                          className="bg-neutral-950 border border-white/15 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                          required
                        />

                        <input
                          type="text"
                          placeholder="MOTIVO DE SANCIÓN / PENALIZACIÓN"
                          value={formSancionAdmin.motivo}
                          onChange={(e) => setFormSancionAdmin({ ...formSancionAdmin, motivo: e.target.value })}
                          className="bg-neutral-950 border border-white/15 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                        />

                        <button
                          type="submit"
                          className="bg-red-500/20 hover:bg-red-500/35 text-red-200 border border-red-500/50 font-wrc text-xs font-black px-4 py-2 rounded-xl transition cursor-pointer"
                        >
                          + APLICAR PENALIZACIÓN
                        </button>
                      </form>

                      <form onSubmit={(e) => handleAgregarPilotoResultado(e, evAbierto.id)} className="grid grid-cols-1 sm:grid-cols-5 gap-2.5 pt-3 border-t border-white/10">
                        <input
                          type="text"
                          placeholder="PILOTO"
                          value={formAgregarPilotoResultado.piloto}
                          onChange={(e) => setFormAgregarPilotoResultado({ ...formAgregarPilotoResultado, piloto: e.target.value })}
                          className="bg-neutral-950 border border-white/15 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                          required
                        />
                        <input
                          type="text"
                          placeholder="CATEGORÍA"
                          value={formAgregarPilotoResultado.categoria}
                          onChange={(e) => setFormAgregarPilotoResultado({ ...formAgregarPilotoResultado, categoria: e.target.value })}
                          className="bg-neutral-950 border border-white/15 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                        />
                        <input
                          type="text"
                          placeholder="AUTO"
                          value={formAgregarPilotoResultado.auto}
                          onChange={(e) => setFormAgregarPilotoResultado({ ...formAgregarPilotoResultado, auto: e.target.value })}
                          className="bg-neutral-950 border border-white/15 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                        />
                        <input
                          type="text"
                          placeholder="TIEMPO (MM:SS.mmm)"
                          value={formAgregarPilotoResultado.tiempo}
                          onChange={(e) => setFormAgregarPilotoResultado({ ...formAgregarPilotoResultado, tiempo: e.target.value })}
                          className="bg-neutral-950 border border-white/15 rounded-xl px-3 py-2 text-xs text-white font-mono outline-none focus:border-[#38bdf8]"
                        />
                        <button
                          type="submit"
                          className="bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-wrc text-xs font-black px-4 py-2 rounded-xl transition cursor-pointer"
                        >
                          + AGREGAR TIEMPO
                        </button>
                      </form>
                    </div>
                  )}
                </section>
              );
            })() : (
              <>
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
                  <div>
                    <h2 className="font-wrc text-xl md:text-2xl text-[#38bdf8] tracking-wide">
                      RESULTADOS DE EVENTOS FINALIZADOS
                    </h2>
                    <p className="text-neutral-300 text-[10px] md:text-xs font-wrc">
                      SELECCIONÁ UN EVENTO FINALIZADO PARA VER SU CLASIFICACIÓN COMPLETA, PODIO, RÉCORDS Y SANCIONES.
                    </p>
                  </div>
                  {esAdminEfectivo && (
                    <span className="text-[10px] font-wrc px-3 py-1 rounded-full bg-[#38bdf8]/15 border border-[#38bdf8]/40 text-[#38bdf8]">
                      ⚙️ MODO ADMIN ACTIVO • PENALIZACIONES Y PUNTOS
                    </span>
                  )}
                </div>

                {eventosFinalizados.length === 0 ? (
                  <div className="bg-neutral-900/60 border border-white/10 rounded-xl p-8 text-center space-y-2">
                    <p className="font-wrc text-sm text-neutral-300">
                      NO HAY EVENTOS FINALIZADOS TODAVÍA.
                    </p>
                    <p className="text-xs text-neutral-400 normal-case">
                      {esAdminEfectivo
                        ? 'Andá a la pestaña EVENTOS y tocá "FINALIZAR EVENTO" para enviarlo automáticamente acá.'
                        : 'Cuando finalice un evento oficial, su tarjeta aparecerá aquí con el botón "Ver Resultado".'}
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {eventosFinalizados.map((ev) => {
                      const nombreCamp = obtenerNombreCampeonato(ev.campeonato_id);
                      const infoHora = convertirHorarioDesdeArgentina(ev.fecha, ev.horario);
                      const paisEvento = extraerPaisEvento(ev);
                      const etiquetaInsignia = nombreCamp
                        ? `${nombreCamp}${ev.numero_fecha ? ` • F${ev.numero_fecha}` : ''}`
                        : 'EVENTO FINALIZADO';
                      const datoRes = resultadosEventos[String(ev.id)];

                      return (
                        <article
                          key={ev.id}
                          className="bg-neutral-950/90 backdrop-blur-md border border-white/15 rounded-xl overflow-hidden shadow-lg flex flex-col justify-between"
                        >
                          <div>
                            <div className="relative h-28 sm:h-32 w-full bg-neutral-900 overflow-hidden border-b border-white/10">
                              <img
                                src={obtenerImagenEvento(ev, imagenesEventosLocales)}
                                alt={ev.titulo}
                                className="w-full h-full object-cover"
                              />
                              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-black/30" />
                              <div className="absolute top-2 left-2 flex items-center gap-1.5 flex-wrap max-w-[92%]">
                                <span className="bg-black/80 border border-white/20 text-white font-wrc text-[9px] px-2 py-0.5 rounded truncate">
                                  {etiquetaInsignia}
                                </span>
                                {paisEvento && renderBanderaRally(paisEvento)}
                              </div>
                            </div>

                            <div className="px-3 py-2.5 space-y-1">
                              <div className="flex items-baseline justify-between gap-2">
                                <h3 className="font-wrc text-sm sm:text-base text-white leading-tight truncate">
                                  {ev.titulo}
                                </h3>
                                <span className="text-[10px] font-mono text-neutral-300 shrink-0">
                                  📅 {ev.fecha}
                                </span>
                              </div>

                              <div className="flex items-center justify-between gap-2 text-[10px]">
                                <span className="text-neutral-300 font-wrc truncate">
                                  CAT: {ev.categorias || 'GENERAL'}
                                </span>
                                <div className="text-right leading-none shrink-0 font-mono">
                                  <span className="text-[#38bdf8] font-bold">
                                    🕒 {infoHora.horaConvertida}
                                  </span>
                                  {!infoHora.esMismaHora && (
                                    <span className="block text-[8px] text-neutral-400 mt-0.5">
                                      ARG: {infoHora.horaArgentina}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>

                          <div className="px-3 pb-2.5 pt-1 flex flex-wrap items-center justify-between gap-1.5">
                            <button
                              type="button"
                              onClick={() => abrirVistaResultadoEvento(ev)}
                              className="flex-1 bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-wrc text-[10px] font-black py-1.5 px-3 rounded-lg transition cursor-pointer uppercase"
                            >
                              VER RESULTADO
                            </button>

                            {esAdminEfectivo && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => abrirVistaResultadoEvento(ev)}
                                  className="bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-400/40 font-wrc text-[9px] font-black py-1.5 px-2 rounded-lg transition cursor-pointer uppercase"
                                >
                                  PENALIZAR / PUNTOS
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleEnviarPuntosCampeonato(ev, datoRes || crearDatosResultadoInicialEvento(ev, [], miembros))}
                                  className={`font-wrc text-[9px] font-black py-1.5 px-2 rounded-lg transition cursor-pointer uppercase border ${
                                    datoRes?.puntosEnviados
                                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40'
                                      : 'bg-neutral-900 hover:bg-neutral-800 text-[#38bdf8] border-[#38bdf8]/40'
                                  }`}
                                >
                                  {datoRes?.puntosEnviados ? '✓ PUNTOS' : 'MANDAR PUNTOS'}
                                </button>
                              </>
                            )}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {pestanaActiva === 'campeonato' && usuario && (
          <Campeonatos esAdmin={esAdminEfectivo} />
        )}

        {pestanaActiva === 'historia' && (
          <div className="space-y-4 w-full max-w-5xl mx-auto">
            <div className="flex justify-between items-center gap-3">
              <div>
                <h2 className="font-wrc text-xl md:text-2xl text-[#38bdf8] tracking-wide">HISTORIA DEL EQUIPO</h2>
                <p className="text-neutral-300 text-[10px] md:text-[11px] font-wrc">NUESTROS ORÍGENES, TRAYECTORIA Y EVOLUCIÓN EN EL SIMRACING.</p>
              </div>
              {esAdminEfectivo && !editandoConfig && (
                <button
                  onClick={() => setEditandoConfig(true)}
                  className="bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-wrc text-[10px] px-3 py-1.5 rounded-lg transition cursor-pointer font-black shrink-0"
                >
                  ✏️ EDITAR HISTORIA, REDES Y PIE
                </button>
              )}
            </div>

            <div className="bg-neutral-900/65 backdrop-blur-md border border-white/10 rounded-xl p-4 sm:p-6 shadow-xl">
              {!editandoConfig ? (
                <div className="text-neutral-200 text-[11px] md:text-xs leading-relaxed font-sans font-medium whitespace-pre-line space-y-2.5">
                  {config.historia_texto || "HISTORIA NO DEFINIDA. PUEDES AGREGARLA DESDE EL PANEL DE ADMINISTRACIÓN."}
                </div>
              ) : (
                <form onSubmit={handleGuardarConfig} className="space-y-3">
                  <div className="space-y-2 border-b border-white/10 pb-3">
                    <p className="text-[10px] text-[#38bdf8] font-wrc">TEXTO DE TEMPORADA / ANIVERSARIO (PIE DE PÁGINA):</p>
                    <div>
                      <label className="block text-[9px] text-neutral-300 mb-1">ETIQUETA / RESUMEN</label>
                      <input
                        type="text"
                        value={config.inicio_badge || ''}
                        onChange={(e) => setConfig({ ...config, inicio_badge: e.target.value })}
                        placeholder={DEFAULT_INICIO_BADGE}
                        className="w-full bg-neutral-950 border border-white/15 rounded-lg px-2.5 py-1.5 text-[11px] text-white outline-none focus:border-[#38bdf8]"
                      />
                    </div>
                  </div>

                  <div className="space-y-2 border-b border-white/10 pb-3">
                    <p className="text-[10px] text-[#38bdf8] font-wrc">LINKS DE REDES SOCIALES:</p>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                      <div>
                        <label className="block text-[9px] text-neutral-300 mb-1">INSTAGRAM</label>
                        <input
                          type="text"
                          value={config.instagram || ''}
                          onChange={(e) => setConfig({ ...config, instagram: e.target.value })}
                          placeholder="https://instagram.com/tu_cuenta"
                          className="w-full bg-neutral-950 border border-white/15 rounded-lg px-2.5 py-1.5 text-[11px] text-white lowercase outline-none focus:border-[#38bdf8]"
                        />
                      </div>
                      <div>
                        <label className="block text-[9px] text-neutral-300 mb-1">TIKTOK</label>
                        <input
                          type="text"
                          value={config.tiktok || ''}
                          onChange={(e) => setConfig({ ...config, tiktok: e.target.value })}
                          placeholder="https://tiktok.com/@tu_cuenta"
                          className="w-full bg-neutral-950 border border-white/15 rounded-lg px-2.5 py-1.5 text-[11px] text-white lowercase outline-none focus:border-[#38bdf8]"
                        />
                      </div>
                      <div>
                        <label className="block text-[9px] text-neutral-300 mb-1">DISCORD</label>
                        <input
                          type="text"
                          value={config.discord || ''}
                          onChange={(e) => setConfig({ ...config, discord: e.target.value })}
                          placeholder="https://discord.gg/tu_invitacion"
                          className="w-full bg-neutral-950 border border-white/15 rounded-lg px-2.5 py-1.5 text-[11px] text-white lowercase outline-none focus:border-[#38bdf8]"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <p className="text-[10px] text-[#38bdf8] font-wrc">TEXTO DE LA HISTORIA:</p>
                    <textarea
                      rows={12}
                      value={config.historia_texto}
                      onChange={(e) => setConfig({ ...config, historia_texto: e.target.value.toUpperCase() })}
                      className="w-full bg-neutral-950 border border-[#38bdf8]/50 rounded-xl p-3 text-[11px] md:text-xs text-white focus:border-[#38bdf8] outline-none font-sans uppercase leading-relaxed"
                    />
                  </div>

                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setEditandoConfig(false)}
                      className="bg-neutral-800 text-neutral-300 font-wrc text-[10px] px-3 py-1.5 rounded-lg cursor-pointer"
                    >
                      CANCELAR
                    </button>
                    <button
                      type="submit"
                      className="bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-wrc text-[10px] font-black px-4 py-1.5 rounded-lg transition shadow cursor-pointer"
                    >
                      💾 GUARDAR CAMBIOS
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}

        {pestanaActiva === 'calendario' && usuario && (
          <div className="space-y-4 w-full max-w-[1360px] mx-auto">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
              <div>
                <h2 className="font-wrc text-xl md:text-2xl text-[#38bdf8] tracking-wide">
                  {subVistaCalendario === 'oficial' ? 'CALENDARIO OFICIAL' : 'CALENDARIO DE CARRERAS Y FECHAS'}
                </h2>
                <p className="text-neutral-300 text-[10px] md:text-xs font-wrc">
                  {subVistaCalendario === 'oficial'
                    ? 'CARGÁS EN HORA ARGENTINA Y CADA PILOTO VE LA HORA AUTOMÁTICA DE SU UBICACIÓN.'
                    : 'NAVEGA POR LOS MESES DEL 2027 EN ADELANTE PARA CUMPLEAÑOS Y FECHAS IMPORTANTES.'}
                </p>
              </div>

              <div className="flex items-center gap-1 bg-neutral-900/85 p-1 rounded-xl border border-white/15">
                <button
                  type="button"
                  onClick={() => setSubVistaCalendario('oficial')}
                  className={`px-3 py-1 rounded-lg font-wrc text-[10px] tracking-wider transition cursor-pointer ${
                    subVistaCalendario === 'oficial'
                      ? 'bg-[#38bdf8] text-slate-950 font-black'
                      : 'text-neutral-300 hover:text-white'
                  }`}
                >
                  🏁 CALENDARIO OFICIAL ({carrerasOficiales.length})
                </button>
                <button
                  type="button"
                  onClick={() => setSubVistaCalendario('mensual')}
                  className={`px-3 py-1 rounded-lg font-wrc text-[10px] tracking-wider transition cursor-pointer ${
                    subVistaCalendario === 'mensual'
                      ? 'bg-[#38bdf8] text-slate-950 font-black'
                      : 'text-neutral-300 hover:text-white'
                  }`}
                >
                  📅 VISTA MENSUAL
                </button>
              </div>
            </div>

            {subVistaCalendario === 'oficial' && (
              <div className="space-y-4">
                {esAdminEfectivo && (
                  <form
                    onSubmit={handleCrearCarreraOficial}
                    className="bg-neutral-900/80 backdrop-blur-md border border-[#38bdf8]/35 rounded-xl p-3.5 shadow-xl space-y-2.5 max-w-5xl"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-wrc text-xs text-[#38bdf8] tracking-wider">
                        ⚙️ AGREGAR CARRERA AL CALENDARIO OFICIAL (ADMIN)
                      </h3>
                      <span className="text-[10px] font-wrc text-sky-200 bg-[#38bdf8]/15 border border-[#38bdf8]/30 px-2.5 py-0.5 rounded-full">
                        BASE OFICIAL: HORA ARGENTINA (UTC-3)
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-2">
                      <input
                        type="text"
                        placeholder="TÍTULO (EJ: PRINCESA DE ASTURIAS)"
                        value={nuevaCarreraOficial.titulo}
                        onChange={(e) =>
                          setNuevaCarreraOficial({ ...nuevaCarreraOficial, titulo: e.target.value.toUpperCase() })
                        }
                        className="bg-neutral-950 border border-white/15 rounded-lg px-2.5 py-1.5 text-[11px] text-white outline-none focus:border-[#38bdf8]"
                        required
                      />
                      <input
                        type="text"
                        placeholder="CAMPEONATO / RALLY"
                        value={nuevaCarreraOficial.subtitulo}
                        onChange={(e) =>
                          setNuevaCarreraOficial({ ...nuevaCarreraOficial, subtitulo: e.target.value.toUpperCase() })
                        }
                        className="bg-neutral-950 border border-white/15 rounded-lg px-2.5 py-1.5 text-[11px] text-white outline-none focus:border-[#38bdf8]"
                      />
                      <select
                        value={nuevaCarreraOficial.pais}
                        onChange={(e) =>
                          setNuevaCarreraOficial({ ...nuevaCarreraOficial, pais: e.target.value })
                        }
                        aria-label="Bandera del campeonato o rally"
                        className="bg-neutral-950 border border-[#38bdf8]/40 rounded-lg px-2.5 py-1.5 text-[11px] text-[#38bdf8] font-wrc outline-none focus:border-[#38bdf8] cursor-pointer"
                      >
                        {PAISES_RALLY_OPCIONES.map((op) => (
                          <option key={op.codigo} value={op.nombre} className="bg-neutral-950 text-white">
                            🏳️ {op.nombre}
                          </option>
                        ))}
                      </select>
                      <input
                        type="date"
                        value={nuevaCarreraOficial.fecha}
                        onChange={(e) =>
                          setNuevaCarreraOficial({ ...nuevaCarreraOficial, fecha: e.target.value })
                        }
                        className="bg-neutral-950 border border-white/15 rounded-lg px-2.5 py-1.5 text-[11px] text-white outline-none focus:border-[#38bdf8]"
                        required
                      />
                      <input
                        type="text"
                        placeholder="HORA ARG (EJ: 11:30)"
                        value={nuevaCarreraOficial.horario}
                        onChange={(e) =>
                          setNuevaCarreraOficial({ ...nuevaCarreraOficial, horario: e.target.value.toUpperCase() })
                        }
                        className="bg-neutral-950 border border-white/15 rounded-lg px-2.5 py-1.5 text-[11px] text-white outline-none focus:border-[#38bdf8]"
                      />
                    </div>

                    <input
                      type="text"
                      placeholder="DESCRIPCIÓN / TRAMO / DETALLES"
                      value={nuevaCarreraOficial.descripcion}
                      onChange={(e) =>
                        setNuevaCarreraOficial({ ...nuevaCarreraOficial, descripcion: e.target.value.toUpperCase() })
                      }
                      className="w-full bg-neutral-950 border border-white/15 rounded-lg px-2.5 py-1.5 text-[11px] text-white outline-none focus:border-[#38bdf8]"
                    />

                    <div>
                      <label className="block text-[9px] text-neutral-300 font-wrc mb-1">
                        MINIATURA DE LA CARRERA
                      </label>
                      <SubirImagen
                        currentUrl={nuevaCarreraOficial.imagen_url}
                        inicial="R"
                        onUpload={(img) =>
                          setNuevaCarreraOficial({ ...nuevaCarreraOficial, imagen_url: normalizarUrlImagen(img) })
                        }
                      />
                    </div>

                    <div className="flex justify-end">
                      <button
                        type="submit"
                        className="bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-wrc text-[10px] font-black px-3.5 py-1.5 rounded-lg transition cursor-pointer"
                      >
                        + PUBLICAR EN CALENDARIO OFICIAL
                      </button>
                    </div>
                  </form>
                )}

                {carrerasOficiales.length === 0 ? (
                  <div className="bg-neutral-900/60 border border-white/10 rounded-xl p-6 text-center font-wrc text-xs text-neutral-400">
                    NO HAY CARRERAS CARGADAS EN EL CALENDARIO OFICIAL TODAVÍA.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {carrerasOficiales.map((carrera) => {
                      const listaCarrera = participacionesOficiales.filter(
                        (p) => String(p.carrera_id) === String(carrera.id)
                      );
                      const yaParticipa = listaCarrera.some(
                        (p) =>
                          String(p.piloto_nombre || '').trim().toUpperCase() ===
                          nombrePilotoActualNormalizado
                      );
                      const infoHora = convertirHorarioDesdeArgentina(
                        carrera.fecha,
                        carrera.horario
                      );
                      const { pais, descripcionLimpia } = extraerPaisYDescripcionCarrera(carrera);

                      return (
                        <article
                          key={carrera.id}
                          className="bg-neutral-950/90 backdrop-blur-md border border-white/15 rounded-xl overflow-hidden shadow-lg flex flex-col justify-between"
                        >
                          <div>
                            <div className="relative h-28 sm:h-32 w-full bg-neutral-900 overflow-hidden border-b border-white/10">
                              <img
                                src={normalizarUrlImagen(carrera.imagen_url) || '/FondoTaller.png'}
                                alt={carrera.titulo}
                                className="w-full h-full object-cover"
                              />
                              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-black/30" />
                              <div className="absolute top-2 left-2 flex items-center gap-1.5 flex-wrap max-w-[92%]">
                                <span className="bg-black/80 border border-white/20 text-white font-wrc text-[9px] px-2 py-0.5 rounded truncate">
                                  {carrera.subtitulo || 'RALLY OFICIAL'}
                                </span>
                                {pais && renderBanderaRally(pais)}
                              </div>
                            </div>

                            <div className="px-3 py-2.5 space-y-1">
                              <div className="flex items-baseline justify-between gap-2">
                                <h3 className="font-wrc text-sm sm:text-base text-white leading-tight truncate">
                                  {carrera.titulo}
                                </h3>
                                <span className="text-[10px] font-mono text-neutral-300 shrink-0">
                                  📅 {carrera.fecha}
                                </span>
                              </div>

                              <div className="flex items-center justify-between gap-2 text-[10px]">
                                <span className="text-neutral-300 font-wrc truncate">
                                  {descripcionLimpia || 'FECHA OFICIAL'}
                                </span>
                                <div className="text-right leading-none shrink-0 font-mono">
                                  <span className="text-[#38bdf8] font-bold">
                                    🕒 {infoHora.horaConvertida}
                                  </span>
                                  {!infoHora.esMismaHora && (
                                    <span className="block text-[8px] text-neutral-400 mt-0.5">
                                      ARG: {infoHora.horaArgentina}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>

                          <div className="px-3 pb-2.5 pt-1 flex flex-wrap items-center justify-between gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleToggleParticipoOficial(carrera)}
                              className={`flex-1 font-wrc text-[10px] font-black py-1 px-2.5 rounded-lg transition cursor-pointer ${
                                yaParticipa
                                  ? 'bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-400/50'
                                  : 'bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950'
                              }`}
                            >
                              {yaParticipa ? '✓ PARTICIPANDO' : 'PARTICIPO'}
                            </button>

                            {esAdminEfectivo && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => abrirEditarCarreraOficial(carrera)}
                                  className="bg-[#38bdf8]/15 hover:bg-[#38bdf8]/30 text-[#38bdf8] border border-[#38bdf8]/40 font-wrc text-[9px] font-black py-1 px-2 rounded-lg transition cursor-pointer"
                                >
                                  EDITAR
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setCarreraParticipantesModal(carrera)}
                                  className="bg-neutral-900 hover:bg-neutral-800 text-[#38bdf8] border border-[#38bdf8]/40 font-wrc text-[9px] font-black py-1 px-2 rounded-lg transition cursor-pointer"
                                >
                                  VER ({listaCarrera.length})
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleEliminarCarreraOficial(carrera.id)}
                                  className="bg-red-600/20 hover:bg-red-600/35 text-red-300 border border-red-500/40 font-wrc text-[9px] py-1 px-2 rounded-lg transition cursor-pointer"
                                >
                                  ✕
                                </button>
                              </>
                            )}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {subVistaCalendario === 'mensual' && (
              <div className="space-y-4 max-w-3xl mx-auto">
                <div className="flex justify-end">
                  <div className="flex items-center gap-1.5 bg-neutral-900/80 border border-[#38bdf8]/40 px-2.5 py-1 rounded-lg shadow-lg">
                    <button
                      onClick={() => cambiarMes(-1)}
                      className="text-[#38bdf8] hover:text-white font-wrc text-[10px] px-2 py-0.5 bg-neutral-950 rounded border border-neutral-800 transition cursor-pointer"
                    >
                      ◀ ANTERIOR
                    </button>
                    <span className="font-wrc text-xs text-white tracking-wider px-1.5 min-w-[95px] text-center">
                      {nombresMeses[fechaActualCalendario.getMonth()]} {fechaActualCalendario.getFullYear()}
                    </span>
                    <button
                      onClick={() => cambiarMes(1)}
                      className="text-[#38bdf8] hover:text-white font-wrc text-[10px] px-2 py-0.5 bg-neutral-950 rounded border border-neutral-800 transition cursor-pointer"
                    >
                      SIGUIENTE ▶
                    </button>
                  </div>
                </div>

                {esAdminEfectivo && (
                  <form onSubmit={handleCrearCalendario} className="bg-neutral-900/75 backdrop-blur-md border border-[#38bdf8]/30 rounded-xl p-3.5 shadow-xl space-y-2">
                    <h3 className="font-wrc text-xs text-[#38bdf8] tracking-wider">⚙️ AGREGAR CUMPLEAÑOS O FECHA IMPORTANTE (ADMIN)</h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                      <input
                        type="text"
                        placeholder="TÍTULO (EJ: CUMPLEAÑOS PILOTO)"
                        value={nuevoCalendario.titulo}
                        onChange={(e) => setNuevoCalendario({ ...nuevoCalendario, titulo: e.target.value.toUpperCase() })}
                        className="bg-neutral-950 border border-white/15 rounded-lg px-2.5 py-1.5 text-[11px] text-white outline-none focus:border-[#38bdf8]"
                        required
                      />
                      <input
                        type="date"
                        value={nuevoCalendario.fecha}
                        onChange={(e) => setNuevoCalendario({ ...nuevoCalendario, fecha: e.target.value })}
                        className="bg-neutral-950 border border-white/15 rounded-lg px-2.5 py-1.5 text-[11px] text-white outline-none focus:border-[#38bdf8]"
                        required
                      />
                      <input
                        type="text"
                        placeholder="DESCRIPCIÓN / DETALLE"
                        value={nuevoCalendario.descripcion}
                        onChange={(e) => setNuevoCalendario({ ...nuevoCalendario, descripcion: e.target.value.toUpperCase() })}
                        className="bg-neutral-950 border border-white/15 rounded-lg px-2.5 py-1.5 text-[11px] text-white outline-none focus:border-[#38bdf8]"
                      />
                    </div>
                    <div className="flex justify-end">
                      <button
                        type="submit"
                        className="bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-wrc text-[10px] font-black px-3.5 py-1.5 rounded-lg transition cursor-pointer"
                      >
                        + GUARDAR FECHA
                      </button>
                    </div>
                  </form>
                )}

                <div className="bg-neutral-900/65 backdrop-blur-md border border-white/10 rounded-xl p-3.5 md:p-4 shadow-2xl space-y-2">
                  <div className="grid grid-cols-7 gap-1 text-center font-wrc text-[#38bdf8] text-[10px] border-b border-white/10 pb-1.5">
                    <span>LUN</span><span>MAR</span><span>MIÉ</span><span>JUE</span><span>VIE</span><span>SÁB</span><span>DOM</span>
                  </div>

                  <div className="grid grid-cols-7 gap-1.5">
                    {obtenerDiasDelMes().map((item, idx) => {
                      if (!item) {
                        return <div key={`empty-${idx}`} className="h-11 md:h-14 rounded-lg bg-black/20 border border-transparent"></div>;
                      }

                      const tieneCarrera = item.eventos.length > 0;

                      return (
                        <div
                          key={item.fecha}
                          onClick={() => {
                            if (tieneCarrera) {
                              setDiaSeleccionadoModal(item.eventos[0]);
                              cargarAsistentesCalendario(item.eventos[0].id);
                            }
                          }}
                          className={`h-11 md:h-14 rounded-lg p-1.5 flex flex-col justify-between transition border relative overflow-hidden ${
                            tieneCarrera
                              ? 'bg-[#38bdf8]/15 border-[#38bdf8]/60 shadow-[0_0_10px_rgba(56,189,248,0.22)] cursor-pointer hover:bg-[#38bdf8]/25'
                              : 'bg-neutral-950/40 border-white/5 hover:border-white/20'
                          }`}
                        >
                          <span className={`font-wrc text-[11px] md:text-xs leading-none ${tieneCarrera ? 'text-[#38bdf8] font-black' : 'text-neutral-400'}`}>
                            {item.dia}
                          </span>

                          {tieneCarrera && (
                            <div className="flex items-center gap-0.5 text-[8px] font-wrc text-sky-200 uppercase bg-[#38bdf8]/20 px-1 py-0.5 rounded border border-[#38bdf8]/35 truncate leading-none">
                              <span>🎉</span>
                              <span className="truncate">{item.eventos[0].titulo}</span>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {esAdminEfectivo && calendario.length > 0 && (
                  <div className="bg-neutral-900/60 border border-white/10 rounded-xl p-3 space-y-1.5">
                    <h3 className="font-wrc text-[11px] text-[#38bdf8]">FECHAS CARGADAS EN CALENDARIO MENSUAL</h3>
                    <div className="divide-y divide-white/10">
                      {calendario.map((c) => (
                        <div key={c.id} className="py-1.5 flex justify-between items-center gap-2 text-[11px]">
                          <div className="truncate">
                            <span className="text-[#38bdf8] font-mono mr-2">{c.fecha}</span>
                            <span className="font-bold text-white">{c.titulo}</span>
                            {c.descripcion && <span className="text-neutral-400 ml-2 text-[10px]">— {c.descripcion}</span>}
                          </div>
                          <button
                            onClick={() => handleEliminarCalendario(c.id)}
                            className="text-red-400 hover:text-red-300 bg-red-500/10 border border-red-500/30 px-2 py-0.5 rounded text-[10px] cursor-pointer shrink-0"
                          >
                            ELIMINAR
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {pestanaActiva === 'livetiming' && usuario && (
          <LiveTiming />
        )}

        {pestanaActiva === 'eventos' && usuario && (
          <div className="space-y-4 w-full max-w-[1360px] mx-auto">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
              <div>
                <h2 className="font-wrc text-xl md:text-2xl text-[#38bdf8] tracking-wide">INSCRIPCIONES Y CAMPEONATOS</h2>
                <p className="text-neutral-300 text-[10px] md:text-xs font-wrc">FECHAS ACTIVAS CON MINIATURA, HORA AUTOMÁTICA Y ARCHIVO ORDENADO POR CAMPEONATO.</p>
              </div>

              <div className="flex items-center gap-1.5 bg-neutral-900/80 p-1 rounded-xl border border-white/15">
                <button
                  type="button"
                  onClick={() => setSubVistaEventos('activos')}
                  className={`px-3 py-1.5 rounded-lg font-wrc text-[10px] tracking-wider transition cursor-pointer ${
                    subVistaEventos === 'activos'
                      ? 'bg-[#38bdf8] text-slate-950 font-black'
                      : 'text-neutral-300 hover:text-white'
                  }`}
                >
                  EVENTOS ACTIVOS ({eventosActivos.length})
                </button>
                <button
                  type="button"
                  onClick={() => setSubVistaEventos('historial')}
                  className={`px-3 py-1.5 rounded-lg font-wrc text-[10px] tracking-wider transition cursor-pointer ${
                    subVistaEventos === 'historial'
                      ? 'bg-[#38bdf8] text-slate-950 font-black'
                      : 'text-neutral-300 hover:text-white'
                  }`}
                >
                  ARCHIVO / HISTORIAL ({eventosArchivados.length})
                </button>
              </div>
            </div>

            {esAdminEfectivo && (
              <form onSubmit={handleCrearEvento} className="bg-neutral-900/80 backdrop-blur-md border border-[#38bdf8]/35 rounded-xl p-3.5 shadow-xl space-y-2.5 max-w-5xl">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-wrc text-xs text-[#38bdf8] tracking-wider">⚙️ CREAR NUEVO EVENTO (ADMIN)</h3>
                  <span className="text-[10px] font-wrc text-sky-200 bg-[#38bdf8]/15 border border-[#38bdf8]/30 px-2.5 py-0.5 rounded-full">
                    BASE OFICIAL: HORA ARGENTINA (UTC-3)
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-2">
                  <input
                    type="text"
                    placeholder="TÍTULO DEL EVENTO"
                    value={nuevoEvento.titulo}
                    onChange={(e) => setNuevoEvento({ ...nuevoEvento, titulo: e.target.value.toUpperCase() })}
                    className="bg-neutral-950 border border-white/15 rounded-lg px-2.5 py-1.5 text-[11px] text-white outline-none focus:border-[#38bdf8]"
                    required
                  />
                  <select
                    value={nuevoEvento.pais}
                    onChange={(e) => setNuevoEvento({ ...nuevoEvento, pais: e.target.value })}
                    aria-label="Bandera o país del evento"
                    className="bg-neutral-950 border border-[#38bdf8]/40 rounded-lg px-2.5 py-1.5 text-[11px] text-[#38bdf8] font-wrc outline-none focus:border-[#38bdf8] cursor-pointer"
                  >
                    {PAISES_RALLY_OPCIONES.map((op) => (
                      <option key={op.codigo} value={op.nombre} className="bg-neutral-950 text-white">
                        🏳️ {op.nombre}
                      </option>
                    ))}
                  </select>
                  <input
                    type="date"
                    value={nuevoEvento.fecha}
                    onChange={(e) => setNuevoEvento({ ...nuevoEvento, fecha: e.target.value })}
                    className="bg-neutral-950 border border-white/15 rounded-lg px-2.5 py-1.5 text-[11px] text-white outline-none focus:border-[#38bdf8]"
                    required
                  />
                  <input
                    type="text"
                    placeholder="HORARIO (EJ: 21:00 HS)"
                    value={nuevoEvento.horario}
                    onChange={(e) => setNuevoEvento({ ...nuevoEvento, horario: e.target.value.toUpperCase() })}
                    className="bg-neutral-950 border border-white/15 rounded-lg px-2.5 py-1.5 text-[11px] text-white outline-none focus:border-[#38bdf8]"
                  />
                  <select
                    value={nuevoEvento.campeonato_id}
                    onChange={(e) => setNuevoEvento({ ...nuevoEvento, campeonato_id: e.target.value, numero_fecha: 1 })}
                    className="bg-neutral-950 border border-white/15 rounded-lg px-2.5 py-1.5 text-[11px] text-white outline-none focus:border-[#38bdf8]"
                  >
                    <option value="">SIN CAMPEONATO VINCULADO</option>
                    {campeonatosDisponibles.map((camp) => (
                      <option key={camp.id} value={camp.id}>{camp.nombre}</option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                  <input
                    type="text"
                    placeholder="CATEGORÍAS (EJ: RC2, AYGO CUP)"
                    value={nuevoEvento.categorias}
                    onChange={(e) => setNuevoEvento({ ...nuevoEvento, categorias: e.target.value.toUpperCase() })}
                    className="bg-neutral-950 border border-white/15 rounded-lg px-2.5 py-1.5 text-[11px] text-white outline-none focus:border-[#38bdf8]"
                  />
                  <input
                    type="text"
                    placeholder="MODELOS DE AUTOS"
                    value={nuevoEvento.modelos_autos}
                    onChange={(e) => setNuevoEvento({ ...nuevoEvento, modelos_autos: e.target.value.toUpperCase() })}
                    className="bg-neutral-950 border border-white/15 rounded-lg px-2.5 py-1.5 text-[11px] text-white outline-none focus:border-[#38bdf8]"
                  />
                  {nuevoEvento.campeonato_id && (
                    <input
                      type="number"
                      min="1"
                      max="30"
                      placeholder="N° FECHA (EJ: 1)"
                      value={nuevoEvento.numero_fecha}
                      onChange={(e) => setNuevoEvento({ ...nuevoEvento, numero_fecha: e.target.value })}
                      className="bg-neutral-950 border border-[#38bdf8]/40 rounded-lg px-2.5 py-1.5 text-[11px] text-white outline-none focus:border-[#38bdf8]"
                    />
                  )}
                </div>

                <div>
                  <label className="block text-[9px] text-neutral-300 font-wrc mb-1">
                    MINIATURA DEL EVENTO
                  </label>
                  <SubirImagen
                    currentUrl={nuevoEvento.imagen_url}
                    inicial="E"
                    onUpload={(img) => {
                      const url = normalizarUrlImagen(img);
                      setNuevoEvento((prev) => ({ ...prev, imagen_url: url }));
                    }}
                  />
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-wrc text-[10px] font-black px-4 py-1.5 rounded-lg transition cursor-pointer"
                  >
                    + PUBLICAR EVENTO
                  </button>
                </div>
              </form>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 bg-neutral-900/50 border border-white/10 rounded-xl px-3.5 py-2 max-w-5xl">
              <span className="text-[10px] font-wrc text-neutral-300">
                {subVistaEventos === 'activos' ? 'FECHAS DISPONIBLES PARA INSCRIBIRSE' : 'FECHAS ARCHIVADAS PARA CONSULTAR HISTORIAL'}
              </span>
              <select
                value={filtroCampeonatoEvento}
                onChange={(e) => setFiltroCampeonatoEvento(e.target.value)}
                className="bg-neutral-950 border border-[#38bdf8]/40 text-[#38bdf8] text-[10px] font-wrc rounded-lg px-2.5 py-1 outline-none cursor-pointer"
              >
                <option value="TODOS">CAMPEONATO: TODOS</option>
                <option value="SIN_CAMPEONATO">EVENTOS SUELTOS</option>
                {campeonatosDisponibles.map((camp) => (
                  <option key={camp.id} value={camp.id}>{camp.nombre}</option>
                ))}
              </select>
            </div>

            {eventosFiltrados.length === 0 ? (
              <div className="bg-neutral-900/50 border border-white/10 rounded-xl p-6 text-center text-neutral-400 font-wrc text-xs">
                {subVistaEventos === 'activos'
                  ? 'NO HAY EVENTOS ACTIVOS EN ESTE FILTRO.'
                  : 'NO HAY EVENTOS ARCHIVADOS EN ESTE FILTRO.'}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {eventosFiltrados.map((ev) => {
                  const cantidadInscriptos = inscripciones.filter(
                    (ins) => String(ins.evento_id) === String(ev.id)
                  ).length;
                  const nombreCamp = obtenerNombreCampeonato(ev.campeonato_id);
                  const estaArchivado = Number(ev.archivado) === 1;
                  const infoHora = convertirHorarioDesdeArgentina(ev.fecha, ev.horario);
                  const paisEvento = extraerPaisEvento(ev);
                  const etiquetaInsignia = nombreCamp
                    ? `${nombreCamp}${ev.numero_fecha ? ` • F${ev.numero_fecha}` : ''}`
                    : 'EVENTO OFICIAL';

                  return (
                    <article
                      key={ev.id}
                      className="bg-neutral-950/90 backdrop-blur-md border border-white/15 rounded-xl overflow-hidden shadow-lg flex flex-col justify-between"
                    >
                      <div>
                        <div className="relative h-28 sm:h-32 w-full bg-neutral-900 overflow-hidden border-b border-white/10">
                          <img
                            src={obtenerImagenEvento(ev, imagenesEventosLocales)}
                            alt={ev.titulo}
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-black/30" />
                          <div className="absolute top-2 left-2 flex items-center gap-1.5 flex-wrap max-w-[92%]">
                            <span className="bg-black/80 border border-white/20 text-white font-wrc text-[9px] px-2 py-0.5 rounded truncate">
                              {etiquetaInsignia}
                            </span>
                            {paisEvento && renderBanderaRally(paisEvento)}
                          </div>
                        </div>

                        <div className="px-3 py-2.5 space-y-1">
                          <div className="flex items-baseline justify-between gap-2">
                            <h3 className="font-wrc text-sm sm:text-base text-white leading-tight truncate">
                              {ev.titulo}
                            </h3>
                            <span className="text-[10px] font-mono text-neutral-300 shrink-0">
                              📅 {ev.fecha}
                            </span>
                          </div>

                          <div className="flex items-center justify-between gap-2 text-[10px]">
                            <span className="text-neutral-300 font-wrc truncate">
                              CAT: {ev.categorias || 'GENERAL'}
                            </span>
                            <div className="text-right leading-none shrink-0 font-mono">
                              <span className="text-[#38bdf8] font-bold">
                                🕒 {infoHora.horaConvertida}
                              </span>
                              {!infoHora.esMismaHora && (
                                <span className="block text-[8px] text-neutral-400 mt-0.5">
                                  ARG: {infoHora.horaArgentina}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="px-3 pb-2.5 pt-1 flex flex-wrap items-center justify-between gap-1.5">
                        {!estaArchivado && (
                          <button
                            type="button"
                            onClick={() => abrirModalEvento(ev)}
                            className="flex-1 bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-wrc text-[10px] font-black py-1 px-2.5 rounded-lg transition cursor-pointer uppercase"
                          >
                            INSCRIBIRSE
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => setEventoListaModal(ev)}
                          className="bg-neutral-900 hover:bg-neutral-800 text-[#38bdf8] border border-[#38bdf8]/40 font-wrc text-[9px] font-black py-1 px-2 rounded-lg transition cursor-pointer uppercase"
                        >
                          VER ({cantidadInscriptos})
                        </button>

                        <button
                          type="button"
                          onClick={() => setEventoHistorialModal(ev)}
                          className="bg-neutral-900 hover:bg-neutral-800 text-sky-200 border border-white/20 font-wrc text-[9px] font-black py-1 px-2 rounded-lg transition cursor-pointer uppercase"
                        >
                          TIEMPOS
                        </button>

                        {esAdminEfectivo && (
                          <>
                            {!estaArchivado && (
                              <button
                                type="button"
                                onClick={() => handleFinalizarEvento(ev)}
                                className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-wrc text-[9px] font-black py-1 px-2 rounded-lg transition cursor-pointer uppercase"
                              >
                                FINALIZAR EVENTO
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => abrirEditarEvento(ev)}
                              className="bg-[#38bdf8]/15 hover:bg-[#38bdf8]/30 text-[#38bdf8] border border-[#38bdf8]/40 font-wrc text-[9px] font-black py-1 px-2 rounded-lg transition cursor-pointer"
                            >
                              EDITAR
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleArchivarEvento(ev)}
                              className="bg-neutral-800 hover:bg-neutral-700 text-neutral-200 border border-white/15 font-wrc text-[9px] py-1 px-2 rounded-lg transition cursor-pointer"
                            >
                              {estaArchivado ? 'RESTAURAR' : 'ARCHIVAR'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleEliminarEvento(ev.id)}
                              className="bg-red-600/20 hover:bg-red-600/35 text-red-300 border border-red-500/40 font-wrc text-[9px] py-1 px-2 rounded-lg transition cursor-pointer"
                            >
                              ✕
                            </button>
                          </>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {pestanaActiva === 'fama' && (
          <div className="space-y-5 max-w-4xl mx-auto">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
              <div>
                <h2 className="font-wrc text-xl md:text-2xl text-[#38bdf8] tracking-wide">
                  SALÓN DE LA FAMA - PODIO DE CAMPEONES
                </h2>
                <p className="text-neutral-200 text-[10px] md:text-xs font-wrc mt-0.5 uppercase">
                  LOS PILOTOS CON MÁS TÍTULOS OFICIALES EN LA HISTORIA DE ESPÍNDOLA COMPETICIÓN.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    descargarImagenSalonFama({
                      hallFama,
                      totalTitulos: totalCampeonatosEquipo,
                      obtenerFoto: obtenerFotoFama,
                      formato: '16:9'
                    })
                  }
                  disabled={hallFama.length === 0}
                  className="bg-neutral-900/90 hover:bg-neutral-800 text-[#38bdf8] border border-[#38bdf8]/50 font-wrc text-[10px] md:text-xs px-3 py-2 rounded-xl transition cursor-pointer disabled:opacity-40"
                >
                  📥 DESCARGAR 16:9
                </button>

                <button
                  type="button"
                  onClick={() =>
                    descargarImagenSalonFama({
                      hallFama,
                      totalTitulos: totalCampeonatosEquipo,
                      obtenerFoto: obtenerFotoFama,
                      formato: '9:16'
                    })
                  }
                  disabled={hallFama.length === 0}
                  className="bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-wrc font-black text-[10px] md:text-xs px-3 py-2 rounded-xl transition cursor-pointer disabled:opacity-40"
                >
                  📱 DESCARGAR 9:16
                </button>

                <div className="bg-black/65 backdrop-blur-md border border-[#38bdf8]/40 px-3 py-1.5 rounded-xl flex items-center gap-2.5 shadow-xl">
                  <div className="w-7 h-7 rounded-lg bg-[#38bdf8]/15 border border-[#38bdf8]/30 flex items-center justify-center text-sm">
                    🏆
                  </div>
                  <div>
                    <span className="block text-[9px] font-wrc text-neutral-400 uppercase tracking-widest">
                      CAMPEONATOS EN TOTAL
                    </span>
                    <span className="font-wrc text-base md:text-lg text-[#38bdf8] leading-none">
                      {totalCampeonatosEquipo} TÍTULOS
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {esAdminEfectivo && (
              <form onSubmit={handleGuardarPilotoFama} className="bg-neutral-900/75 backdrop-blur-md border border-[#38bdf8]/30 rounded-xl p-3.5 shadow-xl space-y-2.5">
                <h3 className="font-wrc text-xs text-[#38bdf8] tracking-wider">
                  ⚙️ {editandoId !== null ? 'EDITAR PILOTO DEL SALÓN DE LA FAMA' : 'AGREGAR PILOTO AL SALÓN DE LA FAMA'} (ADMIN)
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                  <input
                    type="text"
                    placeholder="NOMBRE"
                    value={nuevoPilotoFama.nombre}
                    onChange={(e) => setNuevoPilotoFama({ ...nuevoPilotoFama, nombre: e.target.value.toUpperCase() })}
                    className="bg-neutral-950 border border-white/15 rounded-lg px-2.5 py-1.5 text-[11px] text-white outline-none focus:border-[#38bdf8]"
                    required
                  />
                  <input
                    type="text"
                    placeholder="NACIONALIDAD"
                    value={nuevoPilotoFama.nacionalidad}
                    onChange={(e) => setNuevoPilotoFama({ ...nuevoPilotoFama, nacionalidad: e.target.value.toUpperCase() })}
                    className="bg-neutral-950 border border-white/15 rounded-lg px-2.5 py-1.5 text-[11px] text-white outline-none focus:border-[#38bdf8]"
                  />
                  <input
                    type="number"
                    placeholder="TÍTULOS"
                    value={nuevoPilotoFama.campeonatos}
                    onChange={(e) => setNuevoPilotoFama({ ...nuevoPilotoFama, campeonatos: e.target.value })}
                    className="bg-neutral-950 border border-white/15 rounded-lg px-2.5 py-1.5 text-[11px] text-white outline-none focus:border-[#38bdf8]"
                    required
                  />
                </div>
                <SubirImagen
                  currentUrl={nuevoPilotoFama.foto}
                  inicial={(nuevoPilotoFama.nombre || 'E').charAt(0).toUpperCase()}
                  onUpload={(base64) => setNuevoPilotoFama({ ...nuevoPilotoFama, foto: normalizarUrlImagen(base64) })}
                />
                <div className="flex justify-end gap-2">
                  {editandoId !== null && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditandoId(null);
                        setNuevoPilotoFama({ nombre: '', nacionalidad: 'ARGENTINA', campeonatos: '', foto: '' });
                      }}
                      className="bg-neutral-800 text-neutral-300 font-wrc text-[10px] px-3 py-1 rounded-lg cursor-pointer"
                    >
                      CANCELAR
                    </button>
                  )}
                  <button
                    type="submit"
                    className="bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-wrc text-[10px] font-black px-3.5 py-1.5 rounded-lg transition cursor-pointer"
                  >
                    {editandoId !== null ? 'GUARDAR CAMBIOS' : '+ AGREGAR AL SALÓN'}
                  </button>
                </div>
              </form>
            )}

            {hallFama.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 items-center pt-4 pb-1">
                {hallFama[1] && (
                  <div className="order-2 md:order-1 relative bg-black/70 backdrop-blur-md border border-neutral-400/50 rounded-xl p-3.5 text-center shadow-xl flex flex-col items-center justify-between">
                    <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 bg-neutral-200 text-slate-950 font-wrc text-[9px] px-2.5 py-0.5 rounded-full shadow tracking-wider flex items-center gap-1 whitespace-nowrap">
                      <span>🥈</span> 2º PUESTO
                    </div>
                    <div className="w-14 h-14 rounded-full overflow-hidden border-2 border-neutral-300 mt-2.5 mb-1.5 shadow bg-neutral-900">
                      <img src={obtenerFotoFama(hallFama[1])} alt={hallFama[1].nombre} className="w-full h-full object-cover" />
                    </div>
                    <div className="space-y-0.5">
                      <h3 className="font-wrc text-base md:text-lg text-white tracking-wide leading-tight">{hallFama[1].nombre}</h3>
                      <p className="text-neutral-300 text-[10px] font-wrc uppercase">{obtenerBanderaPais(hallFama[1].nacionalidad)}</p>
                    </div>
                    <div className="mt-2 bg-white/5 border border-white/15 rounded-lg px-3 py-1 font-wrc text-[11px] tracking-wider text-neutral-200">
                      TÍTULOS: <span className="text-white text-xs ml-1">{hallFama[1].campeonatos}</span> 🏆
                    </div>
                    {esAdminEfectivo && (
                      <div className="mt-2 flex gap-1.5">
                        <button
                          onClick={() => handleEditarPilotoFama(hallFama[1])}
                          className="text-[9px] bg-[#38bdf8]/20 text-sky-300 border border-[#38bdf8]/40 px-2 py-0.5 rounded cursor-pointer"
                        >
                          EDITAR
                        </button>
                        <button
                          onClick={() => handleEliminarPilotoFama(hallFama[1].id)}
                          className="text-[9px] bg-red-500/20 text-red-300 border border-red-500/40 px-2 py-0.5 rounded cursor-pointer"
                        >
                          BORRAR
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {hallFama[0] && (
                  <div className="order-1 md:order-2 relative bg-gradient-to-b from-[#38bdf8]/20 via-black/80 to-black/85 backdrop-blur-md border-2 border-[#38bdf8] rounded-xl p-4 text-center shadow-[0_0_25px_rgba(56,189,248,0.22)] flex flex-col items-center justify-between md:-translate-y-2">
                    <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 bg-[#38bdf8] text-slate-950 font-wrc text-[10px] px-3 py-0.5 rounded-full shadow tracking-wider flex items-center gap-1 whitespace-nowrap">
                      <span>🥇</span> 1º PUESTO
                    </div>
                    <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-[#38bdf8] mt-2.5 mb-1.5 shadow-[0_0_12px_rgba(56,189,248,0.35)] bg-neutral-900">
                      <img src={obtenerFotoFama(hallFama[0])} alt={hallFama[0].nombre} className="w-full h-full object-cover" />
                    </div>
                    <div className="space-y-0.5">
                      <h3 className="font-wrc text-lg md:text-xl text-[#38bdf8] tracking-wide leading-tight">{hallFama[0].nombre}</h3>
                      <p className="text-neutral-200 text-[10px] font-wrc uppercase">{obtenerBanderaPais(hallFama[0].nacionalidad)}</p>
                    </div>
                    <div className="mt-2 bg-[#38bdf8]/15 border border-[#38bdf8]/50 rounded-lg px-3.5 py-1 font-wrc text-xs tracking-wider text-sky-200">
                      TÍTULOS ABSOLUTOS: <span className="text-[#38bdf8] text-sm ml-1">{hallFama[0].campeonatos}</span> 🏆
                    </div>
                    {esAdminEfectivo && (
                      <div className="mt-2 flex gap-1.5">
                        <button
                          onClick={() => handleEditarPilotoFama(hallFama[0])}
                          className="text-[9px] bg-[#38bdf8]/20 text-sky-300 border border-[#38bdf8]/40 px-2 py-0.5 rounded cursor-pointer"
                        >
                          EDITAR
                        </button>
                        <button
                          onClick={() => handleEliminarPilotoFama(hallFama[0].id)}
                          className="text-[9px] bg-red-500/20 text-red-300 border border-red-500/40 px-2 py-0.5 rounded cursor-pointer"
                        >
                          BORRAR
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {hallFama[2] && (
                  <div className="order-3 relative bg-black/70 backdrop-blur-md border border-sky-700/60 rounded-xl p-3.5 text-center shadow-xl flex flex-col items-center justify-between">
                    <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 bg-sky-700 text-white font-wrc text-[9px] px-2.5 py-0.5 rounded-full shadow tracking-wider flex items-center gap-1 whitespace-nowrap">
                      <span>🥉</span> 3º PUESTO
                    </div>
                    <div className="w-14 h-14 rounded-full overflow-hidden border-2 border-sky-500 mt-2.5 mb-1.5 shadow bg-neutral-900">
                      <img src={obtenerFotoFama(hallFama[2])} alt={hallFama[2].nombre} className="w-full h-full object-cover" />
                    </div>
                    <div className="space-y-0.5">
                      <h3 className="font-wrc text-base md:text-lg text-white tracking-wide leading-tight">{hallFama[2].nombre}</h3>
                      <p className="text-neutral-300 text-[10px] font-wrc uppercase">{obtenerBanderaPais(hallFama[2].nacionalidad)}</p>
                    </div>
                    <div className="mt-2 bg-white/5 border border-sky-700/40 rounded-lg px-3 py-1 font-wrc text-[11px] tracking-wider text-neutral-200">
                      TÍTULOS: <span className="text-sky-300 text-xs ml-1">{hallFama[2].campeonatos}</span> 🏆
                    </div>
                    {esAdminEfectivo && (
                      <div className="mt-2 flex gap-1.5">
                        <button
                          onClick={() => handleEditarPilotoFama(hallFama[2])}
                          className="text-[9px] bg-[#38bdf8]/20 text-sky-300 border border-[#38bdf8]/40 px-2 py-0.5 rounded cursor-pointer"
                        >
                          EDITAR
                        </button>
                        <button
                          onClick={() => handleEliminarPilotoFama(hallFama[2].id)}
                          className="text-[9px] bg-red-500/20 text-red-300 border border-red-500/40 px-2 py-0.5 rounded cursor-pointer"
                        >
                          BORRAR
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {restoPilotos.length > 0 && (
              <div className="bg-black/70 backdrop-blur-md border border-white/10 rounded-xl overflow-hidden shadow-xl">
                <div className="px-4 py-2 bg-white/5 border-b border-white/10 flex justify-between items-center">
                  <h3 className="font-wrc text-xs text-[#38bdf8] tracking-wider">RANKING COMPLETO DEL SALÓN DE LA FAMA</h3>
                  <span className="text-[10px] text-neutral-400 font-mono">{hallFama.length} PILOTOS</span>
                </div>
                <div className="divide-y divide-white/10">
                  {restoPilotos.map((piloto, idx) => (
                    <div key={piloto.id || idx} className="px-4 py-2 flex flex-wrap justify-between items-center gap-2 hover:bg-white/5 transition">
                      <div className="flex items-center gap-2.5">
                        <span className="font-wrc text-[#38bdf8] text-xs w-6 text-center">#{idx + 4}</span>
                        <img
                          src={obtenerFotoFama(piloto)}
                          alt={piloto.nombre}
                          className="w-7 h-7 rounded-full object-cover border border-white/20 bg-neutral-900"
                        />
                        <div className="leading-tight">
                          <p className="font-wrc text-xs md:text-sm text-white">{piloto.nombre}</p>
                          <span className="text-[9px] text-neutral-400">{obtenerBanderaPais(piloto.nacionalidad)}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <span className="font-mono text-[11px] text-sky-300 font-bold">
                          {piloto.campeonatos} TÍTULOS 🏆
                        </span>
                        {esAdminEfectivo && (
                          <div className="flex gap-1">
                            <button
                              onClick={() => handleEditarPilotoFama(piloto)}
                              className="text-[9px] bg-[#38bdf8]/20 text-sky-300 border border-[#38bdf8]/40 px-2 py-0.5 rounded cursor-pointer"
                            >
                              EDITAR
                            </button>
                            <button
                              onClick={() => handleEliminarPilotoFama(piloto.id)}
                              className="text-[9px] bg-red-500/20 text-red-300 border border-red-500/40 px-2 py-0.5 rounded cursor-pointer"
                            >
                              BORRAR
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {pestanaActiva === 'miembros' && (
          <div className="space-y-6 max-w-4xl mx-auto">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-wrc text-xl md:text-2xl text-[#38bdf8] tracking-wide">PILOTOS Y MIEMBROS</h2>
                <p className="text-neutral-300 text-[10px] md:text-[11px] font-wrc">PILOTOS OFICIALES DE ESPÍNDOLA COMPETICIÓN Y PILOTOS INVITADOS ORDENADOS POR NACIONALIDAD.</p>
              </div>
              {esAdminEfectivo && (
                <span className="text-[10px] font-wrc px-3 py-1 rounded-full bg-[#38bdf8]/15 border border-[#38bdf8]/40 text-[#38bdf8]">
                  ⚙️ VISTA ADMIN ACTIVA • {miembros.length} REGISTRADOS
                </span>
              )}
            </div>

            {miembros.length === 0 ? (
              <p className="text-neutral-400 text-center py-6 font-wrc text-xs">NO HAY MIEMBROS REGISTRADOS TODAVÍA.</p>
            ) : (
              <>
                <div className="space-y-3">
                  <div className="flex items-center justify-between border-b border-[#38bdf8]/30 pb-1.5">
                    <h3 className="font-wrc text-base md:text-lg text-[#38bdf8] tracking-wide">
                      🏁 PILOTOS OFICIALES — ESPÍNDOLA COMPETICIÓN
                    </h3>
                    <span className="text-[10px] font-mono text-sky-300">{pilotosOficiales.length} PILOTOS</span>
                  </div>

                  {pilotosOficiales.length === 0 ? (
                    <p className="text-neutral-400 text-center py-3 font-wrc text-xs bg-neutral-900/40 rounded-xl border border-white/5">
                      NO HAY PILOTOS OFICIALES ASIGNADOS TODAVÍA.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {pilotosOficiales.map((m) => renderTarjetaMiembro(m, true))}
                    </div>
                  )}
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between border-b border-white/15 pb-1.5">
                    <h3 className="font-wrc text-base md:text-lg text-white tracking-wide">
                      👥 PILOTOS INVITADOS
                    </h3>
                    <span className="text-[10px] font-mono text-neutral-400">{pilotosInvitados.length} PILOTOS</span>
                  </div>

                  {pilotosInvitados.length === 0 ? (
                    <p className="text-neutral-400 text-center py-3 font-wrc text-xs bg-neutral-900/40 rounded-xl border border-white/5">
                      NO HAY PILOTOS INVITADOS REGISTRADOS TODAVÍA.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {pilotosInvitados.map((m) => renderTarjetaMiembro(m, false))}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        )}

        {pestanaActiva === 'perfil' && usuario && (
          <div className="max-w-md mx-auto bg-neutral-900/60 backdrop-blur-md border border-white/10 rounded-2xl p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-wrc text-xl text-[#38bdf8]">MI PERFIL DE PILOTO</h2>
              {esAdmin && (
                <span className="text-[10px] font-wrc px-2.5 py-0.5 rounded-full border border-[#38bdf8]/40 bg-[#38bdf8]/15 text-[#38bdf8]">
                  {vistaAdminActiva ? 'MODO ADMIN' : 'MODO PILOTO'}
                </span>
              )}
            </div>

            <div className="flex items-center gap-3 border-b border-white/10 pb-3">
              <div className="w-14 h-14 rounded-full bg-neutral-800 border-2 border-[#38bdf8] overflow-hidden flex items-center justify-center font-wrc text-[#38bdf8] text-lg flex-shrink-0">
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
              <div className="overflow-hidden">
                <h3 className="font-wrc text-lg text-white truncate">{(perfil?.nombre_piloto || usuario.email.split('@')[0]).toUpperCase()}</h3>
                <p className="text-neutral-400 text-[10px] font-wrc uppercase truncate">{usuario.email}</p>
              </div>
            </div>

            <div className="space-y-2 pt-1">
              <button
                onClick={() => setMostrarPerfilModal(true)}
                className="w-full bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-wrc text-xs font-black uppercase py-2 rounded-xl transition shadow cursor-pointer"
              >
                EDITAR DATOS PERSONALES
              </button>

              {esAdmin && (
                <button
                  onClick={() => setVistaAdminActiva(!vistaAdminActiva)}
                  className={`w-full font-wrc text-xs font-black uppercase py-2 rounded-xl transition shadow cursor-pointer border ${
                    vistaAdminActiva
                      ? 'bg-neutral-900 hover:bg-neutral-800 text-[#38bdf8] border-[#38bdf8]/50'
                      : 'bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 border-[#38bdf8]'
                  }`}
                >
                  {vistaAdminActiva ? '👁️ CAMBIAR A VISTA PILOTO' : '⚙️ CAMBIAR A VISTA ADMIN'}
                </button>
              )}
            </div>
          </div>
        )}

      </main>

      <footer className="relative z-40 w-full bg-gradient-to-b from-transparent via-black/75 to-[#060606] mt-28 md:mt-36 pt-24 pb-6 normal-case">
        <div className="max-w-6xl mx-auto px-6 space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
            <div className="md:col-span-6 space-y-3">
              <img
                src="/logo.svg"
                alt="Logo Espíndola Competición"
                onError={(e) => { e.target.src = 'https://files.catbox.moe/f3xmld.png'; }}
                className="h-8 w-auto object-contain opacity-95"
              />
              <p className="text-xs font-wrc tracking-widest text-[#38bdf8] uppercase">
                {config.inicio_badge || DEFAULT_INICIO_BADGE}
              </p>
              <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed max-w-md font-normal">
                {DEFAULT_FOOTER_TEXTO}
              </p>

              <div className="pt-1">
                {renderIconosRedes()}
              </div>
            </div>

            <div className="md:col-span-6 space-y-5">
              <div className="space-y-2.5">
                <h4 className="font-wrc text-xs tracking-widest text-[#38bdf8]">ENLACES Y SECCIONES</h4>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-2 text-xs font-medium">
                  {[
                    { id: 'inicio', label: 'Inicio' },
                    { id: 'historia', label: 'Historia' },
                    { id: 'eventos', label: 'Eventos' },
                    { id: 'livetiming', label: 'LiveTiming' },
                    { id: 'resultados', label: 'Resultados' },
                    { id: 'calendario', label: 'Calendario' },
                    { id: 'campeonato', label: 'Puntos Campeonatos' },
                    { id: 'fama', label: 'Salón de la Fama' },
                    { id: 'miembros', label: 'Miembros' }
                  ].map((link) => (
                    <button
                      key={link.id}
                      type="button"
                      onClick={() => irAPestana(link.id)}
                      className="text-left text-neutral-300 hover:text-[#38bdf8] transition cursor-pointer"
                    >
                      {link.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2 pt-3 border-t border-white/10">
                <h4 className="font-wrc text-xs tracking-widest text-[#38bdf8]">SPONSORS</h4>
                <img
                  src="/sponsor.svg"
                  alt="Sponsors Espíndola Competición"
                  className="h-12 sm:h-16 md:h-20 w-auto max-w-full object-contain opacity-95 hover:opacity-100 transition"
                />
              </div>
            </div>
          </div>

          <div className="border-t border-white/10 pt-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-neutral-400">
            <span>© 2026–2027 Espíndola Competición. Todos los derechos reservados.</span>
            <span>Temporada Oficial 2027 • 10 Años de Espíndola Competición</span>
          </div>
        </div>
      </footer>

      {carreraEditandoModal && esAdminEfectivo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4">
          <div className="bg-neutral-900 border border-[#38bdf8]/40 rounded-2xl p-6 max-w-lg w-full shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto normal-case">
            <div className="flex justify-between items-center border-b border-white/10 pb-3">
              <div>
                <span className="text-[10px] text-[#38bdf8] font-bold uppercase">EDITAR CARRERA OFICIAL (ADMIN)</span>
                <h3 className="font-wrc text-xl text-white uppercase">
                  {carreraEditandoModal.titulo || 'CARRERA'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setCarreraEditandoModal(null)}
                className="text-neutral-400 hover:text-white text-sm px-2 py-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleGuardarEdicionCarreraOficial} className="space-y-3">
              <div>
                <label className="block text-[10px] text-neutral-300 font-bold uppercase mb-1">Título *</label>
                <input
                  type="text"
                  value={formEditarCarrera.titulo}
                  onChange={(e) => setFormEditarCarrera({ ...formEditarCarrera, titulo: e.target.value.toUpperCase() })}
                  required
                  className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] text-neutral-300 font-bold uppercase mb-1">Campeonato / Rally</label>
                  <input
                    type="text"
                    value={formEditarCarrera.subtitulo}
                    onChange={(e) => setFormEditarCarrera({ ...formEditarCarrera, subtitulo: e.target.value.toUpperCase() })}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-neutral-300 font-bold uppercase mb-1">Bandera / País</label>
                  <select
                    value={formEditarCarrera.pais}
                    onChange={(e) => setFormEditarCarrera({ ...formEditarCarrera, pais: e.target.value })}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8] cursor-pointer"
                  >
                    {PAISES_RALLY_OPCIONES.map((op) => (
                      <option key={op.codigo} value={op.nombre} className="bg-neutral-950 text-white">
                        {op.nombre}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] text-neutral-300 font-bold uppercase mb-1">Fecha *</label>
                  <input
                    type="date"
                    value={formEditarCarrera.fecha}
                    onChange={(e) => setFormEditarCarrera({ ...formEditarCarrera, fecha: e.target.value })}
                    required
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-neutral-300 font-bold uppercase mb-1">Hora Argentina (UTC-3)</label>
                  <input
                    type="text"
                    placeholder="EJ: 11:30"
                    value={formEditarCarrera.horario}
                    onChange={(e) => setFormEditarCarrera({ ...formEditarCarrera, horario: e.target.value.toUpperCase() })}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] text-neutral-300 font-bold uppercase mb-1">Descripción / Tramo / Detalles</label>
                <input
                  type="text"
                  value={formEditarCarrera.descripcion}
                  onChange={(e) => setFormEditarCarrera({ ...formEditarCarrera, descripcion: e.target.value.toUpperCase() })}
                  className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                />
              </div>

              <div>
                <label className="block text-[10px] text-neutral-300 font-bold uppercase mb-1">Miniatura de la Carrera</label>
                <SubirImagen
                  currentUrl={formEditarCarrera.imagen_url}
                  inicial="R"
                  onUpload={(img) => setFormEditarCarrera({ ...formEditarCarrera, imagen_url: normalizarUrlImagen(img) })}
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setCarreraEditandoModal(null)}
                  className="bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-xs px-4 py-2 rounded-xl cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={guardandoEdicionCarrera}
                  className="bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-black text-xs px-5 py-2 rounded-xl cursor-pointer"
                >
                  {guardandoEdicionCarrera ? 'Guardando...' : 'Guardar Cambios'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {eventoEditandoModal && esAdminEfectivo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4">
          <div className="bg-neutral-900 border border-[#38bdf8]/40 rounded-2xl p-6 max-w-lg w-full shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto normal-case">
            <div className="flex justify-between items-center border-b border-white/10 pb-3">
              <div>
                <span className="text-[10px] text-[#38bdf8] font-bold uppercase">EDITAR EVENTO (ADMIN)</span>
                <h3 className="font-wrc text-xl text-white uppercase">
                  {eventoEditandoModal.titulo || 'EVENTO'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEventoEditandoModal(null)}
                className="text-neutral-400 hover:text-white text-sm px-2 py-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleGuardarEdicionEvento} className="space-y-3">
              <div>
                <label className="block text-[10px] text-neutral-300 font-bold uppercase mb-1">Título del Evento *</label>
                <input
                  type="text"
                  value={formEditarEvento.titulo}
                  onChange={(e) => setFormEditarEvento({ ...formEditarEvento, titulo: e.target.value.toUpperCase() })}
                  required
                  className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] text-neutral-300 font-bold uppercase mb-1">Bandera / País</label>
                  <select
                    value={formEditarEvento.pais}
                    onChange={(e) => setFormEditarEvento({ ...formEditarEvento, pais: e.target.value })}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8] cursor-pointer"
                  >
                    {PAISES_RALLY_OPCIONES.map((op) => (
                      <option key={op.codigo} value={op.nombre} className="bg-neutral-950 text-white">
                        {op.nombre}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] text-neutral-300 font-bold uppercase mb-1">Fecha *</label>
                  <input
                    type="date"
                    value={formEditarEvento.fecha}
                    onChange={(e) => setFormEditarEvento({ ...formEditarEvento, fecha: e.target.value })}
                    required
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] text-neutral-300 font-bold uppercase mb-1">Horario (Hora Argentina)</label>
                  <input
                    type="text"
                    placeholder="EJ: 21:00 HS"
                    value={formEditarEvento.horario}
                    onChange={(e) => setFormEditarEvento({ ...formEditarEvento, horario: e.target.value.toUpperCase() })}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-neutral-300 font-bold uppercase mb-1">Categorías</label>
                  <input
                    type="text"
                    placeholder="EJ: RC2, AYGO CUP"
                    value={formEditarEvento.categorias}
                    onChange={(e) => setFormEditarEvento({ ...formEditarEvento, categorias: e.target.value.toUpperCase() })}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] text-neutral-300 font-bold uppercase mb-1">Modelos de Autos</label>
                <input
                  type="text"
                  placeholder="EJ: PEUGEOT 208 RALLY4, SKODA"
                  value={formEditarEvento.modelos_autos}
                  onChange={(e) => setFormEditarEvento({ ...formEditarEvento, modelos_autos: e.target.value.toUpperCase() })}
                  className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] text-neutral-300 font-bold uppercase mb-1">Campeonato Vinculado</label>
                  <select
                    value={formEditarEvento.campeonato_id}
                    onChange={(e) => setFormEditarEvento({ ...formEditarEvento, campeonato_id: e.target.value, numero_fecha: 1 })}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8] cursor-pointer"
                  >
                    <option value="">SIN CAMPEONATO VINCULADO</option>
                    {campeonatosDisponibles.map((camp) => (
                      <option key={camp.id} value={camp.id}>{camp.nombre}</option>
                    ))}
                  </select>
                </div>

                {formEditarEvento.campeonato_id && (
                  <div>
                    <label className="block text-[10px] text-neutral-300 font-bold uppercase mb-1">N° Fecha</label>
                    <input
                      type="number"
                      min="1"
                      max="30"
                      value={formEditarEvento.numero_fecha}
                      onChange={(e) => setFormEditarEvento({ ...formEditarEvento, numero_fecha: e.target.value })}
                      className="w-full bg-neutral-950 border border-[#38bdf8]/40 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="block text-[10px] text-neutral-300 font-bold uppercase mb-1">Miniatura del Evento</label>
                <SubirImagen
                  currentUrl={formEditarEvento.imagen_url}
                  inicial="E"
                  onUpload={(img) => {
                    const url = normalizarUrlImagen(img);
                    setFormEditarEvento((prev) => ({ ...prev, imagen_url: url }));
                  }}
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setEventoEditandoModal(null)}
                  className="bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-xs px-4 py-2 rounded-xl cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={guardandoEdicionEvento}
                  className="bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-black text-xs px-5 py-2 rounded-xl cursor-pointer"
                >
                  {guardandoEdicionEvento ? 'Guardando...' : 'Guardar Cambios'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {carreraParticipantesModal && esAdminEfectivo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4">
          <div className="bg-neutral-900 border border-[#38bdf8]/40 rounded-2xl p-6 max-w-lg w-full shadow-2xl space-y-4">
            <div className="flex justify-between items-center border-b border-white/10 pb-3">
              <div>
                <span className="text-[10px] text-[#38bdf8] font-bold">
                  PARTICIPANTES CONFIRMADOS ({participantesCarreraModal.length})
                </span>
                <h3 className="font-wrc text-xl text-white">
                  {carreraParticipantesModal.titulo}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setCarreraParticipantesModal(null)}
                className="text-neutral-400 hover:text-white text-sm px-2 py-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            {participantesCarreraModal.length === 0 ? (
              <p className="text-xs text-neutral-400 font-wrc py-4 text-center">
                NADIE MARCÓ PARTICIPACIÓN EN ESTA CARRERA TODAVÍA.
              </p>
            ) : (
              <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {participantesCarreraModal.map((part, idx) => (
                  <div
                    key={part.id}
                    className="bg-neutral-950 border border-white/10 rounded-xl px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-[#38bdf8] font-wrc text-xs">#{idx + 1}</span>
                      <span className="font-wrc text-sm text-white">{part.piloto_nombre}</span>
                    </div>
                    <div className="text-[10px] text-sky-300 font-mono flex flex-wrap gap-2">
                      {part.equipo && <span>{part.equipo}</span>}
                      {part.pais_origen && <span className="text-white">• {part.pais_origen}</span>}
                      {part.steam_id && <span className="text-neutral-400">• ID: {part.steam_id}</span>}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="flex justify-end pt-3 border-t border-white/10">
              <button
                type="button"
                onClick={() => setCarreraParticipantesModal(null)}
                className="bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-black text-xs px-4 py-1.5 rounded-xl cursor-pointer"
              >
                CERRAR
              </button>
            </div>
          </div>
        </div>
      )}

      {noticiaLecturaModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-3 sm:p-6">
          <div className="bg-neutral-900 border border-[#38bdf8]/40 rounded-2xl max-w-5xl w-[96vw] shadow-2xl overflow-hidden max-h-[92vh] overflow-y-auto normal-case">
            {noticiaLecturaModal.imagen_url && (
              <div className="w-full h-60 sm:h-80 md:h-96 bg-black/95 flex items-center justify-center overflow-hidden border-b border-white/10 px-2">
                <img
                  src={noticiaLecturaModal.imagen_url}
                  alt={noticiaLecturaModal.titulo}
                  className="w-full h-full object-contain"
                />
              </div>
            )}
            <div className="p-5 sm:p-8 space-y-3.5">
              <div className="flex justify-between items-start gap-4">
                <div>
                  <span className="text-[11px] font-wrc text-[#38bdf8] uppercase tracking-widest">
                    {noticiaLecturaModal.fecha_texto || 'NOVEDAD OFICIAL'}
                  </span>
                  <h3 className="font-wrc text-2xl sm:text-4xl text-white leading-tight mt-0.5">
                    {noticiaLecturaModal.titulo}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setNoticiaLecturaModal(null)}
                  className="text-neutral-400 hover:text-white text-sm px-2.5 py-1 rounded-lg hover:bg-white/5 cursor-pointer shrink-0"
                >
                  ✕
                </button>
              </div>

              {noticiaLecturaModal.resumen && (
                <p className="text-sm sm:text-base font-semibold text-sky-200">
                  {noticiaLecturaModal.resumen}
                </p>
              )}

              <p className="text-sm sm:text-base text-neutral-200 leading-relaxed whitespace-pre-line">
                {noticiaLecturaModal.contenido || noticiaLecturaModal.resumen}
              </p>

              <div className="flex justify-end pt-4 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setNoticiaLecturaModal(null)}
                  className="bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-black text-xs px-5 py-2 rounded-xl cursor-pointer"
                >
                  CERRAR
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {mostrarFormNoticia && esAdminEfectivo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4">
          <div className="bg-neutral-900 border border-[#38bdf8]/40 rounded-2xl p-6 max-w-lg w-full shadow-2xl space-y-3.5 max-h-[92vh] overflow-y-auto normal-case">
            <div className="flex justify-between items-center border-b border-white/10 pb-2.5">
              <h3 className="font-wrc text-xl text-[#38bdf8]">
                {editandoNoticiaId ? 'EDITAR NOTICIA' : 'NUEVA NOTICIA DEL CARRUSEL'}
              </h3>
              <button
                type="button"
                onClick={() => setMostrarFormNoticia(false)}
                className="text-neutral-400 hover:text-white text-sm px-2 py-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleGuardarNoticia} className="space-y-3">
              <div>
                <label className="block text-[10px] text-neutral-300 font-bold uppercase mb-1">
                  Título Principal *
                </label>
                <input
                  type="text"
                  placeholder="EJ: PILOTO CAMPEÓN DEL TORNEO"
                  value={formNoticia.titulo}
                  onChange={(e) => setFormNoticia({ ...formNoticia, titulo: e.target.value })}
                  required
                  className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] text-neutral-300 font-bold uppercase mb-1">
                    Fecha / Etiqueta Superior
                  </label>
                  <input
                    type="text"
                    placeholder="EJ: 2 DE DICIEMBRE DE 2026"
                    value={formNoticia.fecha_texto}
                    onChange={(e) => setFormNoticia({ ...formNoticia, fecha_texto: e.target.value })}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                  />
                </div>

                <div>
                  <label className="block text-[10px] text-neutral-300 font-bold uppercase mb-1">
                    Orden (1 primero)
                  </label>
                  <input
                    type="number"
                    value={formNoticia.orden}
                    onChange={(e) => setFormNoticia({ ...formNoticia, orden: e.target.value })}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] text-neutral-300 font-bold uppercase mb-1">
                  Resumen Corto
                </label>
                <input
                  type="text"
                  placeholder="Bajada breve que aparece debajo del título"
                  value={formNoticia.resumen}
                  onChange={(e) => setFormNoticia({ ...formNoticia, resumen: e.target.value })}
                  className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                />
              </div>

              <div>
                <label className="block text-[10px] text-neutral-300 font-bold uppercase mb-1">
                  Nota Completa (Al tocar "LEER NOTICIA")
                </label>
                <textarea
                  rows={4}
                  placeholder="Escribí acá todos los detalles de la consagración, nueva indumentaria o anuncio..."
                  value={formNoticia.contenido}
                  onChange={(e) => setFormNoticia({ ...formNoticia, contenido: e.target.value })}
                  className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                />
              </div>

              <div>
                <label className="block text-[10px] text-neutral-300 font-bold uppercase mb-1">
                  Imagen de Fondo
                </label>
                <SubirImagen
                  currentUrl={formNoticia.imagen_url}
                  inicial="N"
                  onUpload={(img) => setFormNoticia({ ...formNoticia, imagen_url: normalizarUrlImagen(img) })}
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setMostrarFormNoticia(false)}
                  className="bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-xs px-4 py-2 rounded-xl cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={guardandoNoticia}
                  className="bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-black text-xs px-5 py-2 rounded-xl cursor-pointer"
                >
                  {guardandoNoticia ? 'Guardando...' : 'Publicar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {miembroSeleccionadoAdmin && esAdminEfectivo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4">
          <div className="bg-neutral-900 border border-[#38bdf8]/40 rounded-2xl p-6 max-w-lg w-full shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto normal-case">
            <div className="flex justify-between items-center border-b border-white/10 pb-3">
              <div>
                <span className="text-[10px] text-[#38bdf8] font-bold uppercase">FICHA Y EDICIÓN DE MIEMBRO (ADMIN)</span>
                <h3 className="font-wrc text-xl text-white uppercase">
                  {miembroSeleccionadoAdmin.nombre_piloto || 'PILOTO'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setMiembroSeleccionadoAdmin(null)}
                className="text-neutral-400 hover:text-white text-sm px-2 py-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleGuardarMiembroAdmin} className="space-y-3">
              <div>
                <label className="block text-[10px] text-neutral-300 font-bold uppercase mb-1">Nombre y Apellido</label>
                <input
                  type="text"
                  value={formMiembroAdmin.nombre_piloto}
                  onChange={(e) => setFormMiembroAdmin({ ...formMiembroAdmin, nombre_piloto: e.target.value })}
                  required
                  className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] text-neutral-300 font-bold uppercase mb-1">Equipo</label>
                  <input
                    type="text"
                    value={formMiembroAdmin.equipo}
                    onChange={(e) => setFormMiembroAdmin({ ...formMiembroAdmin, equipo: e.target.value })}
                    placeholder="ESPÍNDOLA COMPETICIÓN"
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-[#38bdf8] font-bold uppercase mb-1">Condición de Piloto</label>
                  <select
                    value={String(formMiembroAdmin.es_oficial)}
                    onChange={(e) => {
                      const oficialVal = Number(e.target.value) === 1 ? 1 : 0;
                      setFormMiembroAdmin((prev) => ({
                        ...prev,
                        es_oficial: oficialVal,
                        equipo:
                          oficialVal === 1 && (!prev.equipo || prev.equipo.toUpperCase() === 'INVITADO')
                            ? 'ESPÍNDOLA COMPETICIÓN'
                            : oficialVal === 0 && prev.equipo.toUpperCase() === 'ESPÍNDOLA COMPETICIÓN'
                              ? 'INVITADO'
                              : prev.equipo
                      }));
                    }}
                    className="w-full bg-neutral-950 border border-[#38bdf8]/40 rounded-xl px-3 py-2 text-xs text-[#38bdf8] font-semibold outline-none focus:border-[#38bdf8] cursor-pointer"
                  >
                    <option value="0" className="bg-neutral-950 text-white">PILOTO INVITADO</option>
                    <option value="1" className="bg-neutral-950 text-[#38bdf8]">PILOTO OFICIAL (ESPÍNDOLA COMPETICIÓN)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] text-neutral-300 font-bold uppercase mb-1">Email</label>
                  <input
                    type="email"
                    value={formMiembroAdmin.email}
                    onChange={(e) => setFormMiembroAdmin({ ...formMiembroAdmin, email: e.target.value })}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-neutral-300 font-bold uppercase mb-1">Teléfono</label>
                  <input
                    type="text"
                    value={formMiembroAdmin.telefono}
                    onChange={(e) => setFormMiembroAdmin({ ...formMiembroAdmin, telefono: e.target.value })}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] text-neutral-300 font-bold uppercase mb-1">Steam ID / GUID</label>
                  <input
                    type="text"
                    value={formMiembroAdmin.steam_id}
                    onChange={(e) => setFormMiembroAdmin({ ...formMiembroAdmin, steam_id: e.target.value })}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-neutral-300 font-bold uppercase mb-1">Cumpleaños</label>
                  <input
                    type="date"
                    value={formMiembroAdmin.cumpleanos ? String(formMiembroAdmin.cumpleanos).slice(0, 10) : ''}
                    onChange={(e) => setFormMiembroAdmin({ ...formMiembroAdmin, cumpleanos: e.target.value })}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] text-neutral-300 font-bold uppercase mb-1">Nacionalidad</label>
                  <input
                    type="text"
                    value={formMiembroAdmin.nacionalidad}
                    onChange={(e) => setFormMiembroAdmin({ ...formMiembroAdmin, nacionalidad: e.target.value })}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-neutral-300 font-bold uppercase mb-1">Provincia</label>
                  <input
                    type="text"
                    value={formMiembroAdmin.provincia}
                    onChange={(e) => setFormMiembroAdmin({ ...formMiembroAdmin, provincia: e.target.value })}
                    placeholder="Ej: Misiones"
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] text-neutral-300 font-bold uppercase mb-1">Foto de Perfil / Avatar</label>
                <SubirImagen
                  currentUrl={formMiembroAdmin.avatar_url}
                  inicial={(formMiembroAdmin.nombre_piloto || 'E').charAt(0).toUpperCase()}
                  onUpload={(img) => setFormMiembroAdmin({ ...formMiembroAdmin, avatar_url: normalizarUrlImagen(img) })}
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setMiembroSeleccionadoAdmin(null)}
                  className="bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-xs px-4 py-2 rounded-xl cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={guardandoMiembroAdmin}
                  className="bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-black text-xs px-5 py-2 rounded-xl cursor-pointer"
                >
                  {guardandoMiembroAdmin ? 'Guardando...' : 'Guardar Cambios'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {eventoListaModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4">
          <div className="bg-neutral-900 border border-[#38bdf8]/40 rounded-2xl p-6 max-w-lg w-full shadow-2xl space-y-4">
            <div className="flex justify-between items-center border-b border-white/10 pb-3">
              <div>
                <span className="text-[10px] text-[#38bdf8] font-bold">PILOTOS INSCRIPTOS ({inscriptosModalEvento.length})</span>
                <h3 className="font-wrc text-xl text-white">{eventoListaModal.titulo}</h3>
              </div>
              <button
                type="button"
                onClick={() => setEventoListaModal(null)}
                className="text-neutral-400 hover:text-white text-sm px-2 py-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            {inscriptosModalEvento.length === 0 ? (
              <p className="text-xs text-neutral-400 font-wrc py-4 text-center">AÚN NO HAY PILOTOS INSCRIPTOS EN ESTE EVENTO.</p>
            ) : (
              <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {inscriptosModalEvento.map((ins, idx) => (
                  <div
                    key={ins.id || idx}
                    className="bg-neutral-950 border border-white/10 rounded-xl px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-[#38bdf8] font-wrc text-xs">#{idx + 1}</span>
                      <span className="font-wrc text-sm text-white">{ins.nombre_piloto}</span>
                    </div>
                    <div className="text-[10px] text-sky-300 font-mono flex flex-wrap gap-2">
                      {ins.categoria_seleccionada && <span>{ins.categoria_seleccionada}</span>}
                      {ins.auto_seleccionado && <span className="text-neutral-300">• {ins.auto_seleccionado}</span>}
                      {ins.pais_origen && <span className="text-white">• {ins.pais_origen}</span>}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="flex justify-end pt-3 border-t border-white/10">
              <button
                type="button"
                onClick={() => setEventoListaModal(null)}
                className="bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-black text-xs px-4 py-1.5 rounded-xl cursor-pointer"
              >
                CERRAR
              </button>
            </div>
          </div>
        </div>
      )}

      {eventoHistorialModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4">
          <div className="bg-neutral-900 border border-[#38bdf8]/40 rounded-2xl p-6 max-w-2xl w-full shadow-2xl space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b border-white/10 pb-3">
              <div>
                <span className="text-[10px] text-[#38bdf8] font-bold">HISTORIAL Y TIEMPOS DEL EVENTO</span>
                <h3 className="font-wrc text-xl text-white">{eventoHistorialModal.titulo}</h3>
              </div>
              <button
                type="button"
                onClick={() => setEventoHistorialModal(null)}
                className="text-neutral-400 hover:text-white text-sm px-2 py-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <ResultadosRallyServer
              esAdmin={esAdminEfectivo}
              eventoId={eventoHistorialModal.id}
              campeonatoId={eventoHistorialModal.campeonato_id || null}
              numeroFecha={eventoHistorialModal.numero_fecha || null}
              tituloEvento={eventoHistorialModal.titulo || ''}
            />
          </div>
        </div>
      )}

      {eventoModalActivo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-neutral-900 border border-[#38bdf8]/40 rounded-2xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex justify-between items-center border-b border-white/10 pb-3">
              <div>
                <span className="text-[10px] text-[#38bdf8] font-bold">INSCRIPCIÓN OFICIAL</span>
                <h3 className="font-wrc text-xl text-white">{eventoModalActivo.titulo}</h3>
              </div>
              <button
                type="button"
                onClick={() => setEventoModalActivo(null)}
                className="text-neutral-400 hover:text-white text-sm px-2 py-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleEnviarInscripcion} className="space-y-3">
              <div>
                <label className="block text-[10px] text-neutral-300 font-bold mb-1">PILOTO (DESDE PERFIL)</label>
                <input
                  type="text"
                  value={formInscripcion.nombre_piloto}
                  readOnly
                  className="w-full bg-neutral-950/80 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-[#38bdf8] font-bold outline-none cursor-not-allowed"
                  required
                />
              </div>

              {eventoModalActivo.categorias && (
                <div>
                  <label className="block text-[10px] text-neutral-300 font-bold mb-1">CATEGORÍA</label>
                  <select
                    value={formInscripcion.categoria_seleccionada}
                    onChange={(e) => setFormInscripcion({ ...formInscripcion, categoria_seleccionada: e.target.value })}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                  >
                    {eventoModalActivo.categorias.split(',').map((cat, i) => {
                      const cTrim = cat.trim().toUpperCase();
                      return <option key={i} value={cTrim}>{cTrim}</option>;
                    })}
                  </select>
                </div>
              )}

              {eventoModalActivo.modelos_autos && (
                <div>
                  <label className="block text-[10px] text-neutral-300 font-bold mb-1">AUTO / MODELO</label>
                  <select
                    value={formInscripcion.auto_seleccionado}
                    onChange={(e) => setFormInscripcion({ ...formInscripcion, auto_seleccionado: e.target.value })}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                  >
                    {eventoModalActivo.modelos_autos.split(',').map((mod, i) => {
                      const mTrim = mod.trim().toUpperCase();
                      return <option key={i} value={mTrim}>{mTrim}</option>;
                    })}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[10px] text-neutral-300 font-bold mb-1">PAÍS (DESDE PERFIL)</label>
                  <input
                    type="text"
                    value={formInscripcion.pais_origen}
                    readOnly
                    className="w-full bg-neutral-950/80 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-neutral-200 outline-none cursor-not-allowed"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-neutral-300 font-bold mb-1">STEAM ID (DESDE PERFIL)</label>
                  <input
                    type="text"
                    value={formInscripcion.steam_id}
                    readOnly
                    placeholder="NO CARGADO EN PERFIL"
                    className="w-full bg-neutral-950/80 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-neutral-300 font-mono outline-none cursor-not-allowed"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setEventoModalActivo(null)}
                  className="bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-xs px-4 py-2 rounded-xl transition cursor-pointer"
                >
                  CANCELAR
                </button>
                <button
                  type="submit"
                  disabled={enviandoInscripcion}
                  className="bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-black text-xs px-5 py-2 rounded-xl transition shadow-md cursor-pointer"
                >
                  {enviandoInscripcion ? 'ENVIANDO...' : 'CONFIRMAR INSCRIPCIÓN'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {diaSeleccionadoModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-neutral-900 border border-[#38bdf8]/40 rounded-2xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex justify-between items-start border-b border-white/10 pb-3">
              <div>
                <span className="text-[10px] text-[#38bdf8] font-bold font-mono">{diaSeleccionadoModal.fecha}</span>
                <h3 className="font-wrc text-xl text-white mt-0.5">{diaSeleccionadoModal.titulo}</h3>
              </div>
              <button
                type="button"
                onClick={() => setDiaSeleccionadoModal(null)}
                className="text-neutral-400 hover:text-white text-sm px-2 py-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            {diaSeleccionadoModal.descripcion && (
              <p className="text-xs text-neutral-300 bg-neutral-950/60 p-3 rounded-xl border border-white/5 font-sans font-medium">
                {diaSeleccionadoModal.descripcion}
              </p>
            )}

            <div className="space-y-2">
              <h4 className="text-[11px] font-wrc text-[#38bdf8]">PILOTOS QUE MARCARON PARTICIPACIÓN ({asistentesEvento.length})</h4>
              {asistentesEvento.length === 0 ? (
                <p className="text-xs text-neutral-500 font-wrc">NADIE MARCÓ PARTICIPACIÓN AÚN.</p>
              ) : (
                <ul className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                  {asistentesEvento.map((a) => (
                    <li key={a.id} className="text-xs bg-neutral-950 px-3 py-1.5 rounded-lg border border-white/5 flex justify-between items-center">
                      <span className="font-wrc text-white">{a.piloto_nombre}</span>
                      <span className="text-[10px] text-sky-300 font-bold">PARTICIPO</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="pt-2 flex justify-between items-center gap-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => setDiaSeleccionadoModal(null)}
                className="bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-xs px-4 py-2 rounded-xl transition cursor-pointer"
              >
                CERRAR
              </button>

              <button
                type="button"
                disabled={enviandoParticipacionCalendario}
                onClick={handleToggleParticipoCalendario}
                className={`font-black text-xs px-4 py-2 rounded-xl transition shadow-md cursor-pointer ${
                  usuarioYaParticipaEnDia
                    ? 'bg-red-500/20 hover:bg-red-500/30 text-red-300 border border-red-500/40'
                    : 'bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950'
                }`}
              >
                {enviandoParticipacionCalendario
                  ? 'GUARDANDO...'
                  : usuarioYaParticipaEnDia
                    ? 'QUITAR PARTICIPACIÓN'
                    : 'PARTICIPO'}
              </button>
            </div>
          </div>
        </div>
      )}

      {mostrarPerfilModal && (
        <PerfilModal
          usuario={usuario}
          perfil={perfil}
          onClose={() => setMostrarPerfilModal(false)}
          onSaveSuccess={() => verificarAdminYPerfil(usuario)}
          onOpenChangePassword={() => {
            setMostrarPerfilModal(false);
            setMostrarCambiarPasswordModal(true);
          }}
        />
      )}

      {mostrarCambiarPasswordModal && (
        <CambiarPasswordModal
          usuario={usuario}
          onClose={() => setMostrarCambiarPasswordModal(false)}
        />
      )}

      {mostrarAuthModal && (
        <AuthModal
          onClose={() => {
            setMostrarAuthModal(false);
            setPestanaPendiente(null);
          }}
          onSuccess={handleSesionConfirmada}
        />
      )}

    </div>
  );
}
