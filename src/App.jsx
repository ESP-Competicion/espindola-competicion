import { useEffect, useRef, useState } from 'react';
import {
  api,
  obtenerSesionLocal,
  guardarSesionLocal,
  limpiarSesionLocal
} from './api';
import AuthModal from './AuthModal';
import PerfilModal from './PerfilModal';
import CambiarPasswordModal from './CambiarPasswordModal';
import SubirImagen from './SubirImagen';
import Campeonatos from './Campeonatos';
import LiveTiming from './LiveTiming';

const FOTO_DEFAULT_FAMA =
  'https://images.unsplash.com/photo-1541899481282-d53bffe3c35d?auto=format&fit=crop&w=400&q=80';

const DEFAULT_FOOTER_TEXTO =
  'Espíndola Competición • Temporada Oficial 2027 • 10 Años de Espíndola Competición. Competencia, precisión, comunidad y pasión por los tramos en cada evento.';

const PAISES_RALLY_OPCIONES = [
  { codigo: 'AR', nombre: 'ARGENTINA' },
  { codigo: 'BR', nombre: 'BRASIL' },
  { codigo: 'UY', nombre: 'URUGUAY' },
  { codigo: 'PY', nombre: 'PARAGUAY' },
  { codigo: 'CL', nombre: 'CHILE' },
  { codigo: 'BO', nombre: 'BOLIVIA' },
  { codigo: 'PE', nombre: 'PERÚ' },
  { codigo: 'CO', nombre: 'COLOMBIA' },
  { codigo: 'EC', nombre: 'ECUADOR' },
  { codigo: 'VE', nombre: 'VENEZUELA' },
  { codigo: 'MX', nombre: 'MÉXICO' },
  { codigo: 'US', nombre: 'ESTADOS UNIDOS' },
  { codigo: 'CA', nombre: 'CANADÁ' },
  { codigo: 'ES', nombre: 'ESPAÑA' },
  { codigo: 'IT', nombre: 'ITALIA' },
  { codigo: 'FR', nombre: 'FRANCIA' },
  { codigo: 'DE', nombre: 'ALEMANIA' },
  { codigo: 'GB', nombre: 'REINO UNIDO' },
  { codigo: 'PT', nombre: 'PORTUGAL' },
  { codigo: 'FI', nombre: 'FINLANDIA' },
  { codigo: 'SE', nombre: 'SUECIA' },
  { codigo: 'NO', nombre: 'NORUEGA' },
  { codigo: 'JP', nombre: 'JAPÓN' },
  { codigo: 'AU', nombre: 'AUSTRALIA' },
  { codigo: 'NZ', nombre: 'NUEVA ZELANDA' },
  { codigo: 'ZA', nombre: 'SUDÁFRICA' },
  { codigo: 'EE', nombre: 'ESTONIA' },
  { codigo: 'LV', nombre: 'LETONIA' },
  { codigo: 'PL', nombre: 'POLONIA' },
  { codigo: 'BE', nombre: 'BÉLGICA' },
  { codigo: 'NL', nombre: 'PAÍSES BAJOS' },
  { codigo: 'CH', nombre: 'SUIZA' },
  { codigo: 'AT', nombre: 'AUSTRIA' }
];

const PESTANAS_PROTEGIDAS = [
  'eventos',
  'livetiming',
  'resultados',
  'calendario',
  'campeonato'
];

function resolverCodigoIsoPais(valor) {
  const limpio = String(valor || '').trim().toUpperCase();
  if (!limpio) return 'ar';

  const porNombre = PAISES_RALLY_OPCIONES.find(
    (p) =>
      p.nombre.toUpperCase() === limpio ||
      limpio.includes(p.nombre.toUpperCase())
  );
  if (porNombre) return porNombre.codigo.toLowerCase();

  const porCodigo = PAISES_RALLY_OPCIONES.find(
    (p) => p.codigo.toUpperCase() === limpio
  );
  if (porCodigo) return porCodigo.codigo.toLowerCase();

  if (limpio.includes('ARG')) return 'ar';
  if (limpio.includes('BRA')) return 'br';
  if (limpio.includes('URU')) return 'uy';
  if (limpio.includes('PAR')) return 'py';
  if (limpio.includes('CHI')) return 'cl';
  if (limpio.includes('BOL')) return 'bo';
  if (limpio.includes('PER')) return 'pe';
  if (limpio.includes('COL')) return 'co';
  if (limpio.includes('MEX')) return 'mx';
  if (limpio.includes('ESP')) return 'es';
  if (limpio.includes('ITA')) return 'it';
  if (limpio.includes('FRA')) return 'fr';
  if (limpio.includes('FIN')) return 'fi';
  if (limpio.includes('JAP')) return 'jp';

  return 'ar';
}

function obtenerBanderaPais(valor) {
  const limpio = String(valor || '').trim();
  const iso = resolverCodigoIsoPais(limpio || 'ARGENTINA');
  const encontrado = PAISES_RALLY_OPCIONES.find(
    (p) => p.codigo.toLowerCase() === iso
  );
  return encontrado ? encontrado.nombre : limpio.toUpperCase() || 'ARGENTINA';
}

function renderBanderaRally(valor) {
  const iso = resolverCodigoIsoPais(valor || 'ARGENTINA');
  const encontrado = PAISES_RALLY_OPCIONES.find(
    (p) => p.codigo.toLowerCase() === iso
  );
  const etiqueta = encontrado
    ? encontrado.nombre
    : String(valor || 'ARGENTINA').trim().toUpperCase();

  return (
    <span className="inline-flex items-center gap-1 bg-black/75 border border-white/20 rounded px-1.5 py-0.5 text-[9px] font-wrc text-white shrink-0">
      <img
        src={`https://flagcdn.com/w40/${iso}.png`}
        alt={etiqueta}
        className="w-3.5 h-2.5 object-cover rounded-[1px] border border-white/20"
      />
      <span>{etiqueta}</span>
    </span>
  );
}

function formatearTiempoRally(segundosTotales) {
  if (
    typeof segundosTotales !== 'number' ||
    Number.isNaN(segundosTotales) ||
    !Number.isFinite(segundosTotales) ||
    segundosTotales <= 0
  ) {
    return '--:--.---';
  }
  const minutos = Math.floor(segundosTotales / 60);
  const restoSeg = segundosTotales - minutos * 60;
  const segEnteros = Math.floor(restoSeg);
  const milesimas = Math.round((restoSeg - segEnteros) * 1000);
  const mm = String(minutos).padStart(2, '0');
  const ss = String(segEnteros).padStart(2, '0');
  const mmm = String(milesimas).padStart(3, '0');
  return `${mm}:${ss}.${mmm}`;
}

function parsearTiempoTextoASegundos(texto) {
  if (texto === null || texto === undefined) return NaN;
  const limpio = String(texto).trim().replace(',', '.');
  if (!limpio) return NaN;

  if (limpio.includes(':')) {
    const partes = limpio.split(':');
    if (partes.length === 2) {
      const min = parseFloat(partes[0]);
      const seg = parseFloat(partes[1]);
      if (Number.isNaN(min) || Number.isNaN(seg)) return NaN;
      return min * 60 + seg;
    }
    if (partes.length === 3) {
      const hr = parseFloat(partes[0]);
      const min = parseFloat(partes[1]);
      const seg = parseFloat(partes[2]);
      if (Number.isNaN(hr) || Number.isNaN(min) || Number.isNaN(seg)) return NaN;
      return hr * 3600 + min * 60 + seg;
    }
  }

  const num = parseFloat(limpio);
  return Number.isNaN(num) ? NaN : num;
}

function normalizarUrlImagen(url) {
  if (!url || typeof url !== 'string') return '';
  const limpia = url.trim();
  if (!limpia) return '';
  if (
    limpia.startsWith('data:image/') ||
    limpia.startsWith('http://') ||
    limpia.startsWith('https://') ||
    limpia.startsWith('/')
  ) {
    return limpia;
  }
  return `/${limpia}`;
}

function obtenerImagenEvento(ev, mapaLocal = {}) {
  const candidato =
    ev?.imagen_url ||
    ev?.imagen ||
    ev?.foto ||
    mapaLocal?.[String(ev?.id)] ||
    '';
  return normalizarUrlImagen(candidato) || '/FondoTaller.png';
}

function extraerPaisEvento(ev) {
  return (
    ev?.pais ||
    ev?.pais_origen ||
    ev?.nacionalidad ||
    'ARGENTINA'
  );
}

function extraerPaisYDescripcionCarrera(carrera) {
  const rawDesc = String(carrera?.descripcion || '').trim();
  let pais = carrera?.pais || 'ARGENTINA';
  let descripcionLimpia = rawDesc;

  const matchPais = rawDesc.match(/^\[PAÍS:\s*([^\]]+)\]\s*(.*)$/i);
  if (matchPais) {
    pais = matchPais[1].trim();
    descripcionLimpia = matchPais[2].trim();
  }

  return { pais, descripcionLimpia };
}

function convertirHorarioDesdeArgentina(fechaStr, horarioStr) {
  const horaArgentina = String(horarioStr || '21:00 HS').trim() || '21:00 HS';
  const match = horaArgentina.match(/(\d{1,2}):(\d{2})/);
  if (!match) {
    return {
      horaArgentina,
      horaConvertida: horaArgentina,
      esMismaHora: true
    };
  }

  const horas = parseInt(match[1], 10);
  const minutos = parseInt(match[2], 10);
  const [anio, mes, dia] = String(fechaStr || '2027-01-01')
    .split('-')
    .map((n) => parseInt(n, 10));

  if (!anio || !mes || !dia) {
    return {
      horaArgentina,
      horaConvertida: horaArgentina,
      esMismaHora: true
    };
  }

  // Argentina es UTC-3 -> en UTC son +3 horas
  const fechaUtc = new Date(Date.UTC(anio, mes - 1, dia, horas + 3, minutos, 0));
  const localFormateado = fechaUtc.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit'
  });

  const argFormateado = `${String(horas).padStart(2, '0')}:${String(minutos).padStart(2, '0')}`;
  const esMismaHora =
    localFormateado.replace(/^0/, '') === argFormateado.replace(/^0/, '');

  return {
    horaArgentina: `${argFormateado} HS`,
    horaConvertida: `${localFormateado} HS`,
    esMismaHora
  };
}

function crearDatosResultadoInicialEvento(ev, insEv = [], miembrosList = []) {
  const categoriasSplit = String(ev?.categorias || 'RC2,R5')
    .split(',')
    .map((c) => c.trim().toUpperCase())
    .filter(Boolean);

  const clasificacion = insEv.map((ins, idx) => {
    const miembroMatch = miembrosList.find(
      (m) =>
        String(m.nombre_piloto || '').trim().toUpperCase() ===
        String(ins.nombre_piloto || '').trim().toUpperCase()
    );

    const baseSeg = 210 + idx * 7.45 + ((idx * 37) % 19) * 0.13;
    const t1 = Number((baseSeg * 0.24).toFixed(3));
    const t2 = Number((baseSeg * 0.26).toFixed(3));
    const t3 = Number((baseSeg * 0.25).toFixed(3));
    const t4 = Number((baseSeg - t1 - t2 - t3).toFixed(3));

    return {
      id: ins.id || `pil-${idx + 1}`,
      piloto: ins.nombre_piloto || `PILOTO #${idx + 1}`,
      categoria:
        String(
          ins.categoria_seleccionada ||
            categoriasSplit[idx % categoriasSplit.length] ||
            'RC2'
        ).toUpperCase(),
      auto: ins.auto_seleccionado || 'SKODA FABIA RS RALLY2',
      foto: miembroMatch?.avatar_url || FOTO_DEFAULT_FAMA,
      pais: miembroMatch?.nacionalidad || 'ARGENTINA',
      tramosSeg: [t1, t2, t3, t4],
      tiempoBaseSeg: t1 + t2 + t3 + t4,
      penalizacionSeg: 0
    };
  });

  return {
    clasificacion,
    sanciones: [],
    recordsTramos: [],
    puntosEnviados: false
  };
}

export default function App() {
  const [pestanaActiva, setPestanaActiva] = useState('inicio');
  const [pestanaPendiente, setPestanaPendiente] = useState(null);
  const [menuPrincipalAbierto, setMenuPrincipalAbierto] = useState(false);

  const [usuario, setUsuario] = useState(() => obtenerSesionLocal()?.usuario || null);
  const [perfil, setPerfil] = useState(() => obtenerSesionLocal()?.perfil || null);
  const [esAdmin, setEsAdmin] = useState(() => Boolean(obtenerSesionLocal()?.esAdmin));
  const [vistaAdminActiva, setVistaAdminActiva] = useState(true);

  const esAdminEfectivo = Boolean(esAdmin && vistaAdminActiva && usuario);

  const [mostrarAuthModal, setMostrarAuthModal] = useState(false);
  const [mostrarPerfilModal, setMostrarPerfilModal] = useState(false);
  const [mostrarCambiarPasswordModal, setMostrarCambiarPasswordModal] = useState(false);

  const [config, setConfig] = useState({
    historia_texto: '',
    instagram: '',
    discord: '',
    tiktok: '',
    inicio_badge: 'TEMPORADA OFICIAL 2027',
    inicio_titulo: 'ESPÍNDOLA COMPETICIÓN',
    inicio_subtitulo: 'RALLY • SIMRACING • CAMPEONATOS OFICIALES',
    noticias_ocultas: 0
  });
  const [editandoConfig, setEditandoConfig] = useState(false);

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
    orden: 1
  });

  const [eventos, setEventos] = useState([]);
  const [inscripciones, setInscripciones] = useState([]);
  const [campeonatosDisponibles, setCampeonatosDisponibles] = useState([]);
  const [filtroCampeonatoEvento, setFiltroCampeonatoEvento] = useState('TODOS');
  const [menuCampeonatoEventosAbierto, setMenuCampeonatoEventosAbierto] = useState(false);
  const [subVistaEventos, setSubVistaEventos] = useState('activos');
  const [imagenesEventosLocales, setImagenesEventosLocales] = useState({});

  const [nuevoEvento, setNuevoEvento] = useState({
    titulo: '',
    pais: 'ARGENTINA',
    fecha: '',
    horario: '',
    categorias: '',
    modelos_autos: '',
    campeonato_id: '',
    numero_fecha: '',
    imagen_url: ''
  });

  const [eventoModalActivo, setEventoModalActivo] = useState(null);
  const [formInscripcion, setFormInscripcion] = useState({
    nombre_piloto: '',
    categoria_seleccionada: '',
    auto_seleccionado: '',
    steam_id: ''
  });
  const [enviandoInscripcion, setEnviandoInscripcion] = useState(false);

  const [eventoListaModal, setEventoListaModal] = useState(null);
  const [eventoEditandoModal, setEventoEditandoModal] = useState(null);
  const [guardandoEdicionEvento, setGuardandoEdicionEvento] = useState(false);
  const [formEditarEvento, setFormEditarEvento] = useState({
    titulo: '',
    pais: 'ARGENTINA',
    fecha: '',
    horario: '',
    categorias: '',
    modelos_autos: '',
    campeonato_id: '',
    numero_fecha: '',
    imagen_url: ''
  });

  const [eventoResultadoAbierto, setEventoResultadoAbierto] = useState(null);
  const [resultadosEventos, setResultadosEventos] = useState({});
  const [modoFuenteResultado, setModoFuenteResultado] = useState('RALLY');
  const [filtroCategoriaResultado, setFiltroCategoriaResultado] = useState('GENERAL');
  const [menuCategoriasResultadoAbierto, setMenuCategoriasResultadoAbierto] = useState(false);
  const [seccionIzquierdaResultado, setSeccionIzquierdaResultado] = useState('pilotos');
  const [panelAdminResultadoActivo, setPanelAdminResultadoActivo] = useState(null);
  const [estadoGuardadoAdminResultado, setEstadoGuardadoAdminResultado] = useState('');
  const [formSancionAdmin, setFormSancionAdmin] = useState({
    pilotoId: '',
    tramo: 'TRAMO 1',
    segundos: '',
    motivo: ''
  });
  const [formAgregarPilotoResultado, setFormAgregarPilotoResultado] = useState({
    piloto: '',
    categoria: 'RC2',
    auto: '',
    tiempo: ''
  });

  const [subVistaCalendario, setSubVistaCalendario] = useState('oficial');
  const [carrerasOficiales, setCarrerasOficiales] = useState([]);
  const [participacionesOficiales, setParticipacionesOficiales] = useState([]);
  const [nuevaCarreraOficial, setNuevaCarreraOficial] = useState({
    titulo: '',
    subtitulo: '',
    pais: 'ARGENTINA',
    fecha: '',
    horario: '',
    descripcion: '',
    imagen_url: ''
  });
  const [carreraEditandoModal, setCarreraEditandoModal] = useState(null);
  const [guardandoEdicionCarrera, setGuardandoEdicionCarrera] = useState(false);
  const [formEditarCarrera, setFormEditarCarrera] = useState({
    titulo: '',
    subtitulo: '',
    pais: 'ARGENTINA',
    fecha: '',
    horario: '',
    descripcion: '',
    imagen_url: ''
  });
  const [carreraParticipantesModal, setCarreraParticipantesModal] = useState(null);

  const [fechaActualCalendario, setFechaActualCalendario] = useState(new Date(2027, 0, 1));
  const [eventosCalendario, setEventosCalendario] = useState([]);
  const [nuevoCalendario, setNuevoCalendario] = useState({
    titulo: '',
    fecha: '',
    descripcion: ''
  });
  const [diaSeleccionadoModal, setDiaSeleccionadoModal] = useState(null);
  const [asistentesEvento, setAsistentesEvento] = useState([]);
  const [enviandoParticipacionCalendario, setEnviandoParticipacionCalendario] = useState(false);

  const [hallFama, setHallFama] = useState([]);
  const [nuevoPilotoFama, setNuevoPilotoFama] = useState({
    nombre: '',
    nacionalidad: 'ARGENTINA',
    campeonatos: '',
    foto: ''
  });
  const [editandoId, setEditandoId] = useState(null);
  const [descargandoFamaFormato, setDescargandoFamaFormato] = useState(null);

  const [miembros, setMiembros] = useState([]);
  const [miembroSeleccionadoAdmin, setMiembroSeleccionadoAdmin] = useState(null);
  const [guardandoMiembroAdmin, setGuardandoMiembroAdmin] = useState(false);
  const [formMiembroAdmin, setFormMiembroAdmin] = useState({
    nombre_piloto: '',
    equipo: '',
    nacionalidad: 'ARGENTINA',
    provincia: '',
    steam_id: '',
    es_oficial: 0,
    avatar_url: ''
  });

  const menuRef = useRef(null);

  useEffect(() => {
    const manejarClickFuera = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuPrincipalAbierto(false);
      }
    };
    document.addEventListener('mousedown', manejarClickFuera);
    return () => document.removeEventListener('mousedown', manejarClickFuera);
  }, []);

  useEffect(() => {
    if (usuario && pestanaPendiente) {
      setPestanaActiva(pestanaPendiente);
      setPestanaPendiente(null);
    }
  }, [usuario, pestanaPendiente]);

  useEffect(() => {
    if (pestanaActiva === 'inicio' || pestanaActiva === 'noticias' || pestanaActiva === 'historia') {
      cargarConfig();
      cargarNoticias();
    } else if (pestanaActiva === 'eventos') {
      cargarEventos();
      cargarInscripciones();
      cargarCampeonatos();
    } else if (pestanaActiva === 'resultados') {
      cargarEventos();
      cargarInscripciones();
      cargarCampeonatos();
      cargarMiembros();
    } else if (pestanaActiva === 'livetiming') {
      cargarEventos();
      cargarInscripciones();
    } else if (pestanaActiva === 'calendario') {
      cargarCarrerasOficiales();
      cargarParticipacionesOficiales();
      cargarEventosCalendario();
    } else if (pestanaActiva === 'fama') {
      cargarHallFama();
    } else if (pestanaActiva === 'miembros') {
      cargarMiembros();
    } else if (pestanaActiva === 'campeonato') {
      cargarEventos();
      cargarInscripciones();
      cargarCampeonatos();
    }
  }, [pestanaActiva]);

  useEffect(() => {
    const noticiasVisibles = noticias.filter((n) => Number(n.oculto ?? 0) === 0);
    if (noticiasVisibles.length <= 1) return;
    const intervalo = setInterval(() => {
      setSlideActual((prev) => (prev + 1) % noticiasVisibles.length);
    }, 6000);
    return () => clearInterval(intervalo);
  }, [noticias]);

  const irAPestana = (pestana) => {
    setMenuPrincipalAbierto(false);
    if (PESTANAS_PROTEGIDAS.includes(pestana) && !usuario) {
      setPestanaPendiente(pestana);
      setMostrarAuthModal(true);
      return;
    }
    setPestanaActiva(pestana);
  };

  const handleSesionConfirmada = (sesionData) => {
    const userObj = sesionData?.usuario || sesionData || obtenerSesionLocal()?.usuario;
    const perfilObj = sesionData?.perfil || obtenerSesionLocal()?.perfil || null;
    const adminFlag = Boolean(sesionData?.esAdmin ?? obtenerSesionLocal()?.esAdmin);

    if (userObj) {
      guardarSesionLocal({
        ...(obtenerSesionLocal() || {}),
        usuario: userObj,
        perfil: perfilObj,
        esAdmin: adminFlag,
        sessionToken: sesionData?.sessionToken || obtenerSesionLocal()?.sessionToken || null
      });
      setUsuario(userObj);
      setPerfil(perfilObj);
      setEsAdmin(adminFlag);
      setVistaAdminActiva(true);
    }
    setMostrarAuthModal(false);
    if (pestanaPendiente) {
      setPestanaActiva(pestanaPendiente);
      setPestanaPendiente(null);
    }
  };

  const handleCerrarSesion = async () => {
    try {
      await api.logout();
    } catch {
      // ignorar si ya expiró
    }
    limpiarSesionLocal();
    setUsuario(null);
    setPerfil(null);
    setEsAdmin(false);
    setPestanaActiva('inicio');
  };

  const cargarConfig = async () => {
    try {
      const data = await api.getConfig();
      if (data && typeof data === 'object') {
        setConfig((prev) => ({
          ...prev,
          historia_texto: data.historia_texto ?? prev.historia_texto,
          instagram: data.instagram ?? prev.instagram,
          discord: data.discord ?? prev.discord,
          tiktok: data.tiktok ?? prev.tiktok,
          inicio_badge: data.inicio_badge ?? prev.inicio_badge,
          inicio_titulo: data.inicio_titulo ?? prev.inicio_titulo,
          inicio_subtitulo: data.inicio_subtitulo ?? prev.inicio_subtitulo,
          noticias_ocultas: Number(data.noticias_ocultas ?? prev.noticias_ocultas ?? 0)
        }));
      }
    } catch (err) {
      console.error('Error cargando config:', err);
    }
  };

  const cargarNoticias = async () => {
    try {
      const data = await api.getNoticias();
      if (Array.isArray(data)) {
        const ordenadas = [...data].sort(
          (a, b) => (Number(a.orden) || 999) - (Number(b.orden) || 999)
        );
        setNoticias(ordenadas);
        setSlideActual(0);
      }
    } catch (err) {
      console.error('Error cargando noticias:', err);
    }
  };

  const cargarEventos = async () => {
    try {
      const data = await api.getEventos();
      if (Array.isArray(data)) {
        setEventos(data);
      }
    } catch (err) {
      console.error('Error cargando eventos:', err);
    }
  };

  const cargarInscripciones = async () => {
    try {
      const data = await api.getInscripciones();
      if (Array.isArray(data)) {
        setInscripciones(data);
      }
    } catch (err) {
      console.error('Error cargando inscripciones:', err);
    }
  };

  const cargarCampeonatos = async () => {
    try {
      const data = await api.getCampeonatos();
      if (Array.isArray(data)) {
        setCampeonatosDisponibles(data);
      }
    } catch (err) {
      console.error('Error cargando campeonatos:', err);
    }
  };

  const cargarCarrerasOficiales = async () => {
    try {
      const data = await api.getCarrerasOficiales();
      if (Array.isArray(data)) {
        setCarrerasOficiales(data);
      }
    } catch (err) {
      console.error('Error cargando carreras oficiales:', err);
    }
  };

  const cargarParticipacionesOficiales = async () => {
    try {
      const data = await api.getParticipacionesOficiales();
      if (Array.isArray(data)) {
        setParticipacionesOficiales(data);
      }
    } catch (err) {
      console.error('Error cargando participaciones oficiales:', err);
    }
  };

  const cargarEventosCalendario = async () => {
    try {
      const data = await api.getCalendario();
      if (Array.isArray(data)) {
        setEventosCalendario(data);
      }
    } catch (err) {
      console.error('Error cargando calendario:', err);
    }
  };

  const cargarHallFama = async () => {
    try {
      const data = await api.getHallFama();
      if (Array.isArray(data)) {
        const ordenados = [...data].sort(
          (a, b) => (Number(b.campeonatos) || 0) - (Number(a.campeonatos) || 0)
        );
        setHallFama(ordenados);
      }
    } catch (err) {
      console.error('Error cargando hall de la fama:', err);
    }
  };

  const cargarMiembros = async () => {
    try {
      const data = await api.getMiembros();
      if (Array.isArray(data)) {
        setMiembros(data);
      }
    } catch (err) {
      console.error('Error cargando miembros:', err);
    }
  };

  const handleGuardarConfig = async (e) => {
    e.preventDefault();
    try {
      await api.updateConfig(config);
      setEditandoConfig(false);
      await cargarConfig();
    } catch (err) {
      alert(err.message || 'No se pudo guardar la configuración.');
    }
  };

  const handleToggleOcultarNoticias = async () => {
    const nuevoEstado = Number(config.noticias_ocultas) === 1 ? 0 : 1;
    try {
      await api.updateConfig({
        ...config,
        noticias_ocultas: nuevoEstado
      });
      setConfig((prev) => ({ ...prev, noticias_ocultas: nuevoEstado }));
    } catch (err) {
      alert(err.message || 'No se pudo actualizar la visibilidad de noticias.');
    }
  };

  const abrirNuevaNoticia = () => {
    setEditandoNoticiaId(null);
    setFormNoticia({
      titulo: '',
      fecha_texto: new Date().toLocaleDateString('es-AR', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      }).toUpperCase(),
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
      orden: item.orden || 1
    });
    setMostrarFormNoticia(true);
  };

  const handleGuardarNoticia = async (e) => {
    e.preventDefault();
    if (!formNoticia.titulo.trim()) return;
    setGuardandoNoticia(true);
    try {
      const payload = {
        titulo: formNoticia.titulo.trim(),
        fecha_texto: formNoticia.fecha_texto.trim(),
        resumen: formNoticia.resumen.trim(),
        contenido: formNoticia.contenido.trim(),
        imagen_url: normalizarUrlImagen(formNoticia.imagen_url),
        orden: Number(formNoticia.orden) || 1
      };

      if (editandoNoticiaId) {
        await api.updateNoticia(editandoNoticiaId, payload);
      } else {
        await api.createNoticia(payload);
      }

      setMostrarFormNoticia(false);
      setEditandoNoticiaId(null);
      await cargarNoticias();
    } catch (err) {
      alert(err.message || 'Error al guardar la noticia.');
    } finally {
      setGuardandoNoticia(false);
    }
  };

  const handleEliminarNoticia = async (id) => {
    if (!confirm('¿Eliminar esta noticia?')) return;
    try {
      await api.deleteNoticia(id);
      await cargarNoticias();
    } catch (err) {
      alert(err.message || 'No se pudo eliminar la noticia.');
    }
  };

  const handleCrearEvento = async (e) => {
    e.preventDefault();
    if (!nuevoEvento.titulo.trim() || !nuevoEvento.fecha) return;
    try {
      const payload = {
        titulo: nuevoEvento.titulo.trim(),
        pais_origen: nuevoEvento.pais,
        fecha: nuevoEvento.fecha,
        horario: nuevoEvento.horario.trim(),
        categorias: nuevoEvento.categorias.trim(),
        modelos_autos: nuevoEvento.modelos_autos.trim(),
        campeonato_id: nuevoEvento.campeonato_id ? Number(nuevoEvento.campeonato_id) : null,
        numero_fecha: nuevoEvento.numero_fecha ? Number(nuevoEvento.numero_fecha) : null,
        imagen_url: normalizarUrlImagen(nuevoEvento.imagen_url)
      };

      const creado = await api.createEvento(payload);
      if (creado?.id && nuevoEvento.imagen_url) {
        setImagenesEventosLocales((prev) => ({
          ...prev,
          [String(creado.id)]: normalizarUrlImagen(nuevoEvento.imagen_url)
        }));
      }

      setNuevoEvento({
        titulo: '',
        pais: 'ARGENTINA',
        fecha: '',
        horario: '',
        categorias: '',
        modelos_autos: '',
        campeonato_id: '',
        numero_fecha: '',
        imagen_url: ''
      });
      await cargarEventos();
    } catch (err) {
      alert(err.message || 'Error al crear el evento.');
    }
  };

  const abrirEditarEvento = (ev) => {
    setEventoEditandoModal(ev);
    setFormEditarEvento({
      titulo: ev.titulo || '',
      pais: extraerPaisEvento(ev),
      fecha: ev.fecha || '',
      horario: ev.horario || '',
      categorias: ev.categorias || '',
      modelos_autos: ev.modelos_autos || '',
      campeonato_id: ev.campeonato_id ? String(ev.campeonato_id) : '',
      numero_fecha: ev.numero_fecha ? String(ev.numero_fecha) : '',
      imagen_url: obtenerImagenEvento(ev, imagenesEventosLocales)
    });
  };

  const handleGuardarEdicionEvento = async (e) => {
    e.preventDefault();
    if (!eventoEditandoModal) return;
    setGuardandoEdicionEvento(true);
    try {
      const payload = {
        titulo: formEditarEvento.titulo.trim(),
        pais_origen: formEditarEvento.pais,
        fecha: formEditarEvento.fecha,
        horario: formEditarEvento.horario.trim(),
        categorias: formEditarEvento.categorias.trim(),
        modelos_autos: formEditarEvento.modelos_autos.trim(),
        campeonato_id: formEditarEvento.campeonato_id
          ? Number(formEditarEvento.campeonato_id)
          : null,
        numero_fecha: formEditarEvento.numero_fecha
          ? Number(formEditarEvento.numero_fecha)
          : null,
        imagen_url: normalizarUrlImagen(formEditarEvento.imagen_url)
      };

      await api.updateEvento(eventoEditandoModal.id, payload);
      setImagenesEventosLocales((prev) => ({
        ...prev,
        [String(eventoEditandoModal.id)]: normalizarUrlImagen(formEditarEvento.imagen_url)
      }));
      setEventoEditandoModal(null);
      await cargarEventos();
    } catch (err) {
      alert(err.message || 'No se pudo actualizar el evento.');
    } finally {
      setGuardandoEdicionEvento(false);
    }
  };

  const handleToggleArchivarEvento = async (ev) => {
    try {
      const nuevoEstado = Number(ev.archivado) === 1 ? 0 : 1;
      await api.updateEvento(ev.id, { archivado: nuevoEstado });
      await cargarEventos();
    } catch (err) {
      alert(err.message || 'No se pudo cambiar el estado del evento.');
    }
  };

  const handleFinalizarEvento = async (ev) => {
    try {
      await api.updateEvento(ev.id, { finalizado: 1 });
      const insEv = inscripciones.filter((i) => String(i.evento_id) === String(ev.id));
      setResultadosEventos((prev) => ({
        ...prev,
        [String(ev.id)]:
          prev[String(ev.id)] ||
          crearDatosResultadoInicialEvento(ev, insEv, miembros)
      }));
      await cargarEventos();
    } catch (err) {
      alert(err.message || 'No se pudo finalizar el evento.');
    }
  };

  const handleEliminarEvento = async (id) => {
    if (!confirm('¿Eliminar este evento?')) return;
    try {
      await api.deleteEvento(id);
      await cargarEventos();
    } catch (err) {
      alert(err.message || 'No se pudo eliminar el evento.');
    }
  };

  const abrirModalEvento = (ev) => {
    setEventoModalActivo(ev);
    setFormInscripcion({
      nombre_piloto: perfil?.nombre_piloto || usuario?.email?.split('@')[0] || '',
      categoria_seleccionada:
        String(ev.categorias || '')
          .split(',')[0]
          ?.trim() || 'RC2',
      auto_seleccionado:
        String(ev.modelos_autos || '')
          .split(',')[0]
          ?.trim() || 'SKODA FABIA RS RALLY2',
      steam_id: perfil?.steam_id || ''
    });
  };

  const handleEnviarInscripcion = async (e) => {
    e.preventDefault();
    if (!eventoModalActivo) return;
    setEnviandoInscripcion(true);
    try {
      await api.createInscripcion({
        evento_id: eventoModalActivo.id,
        nombre_piloto: formInscripcion.nombre_piloto.trim().toUpperCase(),
        categoria_seleccionada: formInscripcion.categoria_seleccionada.trim().toUpperCase(),
        auto_seleccionado: formInscripcion.auto_seleccionado.trim().toUpperCase(),
        steam_id: formInscripcion.steam_id.trim()
      });
      setEventoModalActivo(null);
      await cargarInscripciones();
    } catch (err) {
      alert(err.message || 'No se pudo completar la inscripción.');
    } finally {
      setEnviandoInscripcion(false);
    }
  };

  const abrirVistaResultadoEvento = (ev) => {
    const evId = String(ev.id);
    const insEv = inscripciones.filter((i) => String(i.evento_id) === evId);
    setResultadosEventos((prev) => {
      if (prev[evId]) return prev;
      return {
        ...prev,
        [evId]: crearDatosResultadoInicialEvento(ev, insEv, miembros)
      };
    });
    setEventoResultadoAbierto(ev);
    setFiltroCategoriaResultado('GENERAL');
    setSeccionIzquierdaResultado('pilotos');
    setPanelAdminResultadoActivo(null);
  };

  const obtenerNombreCampeonato = (campeonatoId) => {
    if (!campeonatoId) return '';
    const encontrado = campeonatosDisponibles.find(
      (c) => String(c.id) === String(campeonatoId)
    );
    return encontrado?.nombre || '';
  };

  const handleEditarTramoPiloto = (eventoId, pilotoId, tramoIdx, valorTexto) => {
    const seg = parsearTiempoTextoASegundos(valorTexto);
    if (Number.isNaN(seg) || seg <= 0) return;

    setResultadosEventos((prev) => {
      const actual = prev[String(eventoId)];
      if (!actual) return prev;
      const nuevaClas = (actual.clasificacion || []).map((p) => {
        if (String(p.id) !== String(pilotoId)) return p;
        const tramos = Array.isArray(p.tramosSeg) ? [...p.tramosSeg] : [0, 0, 0, 0];
        tramos[tramoIdx] = Number(seg.toFixed(3));
        const suma = tramos.reduce(
          (acc, v) => (typeof v === 'number' && !Number.isNaN(v) ? acc + v : acc),
          0
        );
        return {
          ...p,
          tramosSeg: tramos,
          tiempoBaseSeg: Number(suma.toFixed(3))
        };
      });
      return {
        ...prev,
        [String(eventoId)]: {
          ...actual,
          clasificacion: nuevaClas
        }
      };
    });
    setEstadoGuardadoAdminResultado('TIEMPO ACTUALIZADO');
  };

  const handleAjustarPenalizacionRapida = (eventoId, pilotoId, deltaSeg) => {
    setResultadosEventos((prev) => {
      const actual = prev[String(eventoId)];
      if (!actual) return prev;
      const nuevaClas = (actual.clasificacion || []).map((p) => {
        if (String(p.id) !== String(pilotoId)) return p;
        const actualPen = parseFloat(p.penalizacionSeg) || 0;
        const siguientePen =
          deltaSeg === -actualPen ? 0 : Math.max(0, Number((actualPen + deltaSeg).toFixed(3)));
        return {
          ...p,
          penalizacionSeg: siguientePen
        };
      });
      return {
        ...prev,
        [String(eventoId)]: {
          ...actual,
          clasificacion: nuevaClas
        }
      };
    });
    setEstadoGuardadoAdminResultado('PENALIZACIÓN ACTUALIZADA');
  };

  const handleAplicarSancionResultado = (e, eventoId) => {
    e.preventDefault();
    const seg = parseFloat(formSancionAdmin.segundos);
    if (Number.isNaN(seg) || seg <= 0) return;

    setResultadosEventos((prev) => {
      const actual = prev[String(eventoId)];
      if (!actual) return prev;
      const pilotoObj = (actual.clasificacion || []).find(
        (p) => String(p.id) === String(formSancionAdmin.pilotoId)
      ) || actual.clasificacion?.[0];
      if (!pilotoObj) return prev;

      const nuevaClas = (actual.clasificacion || []).map((p) =>
        String(p.id) === String(pilotoObj.id)
          ? {
              ...p,
              penalizacionSeg: Number(((parseFloat(p.penalizacionSeg) || 0) + seg).toFixed(3))
            }
          : p
      );

      const nuevaSancion = {
        id: `sanc-${Date.now()}`,
        piloto: pilotoObj.piloto,
        tramo: formSancionAdmin.tramo || 'TRAMO 1',
        segundos: seg,
        motivo: formSancionAdmin.motivo.trim() || 'PENALIZACIÓN DE TIEMPO'
      };

      return {
        ...prev,
        [String(eventoId)]: {
          ...actual,
          clasificacion: nuevaClas,
          sanciones: [nuevaSancion, ...(actual.sanciones || [])]
        }
      };
    });

    setFormSancionAdmin({
      pilotoId: '',
      tramo: 'TRAMO 1',
      segundos: '',
      motivo: ''
    });
    setEstadoGuardadoAdminResultado('SANCIÓN APLICADA');
  };

  const handleAgregarPilotoResultado = (e, eventoId) => {
    e.preventDefault();
    if (!formAgregarPilotoResultado.piloto.trim()) return;
    const totalSeg = parsearTiempoTextoASegundos(formAgregarPilotoResultado.tiempo) || 215.5;
    const t1 = Number((totalSeg * 0.25).toFixed(3));
    const t2 = Number((totalSeg * 0.25).toFixed(3));
    const t3 = Number((totalSeg * 0.25).toFixed(3));
    const t4 = Number((totalSeg - t1 - t2 - t3).toFixed(3));

    setResultadosEventos((prev) => {
      const actual = prev[String(eventoId)];
      if (!actual) return prev;
      const nuevoPiloto = {
        id: `manual-${Date.now()}`,
        piloto: formAgregarPilotoResultado.piloto.trim().toUpperCase(),
        categoria: (formAgregarPilotoResultado.categoria || 'RC2').trim().toUpperCase(),
        auto: (formAgregarPilotoResultado.auto || 'RALLY CAR').trim().toUpperCase(),
        foto: FOTO_DEFAULT_FAMA,
        pais: 'ARGENTINA',
        tramosSeg: [t1, t2, t3, t4],
        tiempoBaseSeg: totalSeg,
        penalizacionSeg: 0
      };
      return {
        ...prev,
        [String(eventoId)]: {
          ...actual,
          clasificacion: [...(actual.clasificacion || []), nuevoPiloto]
        }
      };
    });

    setFormAgregarPilotoResultado({
      piloto: '',
      categoria: 'RC2',
      auto: '',
      tiempo: ''
    });
    setEstadoGuardadoAdminResultado('TIEMPO MANUAL AGREGADO');
  };

  const handleForzarGuardadoSesionResultado = (ev) => {
    setEstadoGuardadoAdminResultado(`SESIÓN GUARDADA • ${ev.titulo}`);
  };

  const handleResetearResultadoEvento = (ev) => {
    const insEv = inscripciones.filter((i) => String(i.evento_id) === String(ev.id));
    setResultadosEventos((prev) => ({
      ...prev,
      [String(ev.id)]: crearDatosResultadoInicialEvento(ev, insEv, miembros)
    }));
    setEstadoGuardadoAdminResultado('RESULTADOS REINICIADOS');
  };

  const handleEnviarPuntosCampeonato = (ev) => {
    setResultadosEventos((prev) => {
      const actual = prev[String(ev.id)];
      if (!actual) return prev;
      return {
        ...prev,
        [String(ev.id)]: {
          ...actual,
          puntosEnviados: true
        }
      };
    });
    setEstadoGuardadoAdminResultado('PUNTOS ENVIADOS AL CAMPEONATO');
  };

  const handleDescargarPdfResultado = (ev, filas, categoria) => {
    const lineas = [
      `RESULTADO OFICIAL - ${ev.titulo} (${ev.fecha})`,
      `CATEGORIA: ${categoria}`,
      '----------------------------------------',
      ...filas.map(
        (f, i) =>
          `#${i + 1} | ${f.piloto} | ${f.categoria} | ${f.auto} | TOTAL: ${formatearTiempoRally(
            f.tiempoTotalSeg
          )}`
      )
    ];
    const blob = new Blob([lineas.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `resultado-${ev.id}-${categoria.toLowerCase()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCrearCarreraOficial = async (e) => {
    e.preventDefault();
    if (!nuevaCarreraOficial.titulo.trim() || !nuevaCarreraOficial.fecha) return;
    try {
      const descripcionConPais = nuevaCarreraOficial.descripcion.trim()
        ? `[PAÍS: ${nuevaCarreraOficial.pais}] ${nuevaCarreraOficial.descripcion.trim()}`
        : `[PAÍS: ${nuevaCarreraOficial.pais}]`;

      await api.createCarreraOficial({
        titulo: nuevaCarreraOficial.titulo.trim(),
        subtitulo: nuevaCarreraOficial.subtitulo.trim(),
        fecha: nuevaCarreraOficial.fecha,
        horario: nuevaCarreraOficial.horario.trim() || '21:00 HS',
        descripcion: descripcionConPais,
        imagen_url: normalizarUrlImagen(nuevaCarreraOficial.imagen_url)
      });

      setNuevaCarreraOficial({
        titulo: '',
        subtitulo: '',
        pais: 'ARGENTINA',
        fecha: '',
        horario: '',
        descripcion: '',
        imagen_url: ''
      });
      await cargarCarrerasOficiales();
    } catch (err) {
      alert(err.message || 'Error al guardar la fecha oficial.');
    }
  };

  const abrirEditarCarreraOficial = (carrera) => {
    const { pais, descripcionLimpia } = extraerPaisYDescripcionCarrera(carrera);
    setCarreraEditandoModal(carrera);
    setFormEditarCarrera({
      titulo: carrera.titulo || '',
      subtitulo: carrera.subtitulo || '',
      pais,
      fecha: carrera.fecha || '',
      horario: carrera.horario || '',
      descripcion: descripcionLimpia,
      imagen_url: normalizarUrlImagen(carrera.imagen_url)
    });
  };

  const handleGuardarEdicionCarreraOficial = async (e) => {
    e.preventDefault();
    if (!carreraEditandoModal) return;
    setGuardandoEdicionCarrera(true);
    try {
      const descripcionConPais = formEditarCarrera.descripcion.trim()
        ? `[PAÍS: ${formEditarCarrera.pais}] ${formEditarCarrera.descripcion.trim()}`
        : `[PAÍS: ${formEditarCarrera.pais}]`;

      await api.updateCarreraOficial(carreraEditandoModal.id, {
        titulo: formEditarCarrera.titulo.trim(),
        subtitulo: formEditarCarrera.subtitulo.trim(),
        fecha: formEditarCarrera.fecha,
        horario: formEditarCarrera.horario.trim() || '21:00 HS',
        descripcion: descripcionConPais,
        imagen_url: normalizarUrlImagen(formEditarCarrera.imagen_url)
      });
      setCarreraEditandoModal(null);
      await cargarCarrerasOficiales();
    } catch (err) {
      alert(err.message || 'No se pudo actualizar la carrera oficial.');
    } finally {
      setGuardandoEdicionCarrera(false);
    }
  };

  const handleEliminarCarreraOficial = async (id) => {
    if (!confirm('¿Eliminar esta fecha del calendario oficial?')) return;
    try {
      await api.deleteCarreraOficial(id);
      await cargarCarrerasOficiales();
    } catch (err) {
      alert(err.message || 'No se pudo eliminar la carrera oficial.');
    }
  };

  const nombrePilotoActualNormalizado = String(
    perfil?.nombre_piloto || usuario?.email?.split('@')[0] || ''
  )
    .trim()
    .toUpperCase();

  const handleToggleParticipoOficial = async (carrera) => {
    if (!nombrePilotoActualNormalizado) return;
    const existentes = participacionesOficiales.filter(
      (p) =>
        String(p.carrera_id) === String(carrera.id) &&
        String(p.piloto_nombre || '').trim().toUpperCase() === nombrePilotoActualNormalizado
    );

    try {
      if (existentes.length > 0) {
        for (const reg of existentes) {
          await api.deleteParticipacionOficial(reg.id);
        }
      } else {
        await api.createParticipacionOficial({
          carrera_id: carrera.id,
          piloto_nombre: nombrePilotoActualNormalizado,
          equipo: perfil?.equipo || 'ESPÍNDOLA COMPETICIÓN'
        });
      }
      await cargarParticipacionesOficiales();
    } catch (err) {
      alert(err.message || 'No se pudo actualizar la participación.');
    }
  };

  const cambiarMes = (delta) => {
    setFechaActualCalendario(
      (prev) => new Date(prev.getFullYear(), prev.getMonth() + delta, 1)
    );
  };

  const nombresMeses = [
    'ENERO',
    'FEBRERO',
    'MARZO',
    'ABRIL',
    'MAYO',
    'JUNIO',
    'JULIO',
    'AGOSTO',
    'SEPTIEMBRE',
    'OCTUBRE',
    'NOVIEMBRE',
    'DICIEMBRE'
  ];

  const obtenerDiasDelMes = () => {
    const anio = fechaActualCalendario.getFullYear();
    const mes = fechaActualCalendario.getMonth();
    const primerDia = new Date(anio, mes, 1);
    const ultimoDia = new Date(anio, mes + 1, 0);
    const offsetInicio = (primerDia.getDay() + 6) % 7;

    const celdas = [];
    for (let i = 0; i < offsetInicio; i++) {
      celdas.push(null);
    }

    for (let dia = 1; dia <= ultimoDia.getDate(); dia++) {
      const fechaStr = `${anio}-${String(mes + 1).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
      const eventosDia = eventosCalendario.filter((ev) => ev.fecha === fechaStr);
      celdas.push({
        dia,
        fecha: fechaStr,
        eventos: eventosDia
      });
    }

    return celdas;
  };

  const handleCrearCalendario = async (e) => {
    e.preventDefault();
    if (!nuevoCalendario.titulo.trim() || !nuevoCalendario.fecha) return;
    try {
      await api.createCalendario({
        titulo: nuevoCalendario.titulo.trim(),
        fecha: nuevoCalendario.fecha,
        descripcion: nuevoCalendario.descripcion.trim()
      });
      setNuevoCalendario({ titulo: '', fecha: '', descripcion: '' });
      await cargarEventosCalendario();
    } catch (err) {
      alert(err.message || 'No se pudo agregar el evento al calendario.');
    }
  };

  const handleEliminarCalendario = async (id) => {
    try {
      await api.deleteCalendario(id);
      await cargarEventosCalendario();
    } catch (err) {
      alert(err.message || 'No se pudo eliminar el evento del calendario.');
    }
  };

  const cargarAsistentesCalendario = async (calendarioId) => {
    try {
      const data = await api.getParticipacionesCalendario(calendarioId);
      setAsistentesEvento(Array.isArray(data) ? data : []);
    } catch {
      setAsistentesEvento([]);
    }
  };

  const usuarioYaParticipaEnDia = asistentesEvento.some(
    (a) => String(a.piloto_nombre || '').trim().toUpperCase() === nombrePilotoActualNormalizado
  );

  const handleToggleParticipoCalendario = async () => {
    if (!diaSeleccionadoModal || !nombrePilotoActualNormalizado) return;
    setEnviandoParticipacionCalendario(true);
    try {
      if (usuarioYaParticipaEnDia) {
        const propios = asistentesEvento.filter(
          (a) =>
            String(a.piloto_nombre || '').trim().toUpperCase() === nombrePilotoActualNormalizado
        );
        for (const p of propios) {
          await api.deleteParticipacionCalendario(p.id);
        }
      } else {
        await api.createParticipacionCalendario({
          calendario_id: diaSeleccionadoModal.id,
          piloto_nombre: nombrePilotoActualNormalizado
        });
      }
      await cargarAsistentesCalendario(diaSeleccionadoModal.id);
    } catch (err) {
      alert(err.message || 'No se pudo actualizar la asistencia.');
    } finally {
      setEnviandoParticipacionCalendario(false);
    }
  };

  const handleGuardarPilotoFama = async (e) => {
    e.preventDefault();
    if (!nuevoPilotoFama.nombre.trim()) return;
    try {
      const payload = {
        nombre: nuevoPilotoFama.nombre.trim().toUpperCase(),
        nacionalidad: nuevoPilotoFama.nacionalidad,
        campeonatos: Number(nuevoPilotoFama.campeonatos) || 0,
        foto: normalizarUrlImagen(nuevoPilotoFama.foto) || FOTO_DEFAULT_FAMA
      };

      if (editandoId !== null) {
        await api.updateHallFama(editandoId, payload);
        setEditandoId(null);
      } else {
        await api.createHallFama(payload);
      }

      setNuevoPilotoFama({
        nombre: '',
        nacionalidad: 'ARGENTINA',
        campeonatos: '',
        foto: ''
      });
      await cargarHallFama();
    } catch (err) {
      alert(err.message || 'Error al guardar en el Salón de la Fama.');
    }
  };

  const handleEditarPilotoFama = (pil) => {
    setEditandoId(pil.id);
    setNuevoPilotoFama({
      nombre: pil.nombre || '',
      nacionalidad: pil.nacionalidad || 'ARGENTINA',
      campeonatos: pil.campeonatos ?? 0,
      foto: pil.foto || ''
    });
  };

  const handleEliminarPilotoFama = async (id) => {
    if (!confirm('¿Quitar este piloto del Salón de la Fama?')) return;
    try {
      await api.deleteHallFama(id);
      await cargarHallFama();
    } catch (err) {
      alert(err.message || 'Error al eliminar del Salón de la Fama.');
    }
  };

  const obtenerUbicacionFama = (pil) => {
    const pais = obtenerBanderaPais(pil?.nacionalidad || 'ARGENTINA');
    return { pais, texto: pais };
  };

  const obtenerFotoFama = (pil) => {
    return normalizarUrlImagen(pil?.foto) || FOTO_DEFAULT_FAMA;
  };

  const handleDescargarSalonFamaPng = async (formato) => {
    setDescargandoFamaFormato(formato);
    try {
      const esHorizontal = formato === '16:9';
      const canvas = document.createElement('canvas');
      canvas.width = esHorizontal ? 1600 : 1080;
      canvas.height = esHorizontal ? 900 : 1920;
      const ctx = canvas.getContext('2d');

      ctx.fillStyle = '#05080f';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 42px sans-serif';
      ctx.fillText('ESPÍNDOLA COMPETICIÓN • SALÓN DE LA FAMA', 60, 90);

      hallFama.slice(0, 10).forEach((pil, idx) => {
        const y = 170 + idx * 68;
        ctx.fillStyle = '#111827';
        ctx.fillRect(60, y - 34, canvas.width - 120, 52);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 24px sans-serif';
        ctx.fillText(
          `#${idx + 1}  ${pil.nombre}  (${obtenerBanderaPais(pil.nacionalidad)})  -  ${pil.campeonatos || 0} TÍTULOS`,
          85,
          y
        );
      });

      const link = document.createElement('a');
      link.download = `salon-de-la-fama-${formato.replace(':', 'x')}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    } finally {
      setDescargandoFamaFormato(null);
    }
  };

  const abrirEditarMiembroAdmin = (m) => {
    setMiembroSeleccionadoAdmin(m);
    setFormMiembroAdmin({
      nombre_piloto: m.nombre_piloto || '',
      equipo: m.equipo || '',
      nacionalidad: m.nacionalidad || 'ARGENTINA',
      provincia: m.provincia || '',
      steam_id: m.steam_id || '',
      es_oficial: Number(m.es_oficial) === 1 ? 1 : 0,
      avatar_url: m.avatar_url || ''
    });
  };

  const handleGuardarMiembroAdmin = async (e) => {
    e.preventDefault();
    if (!miembroSeleccionadoAdmin) return;
    setGuardandoMiembroAdmin(true);
    try {
      await api.updateMiembro(miembroSeleccionadoAdmin.id, {
        nombre_piloto: formMiembroAdmin.nombre_piloto.trim().toUpperCase(),
        equipo: formMiembroAdmin.equipo.trim().toUpperCase(),
        nacionalidad: formMiembroAdmin.nacionalidad.trim().toUpperCase(),
        provincia: formMiembroAdmin.provincia.trim().toUpperCase(),
        steam_id: formMiembroAdmin.steam_id.trim(),
        es_oficial: Number(formMiembroAdmin.es_oficial) === 1 ? 1 : 0,
        avatar_url: normalizarUrlImagen(formMiembroAdmin.avatar_url)
      });
      setMiembroSeleccionadoAdmin(null);
      await cargarMiembros();
    } catch (err) {
      alert(err.message || 'No se pudo actualizar el miembro.');
    } finally {
      setGuardandoMiembroAdmin(false);
    }
  };

  const renderIconosRedes = () => (
    <div className="flex items-center gap-3">
      {config.instagram && (
        <a
          href={config.instagram}
          target="_blank"
          rel="noreferrer"
          className="text-xs font-wrc text-neutral-300 hover:text-[#38bdf8] transition"
        >
          INSTAGRAM
        </a>
      )}
      {config.discord && (
        <a
          href={config.discord}
          target="_blank"
          rel="noreferrer"
          className="text-xs font-wrc text-neutral-300 hover:text-[#38bdf8] transition"
        >
          DISCORD
        </a>
      )}
      {config.tiktok && (
        <a
          href={config.tiktok}
          target="_blank"
          rel="noreferrer"
          className="text-xs font-wrc text-neutral-300 hover:text-[#38bdf8] transition"
        >
          TIKTOK
        </a>
      )}
    </div>
  );

  const renderTarjetaMiembro = (m, esOficial) => {
    const nombreVisible = (m.nombre_piloto || m.email?.split('@')[0] || 'PILOTO').toUpperCase();
    return (
      <div
        key={m.id}
        className="bg-neutral-900/65 backdrop-blur-md border border-white/15 rounded-xl p-3 flex items-center justify-between gap-2.5 shadow-lg"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-10 h-10 rounded-full bg-neutral-950 border border-[#38bdf8]/50 flex items-center justify-center overflow-hidden font-wrc text-[#38bdf8] text-xs shrink-0">
            {m.avatar_url ? (
              <img
                src={normalizarUrlImagen(m.avatar_url)}
                alt={nombreVisible}
                className="w-full h-full object-cover"
              />
            ) : (
              nombreVisible.charAt(0)
            )}
          </div>
          <div className="min-w-0 leading-tight space-y-0.5">
            <h4 className="font-wrc text-xs text-white truncate">{nombreVisible}</h4>
            <p className="text-[10px] font-wrc text-[#38bdf8] truncate">
              {m.equipo || (esOficial ? 'ESPÍNDOLA COMPETICIÓN' : 'PILOTO INVITADO')}
            </p>
            <div className="flex items-center gap-1.5">
              {renderBanderaRally(m.nacionalidad || 'ARGENTINA')}
              {m.provincia && (
                <span className="text-[9px] font-wrc text-neutral-400 truncate">
                  {m.provincia}
                </span>
              )}
            </div>
          </div>
        </div>

        {esAdminEfectivo && (
          <button
            type="button"
            onClick={() => abrirEditarMiembroAdmin(m)}
            className="bg-neutral-800 hover:bg-neutral-700 text-[#38bdf8] border border-white/15 font-wrc text-[9px] px-2 py-1 rounded-lg transition cursor-pointer shrink-0"
          >
            EDITAR
          </button>
        )}
      </div>
    );
  };

  const noticiasVisibles = noticias.filter((n) => Number(n.oculto ?? 0) === 0);
  const slideActualData =
    noticiasVisibles.length > 0
      ? noticiasVisibles[slideActual % noticiasVisibles.length]
      : null;

  const eventosActivos = eventos.filter((ev) => Number(ev.archivado) !== 1);
  const eventosArchivados = eventos.filter((ev) => Number(ev.archivado) === 1);
  const eventosFinalizados = eventos.filter(
    (ev) => Number(ev.finalizado) === 1 || Boolean(resultadosEventos[String(ev.id)])
  );

  const baseEventosLista = subVistaEventos === 'archivados' ? eventosArchivados : eventosActivos;
  const eventosFiltrados = baseEventosLista.filter((ev) => {
    if (filtroCampeonatoEvento === 'TODOS') return true;
    if (filtroCampeonatoEvento === 'SIN_CAMPEONATO') return !ev.campeonato_id;
    return String(ev.campeonato_id) === String(filtroCampeonatoEvento);
  });

  const etiquetaFiltroCampeonatoActual =
    filtroCampeonatoEvento === 'TODOS'
      ? 'CAMPEONATOS'
      : filtroCampeonatoEvento === 'SIN_CAMPEONATO'
        ? 'EVENTOS SUELTOS'
        : obtenerNombreCampeonato(filtroCampeonatoEvento) || 'CAMPEONATO';

  const inscriptosModalEvento = eventoListaModal
    ? inscripciones.filter((ins) => String(ins.evento_id) === String(eventoListaModal.id))
    : [];

  const participantesCarreraModal = carreraParticipantesModal
    ? participacionesOficiales.filter(
        (p) => String(p.carrera_id) === String(carreraParticipantesModal.id)
      )
    : [];

  const totalCampeonatosEquipo = hallFama.reduce(
    (acc, pil) => acc + (Number(pil.campeonatos) || 0),
    0
  );
  const restoPilotos = hallFama.slice(3);
  const mitadResto = Math.ceil(restoPilotos.length / 2);
  const restoPilotosParte1 = restoPilotos.slice(0, mitadResto);
  const restoPilotosParte2 = restoPilotos.slice(mitadResto);

  const pilotosOficiales = miembros.filter((m) => Number(m.es_oficial) === 1);
  const pilotosInvitados = miembros.filter((m) => Number(m.es_oficial) !== 1);

  const inicialUsuario = (
    perfil?.nombre_piloto ||
    usuario?.email ||
    'E'
  )
    .trim()
    .charAt(0)
    .toUpperCase();

  return (
    <div className="min-h-screen bg-[#06090f] text-white relative flex flex-col justify-between selection:bg-[#38bdf8] selection:text-slate-950">
      <div
        className="fixed inset-0 z-0 bg-cover bg-center bg-no-repeat opacity-35 pointer-events-none"
        style={{ backgroundImage: "url('/FondoTaller.png')" }}
      />
      <div className="fixed inset-0 z-0 bg-gradient-to-b from-[#05080f]/80 via-[#06090f]/75 to-[#04060b]/95 pointer-events-none" />

      <header className="relative z-40 w-full max-w-[1360px] mx-auto px-4 pt-4 pb-2 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => irAPestana('inicio')}
          className="flex items-center gap-2.5 cursor-pointer group shrink-0"
        >
          <img
            src="/logo.svg"
            alt="Espíndola Competición"
            onError={(e) => {
              e.currentTarget.src = 'https://files.catbox.moe/f3xmld.png';
            }}
            className="h-8 sm:h-9 w-auto object-contain transition group-hover:scale-[1.02]"
          />
        </button>

        <nav className="hidden md:flex items-center gap-1.5 bg-black/75 backdrop-blur-md border border-white/15 rounded-full px-3 py-1.5 shadow-xl relative" ref={menuRef}>
          {[
            { id: 'historia', label: 'HISTORIA' },
            { id: 'eventos', label: 'EVENTOS' },
            { id: 'livetiming', label: 'LIVETIMING' },
            { id: 'resultados', label: 'RESULTADOS' },
            { id: 'calendario', label: 'CALENDARIO' }
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => irAPestana(item.id)}
              className={`px-3 py-1 rounded-full font-wrc text-xs tracking-wider transition cursor-pointer ${
                pestanaActiva === item.id
                  ? 'bg-[#38bdf8] text-slate-950 font-black'
                  : 'text-white hover:text-[#38bdf8]'
              }`}
            >
              {item.label}
            </button>
          ))}

          <button
            type="button"
            onClick={() => setMenuPrincipalAbierto((prev) => !prev)}
            aria-label="Más secciones"
            className="ml-1 px-2.5 py-1 rounded-full text-[#38bdf8] hover:bg-white/10 font-wrc text-sm font-black transition cursor-pointer"
          >
            ☰
          </button>

          {menuPrincipalAbierto && (
            <div className="absolute right-0 top-full mt-2 w-52 rounded-xl bg-black/90 backdrop-blur-xl border border-white/30 shadow-2xl py-3 px-4 flex flex-col items-center gap-2.5 z-50">
              <button
                type="button"
                onClick={() => irAPestana('noticias')}
                className={`text-xs font-wrc tracking-wider transition cursor-pointer ${
                  pestanaActiva === 'noticias'
                    ? 'text-[#38bdf8]'
                    : 'text-white hover:text-sky-300'
                }`}
              >
                NOTICIAS
              </button>
              <button
                type="button"
                onClick={() => irAPestana('fama')}
                className={`text-xs font-wrc tracking-wider transition cursor-pointer ${
                  pestanaActiva === 'fama'
                    ? 'text-[#38bdf8]'
                    : 'text-white hover:text-sky-300'
                }`}
              >
                SALON DE LA FAMA
              </button>
              <button
                type="button"
                onClick={() => irAPestana('campeonato')}
                className={`text-xs font-wrc tracking-wider transition cursor-pointer ${
                  pestanaActiva === 'campeonato'
                    ? 'text-[#38bdf8]'
                    : 'text-white hover:text-sky-300'
                }`}
              >
                PUNTOS CAMPEONATOS 🏆
              </button>
              <button
                type="button"
                onClick={() => irAPestana('miembros')}
                className={`text-xs font-wrc tracking-wider transition cursor-pointer ${
                  pestanaActiva === 'miembros'
                    ? 'text-[#38bdf8]'
                    : 'text-white hover:text-sky-300'
                }`}
              >
                MIEMBROS
              </button>
            </div>
          )}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          {usuario ? (
            <>
              <button
                type="button"
                onClick={() => irAPestana('perfil')}
                className="flex items-center gap-2 bg-black/75 hover:bg-neutral-900 border border-[#38bdf8]/45 rounded-full pl-1.5 pr-3 py-1 transition cursor-pointer"
              >
                <span className="w-6 h-6 rounded-full bg-[#38bdf8] text-slate-950 font-wrc text-xs font-black flex items-center justify-center overflow-hidden">
                  {perfil?.avatar_url ? (
                    <img
                      src={normalizarUrlImagen(perfil.avatar_url)}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    inicialUsuario
                  )}
                </span>
                <span className="font-wrc text-[11px] text-white max-w-[120px] truncate">
                  {(perfil?.nombre_piloto || usuario.email.split('@')[0]).toUpperCase()}
                </span>
              </button>
              <button
                type="button"
                onClick={handleCerrarSesion}
                className="bg-neutral-900/80 hover:bg-red-950/80 text-neutral-300 hover:text-red-300 border border-white/15 font-wrc text-[10px] px-2.5 py-1.5 rounded-full transition cursor-pointer"
              >
                SALIR
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setMostrarAuthModal(true)}
              className="bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-wrc text-xs font-black px-4 py-1.5 rounded-full transition cursor-pointer shadow-lg"
            >
              ACCEDER
            </button>
          )}
        </div>
      </header>

      <div className="md:hidden relative z-30 max-w-[1360px] mx-auto px-4 pb-2 flex flex-wrap gap-1.5">
        {[
          { id: 'historia', label: 'HISTORIA' },
          { id: 'eventos', label: 'EVENTOS' },
          { id: 'livetiming', label: 'LIVETIMING' },
          { id: 'resultados', label: 'RESULTADOS' },
          { id: 'calendario', label: 'CALENDARIO' },
          { id: 'noticias', label: 'NOTICIAS' },
          { id: 'fama', label: 'SALÓN FAMA' },
          { id: 'campeonato', label: 'PUNTOS 🏆' },
          { id: 'miembros', label: 'MIEMBROS' }
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => irAPestana(item.id)}
            className={`px-2.5 py-1 rounded-full font-wrc text-[10px] transition cursor-pointer ${
              pestanaActiva === item.id
                ? 'bg-[#38bdf8] text-slate-950 font-black'
                : 'bg-black/70 text-white border border-white/15'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <main className="relative z-10 flex-1 w-full px-4 py-3">
        {pestanaActiva === 'inicio' && (
          <div className="max-w-[1360px] mx-auto space-y-4">
            {esAdminEfectivo && (
              <div className="flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={handleToggleOcultarNoticias}
                  className="bg-black/80 hover:bg-neutral-900 text-amber-300 border border-amber-400/40 font-wrc text-[10px] px-3 py-1.5 rounded-lg transition cursor-pointer"
                >
                  {Number(config.noticias_ocultas) === 1
                    ? 'MOSTRAR NOTICIAS AL PÚBLICO'
                    : 'OCULTAR NOTICIAS AL PÚBLICO'}
                </button>
                <button
                  type="button"
                  onClick={abrirNuevaNoticia}
                  className="bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-wrc text-[10px] font-black px-3.5 py-1.5 rounded-lg transition cursor-pointer"
                >
                  + PUBLICAR NOTICIA
                </button>
              </div>
            )}

            {Number(config.noticias_ocultas) !== 1 && slideActualData && (
              <div className="relative rounded-2xl overflow-hidden border border-white/15 bg-neutral-950/90 shadow-2xl min-h-[340px] sm:min-h-[420px] flex items-center justify-center text-center px-6 py-12">
                <img
                  src={normalizarUrlImagen(slideActualData.imagen_url) || '/FondoTaller.png'}
                  alt={slideActualData.titulo}
                  className="absolute inset-0 w-full h-full object-cover object-top opacity-65"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black via-black/55 to-black/45" />

                <div className="relative z-10 max-w-3xl mx-auto space-y-3">
                  {slideActualData.fecha_texto && (
                    <span className="inline-block bg-black/80 border border-[#38bdf8]/45 text-[#38bdf8] font-wrc text-[10px] px-3 py-1 rounded-full">
                      {slideActualData.fecha_texto}
                    </span>
                  )}
                  <h1 className="font-wrc text-2xl sm:text-4xl md:text-5xl text-white uppercase tracking-wide drop-shadow-lg">
                    {slideActualData.titulo}
                  </h1>
                  {(slideActualData.resumen || slideActualData.contenido) && (
                    <p className="text-neutral-200 text-xs sm:text-sm max-w-2xl mx-auto normal-case leading-relaxed">
                      {slideActualData.resumen || slideActualData.contenido}
                    </p>
                  )}

                  <div className="pt-2 flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => setNoticiaLecturaModal(slideActualData)}
                      className="bg-black/80 hover:bg-[#38bdf8] text-white hover:text-slate-950 border border-white/30 font-wrc text-[11px] font-black px-4 py-1.5 rounded-lg transition cursor-pointer"
                    >
                      LEER NOTICIA
                    </button>

                    {esAdminEfectivo && (
                      <>
                        <button
                          type="button"
                          onClick={() => abrirEditarNoticia(slideActualData)}
                          className="bg-blue-950/85 hover:bg-blue-900 text-sky-200 border border-sky-400/40 font-wrc text-[11px] px-3 py-1.5 rounded-lg transition cursor-pointer"
                        >
                          EDITAR
                        </button>
                        <button
                          type="button"
                          onClick={() => handleEliminarNoticia(slideActualData.id)}
                          className="bg-red-950/85 hover:bg-red-900 text-red-200 border border-red-500/40 font-wrc text-[11px] px-3 py-1.5 rounded-lg transition cursor-pointer"
                        >
                          BORRAR
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {noticiasVisibles.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setSlideActual(
                          (prev) => (prev - 1 + noticiasVisibles.length) % noticiasVisibles.length
                        )
                      }
                      aria-label="Noticia anterior"
                      className="absolute left-3 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-black/70 hover:bg-[#38bdf8] text-white hover:text-slate-950 border border-white/25 flex items-center justify-center transition cursor-pointer"
                    >
                      ←
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setSlideActual((prev) => (prev + 1) % noticiasVisibles.length)
                      }
                      aria-label="Siguiente noticia"
                      className="absolute right-3 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-black/70 hover:bg-[#38bdf8] text-white hover:text-slate-950 border border-white/25 flex items-center justify-center transition cursor-pointer"
                    >
                      →
                    </button>

                    <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5">
                      {noticiasVisibles.map((n, idx) => (
                        <button
                          key={n.id || idx}
                          type="button"
                          onClick={() => setSlideActual(idx)}
                          aria-label={`Ir a noticia ${idx + 1}`}
                          className={`h-2 rounded-full transition cursor-pointer ${
                            idx === slideActual % noticiasVisibles.length
                              ? 'w-5 bg-[#38bdf8]'
                              : 'w-2 bg-white/45 hover:bg-white/80'
                          }`}
                        />
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        )}

        {pestanaActiva === 'noticias' && (
          <div className="space-y-4 w-full max-w-6xl mx-auto">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
              <div>
                <h2 className="font-wrc text-xl md:text-2xl text-[#38bdf8] tracking-wide">
                  NOTICIAS Y NOVEDADES
                </h2>
                <p className="text-neutral-300 text-[11px] font-wrc">
                  HISTORIAL COMPLETO DE COMUNICADOS Y NOTAS DE ESPÍNDOLA COMPETICIÓN
                </p>
              </div>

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

            {noticias.length === 0 ? (
              <div className="bg-neutral-900/65 backdrop-blur-md border border-white/15 rounded-xl p-6 text-center">
                <p className="font-wrc text-xs text-neutral-300">
                  NO HAY NOTICIAS PUBLICADAS TODAVÍA.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {noticias.map((item) => {
                  const resumenTexto = (item.resumen || item.contenido || '').trim();
                  return (
                    <div
                      key={item.id}
                      className="bg-neutral-900/70 backdrop-blur-md border border-white/15 rounded-xl overflow-hidden shadow-lg flex flex-col justify-between"
                    >
                      <div>
                        <div className="relative h-36 bg-neutral-950 overflow-hidden">
                          <img
                            src={normalizarUrlImagen(item.imagen_url) || '/FondoTaller.png'}
                            alt={item.titulo}
                            className="w-full h-full object-cover object-top"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />
                          {item.fecha_texto && (
                            <span className="absolute top-2 left-2 bg-black/80 text-[#38bdf8] border border-[#38bdf8]/40 font-wrc text-[9px] px-2.5 py-0.5 rounded-full">
                              {item.fecha_texto}
                            </span>
                          )}
                        </div>

                        <div className="p-3.5 space-y-1.5">
                          <h3 className="font-wrc text-base text-white leading-snug">
                            {item.titulo}
                          </h3>
                          {resumenTexto && (
                            <p className="text-neutral-300 text-xs normal-case line-clamp-3 leading-relaxed">
                              {resumenTexto}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="p-3.5 pt-0 flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setNoticiaLecturaModal(item)}
                          className="flex-1 bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-wrc text-[11px] font-black py-1.5 rounded-lg transition cursor-pointer"
                        >
                          LEER NOTICIA
                        </button>

                        {esAdminEfectivo && (
                          <>
                            <button
                              type="button"
                              onClick={() => abrirEditarNoticia(item)}
                              className="bg-neutral-800 hover:bg-neutral-700 text-[#38bdf8] border border-white/15 font-wrc text-[10px] px-2.5 py-1.5 rounded-lg transition cursor-pointer"
                            >
                              EDITAR
                            </button>
                            <button
                              type="button"
                              onClick={() => handleEliminarNoticia(item.id)}
                              className="bg-red-950/80 hover:bg-red-900 text-red-300 border border-red-500/40 font-wrc text-[10px] px-2.5 py-1.5 rounded-lg transition cursor-pointer"
                            >
                              BORRAR
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {pestanaActiva === 'resultados' && usuario && (
          <div className="space-y-4 w-full max-w-[1340px] mx-auto">
            {eventoResultadoAbierto ? (() => {
              const evAbierto =
                eventos.find((e) => String(e.id) === String(eventoResultadoAbierto.id)) ||
                eventoResultadoAbierto;
              const evId = String(evAbierto.id);
              const insEv = inscripciones.filter((i) => String(i.evento_id) === evId);
              const datosRes =
                resultadosEventos[evId] ||
                crearDatosResultadoInicialEvento(evAbierto, insEv, miembros);

              const categoriasDelEvento = Array.from(
                new Set([
                  ...(evAbierto.categorias || '')
                    .split(',')
                    .map((c) => c.trim().toUpperCase())
                    .filter(Boolean),
                  ...(datosRes.clasificacion || []).map((p) =>
                    (p.categoria || 'GENERAL').toUpperCase()
                  )
                ])
              ).filter((c) => c !== 'GENERAL');

              const opcionesFiltroCategorias = ['GENERAL', ...categoriasDelEvento];

              const todosClasificadosOrdenados = [...(datosRes.clasificacion || [])]
                .map((p) => {
                  const tramosArr = Array.isArray(p.tramosSeg) ? p.tramosSeg : [];
                  const sumaTramos = tramosArr.reduce(
                    (acc, val) =>
                      typeof val === 'number' && !Number.isNaN(val) ? acc + val : acc,
                    0
                  );
                  const base =
                    sumaTramos > 0 ? sumaTramos : parseFloat(p.tiempoBaseSeg) || 0;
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
                  : String(p.categoria || 'GENERAL').toUpperCase() ===
                    filtroCategoriaResultado
              );

              const tramosLabels = Array.from(
                {
                  length: Math.max(
                    4,
                    ...filasFiltradasCategoria.map((p) =>
                      Array.isArray(p.tramosArr) ? p.tramosArr.length : 0
                    ),
                    ...todosClasificadosOrdenados.map((p) =>
                      Array.isArray(p.tramosArr) ? p.tramosArr.length : 0
                    )
                  )
                },
                (_, i) => `TRAMO ${i + 1}`
              );

              const scratchPorIndiceTramo = tramosLabels.map((nombreTramo, tIdx) => {
                let mejor = null;
                filasFiltradasCategoria.forEach((p) => {
                  const seg = p.tramosArr?.[tIdx];
                  if (
                    typeof seg === 'number' &&
                    !Number.isNaN(seg) &&
                    (!mejor || seg < mejor.seg)
                  ) {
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
                  if (
                    typeof seg === 'number' &&
                    !Number.isNaN(seg) &&
                    seg < mejorSeg
                  ) {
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
                  const tramosCat = tramosLabels
                    .map((nombreTramo, tIdx) => {
                      let mejor = null;
                      pilotosCat.forEach((p) => {
                        const seg = p.tramosArr?.[tIdx];
                        if (
                          typeof seg === 'number' &&
                          !Number.isNaN(seg) &&
                          (!mejor || seg < mejor.seg)
                        ) {
                          mejor = {
                            tramo: nombreTramo,
                            piloto: p.piloto,
                            auto: p.auto,
                            seg
                          };
                        }
                      });
                      return mejor;
                    })
                    .filter(Boolean);

                  return { categoria: cat, tramos: tramosCat };
                });

              const mejorTiempoReferencia =
                filasFiltradasCategoria[0]?.tiempoTotalSeg ?? 0;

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
                          ? `${obtenerNombreCampeonato(evAbierto.campeonato_id)}${
                              evAbierto.numero_fecha
                                ? ` • FECHA ${evAbierto.numero_fecha}`
                                : ''
                            }`
                          : 'EVENTO OFICIAL'}{' '}
                        •{' '}
                        <span className="text-sky-300">
                          {todosClasificadosOrdenados.length} PILOTOS CLASIFICADOS
                        </span>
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
                          onClick={() =>
                            handleEnviarPuntosCampeonato(evAbierto, datosRes)
                          }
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
                                filasFiltradasCategoria,
                                filtroCategoriaResultado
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
                              panelAdminResultadoActivo === 'sanciones'
                                ? null
                                : 'sanciones'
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
                          onClick={() =>
                            handleForzarGuardadoSesionResultado(evAbierto, datosRes)
                          }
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
                            onChange={(e) =>
                              setFormSancionAdmin({
                                ...formSancionAdmin,
                                pilotoId: e.target.value
                              })
                            }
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
                            onChange={(e) =>
                              setFormSancionAdmin({
                                ...formSancionAdmin,
                                tramo: e.target.value
                              })
                            }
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
                            onChange={(e) =>
                              setFormSancionAdmin({
                                ...formSancionAdmin,
                                segundos: e.target.value
                              })
                            }
                            className="bg-neutral-950 border border-white/15 rounded-lg px-2.5 py-1.5 text-[11px] text-white outline-none focus:border-[#38bdf8]"
                            required
                          />

                          <input
                            type="text"
                            placeholder="MOTIVO DE SANCIÓN"
                            value={formSancionAdmin.motivo}
                            onChange={(e) =>
                              setFormSancionAdmin({
                                ...formSancionAdmin,
                                motivo: e.target.value
                              })
                            }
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
                            onChange={(e) =>
                              setFormAgregarPilotoResultado({
                                ...formAgregarPilotoResultado,
                                piloto: e.target.value
                              })
                            }
                            className="bg-neutral-950 border border-white/15 rounded-lg px-2.5 py-1.5 text-[11px] text-white outline-none focus:border-[#38bdf8]"
                            required
                          />
                          <input
                            type="text"
                            placeholder="CATEGORÍA"
                            value={formAgregarPilotoResultado.categoria}
                            onChange={(e) =>
                              setFormAgregarPilotoResultado({
                                ...formAgregarPilotoResultado,
                                categoria: e.target.value
                              })
                            }
                            className="bg-neutral-950 border border-white/15 rounded-lg px-2.5 py-1.5 text-[11px] text-white outline-none focus:border-[#38bdf8]"
                          />
                          <input
                            type="text"
                            placeholder="AUTO"
                            value={formAgregarPilotoResultado.auto}
                            onChange={(e) =>
                              setFormAgregarPilotoResultado({
                                ...formAgregarPilotoResultado,
                                auto: e.target.value
                              })
                            }
                            className="bg-neutral-950 border border-white/15 rounded-lg px-2.5 py-1.5 text-[11px] text-white outline-none focus:border-[#38bdf8]"
                          />
                          <input
                            type="text"
                            placeholder="TIEMPO (MM:SS.mmm)"
                            value={formAgregarPilotoResultado.tiempo}
                            onChange={(e) =>
                              setFormAgregarPilotoResultado({
                                ...formAgregarPilotoResultado,
                                tiempo: e.target.value
                              })
                            }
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
                                      (p) =>
                                        String(p.categoria || 'GENERAL').toUpperCase() ===
                                        cat
                                    );

                              const top3 = pilotosPodioCat.slice(0, 3);
                              const escalones = [
                                {
                                  idx: 1,
                                  puestoTexto: '2º',
                                  etiqueta: '2º PUESTO',
                                  altura: 'h-14',
                                  borde: 'border-slate-300/40'
                                },
                                {
                                  idx: 0,
                                  puestoTexto: '1º',
                                  etiqueta: '1º PUESTO',
                                  altura: 'h-20',
                                  borde: 'border-[#38bdf8]'
                                },
                                {
                                  idx: 2,
                                  puestoTexto: '3º',
                                  etiqueta: '3º PUESTO',
                                  altura: 'h-11',
                                  borde: 'border-amber-500/40'
                                }
                              ];

                              return (
                                <div
                                  key={cat}
                                  className="rounded-xl border border-white/10 bg-neutral-950/75 p-2.5 space-y-2"
                                >
                                  <div className="flex items-center justify-between">
                                    <span className="font-wrc text-[11px] text-[#38bdf8]">
                                      {cat}
                                    </span>
                                    <span className="font-wrc text-[9px] text-neutral-400">
                                      {pilotosPodioCat.length > 0
                                        ? `${Math.min(3, pilotosPodioCat.length)} DE 3`
                                        : 'VACÍO'}
                                    </span>
                                  </div>

                                  <div className="grid grid-cols-3 gap-1.5 items-end pt-0.5">
                                    {escalones.map(
                                      ({
                                        idx,
                                        puestoTexto,
                                        etiqueta,
                                        altura,
                                        borde
                                      }) => {
                                        const pil = top3[idx];
                                        return (
                                          <div
                                            key={etiqueta}
                                            className="flex flex-col items-center text-center"
                                          >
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
                                                  {renderBanderaRally(
                                                    pil.pais || 'ARGENTINA'
                                                  )}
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
                                                {pil
                                                  ? formatearTiempoRally(pil.tiempoTotalSeg)
                                                  : 'SIN PILOTO'}
                                              </span>
                                            </div>
                                          </div>
                                        );
                                      }
                                    )}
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
                                {(datosRes.sanciones || []).map((sanc) => (
                                  <div
                                    key={sanc.id}
                                    className="rounded-lg border border-red-500/35 bg-red-950/25 p-2 space-y-0.5"
                                  >
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="font-wrc text-xs text-white">
                                        {sanc.piloto}
                                      </span>
                                      <span className="font-mono text-[10px] font-bold text-red-300">
                                        +{sanc.segundos}s
                                      </span>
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
                                        {item.tramosGanados.length}T (
                                        {item.tramosGanados.join(', ')})
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              ) : (
                                <p className="text-[11px] text-neutral-300">
                                  Sin datos de tramos.
                                </p>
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
                                      {rec
                                        ? formatearTiempoRally(rec.seg ?? rec.tiempoSeg)
                                        : '--:--.---'}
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
                                      <span className="text-[10px] text-neutral-500">
                                        Sin pilotos
                                      </span>
                                    ) : (
                                      grupo.tramos.map((tr) => (
                                        <div
                                          key={`${grupo.categoria}-${tr.tramo}`}
                                          className="flex items-center justify-between text-[9px] font-mono text-neutral-200"
                                        >
                                          <span className="font-wrc text-neutral-400">
                                            {tr.tramo}:
                                          </span>
                                          <span className="font-wrc text-white truncate mx-1">
                                            {tr.piloto}
                                          </span>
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
                              <span className="text-[#38bdf8]">
                                {filtroCategoriaResultado}
                              </span>
                            </h3>
                            <p className="text-[10px] text-neutral-400">
                              Tiempos por tramo seguidos de la sumatoria total general (
                              {modoFuenteResultado}).
                            </p>
                          </div>

                          <div className="relative z-30">
                            <button
                              type="button"
                              onClick={() =>
                                setMenuCategoriasResultadoAbierto(
                                  !menuCategoriasResultadoAbierto
                                )
                              }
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
                                    <span>
                                      {cat === 'GENERAL' ? 'GENERAL (TODOS)' : cat}
                                    </span>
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
                                  <th
                                    key={tr}
                                    className="py-2 px-1.5 text-right font-mono text-sky-300"
                                  >
                                    T{idx + 1}
                                  </th>
                                ))}
                                <th className="py-2 px-1.5 text-right">PEN.</th>
                                <th className="py-2 px-2 text-right text-[#38bdf8]">
                                  TOTAL GENERAL
                                </th>
                                <th className="py-2 px-2 text-right">DIF 1º</th>
                                {esAdminEfectivo && (
                                  <th className="py-2 px-2 text-right">ADMIN</th>
                                )}
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-white/[0.07]">
                              {filasFiltradasCategoria.length === 0 ? (
                                <tr>
                                  <td
                                    colSpan={
                                      7 + tramosLabels.length + (esAdminEfectivo ? 1 : 0)
                                    }
                                    className="px-4 py-8 text-center text-xs text-neutral-400 font-wrc"
                                  >
                                    NO HAY PILOTOS EN ESTA CATEGORÍA.
                                  </td>
                                </tr>
                              ) : (
                                filasFiltradasCategoria.map((fila, idx) => {
                                  const difPrimero =
                                    idx === 0
                                      ? 0
                                      : fila.tiempoTotalSeg - mejorTiempoReferencia;
                                  const penSeg = parseFloat(fila.penalizacionSeg) || 0;

                                  return (
                                    <tr
                                      key={fila.id || idx}
                                      className="hover:bg-white/[0.04] transition"
                                    >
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
                                        const mejorTramoSeg =
                                          scratchPorIndiceTramo[tIdx]?.seg;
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
                                                  typeof segTramo === 'number' &&
                                                  !Number.isNaN(segTramo)
                                                    ? formatearTiempoRally(segTramo)
                                                    : ''
                                                }
                                                onBlur={(e) =>
                                                  handleEditarTramoPiloto(
                                                    evAbierto.id,
                                                    fila.id,
                                                    tIdx,
                                                    e.target.value
                                                  )
                                                }
                                                className="w-16 bg-neutral-950 border border-white/15 rounded px-1 py-0.5 text-right font-mono text-[10px] text-white focus:border-[#38bdf8] outline-none"
                                              />
                                            ) : typeof segTramo === 'number' &&
                                              !Number.isNaN(segTramo) ? (
                                              formatearTiempoRally(segTramo)
                                            ) : (
                                              '--:--.---'
                                            )}
                                          </td>
                                        );
                                      })}
                                      <td className="whitespace-nowrap py-2 px-1.5 text-right font-mono text-[10px]">
                                        {penSeg > 0 ? (
                                          <span className="text-red-400 font-bold">
                                            +{penSeg}s
                                          </span>
                                        ) : (
                                          <span className="text-neutral-500">0s</span>
                                        )}
                                      </td>
                                      <td className="whitespace-nowrap py-2 px-2 text-right font-mono text-[11px] font-black text-[#38bdf8]">
                                        {formatearTiempoRally(fila.tiempoTotalSeg)}
                                      </td>
                                      <td className="whitespace-nowrap py-2 px-2 text-right font-mono text-[10px] text-neutral-400">
                                        {idx === 0 ? '-' : `+${difPrimero.toFixed(3)}s`}
                                      </td>
                                      {esAdminEfectivo && (
                                        <td className="whitespace-nowrap py-2 px-2 text-right">
                                          <div className="inline-flex items-center gap-1">
                                            <button
                                              type="button"
                                              onClick={() =>
                                                handleAjustarPenalizacionRapida(
                                                  evAbierto.id,
                                                  fila.id,
                                                  5
                                                )
                                              }
                                              className="bg-red-500/20 hover:bg-red-500/35 text-red-300 border border-red-500/40 font-mono text-[9px] px-1.5 py-0.5 rounded cursor-pointer"
                                            >
                                              +5s
                                            </button>
                                            <button
                                              type="button"
                                              onClick={() =>
                                                handleAjustarPenalizacionRapida(
                                                  evAbierto.id,
                                                  fila.id,
                                                  10
                                                )
                                              }
                                              className="bg-red-500/20 hover:bg-red-500/35 text-red-300 border border-red-500/40 font-mono text-[9px] px-1.5 py-0.5 rounded cursor-pointer"
                                            >
                                              +10s
                                            </button>
                                            {penSeg > 0 && (
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  handleAjustarPenalizacionRapida(
                                                    evAbierto.id,
                                                    fila.id,
                                                    -penSeg
                                                  )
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
                                    ? `${nombreCamp}${
                                        ev.numero_fecha ? ` • F${ev.numero_fecha}` : ''
                                      }`
                                    : 'FINALIZADO'}
                                </span>
                              </div>
                              <div className="absolute bottom-2 left-3 right-3">
                                <h3 className="font-wrc text-base text-white truncate">
                                  {ev.titulo}
                                </h3>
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
                      onClick={() =>
                        setMenuCampeonatoEventosAbierto(!menuCampeonatoEventosAbierto)
                      }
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
                          {filtroCampeonatoEvento === 'SIN_CAMPEONATO' && (
                            <span>✓</span>
                          )}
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
                            {String(filtroCampeonatoEvento) === String(camp.id) && (
                              <span>✓</span>
                            )}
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
                    onChange={(e) =>
                      setNuevoEvento({ ...nuevoEvento, titulo: e.target.value })
                    }
                    className="bg-neutral-950 border border-white/15 rounded-lg px-3 py-1.5 text-xs text-white outline-none focus:border-[#38bdf8]"
                    required
                  />
                  <select
                    value={nuevoEvento.pais}
                    onChange={(e) =>
                      setNuevoEvento({ ...nuevoEvento, pais: e.target.value })
                    }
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
                    onChange={(e) =>
                      setNuevoEvento({ ...nuevoEvento, fecha: e.target.value })
                    }
                    className="bg-neutral-950 border border-white/15 rounded-lg px-3 py-1.5 text-xs text-white outline-none focus:border-[#38bdf8]"
                    required
                  />
                  <input
                    type="text"
                    placeholder="HORARIO (EJ: 21:00 HS)"
                    value={nuevoEvento.horario}
                    onChange={(e) =>
                      setNuevoEvento({ ...nuevoEvento, horario: e.target.value })
                    }
                    className="bg-neutral-950 border border-white/15 rounded-lg px-3 py-1.5 text-xs text-white outline-none focus:border-[#38bdf8]"
                  />
                  <input
                    type="text"
                    placeholder="CATEGORÍAS (EJ: RC2, R5)"
                    value={nuevoEvento.categorias}
                    onChange={(e) =>
                      setNuevoEvento({ ...nuevoEvento, categorias: e.target.value })
                    }
                    className="bg-neutral-950 border border-white/15 rounded-lg px-3 py-1.5 text-xs text-white outline-none focus:border-[#38bdf8]"
                  />
                  <input
                    type="text"
                    placeholder="AUTOS HABILITADOS"
                    value={nuevoEvento.modelos_autos}
                    onChange={(e) =>
                      setNuevoEvento({
                        ...nuevoEvento,
                        modelos_autos: e.target.value
                      })
                    }
                    className="bg-neutral-950 border border-white/15 rounded-lg px-3 py-1.5 text-xs text-white outline-none focus:border-[#38bdf8]"
                  />
                  <select
                    value={nuevoEvento.campeonato_id}
                    onChange={(e) =>
                      setNuevoEvento({
                        ...nuevoEvento,
                        campeonato_id: e.target.value
                      })
                    }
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
                      onChange={(e) =>
                        setNuevoEvento({
                          ...nuevoEvento,
                          numero_fecha: e.target.value
                        })
                      }
                      className="bg-neutral-950 border border-white/15 rounded-lg px-3 py-1.5 text-xs text-white outline-none focus:border-[#38bdf8]"
                    />
                  )}
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 pt-1">
                  <div className="flex-1">
                    <SubirImagen
                      valorActual={nuevoEvento.imagen_url}
                      onImagenSubida={(url) =>
                        setNuevoEvento((prev) => ({ ...prev, imagen_url: url }))
                      }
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
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {eventosFiltrados.map((ev) => {
                const cantidadInscriptos = inscripciones.filter(
                  (ins) => String(ins.evento_id) === String(ev.id)
                ).length;
                const nombreCamp = obtenerNombreCampeonato(ev.campeonato_id);
                const estaArchivado = Number(ev.archivado) === 1;
                const finalizado =
                  Number(ev.finalizado) === 1 ||
                  Boolean(resultadosEventos[String(ev.id)]);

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
                          {nombreCamp && (
                            <span className="bg-black/80 text-[#38bdf8] border border-[#38bdf8]/35 font-wrc text-[9px] px-2 py-0.5 rounded">
                              {nombreCamp}
                              {ev.numero_fecha ? ` • F${ev.numero_fecha}` : ''}
                            </span>
                          )}
                          {finalizado && (
                            <span className="bg-emerald-500 text-slate-950 font-wrc text-[9px] font-black px-2 py-0.5 rounded">
                              FINALIZADO
                            </span>
                          )}
                        </div>
                        <div className="absolute bottom-2 left-3 right-3">
                          <h3 className="font-wrc text-base text-white truncate">
                            {ev.titulo}
                          </h3>
                          <p className="text-[10px] font-wrc text-sky-300">
                            {ev.fecha} {ev.horario ? `• ${ev.horario}` : ''}
                          </p>
                        </div>
                      </div>

                      <div className="p-3 space-y-1.5">
                        {ev.categorias && (
                          <p className="text-[11px] font-wrc text-neutral-300 truncate">
                            {ev.categorias}
                            {ev.modelos_autos ? ` • ${ev.modelos_autos}` : ''}
                          </p>
                        )}
                        <button
                          type="button"
                          onClick={() => setEventoListaModal(ev)}
                          className="text-[10px] font-wrc text-[#38bdf8] hover:underline cursor-pointer"
                        >
                          VER PILOTOS ANOTADOS ({cantidadInscriptos})
                        </button>
                      </div>
                    </div>

                    <div className="p-3 pt-0 flex flex-wrap items-center gap-1.5">
                      {!estaArchivado && !finalizado && (
                        <button
                          type="button"
                          onClick={() => abrirModalEvento(ev)}
                          className="flex-1 bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-wrc text-[11px] font-black py-1.5 rounded-lg transition cursor-pointer"
                        >
                          INSCRIBIRSE
                        </button>
                      )}

                      {finalizado && (
                        <button
                          type="button"
                          onClick={() => {
                            setPestanaActiva('resultados');
                            abrirVistaResultadoEvento(ev);
                          }}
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
                              FINALIZAR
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
                  {subVistaCalendario === 'mensual'
                    ? 'CALENDARIO DE CARRERAS'
                    : 'CALENDARIO DE COMPETENCIA'}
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
                      {nombresMeses[fechaActualCalendario.getMonth()]}{' '}
                      {fechaActualCalendario.getFullYear()}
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
                        onChange={(e) =>
                          setNuevaCarreraOficial({
                            ...nuevaCarreraOficial,
                            titulo: e.target.value
                          })
                        }
                        className="bg-neutral-950 border border-white/15 rounded-lg px-3 py-1.5 text-xs text-white outline-none focus:border-[#38bdf8]"
                        required
                      />
                      <input
                        type="text"
                        placeholder="SUBTÍTULO (EJ: WRC / CAMPEONATO)"
                        value={nuevaCarreraOficial.subtitulo}
                        onChange={(e) =>
                          setNuevaCarreraOficial({
                            ...nuevaCarreraOficial,
                            subtitulo: e.target.value
                          })
                        }
                        className="bg-neutral-950 border border-white/15 rounded-lg px-3 py-1.5 text-xs text-white outline-none focus:border-[#38bdf8]"
                      />
                      <select
                        value={nuevaCarreraOficial.pais}
                        onChange={(e) =>
                          setNuevaCarreraOficial({
                            ...nuevaCarreraOficial,
                            pais: e.target.value
                          })
                        }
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
                        onChange={(e) =>
                          setNuevaCarreraOficial({
                            ...nuevaCarreraOficial,
                            fecha: e.target.value
                          })
                        }
                        className="bg-neutral-950 border border-white/15 rounded-lg px-3 py-1.5 text-xs text-white outline-none focus:border-[#38bdf8]"
                        required
                      />
                      <input
                        type="text"
                        placeholder="HORARIO ARG (EJ: 21:00 HS)"
                        value={nuevaCarreraOficial.horario}
                        onChange={(e) =>
                          setNuevaCarreraOficial({
                            ...nuevaCarreraOficial,
                            horario: e.target.value
                          })
                        }
                        className="bg-neutral-950 border border-white/15 rounded-lg px-3 py-1.5 text-xs text-white outline-none focus:border-[#38bdf8]"
                      />
                      <input
                        type="text"
                        placeholder="DESCRIPCIÓN / TRAMOS"
                        value={nuevaCarreraOficial.descripcion}
                        onChange={(e) =>
                          setNuevaCarreraOficial({
                            ...nuevaCarreraOficial,
                            descripcion: e.target.value
                          })
                        }
                        className="sm:col-span-2 lg:col-span-3 bg-neutral-950 border border-white/15 rounded-lg px-3 py-1.5 text-xs text-white outline-none focus:border-[#38bdf8]"
                      />
                    </div>
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2">
                      <div className="flex-1">
                        <SubirImagen
                          valorActual={nuevaCarreraOficial.imagen_url}
                          onImagenSubida={(url) =>
                            setNuevaCarreraOficial((prev) => ({
                              ...prev,
                              imagen_url: url
                            }))
                          }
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
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                  {carrerasOficiales.map((carrera) => {
                    const { pais, descripcionLimpia } =
                      extraerPaisYDescripcionCarrera(carrera);
                    const horarioInfo = convertirHorarioDesdeArgentina(
                      carrera.fecha,
                      carrera.horario
                    );
                    const participantesDeCarrera = participacionesOficiales.filter(
                      (p) => String(p.carrera_id) === String(carrera.id)
                    );
                    const yoParticipo = participantesDeCarrera.some(
                      (p) =>
                        String(p.piloto_nombre || '').trim().toUpperCase() ===
                        nombrePilotoActualNormalizado
                    );

                    return (
                      <div
                        key={carrera.id}
                        className="bg-neutral-900/65 backdrop-blur-md border border-white/15 rounded-xl overflow-hidden shadow-lg flex flex-col justify-between"
                      >
                        <div>
                          <div className="relative h-32 bg-neutral-950 overflow-hidden">
                            <img
                              src={
                                normalizarUrlImagen(carrera.imagen_url) ||
                                '/FondoTaller.png'
                              }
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
                              <h3 className="font-wrc text-base text-white truncate">
                                {carrera.titulo}
                              </h3>
                              <p className="text-[10px] font-wrc text-sky-300">
                                {carrera.fecha} • {horarioInfo.horaConvertida}
                                {!horarioInfo.esMismaHora && (
                                  <span className="text-neutral-400 ml-1">
                                    ({horarioInfo.horaArgentina} ARG)
                                  </span>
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
                                onClick={() =>
                                  handleEliminarCarreraOficial(carrera.id)
                                }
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
                  <form
                    onSubmit={handleCrearCalendario}
                    className="bg-neutral-900/65 backdrop-blur-md border border-[#38bdf8]/35 rounded-xl p-3 grid grid-cols-1 sm:grid-cols-4 gap-2"
                  >
                    <input
                      type="text"
                      placeholder="EVENTO / ACTIVIDAD"
                      value={nuevoCalendario.titulo}
                      onChange={(e) =>
                        setNuevoCalendario({
                          ...nuevoCalendario,
                          titulo: e.target.value
                        })
                      }
                      className="bg-neutral-950 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white outline-none focus:border-[#38bdf8]"
                      required
                    />
                    <input
                      type="date"
                      value={nuevoCalendario.fecha}
                      onChange={(e) =>
                        setNuevoCalendario({
                          ...nuevoCalendario,
                          fecha: e.target.value
                        })
                      }
                      className="bg-neutral-950 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white outline-none focus:border-[#38bdf8]"
                      required
                    />
                    <input
                      type="text"
                      placeholder="DETALLE / NOTA"
                      value={nuevoCalendario.descripcion}
                      onChange={(e) =>
                        setNuevoCalendario({
                          ...nuevoCalendario,
                          descripcion: e.target.value
                        })
                      }
                      className="bg-neutral-950 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white outline-none focus:border-[#38bdf8]"
                    />
                    <button
                      type="submit"
                      className="bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-wrc text-xs font-black px-3 py-1.5 rounded-lg transition cursor-pointer"
                    >
                      AGREGAR AL MES
                    </button>
                  </form>
                )}

                <div className="bg-[#070b12]/80 backdrop-blur-md border border-white/15 rounded-2xl p-3.5 shadow-2xl space-y-2">
                  <div className="grid grid-cols-7 gap-1.5 text-center font-wrc text-[10px] text-[#38bdf8]">
                    {['LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB', 'DOM'].map((d) => (
                      <div key={d} className="py-1">
                        {d}
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-7 gap-1.5">
                    {obtenerDiasDelMes().map((celda, idx) => {
                      if (!celda) {
                        return (
                          <div
                            key={`empty-${idx}`}
                            className="h-14 sm:h-16 rounded-lg bg-black/25"
                          />
                        );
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
                            <span
                              className={`font-wrc text-[11px] ${
                                tieneEvento ? 'text-[#38bdf8]' : 'text-neutral-300'
                              }`}
                            >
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
          <div className="space-y-4 w-full max-w-6xl mx-auto">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
              <div>
                <h2 className="font-wrc text-xl md:text-2xl text-[#38bdf8] tracking-wide">
                  SALÓN DE LA FAMA - PODIO DE CAMPEONES
                </h2>
                <p className="text-neutral-300 text-[11px] font-wrc">
                  LOS PILOTOS CON MÁS TÍTULOS OFICIALES EN LA HISTORIA DE ESPÍNDOLA COMPETICIÓN
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="bg-[#071320]/90 border border-[#38bdf8]/45 rounded-xl px-3.5 py-1.5 text-center shadow-lg">
                  <span className="block font-wrc text-[9px] text-neutral-300 tracking-wider">
                    CAMPEONATOS EN TOTAL
                  </span>
                  <span className="font-wrc text-sm md:text-base text-[#38bdf8] font-black">
                    {totalCampeonatosEquipo} TÍTULOS 🏆
                  </span>
                </div>

                {hallFama.length > 0 && (
                  <>
                    <button
                      type="button"
                      disabled={Boolean(descargandoFamaFormato)}
                      onClick={() => handleDescargarSalonFamaPng('16:9')}
                      className="bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-wrc text-[11px] font-black px-3 py-2 rounded-xl transition cursor-pointer shadow-md"
                    >
                      {descargandoFamaFormato === '16:9'
                        ? 'GENERANDO...'
                        : '16:9 PNG 🖼️'}
                    </button>
                    <button
                      type="button"
                      disabled={Boolean(descargandoFamaFormato)}
                      onClick={() => handleDescargarSalonFamaPng('9:16')}
                      className="bg-neutral-900/90 hover:bg-[#38bdf8] text-[#38bdf8] hover:text-slate-950 border border-[#38bdf8]/50 font-wrc text-[11px] font-black px-3 py-2 rounded-xl transition cursor-pointer shadow-md"
                    >
                      {descargandoFamaFormato === '9:16'
                        ? 'GENERANDO...'
                        : '9:16 PNG 📱'}
                    </button>
                  </>
                )}
              </div>
            </div>

            {esAdminEfectivo && (
              <form
                onSubmit={handleGuardarPilotoFama}
                className="bg-neutral-900/65 backdrop-blur-md border border-[#38bdf8]/35 rounded-xl p-3 space-y-2"
              >
                <h3 className="font-wrc text-xs text-[#38bdf8]">
                  {editandoId !== null
                    ? 'EDITAR PILOTO DEL SALÓN DE LA FAMA'
                    : '+ AGREGAR PILOTO AL SALÓN DE LA FAMA'}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    type="text"
                    placeholder="NOMBRE DEL PILOTO"
                    value={nuevoPilotoFama.nombre}
                    onChange={(e) =>
                      setNuevoPilotoFama({
                        ...nuevoPilotoFama,
                        nombre: e.target.value
                      })
                    }
                    className="bg-neutral-950 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white outline-none focus:border-[#38bdf8]"
                    required
                  />
                  <select
                    value={nuevoPilotoFama.nacionalidad}
                    onChange={(e) =>
                      setNuevoPilotoFama({
                        ...nuevoPilotoFama,
                        nacionalidad: e.target.value
                      })
                    }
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
                    onChange={(e) =>
                      setNuevoPilotoFama({
                        ...nuevoPilotoFama,
                        campeonatos: e.target.value
                      })
                    }
                    className="bg-neutral-950 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white outline-none focus:border-[#38bdf8]"
                    required
                  />
                </div>
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2">
                  <div className="flex-1">
                    <SubirImagen
                      valorActual={nuevoPilotoFama.foto}
                      onImagenSubida={(url) =>
                        setNuevoPilotoFama((prev) => ({ ...prev, foto: url }))
                      }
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
                          setNuevoPilotoFama({
                            nombre: '',
                            nacionalidad: 'ARGENTINA',
                            campeonatos: '',
                            foto: ''
                          });
                        }}
                        className="bg-neutral-800 text-neutral-300 font-wrc text-xs px-3 py-1.5 rounded-lg cursor-pointer"
                      >
                        CANCELAR
                      </button>
                    )}
                  </div>
                </div>
              </form>
            )}

            {hallFama.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end pt-3">
                {[1, 0, 2].map((podioIdx) => {
                  const pil = hallFama[podioIdx];
                  if (!pil) return <div key={`vacio-${podioIdx}`} />;
                  const esPrimero = podioIdx === 0;
                  const ubicacion = obtenerUbicacionFama(pil);
                  const isoPais = resolverCodigoIsoPais(ubicacion.pais);

                  return (
                    <div
                      key={pil.id || podioIdx}
                      className={`relative backdrop-blur-md border rounded-2xl px-4 pt-5 pb-3.5 text-center flex flex-col items-center justify-between shadow-xl transition ${
                        esPrimero
                          ? 'bg-gradient-to-b from-[#071828]/90 via-[#070b12]/90 to-[#06080d]/95 border-[#38bdf8] shadow-[0_0_25px_rgba(56,189,248,0.22)] md:-translate-y-1.5'
                          : 'bg-gradient-to-b from-[#08101a]/85 via-[#070a10]/85 to-[#06080d]/90 border-white/20'
                      }`}
                    >
                      <div
                        className={`absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full font-wrc text-[10px] font-black tracking-wider shadow flex items-center gap-1 whitespace-nowrap ${
                          esPrimero
                            ? 'bg-[#38bdf8] text-slate-950'
                            : podioIdx === 1
                              ? 'bg-slate-200 text-slate-950'
                              : 'bg-amber-600/90 text-white'
                        }`}
                      >
                        <span>
                          {podioIdx === 0
                            ? '🥇 1º PUESTO'
                            : podioIdx === 1
                              ? '🥈 2º PUESTO'
                              : '🥉 3º PUESTO'}
                        </span>
                      </div>

                      <div
                        className={`rounded-full overflow-hidden bg-neutral-950 flex items-center justify-center mb-2 ${
                          esPrimero
                            ? 'w-16 h-16 border-2 border-[#38bdf8] shadow-[0_0_16px_rgba(56,189,248,0.35)]'
                            : 'w-14 h-14 border-2 border-white/25'
                        }`}
                      >
                        <img
                          src={obtenerFotoFama(pil)}
                          alt={pil.nombre}
                          className="w-full h-full object-cover"
                        />
                      </div>

                      <h3
                        className={`font-wrc tracking-wide leading-tight ${
                          esPrimero
                            ? 'text-lg md:text-xl text-[#38bdf8]'
                            : 'text-base md:text-lg text-white'
                        }`}
                      >
                        {pil.nombre}
                      </h3>

                      <div className="mt-0.5 mb-2 flex items-center justify-center gap-1.5 font-wrc text-[10px] text-neutral-300">
                        <span>{ubicacion.texto}</span>
                        <img
                          src={`https://flagcdn.com/w40/${isoPais}.png`}
                          alt={ubicacion.pais}
                          className="w-3.5 h-2.5 object-cover rounded-[1px] border border-white/20"
                        />
                      </div>

                      <div
                        className={`px-3.5 py-1 rounded-lg border font-wrc text-[11px] tracking-wider inline-flex items-center gap-1.5 ${
                          esPrimero
                            ? 'bg-black/75 border-[#38bdf8]/50 text-white'
                            : 'bg-black/65 border-white/15 text-neutral-200'
                        }`}
                      >
                        <span>{esPrimero ? 'TÍTULOS ABSOLUTOS:' : 'TÍTULOS:'}</span>
                        <span className="text-[#38bdf8] font-black text-xs">
                          {pil.campeonatos || 0}
                        </span>
                        <span>🏆</span>
                      </div>

                      {esAdminEfectivo && (
                        <div className="flex justify-center gap-1.5 pt-2 mt-2 border-t border-white/10 w-full">
                          <button
                            type="button"
                            onClick={() => handleEditarPilotoFama(pil)}
                            className="bg-neutral-800 hover:bg-neutral-700 text-sky-300 font-wrc text-[9px] px-2 py-0.5 rounded cursor-pointer"
                          >
                            EDITAR
                          </button>
                          <button
                            type="button"
                            onClick={() => handleEliminarPilotoFama(pil.id)}
                            className="bg-red-950/80 hover:bg-red-900 text-red-300 font-wrc text-[9px] px-2 py-0.5 rounded cursor-pointer"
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
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
                {[
                  {
                    titulo: 'RANKING COMPLETO • PARTE 1',
                    lista: restoPilotosParte1,
                    offset: 4
                  },
                  {
                    titulo: 'RANKING COMPLETO • PARTE 2',
                    lista: restoPilotosParte2,
                    offset: 4 + restoPilotosParte1.length
                  }
                ]
                  .filter((col) => col.lista.length > 0)
                  .map((col) => (
                    <div
                      key={col.titulo}
                      className="rounded-xl border border-white/15 bg-[#070b12]/85 backdrop-blur-md overflow-hidden shadow-xl"
                    >
                      <div className="px-4 py-2 bg-white/[0.03] border-b border-white/10 flex items-center justify-between">
                        <span className="font-wrc text-[11px] text-[#38bdf8] tracking-wider">
                          {col.titulo}
                        </span>
                        <span className="font-wrc text-[10px] text-neutral-400">
                          {hallFama.length} PILOTOS
                        </span>
                      </div>

                      <div className="divide-y divide-white/[0.07]">
                        {col.lista.map((pil, idx) => {
                          const ubicacion = obtenerUbicacionFama(pil);
                          const isoPais = resolverCodigoIsoPais(ubicacion.pais);
                          const puestoNumero = col.offset + idx;

                          return (
                            <div
                              key={pil.id || puestoNumero}
                              className="px-4 py-2 flex items-center justify-between gap-2.5 hover:bg-white/[0.03] transition"
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <span className="font-wrc text-xs text-[#38bdf8] w-6 shrink-0">
                                  #{puestoNumero}
                                </span>
                                <img
                                  src={obtenerFotoFama(pil)}
                                  alt={pil.nombre}
                                  className="w-8 h-8 rounded-full object-cover border border-white/20 bg-neutral-950 shrink-0"
                                />
                                <div className="min-w-0 leading-tight">
                                  <h4 className="font-wrc text-xs md:text-sm text-white truncate">
                                    {pil.nombre}
                                  </h4>
                                  <div className="flex items-center gap-1 text-[9px] font-wrc text-neutral-400">
                                    <span className="truncate">{ubicacion.texto}</span>
                                    <img
                                      src={`https://flagcdn.com/w40/${isoPais}.png`}
                                      alt={ubicacion.pais}
                                      className="w-3 h-2 object-cover rounded-[1px] border border-white/20 shrink-0"
                                    />
                                  </div>
                                </div>
                              </div>

                              <div className="flex items-center gap-2 shrink-0">
                                <div className="font-wrc text-[11px] text-[#38bdf8] flex items-center gap-1">
                                  <span>{pil.campeonatos || 0} TÍTULOS</span>
                                  <span>🏆</span>
                                </div>

                                {esAdminEfectivo && (
                                  <div className="flex gap-1">
                                    <button
                                      type="button"
                                      onClick={() => handleEditarPilotoFama(pil)}
                                      className="bg-neutral-800 hover:bg-neutral-700 text-sky-300 font-wrc text-[9px] px-2 py-0.5 rounded cursor-pointer"
                                    >
                                      EDITAR
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleEliminarPilotoFama(pil.id)}
                                      className="bg-red-950/80 hover:bg-red-900 text-red-300 font-wrc text-[9px] px-1.5 py-0.5 rounded cursor-pointer"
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
                    </div>
                  ))}
              </div>
            )}
          </div>
        )}

        {pestanaActiva === 'miembros' && (
          <div className="space-y-4 w-full max-w-6xl mx-auto">
            <div>
              <h2 className="font-wrc text-xl md:text-2xl text-[#38bdf8] tracking-wide">
                MIEMBROS DEL EQUIPO Y PILOTOS
              </h2>
              <p className="text-neutral-300 text-[11px] font-wrc">
                LINEUP OFICIAL DE ESPÍNDOLA COMPETICIÓN Y PILOTOS INVITADOS
              </p>
            </div>

            <div className="space-y-2">
              <h3 className="font-wrc text-xs md:text-sm text-[#38bdf8]">
                PILOTOS OFICIALES ({pilotosOficiales.length})
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5">
                {pilotosOficiales.map((m) => renderTarjetaMiembro(m, true))}
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="font-wrc text-xs md:text-sm text-neutral-300">
                PILOTOS INVITADOS / COMUNIDAD ({pilotosInvitados.length})
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5">
                {pilotosInvitados.map((m) => renderTarjetaMiembro(m, false))}
              </div>
            </div>
          </div>
        )}

        {pestanaActiva === 'historia' && (
          <div className="space-y-4 w-full max-w-4xl mx-auto">
            <div className="flex items-center justify-between">
              <h2 className="font-wrc text-xl md:text-2xl text-[#38bdf8] tracking-wide">
                HISTORIA DE ESPÍNDOLA COMPETICIÓN
              </h2>
              {esAdminEfectivo && (
                <button
                  type="button"
                  onClick={() => setEditandoConfig(!editandoConfig)}
                  className="bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-wrc text-xs font-black px-3.5 py-1.5 rounded-lg transition cursor-pointer"
                >
                  {editandoConfig ? 'CERRAR EDICIÓN' : 'EDITAR HISTORIA'}
                </button>
              )}
            </div>

            {editandoConfig && esAdminEfectivo ? (
              <form
                onSubmit={handleGuardarConfig}
                className="bg-neutral-900/75 backdrop-blur-md border border-[#38bdf8]/40 rounded-xl p-4 space-y-3"
              >
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <input
                    type="text"
                    placeholder="INSTAGRAM URL"
                    value={config.instagram}
                    onChange={(e) =>
                      setConfig({ ...config, instagram: e.target.value })
                    }
                    className="bg-neutral-950 border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
                  />
                  <input
                    type="text"
                    placeholder="DISCORD URL"
                    value={config.discord}
                    onChange={(e) =>
                      setConfig({ ...config, discord: e.target.value })
                    }
                    className="bg-neutral-950 border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
                  />
                  <input
                    type="text"
                    placeholder="TIKTOK URL"
                    value={config.tiktok}
                    onChange={(e) =>
                      setConfig({ ...config, tiktok: e.target.value })
                    }
                    className="bg-neutral-950 border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
                  />
                </div>
                <textarea
                  rows={8}
                  value={config.historia_texto}
                  onChange={(e) =>
                    setConfig({ ...config, historia_texto: e.target.value })
                  }
                  placeholder="Escribí la historia del equipo..."
                  className="w-full bg-neutral-950 border border-white/15 rounded-lg p-3 text-xs text-white normal-case"
                />
                <button
                  type="submit"
                  className="bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-wrc text-xs font-black px-5 py-2 rounded-lg transition cursor-pointer"
                >
                  GUARDAR HISTORIA Y REDES
                </button>
              </form>
            ) : (
              <div className="bg-neutral-900/65 backdrop-blur-md border border-white/15 rounded-xl p-5 space-y-3 normal-case">
                <p className="text-neutral-200 text-xs sm:text-sm whitespace-pre-line leading-relaxed">
                  {config.historia_texto ||
                    'Espíndola Competición nació con la pasión por los tramos de rally, el trabajo en equipo y la competencia sana en el simracing y el automovilismo.'}
                </p>
              </div>
            )}
          </div>
        )}

        {pestanaActiva === 'perfil' && usuario && (
          <div className="space-y-4 w-full max-w-2xl mx-auto">
            <div className="bg-neutral-900/70 backdrop-blur-md border border-white/15 rounded-xl p-5 space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-14 h-14 rounded-full bg-neutral-800 border border-[#38bdf8]/60 flex items-center justify-center overflow-hidden font-wrc text-[#38bdf8] text-lg">
                  {perfil?.avatar_url ? (
                    <img
                      src={normalizarUrlImagen(perfil.avatar_url)}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    inicialUsuario
                  )}
                </div>
                <div>
                  <h2 className="font-wrc text-xl text-white">
                    {(
                      perfil?.nombre_piloto || usuario.email.split('@')[0]
                    ).toUpperCase()}
                  </h2>
                  <p className="text-xs text-neutral-400 normal-case">
                    {usuario.email}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-wrc pt-2">
                <p>
                  <span className="text-[#38bdf8]">EQUIPO:</span>{' '}
                  {perfil?.equipo || 'INVITADO'}
                </p>
                <p>
                  <span className="text-[#38bdf8]">PAÍS:</span>{' '}
                  {obtenerBanderaPais(perfil?.nacionalidad || 'ARGENTINA')}
                </p>
                <p>
                  <span className="text-[#38bdf8]">PROVINCIA:</span>{' '}
                  {perfil?.provincia || '-'}
                </p>
                <p>
                  <span className="text-[#38bdf8]">STEAM ID:</span>{' '}
                  {perfil?.steam_id || '-'}
                </p>
              </div>

              <div className="flex flex-wrap gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setMostrarPerfilModal(true)}
                  className="bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-wrc text-xs font-black px-4 py-2 rounded-lg transition cursor-pointer"
                >
                  EDITAR PERFIL
                </button>
                <button
                  type="button"
                  onClick={() => setMostrarCambiarPasswordModal(true)}
                  className="bg-neutral-800 hover:bg-neutral-700 text-white border border-white/15 font-wrc text-xs px-4 py-2 rounded-lg transition cursor-pointer"
                >
                  CAMBIAR CONTRASEÑA
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      <footer className="relative z-10 w-full bg-gradient-to-t from-black via-black/85 to-transparent mt-10 normal-case">
        <div className="max-w-[1360px] mx-auto px-4 pt-12 pb-6 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5 space-y-3">
              <img
                src="/logo.svg"
                alt="Logo Espíndola Competición"
                onError={(e) => {
                  e.target.src = 'https://files.catbox.moe/f3xmld.png';
                }}
                className="h-8 w-auto object-contain opacity-95"
              />
              <p className="font-wrc text-xs text-[#38bdf8] tracking-wider">
                {config.inicio_badge || 'TEMPORADA OFICIAL 2027'}
              </p>
              <p className="text-xs text-neutral-300 max-w-md leading-relaxed">
                {DEFAULT_FOOTER_TEXTO}
              </p>
              <div className="pt-1">{renderIconosRedes()}</div>
            </div>

            <div className="lg:col-span-7 space-y-5">
              <div>
                <h4 className="font-wrc text-xs text-[#38bdf8] tracking-wider mb-2.5">
                  ENLACES Y SECCIONES
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-2 text-xs text-neutral-200">
                  <button
                    type="button"
                    onClick={() => irAPestana('inicio')}
                    className="text-left hover:text-[#38bdf8] transition cursor-pointer"
                  >
                    Inicio
                  </button>
                  <button
                    type="button"
                    onClick={() => irAPestana('noticias')}
                    className="text-left hover:text-[#38bdf8] transition cursor-pointer"
                  >
                    Noticias
                  </button>
                  <button
                    type="button"
                    onClick={() => irAPestana('historia')}
                    className="text-left hover:text-[#38bdf8] transition cursor-pointer"
                  >
                    Historia
                  </button>
                  <button
                    type="button"
                    onClick={() => irAPestana('eventos')}
                    className="text-left hover:text-[#38bdf8] transition cursor-pointer"
                  >
                    Eventos
                  </button>
                  <button
                    type="button"
                    onClick={() => irAPestana('livetiming')}
                    className="text-left hover:text-[#38bdf8] transition cursor-pointer"
                  >
                    LiveTiming
                  </button>
                  <button
                    type="button"
                    onClick={() => irAPestana('resultados')}
                    className="text-left hover:text-[#38bdf8] transition cursor-pointer"
                  >
                    Resultados
                  </button>
                  <button
                    type="button"
                    onClick={() => irAPestana('calendario')}
                    className="text-left hover:text-[#38bdf8] transition cursor-pointer"
                  >
                    Calendario
                  </button>
                  <button
                    type="button"
                    onClick={() => irAPestana('campeonato')}
                    className="text-left hover:text-[#38bdf8] transition cursor-pointer"
                  >
                    Puntos Campeonatos
                  </button>
                  <button
                    type="button"
                    onClick={() => irAPestana('fama')}
                    className="text-left hover:text-[#38bdf8] transition cursor-pointer"
                  >
                    Salón de la Fama
                  </button>
                  <button
                    type="button"
                    onClick={() => irAPestana('miembros')}
                    className="text-left hover:text-[#38bdf8] transition cursor-pointer"
                  >
                    Miembros
                  </button>
                </div>
              </div>

              <div className="pt-3 border-t border-white/10">
                <img
                  src="/sponsor.svg"
                  alt="Sponsors Oficiales Espíndola Competición"
                  className="h-7 sm:h-9 md:h-10 w-auto max-w-full object-contain opacity-95"
                />
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-neutral-400">
            <span>
              © 2026–2027 Espíndola Competición. Todos los derechos reservados.
            </span>
            <span>Temporada Oficial 2027 • 10 Años de Espíndola Competición</span>
          </div>
        </div>
      </footer>

      {noticiaLecturaModal && (
        <div
          className="fixed inset-0 z-[70] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 normal-case"
          onClick={() => setNoticiaLecturaModal(null)}
        >
          <div
            className="bg-neutral-950 border border-[#38bdf8]/40 rounded-2xl max-w-2xl w-full max-h-[88vh] overflow-y-auto p-5 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                {noticiaLecturaModal.fecha_texto && (
                  <span className="font-wrc text-[10px] text-[#38bdf8] block">
                    {noticiaLecturaModal.fecha_texto}
                  </span>
                )}
                <h3 className="font-wrc text-xl text-white uppercase">
                  {noticiaLecturaModal.titulo}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setNoticiaLecturaModal(null)}
                className="text-neutral-400 hover:text-white text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>

            {noticiaLecturaModal.imagen_url && (
              <img
                src={normalizarUrlImagen(noticiaLecturaModal.imagen_url)}
                alt={noticiaLecturaModal.titulo}
                className="w-full max-h-72 object-cover rounded-xl border border-white/10"
              />
            )}

            <p className="text-neutral-200 text-sm whitespace-pre-line leading-relaxed">
              {noticiaLecturaModal.contenido || noticiaLecturaModal.resumen}
            </p>
          </div>
        </div>
      )}

      {mostrarFormNoticia && esAdminEfectivo && (
        <div
          className="fixed inset-0 z-[70] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setMostrarFormNoticia(false)}
        >
          <form
            onSubmit={handleGuardarNoticia}
            className="bg-neutral-950 border border-[#38bdf8]/40 rounded-2xl max-w-xl w-full p-5 space-y-3 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-wrc text-base text-[#38bdf8]">
                {editandoNoticiaId ? 'EDITAR NOTICIA' : 'PUBLICAR NOTICIA'}
              </h3>
              <button
                type="button"
                onClick={() => setMostrarFormNoticia(false)}
                className="text-neutral-400 hover:text-white cursor-pointer"
              >
                ✕
              </button>
            </div>

            <input
              type="text"
              placeholder="TÍTULO DE LA NOTICIA"
              value={formNoticia.titulo}
              onChange={(e) =>
                setFormNoticia({ ...formNoticia, titulo: e.target.value })
              }
              className="w-full bg-neutral-900 border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
              required
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                placeholder="FECHA TEXTO"
                value={formNoticia.fecha_texto}
                onChange={(e) =>
                  setFormNoticia({ ...formNoticia, fecha_texto: e.target.value })
                }
                className="bg-neutral-900 border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
              />
              <input
                type="number"
                placeholder="ORDEN"
                value={formNoticia.orden}
                onChange={(e) =>
                  setFormNoticia({ ...formNoticia, orden: e.target.value })
                }
                className="bg-neutral-900 border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
              />
            </div>
            <textarea
              rows={2}
              placeholder="RESUMEN BREVE"
              value={formNoticia.resumen}
              onChange={(e) =>
                setFormNoticia({ ...formNoticia, resumen: e.target.value })
              }
              className="w-full bg-neutral-900 border border-white/15 rounded-lg p-2.5 text-xs text-white normal-case"
            />
            <textarea
              rows={4}
              placeholder="CONTENIDO COMPLETO"
              value={formNoticia.contenido}
              onChange={(e) =>
                setFormNoticia({ ...formNoticia, contenido: e.target.value })
              }
              className="w-full bg-neutral-900 border border-white/15 rounded-lg p-2.5 text-xs text-white normal-case"
            />
            <SubirImagen
              valorActual={formNoticia.imagen_url}
              onImagenSubida={(url) =>
                setFormNoticia((prev) => ({ ...prev, imagen_url: url }))
              }
              carpeta="noticias"
            />

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setMostrarFormNoticia(false)}
                className="bg-neutral-800 text-neutral-300 font-wrc text-xs px-4 py-2 rounded-lg cursor-pointer"
              >
                CANCELAR
              </button>
              <button
                type="submit"
                disabled={guardandoNoticia}
                className="bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-wrc text-xs font-black px-5 py-2 rounded-lg transition cursor-pointer"
              >
                {guardandoNoticia ? 'GUARDANDO...' : 'GUARDAR'}
              </button>
            </div>
          </form>
        </div>
      )}

      {eventoModalActivo && (
        <div
          className="fixed inset-0 z-[70] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setEventoModalActivo(null)}
        >
          <form
            onSubmit={handleEnviarInscripcion}
            className="bg-neutral-950 border border-[#38bdf8]/40 rounded-2xl max-w-md w-full p-5 space-y-3 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-wrc text-base text-[#38bdf8]">
                INSCRIPCIÓN • {eventoModalActivo.titulo}
              </h3>
              <button
                type="button"
                onClick={() => setEventoModalActivo(null)}
                className="text-neutral-400 hover:text-white cursor-pointer"
              >
                ✕
              </button>
            </div>

            <input
              type="text"
              placeholder="NOMBRE DEL PILOTO"
              value={formInscripcion.nombre_piloto}
              onChange={(e) =>
                setFormInscripcion({
                  ...formInscripcion,
                  nombre_piloto: e.target.value
                })
              }
              className="w-full bg-neutral-900 border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
              required
            />
            <input
              type="text"
              placeholder="CATEGORÍA"
              value={formInscripcion.categoria_seleccionada}
              onChange={(e) =>
                setFormInscripcion({
                  ...formInscripcion,
                  categoria_seleccionada: e.target.value
                })
              }
              className="w-full bg-neutral-900 border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
            />
            <input
              type="text"
              placeholder="AUTO"
              value={formInscripcion.auto_seleccionado}
              onChange={(e) =>
                setFormInscripcion({
                  ...formInscripcion,
                  auto_seleccionado: e.target.value
                })
              }
              className="w-full bg-neutral-900 border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
            />
            <input
              type="text"
              placeholder="STEAM ID"
              value={formInscripcion.steam_id}
              onChange={(e) =>
                setFormInscripcion({ ...formInscripcion, steam_id: e.target.value })
              }
              className="w-full bg-neutral-900 border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
            />

            <button
              type="submit"
              disabled={enviandoInscripcion}
              className="w-full bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-wrc text-xs font-black py-2 rounded-lg transition cursor-pointer"
            >
              {enviandoInscripcion ? 'ENVIANDO...' : 'CONFIRMAR INSCRIPCIÓN'}
            </button>
          </form>
        </div>
      )}

      {eventoListaModal && (
        <div
          className="fixed inset-0 z-[70] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setEventoListaModal(null)}
        >
          <div
            className="bg-neutral-950 border border-white/20 rounded-2xl max-w-lg w-full p-5 space-y-3 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-wrc text-base text-[#38bdf8]">
                INSCRIPTOS • {eventoListaModal.titulo}
              </h3>
              <button
                type="button"
                onClick={() => setEventoListaModal(null)}
                className="text-neutral-400 hover:text-white cursor-pointer"
              >
                ✕
              </button>
            </div>
            {inscriptosModalEvento.length === 0 ? (
              <p className="text-xs text-neutral-400 font-wrc">
                NO HAY PILOTOS INSCRIPTOS TODAVÍA.
              </p>
            ) : (
              <div className="space-y-1.5 max-h-72 overflow-y-auto scroll-sutil-panel">
                {inscriptosModalEvento.map((ins, idx) => (
                  <div
                    key={ins.id || idx}
                    className="bg-neutral-900 border border-white/10 rounded-lg px-3 py-2 flex items-center justify-between text-xs font-wrc"
                  >
                    <span className="text-white">
                      {idx + 1}. {ins.nombre_piloto}
                    </span>
                    <span className="text-[#38bdf8]">
                      {ins.categoria_seleccionada} • {ins.auto_seleccionado}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {eventoEditandoModal && esAdminEfectivo && (
        <div
          className="fixed inset-0 z-[70] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setEventoEditandoModal(null)}
        >
          <form
            onSubmit={handleGuardarEdicionEvento}
            className="bg-neutral-950 border border-[#38bdf8]/40 rounded-2xl max-w-xl w-full p-5 space-y-3 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-wrc text-base text-[#38bdf8]">EDITAR EVENTO</h3>
              <button
                type="button"
                onClick={() => setEventoEditandoModal(null)}
                className="text-neutral-400 hover:text-white cursor-pointer"
              >
                ✕
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                value={formEditarEvento.titulo}
                onChange={(e) =>
                  setFormEditarEvento({
                    ...formEditarEvento,
                    titulo: e.target.value
                  })
                }
                className="bg-neutral-900 border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
                required
              />
              <select
                value={formEditarEvento.pais}
                onChange={(e) =>
                  setFormEditarEvento({
                    ...formEditarEvento,
                    pais: e.target.value
                  })
                }
                className="bg-neutral-900 border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
              >
                {PAISES_RALLY_OPCIONES.map((p) => (
                  <option key={p.codigo} value={p.nombre}>
                    {p.nombre}
                  </option>
                ))}
              </select>
              <input
                type="date"
                value={formEditarEvento.fecha}
                onChange={(e) =>
                  setFormEditarEvento({
                    ...formEditarEvento,
                    fecha: e.target.value
                  })
                }
                className="bg-neutral-900 border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
                required
              />
              <input
                type="text"
                value={formEditarEvento.horario}
                onChange={(e) =>
                  setFormEditarEvento({
                    ...formEditarEvento,
                    horario: e.target.value
                  })
                }
                className="bg-neutral-900 border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
              />
              <input
                type="text"
                value={formEditarEvento.categorias}
                onChange={(e) =>
                  setFormEditarEvento({
                    ...formEditarEvento,
                    categorias: e.target.value
                  })
                }
                className="bg-neutral-900 border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
              />
              <input
                type="text"
                value={formEditarEvento.modelos_autos}
                onChange={(e) =>
                  setFormEditarEvento({
                    ...formEditarEvento,
                    modelos_autos: e.target.value
                  })
                }
                className="bg-neutral-900 border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
              />
            </div>
            <SubirImagen
              valorActual={formEditarEvento.imagen_url}
              onImagenSubida={(url) =>
                setFormEditarEvento((prev) => ({ ...prev, imagen_url: url }))
              }
              carpeta="eventos"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEventoEditandoModal(null)}
                className="bg-neutral-800 text-neutral-300 font-wrc text-xs px-4 py-2 rounded-lg cursor-pointer"
              >
                CANCELAR
              </button>
              <button
                type="submit"
                disabled={guardandoEdicionEvento}
                className="bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-wrc text-xs font-black px-5 py-2 rounded-lg transition cursor-pointer"
              >
                {guardandoEdicionEvento ? 'GUARDANDO...' : 'GUARDAR CAMBIOS'}
              </button>
            </div>
          </form>
        </div>
      )}

      {carreraEditandoModal && esAdminEfectivo && (
        <div
          className="fixed inset-0 z-[70] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setCarreraEditandoModal(null)}
        >
          <form
            onSubmit={handleGuardarEdicionCarreraOficial}
            className="bg-neutral-950 border border-[#38bdf8]/40 rounded-2xl max-w-xl w-full p-5 space-y-3 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-wrc text-base text-[#38bdf8]">
                EDITAR CARRERA OFICIAL
              </h3>
              <button
                type="button"
                onClick={() => setCarreraEditandoModal(null)}
                className="text-neutral-400 hover:text-white cursor-pointer"
              >
                ✕
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                value={formEditarCarrera.titulo}
                onChange={(e) =>
                  setFormEditarCarrera({
                    ...formEditarCarrera,
                    titulo: e.target.value
                  })
                }
                className="bg-neutral-900 border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
                required
              />
              <input
                type="text"
                value={formEditarCarrera.subtitulo}
                onChange={(e) =>
                  setFormEditarCarrera({
                    ...formEditarCarrera,
                    subtitulo: e.target.value
                  })
                }
                className="bg-neutral-900 border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
              />
              <select
                value={formEditarCarrera.pais}
                onChange={(e) =>
                  setFormEditarCarrera({
                    ...formEditarCarrera,
                    pais: e.target.value
                  })
                }
                className="bg-neutral-900 border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
              >
                {PAISES_RALLY_OPCIONES.map((p) => (
                  <option key={p.codigo} value={p.nombre}>
                    {p.nombre}
                  </option>
                ))}
              </select>
              <input
                type="date"
                value={formEditarCarrera.fecha}
                onChange={(e) =>
                  setFormEditarCarrera({
                    ...formEditarCarrera,
                    fecha: e.target.value
                  })
                }
                className="bg-neutral-900 border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
                required
              />
              <input
                type="text"
                value={formEditarCarrera.horario}
                onChange={(e) =>
                  setFormEditarCarrera({
                    ...formEditarCarrera,
                    horario: e.target.value
                  })
                }
                className="bg-neutral-900 border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
              />
              <input
                type="text"
                value={formEditarCarrera.descripcion}
                onChange={(e) =>
                  setFormEditarCarrera({
                    ...formEditarCarrera,
                    descripcion: e.target.value
                  })
                }
                className="bg-neutral-900 border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
              />
            </div>
            <SubirImagen
              valorActual={formEditarCarrera.imagen_url}
              onImagenSubida={(url) =>
                setFormEditarCarrera((prev) => ({ ...prev, imagen_url: url }))
              }
              carpeta="calendario"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCarreraEditandoModal(null)}
                className="bg-neutral-800 text-neutral-300 font-wrc text-xs px-4 py-2 rounded-lg cursor-pointer"
              >
                CANCELAR
              </button>
              <button
                type="submit"
                disabled={guardandoEdicionCarrera}
                className="bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-wrc text-xs font-black px-5 py-2 rounded-lg transition cursor-pointer"
              >
                {guardandoEdicionCarrera ? 'GUARDANDO...' : 'GUARDAR CAMBIOS'}
              </button>
            </div>
          </form>
        </div>
      )}

      {carreraParticipantesModal && (
        <div
          className="fixed inset-0 z-[70] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setCarreraParticipantesModal(null)}
        >
          <div
            className="bg-neutral-950 border border-white/20 rounded-2xl max-w-md w-full p-5 space-y-3 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-wrc text-base text-[#38bdf8]">
                PILOTOS ANOTADOS • {carreraParticipantesModal.titulo}
              </h3>
              <button
                type="button"
                onClick={() => setCarreraParticipantesModal(null)}
                className="text-neutral-400 hover:text-white cursor-pointer"
              >
                ✕
              </button>
            </div>
            {participantesCarreraModal.length === 0 ? (
              <p className="text-xs text-neutral-400 font-wrc">
                NADIE CONFIRMÓ PARTICIPACIÓN TODAVÍA.
              </p>
            ) : (
              <div className="space-y-1.5 max-h-64 overflow-y-auto scroll-sutil-panel">
                {participantesCarreraModal.map((p, idx) => (
                  <div
                    key={p.id || idx}
                    className="bg-neutral-900 border border-white/10 rounded-lg px-3 py-2 flex items-center justify-between text-xs font-wrc"
                  >
                    <span className="text-white">
                      {idx + 1}. {p.piloto_nombre}
                    </span>
                    <span className="text-[#38bdf8]">{p.equipo || 'PILOTO'}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {diaSeleccionadoModal && (
        <div
          className="fixed inset-0 z-[70] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setDiaSeleccionadoModal(null)}
        >
          <div
            className="bg-neutral-950 border border-[#38bdf8]/40 rounded-2xl max-w-md w-full p-5 space-y-3 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-wrc text-base text-[#38bdf8]">
                {diaSeleccionadoModal.titulo} • {diaSeleccionadoModal.fecha}
              </h3>
              <button
                type="button"
                onClick={() => setDiaSeleccionadoModal(null)}
                className="text-neutral-400 hover:text-white cursor-pointer"
              >
                ✕
              </button>
            </div>
            {diaSeleccionadoModal.descripcion && (
              <p className="text-xs text-neutral-300 normal-case">
                {diaSeleccionadoModal.descripcion}
              </p>
            )}
            <div className="space-y-1">
              <p className="font-wrc text-[10px] text-[#38bdf8]">
                PILOTOS CONFIRMADOS ({asistentesEvento.length})
              </p>
              <div className="max-h-40 overflow-y-auto space-y-1">
                {asistentesEvento.map((a, idx) => (
                  <div
                    key={a.id || idx}
                    className="text-xs font-wrc text-white bg-neutral-900 px-2.5 py-1 rounded"
                  >
                    {a.piloto_nombre}
                  </div>
                ))}
              </div>
            </div>
            <button
              type="button"
              disabled={enviandoParticipacionCalendario}
              onClick={handleToggleParticipoCalendario}
              className={`w-full font-wrc text-xs font-black py-2 rounded-lg transition cursor-pointer ${
                usuarioYaParticipaEnDia
                  ? 'bg-emerald-500 text-slate-950'
                  : 'bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950'
              }`}
            >
              {usuarioYaParticipaEnDia ? '✓ PARTICIPANDO (QUITAR)' : 'PARTICIPO'}
            </button>
          </div>
        </div>
      )}

      {miembroSeleccionadoAdmin && esAdminEfectivo && (
        <div
          className="fixed inset-0 z-[70] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setMiembroSeleccionadoAdmin(null)}
        >
          <form
            onSubmit={handleGuardarMiembroAdmin}
            className="bg-neutral-950 border border-[#38bdf8]/40 rounded-2xl max-w-lg w-full p-5 space-y-3 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-wrc text-base text-[#38bdf8]">EDITAR PILOTO</h3>
              <button
                type="button"
                onClick={() => setMiembroSeleccionadoAdmin(null)}
                className="text-neutral-400 hover:text-white cursor-pointer"
              >
                ✕
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                placeholder="NOMBRE PILOTO"
                value={formMiembroAdmin.nombre_piloto}
                onChange={(e) =>
                  setFormMiembroAdmin({
                    ...formMiembroAdmin,
                    nombre_piloto: e.target.value
                  })
                }
                className="bg-neutral-900 border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
              />
              <input
                type="text"
                placeholder="EQUIPO"
                value={formMiembroAdmin.equipo}
                onChange={(e) =>
                  setFormMiembroAdmin({
                    ...formMiembroAdmin,
                    equipo: e.target.value
                  })
                }
                className="bg-neutral-900 border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
              />
              <input
                type="text"
                placeholder="NACIONALIDAD"
                value={formMiembroAdmin.nacionalidad}
                onChange={(e) =>
                  setFormMiembroAdmin({
                    ...formMiembroAdmin,
                    nacionalidad: e.target.value
                  })
                }
                className="bg-neutral-900 border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
              />
              <input
                type="text"
                placeholder="PROVINCIA"
                value={formMiembroAdmin.provincia}
                onChange={(e) =>
                  setFormMiembroAdmin({
                    ...formMiembroAdmin,
                    provincia: e.target.value
                  })
                }
                className="bg-neutral-900 border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
              />
              <input
                type="text"
                placeholder="STEAM ID"
                value={formMiembroAdmin.steam_id}
                onChange={(e) =>
                  setFormMiembroAdmin({
                    ...formMiembroAdmin,
                    steam_id: e.target.value
                  })
                }
                className="bg-neutral-900 border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
              />
              <select
                value={formMiembroAdmin.es_oficial}
                onChange={(e) =>
                  setFormMiembroAdmin({
                    ...formMiembroAdmin,
                    es_oficial: Number(e.target.value)
                  })
                }
                className="bg-neutral-900 border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
              >
                <option value={0}>PILOTO INVITADO</option>
                <option value={1}>PILOTO OFICIAL</option>
              </select>
            </div>
            <SubirImagen
              valorActual={formMiembroAdmin.avatar_url}
              onImagenSubida={(url) =>
                setFormMiembroAdmin((prev) => ({ ...prev, avatar_url: url }))
              }
              carpeta="perfiles"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setMiembroSeleccionadoAdmin(null)}
                className="bg-neutral-800 text-neutral-300 font-wrc text-xs px-4 py-2 rounded-lg cursor-pointer"
              >
                CANCELAR
              </button>
              <button
                type="submit"
                disabled={guardandoMiembroAdmin}
                className="bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-wrc text-xs font-black px-5 py-2 rounded-lg transition cursor-pointer"
              >
                {guardandoMiembroAdmin ? 'GUARDANDO...' : 'GUARDAR'}
              </button>
            </div>
          </form>
        </div>
      )}

      {mostrarPerfilModal && usuario && (
        <PerfilModal
          usuario={usuario}
          perfil={perfil}
          onClose={() => setMostrarPerfilModal(false)}
          onPerfilActualizado={(nuevoPerfil) => {
            setPerfil(nuevoPerfil);
            cargarMiembros();
          }}
        />
      )}

      {mostrarAuthModal && (
        <AuthModal
          onClose={() => {
            setMostrarAuthModal(false);
            setPestanaPendiente(null);
          }}
          onLoginExitoso={handleSesionConfirmada}
          onSesionIniciada={handleSesionConfirmada}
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
