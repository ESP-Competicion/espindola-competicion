import { useState, useEffect, useRef, useMemo } from "react";
import { db } from "./api";
import {
  Flame,
  Trophy,
  Calendar,
  Users,
  Shield,
  Menu,
  X,
  Plus,
  Trash2,
  Edit3,
  Check,
  Award,
  Car,
  UserPlus,
  LogOut,
  Flag,
  ChevronRight,
  Clock,
  MapPin,
  Sparkles,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Lock,
  Unlock,
  TrendingUp,
  Star,
  User,
  KeyRound,
  Save,
  Eye,
  EyeOff,
  SlidersHorizontal,
  AlertTriangle,
  Archive,
  History,
  Radio,
  FileText,
  Mail,
  Send
} from "lucide-react";

import LiveTiming from "./LiveTiming";
import Resultados from "./Resultados";
import ResultadoRallyServer from "./ResultadosRallyServer";

const DEFAULT_TEAM_CONFIG = {
  instagram: "https://instagram.com",
  discord: "https://discord.gg",
  tiktok: "https://tiktok.com",
  historia_texto:
    "Espíndola Competición nació con la pasión por el automovilismo virtual y el rally. Competimos, organizamos torneos y construimos comunidad en cada tramo y cada curva.",
  inicio_badge: "EQUIPO OFICIAL DE SIMRACING Y RALLY",
  inicio_titulo: "ESPÍNDOLA COMPETICIÓN"
};

const DEFAULT_NEWS_SLIDES = [
  {
    id: "slide-1",
    titulo: "TEMPORADA OFICIAL ESPÍNDOLA COMPETICIÓN",
    fecha_texto: "ACTUALIDAD",
    resumen: "Inscripciones abiertas, calendario de fechas y telemetría en vivo para toda la comunidad.",
    contenido:
      "Bienvenidos a la plataforma oficial de Espíndola Competición. Consultá el calendario de carreras y tramos, registrá tu perfil de piloto, confirmá asistencia a los eventos y seguí los resultados y puntajes en tiempo real.",
    imagen_url: "",
    orden: 1,
    activa: 1
  },
  {
    id: "slide-2",
    titulo: "LIVE TIMING Y RESULTADOS DE RALLY",
    fecha_texto: "TELEMETRÍA EN VIVO",
    resumen: "Seguí los tiempos de cada prueba especial (PE), clasificaciones generales y penalizaciones.",
    contenido:
      "Desde las secciones de Live Timing, Resultados y Rally Server podés revisar los tiempos por tramo, diferencias con el líder, abandonos, sanciones y la asignación de puntos a cada fecha del campeonato.",
    imagen_url: "",
    orden: 2,
    activa: 1
  },
  {
    id: "slide-3",
    titulo: "COMUNIDAD Y CAMPEONATOS",
    fecha_texto: "ESPORTS MOTORSPORT",
    resumen: "Competí en campeonatos estructurados, sumá puntos en cada fecha y escalá en la tabla general.",
    contenido:
      "Cada fecha suma puntos clave para el campeonato. Mantené tu perfil actualizado con tu auto, categoría, nacionalidad y Steam ID para participar en los eventos oficiales y especiales del equipo.",
    imagen_url: "",
    orden: 3,
    activa: 1
  }
];

const normalizeStr = (s) => {
  if (!s) return "";
  return String(s)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "")
    .trim();
};

const extractArray = (res) => {
  if (!res) return [];
  if (Array.isArray(res)) return res;
  if (Array.isArray(res.rows)) return res.rows;
  if (Array.isArray(res.data)) return res.data;
  return [];
};

const sha256Hex = async (text) => {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
};

export default function App() {
  const [section, setSection] = useState("inicio");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem("ec_user");
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [profile, setProfile] = useState(() => {
    try {
      const saved = localStorage.getItem("ec_profile");
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [isAdmin, setIsAdmin] = useState(() => {
    try {
      return localStorage.getItem("ec_is_admin") === "true";
    } catch {
      return false;
    }
  });

  const [teamConfig, setTeamConfig] = useState(DEFAULT_TEAM_CONFIG);
  const [allProfiles, setAllProfiles] = useState([]);
  const [events, setEvents] = useState([]);
  const [registrations, setRegistrations] = useState([]);
  const [eventAttendances, setEventAttendances] = useState([]);
  const [calendarItems, setCalendarItems] = useState([]);
  const [calendarAttendances, setCalendarAttendances] = useState([]);
  const [calendarParticipations, setCalendarParticipations] = useState([]);
  const [tournaments, setTournaments] = useState([]);
  const [tournamentDates, setTournamentDates] = useState([]);
  const [tournamentResults, setTournamentResults] = useState([]);
  const [hallOfFame, setHallOfFame] = useState([]);
  const [newsList, setNewsList] = useState(DEFAULT_NEWS_SLIDES);

  const [activeSlideIdx, setActiveSlideIdx] = useState(0);
  const [selectedNewsModal, setSelectedNewsModal] = useState(null);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState("login");
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showLoginPass, setShowLoginPass] = useState(false);
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  const [regName, setRegName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regNationality, setRegNationality] = useState("Argentina");
  const [regProvince, setRegProvince] = useState("Misiones");
  const [regPhone, setRegPhone] = useState("");
  const [regTeam, setRegTeam] = useState("");
  const [regSteamId, setRegSteamId] = useState("");

  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotCode, setForgotCode] = useState("");
  const [forgotNewPass, setForgotNewPass] = useState("");
  const [forgotStep, setForgotStep] = useState("request");
  const [forgotMessage, setForgotMessage] = useState("");

  const [profilePilotName, setProfilePilotName] = useState("");
  const [profileNationality, setProfileNationality] = useState("");
  const [profileProvince, setProfileProvince] = useState("");
  const [profilePhone, setProfilePhone] = useState("");
  const [profileTeam, setProfileTeam] = useState("");
  const [profileSteamId, setProfileSteamId] = useState("");
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState("");

  const [selectedTournamentId, setSelectedTournamentId] = useState("");
  const [selectedDateId, setSelectedDateId] = useState("");
  const [newTournamentName, setNewTournamentName] = useState("");
  const [newTournamentDesc, setNewTournamentDesc] = useState("");
  const [newDateNum, setNewDateNum] = useState("");
  const [newDateTitle, setNewDateTitle] = useState("");
  const [newDateScheduled, setNewDateScheduled] = useState("");

  const [newEventTitle, setNewEventTitle] = useState("");
  const [newEventDate, setNewEventDate] = useState("");
  const [newEventSchedule, setNewEventSchedule] = useState("");
  const [newEventCats, setNewEventCats] = useState("");
  const [newEventCars, setNewEventCars] = useState("");
  const [newEventCountry, setNewEventCountry] = useState("");
  const [regEventId, setRegEventId] = useState("");
  const [regCarChoice, setRegCarChoice] = useState("");
  const [regCatChoice, setRegCatChoice] = useState("");

  const [newCalTitle, setNewCalTitle] = useState("");
  const [newCalDate, setNewCalDate] = useState("");
  const [newCalDesc, setNewCalDesc] = useState("");

  const [newHofName, setNewHofName] = useState("");
  const [newHofNat, setNewHofNat] = useState("Argentina");
  const [newHofChampionships, setNewHofChampionships] = useState("");
  const [newHofPhoto, setNewHofPhoto] = useState("");

  const [editInstagram, setEditInstagram] = useState("");
  const [editDiscord, setEditDiscord] = useState("");
  const [editTiktok, setEditTiktok] = useState("");
  const [editStory, setEditStory] = useState("");
  const [editBadge, setEditBadge] = useState("");
  const [editHeroTitle, setEditHeroTitle] = useState("");

  const [newNewsTitle, setNewNewsTitle] = useState("");
  const [newNewsDateText, setNewNewsDateText] = useState("");
  const [newNewsSummary, setNewNewsSummary] = useState("");
  const [newNewsContent, setNewNewsContent] = useState("");
  const [newNewsImage, setNewNewsImage] = useState("");

  const [adminToast, setAdminToast] = useState("");

  const showToast = (msg) => {
    setAdminToast(msg);
    setTimeout(() => {
      setAdminToast((prev) => (prev === msg ? "" : prev));
    }, 3500);
  };

  useEffect(() => {
    if (profile) {
      setProfilePilotName(profile.nombre_piloto || "");
      setProfileNationality(profile.nacionalidad || "");
      setProfileProvince(profile.provincia || "");
      setProfilePhone(profile.telefono || "");
      setProfileTeam(profile.equipo || "");
      setProfileSteamId(profile.steam_id || "");
    }
  }, [profile]);

  const loadGlobalData = async () => {
    try {
      const [
        cfgRes,
        profRes,
        evRes,
        regRes,
        attEvRes,
        calRes,
        attCalRes,
        partCalRes,
        campRes,
        fechasRes,
        resCampRes,
        hofRes,
        newsRes
      ] = await Promise.all([
        db.select("configuracion_equipo").catch(() => []),
        db.select("perfiles").catch(() => []),
        db.select("eventos", { order: "created_at.desc" }).catch(() => []),
        db.select("inscripciones").catch(() => []),
        db.select("asistencias_eventos").catch(() => []),
        db.select("calendario", { order: "fecha.asc" }).catch(() => []),
        db.select("asistencias_calendario").catch(() => []),
        db.select("participaciones_calendario").catch(() => []),
        db.select("campeonatos").catch(() => []),
        db.select("campeonato_fechas").catch(() => []),
        db.select("campeonato_resultados_fecha").catch(() => []),
        db.select("salon_fama").catch(() => []),
        db.select("noticias", { order: "orden.asc" }).catch(() => [])
      ]);

      const cfgRows = extractArray(cfgRes);
      if (cfgRows.length > 0) {
        const merged = { ...DEFAULT_TEAM_CONFIG, ...cfgRows[0] };
        setTeamConfig(merged);
        setEditInstagram(merged.instagram || "");
        setEditDiscord(merged.discord || "");
        setEditTiktok(merged.tiktok || "");
        setEditStory(merged.historia_texto || "");
        setEditBadge(merged.inicio_badge || "");
        setEditHeroTitle(merged.inicio_titulo || "");
      } else {
        setEditInstagram(DEFAULT_TEAM_CONFIG.instagram);
        setEditDiscord(DEFAULT_TEAM_CONFIG.discord);
        setEditTiktok(DEFAULT_TEAM_CONFIG.tiktok);
        setEditStory(DEFAULT_TEAM_CONFIG.historia_texto);
        setEditBadge(DEFAULT_TEAM_CONFIG.inicio_badge);
        setEditHeroTitle(DEFAULT_TEAM_CONFIG.inicio_titulo);
      }

      const profilesList = extractArray(profRes);
      setAllProfiles(profilesList);

      if (user?.email) {
        const matchedProfile = profilesList.find(
          (p) => normalizeStr(p.email) === normalizeStr(user.email)
        );
        if (matchedProfile) {
          setProfile(matchedProfile);
          localStorage.setItem("ec_profile", JSON.stringify(matchedProfile));
        }
      }

      const evList = extractArray(evRes);
      setEvents(evList);
      if (evList.length > 0 && !regEventId) {
        setRegEventId(String(evList[0].id));
      }

      setRegistrations(extractArray(regRes));
      setEventAttendances(extractArray(attEvRes));

      const calList = extractArray(calRes);
      setCalendarItems(calList);
      setCalendarAttendances(extractArray(attCalRes));
      setCalendarParticipations(extractArray(partCalRes));

      const campList = extractArray(campRes);
      setTournaments(campList);
      if (campList.length > 0 && !selectedTournamentId) {
        setSelectedTournamentId(String(campList[0].id));
      }

      const datesList = extractArray(fechasRes);
      setTournamentDates(datesList);
      setTournamentResults(extractArray(resCampRes));
      setHallOfFame(extractArray(hofRes));

      const newsRows = extractArray(newsRes).filter(
        (n) => n.activa === undefined || n.activa === null || Number(n.activa) === 1 || n.activa === true
      );
      if (newsRows.length > 0) {
        setNewsList(newsRows);
      } else {
        setNewsList(DEFAULT_NEWS_SLIDES);
      }
    } catch {
      // silencioso
    }
  };

  useEffect(() => {
    loadGlobalData();
  }, []);

  useEffect(() => {
    if (!selectedTournamentId) {
      setSelectedDateId("");
      return;
    }
    const matching = tournamentDates
      .filter((d) => String(d.campeonato_id) === String(selectedTournamentId))
      .sort(
        (a, b) =>
          (Number(a.numero_fecha || a.orden || 0) - Number(b.numero_fecha || b.orden || 0))
      );
    if (matching.length > 0) {
      const exists = matching.some((d) => String(d.id) === String(selectedDateId));
      if (!exists) setSelectedDateId(String(matching[0].id));
    } else {
      setSelectedDateId("");
    }
  }, [selectedTournamentId, tournamentDates]);

  useEffect(() => {
    if (newsList.length <= 1) return;
    const timer = setInterval(() => {
      setActiveSlideIdx((prev) => (prev + 1) % newsList.length);
    }, 6500);
    return () => clearInterval(timer);
  }, [newsList.length]);

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setAuthError("");
    setAuthLoading(true);
    try {
      const emailClean = loginEmail.trim().toLowerCase();
      const hashedPass = await sha256Hex(loginPassword);

      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: emailClean,
          password: hashedPass
        })
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setAuthError(data.error || "Credenciales inválidas.");
        setAuthLoading(false);
        return;
      }

      if (data.sessionToken) {
        localStorage.setItem("ec_session_token", data.sessionToken);
      }
      if (data.adminToken) {
        localStorage.setItem("ec_admin_token", data.adminToken);
      }

      const loggedUser = data.user || { email: emailClean };
      const adminFlag = Boolean(data.isAdmin);

      setUser(loggedUser);
      setProfile(data.user || null);
      setIsAdmin(adminFlag);

      localStorage.setItem("ec_user", JSON.stringify(loggedUser));
      if (data.user) localStorage.setItem("ec_profile", JSON.stringify(data.user));
      localStorage.setItem("ec_is_admin", String(adminFlag));

      setAuthModalOpen(false);
      setLoginPassword("");
      showToast(adminFlag ? "Sesión de administrador iniciada." : "Bienvenido a Espíndola Competición.");
      await loadGlobalData();
    } catch {
      setAuthError("Error de conexión al iniciar sesión.");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setAuthError("");
    setAuthLoading(true);
    try {
      const emailClean = regEmail.trim().toLowerCase();
      const nameClean = regName.trim();
      if (!emailClean || !nameClean || regPassword.length < 6) {
        setAuthError("Completá nombre, correo y una contraseña de al menos 6 caracteres.");
        setAuthLoading(false);
        return;
      }

      const passwordHash = await sha256Hex(regPassword);
      const created = await db.insert("perfiles", {
        nombre_piloto: nameClean,
        email: emailClean,
        password_hash: passwordHash,
        nacionalidad: regNationality.trim() || "Argentina",
        provincia: regProvince.trim() || "Misiones",
        telefono: regPhone.trim(),
        equipo: regTeam.trim(),
        steam_id: regSteamId.trim(),
        es_oficial: 0
      });

      setUser(created || { email: emailClean, nombre_piloto: nameClean });
      setProfile(created || null);
      setIsAdmin(false);
      localStorage.setItem("ec_user", JSON.stringify(created || { email: emailClean }));
      if (created) localStorage.setItem("ec_profile", JSON.stringify(created));
      localStorage.setItem("ec_is_admin", "false");

      setAuthModalOpen(false);
      setRegPassword("");
      showToast("Cuenta de piloto creada correctamente.");
      await loadGlobalData();
    } catch (err) {
      setAuthError(err?.message || "No se pudo completar el registro.");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleForgotRequest = async (e) => {
    e.preventDefault();
    setAuthError("");
    setForgotMessage("");
    setAuthLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: forgotEmail.trim().toLowerCase() })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setAuthError(data.error || "No se pudo enviar el código.");
      } else {
        setForgotMessage(
          data.message ||
            "Si el correo está registrado, enviamos un código de 6 dígitos. Revisá tu bandeja o Spam."
        );
        setForgotStep("verify");
      }
    } catch {
      setAuthError("Error al solicitar el código de recuperación.");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleForgotReset = async (e) => {
    e.preventDefault();
    setAuthError("");
    setForgotMessage("");
    setAuthLoading(true);
    try {
      const newPasswordHash = await sha256Hex(forgotNewPass);
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: forgotEmail.trim().toLowerCase(),
          code: forgotCode.trim(),
          newPasswordHash
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setAuthError(data.error || "No se pudo restablecer la contraseña.");
      } else {
        setForgotMessage("Contraseña actualizada con éxito. Ya podés iniciar sesión.");
        setForgotStep("request");
        setForgotCode("");
        setForgotNewPass("");
        setAuthMode("login");
        setLoginEmail(forgotEmail.trim().toLowerCase());
      }
    } catch {
      setAuthError("Error al restablecer la contraseña.");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = () => {
    setUser(null);
    setProfile(null);
    setIsAdmin(false);
    localStorage.removeItem("ec_user");
    localStorage.removeItem("ec_profile");
    localStorage.removeItem("ec_is_admin");
    localStorage.removeItem("ec_session_token");
    localStorage.removeItem("ec_admin_token");
    showToast("Sesión cerrada.");
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!profile?.id) return;
    setProfileSaving(true);
    setProfileMsg("");
    try {
      const updatedRows = await db.update("perfiles", profile.id, {
        nombre_piloto: profilePilotName.trim(),
        nacionalidad: profileNationality.trim(),
        provincia: profileProvince.trim(),
        telefono: profilePhone.trim(),
        equipo: profileTeam.trim(),
        steam_id: profileSteamId.trim(),
        updated_at: new Date().toISOString()
      });
      const updated = Array.isArray(updatedRows) ? updatedRows[0] : updatedRows;
      if (updated) {
        setProfile(updated);
        localStorage.setItem("ec_profile", JSON.stringify(updated));
      }
      setProfileMsg("Perfil actualizado correctamente.");
      await loadGlobalData();
    } catch (err) {
      setProfileMsg(err?.message || "Error al guardar el perfil.");
    } finally {
      setProfileSaving(false);
    }
  };

  const handleToggleOfficialPilot = async (pilotProfile) => {
    if (!isAdmin) return;
    const nextVal = Number(pilotProfile.es_oficial) === 1 ? 0 : 1;
    try {
      await db.update("perfiles", pilotProfile.id, { es_oficial: nextVal });
      showToast(
        nextVal === 1
          ? `${pilotProfile.nombre_piloto} marcado como piloto oficial.`
          : `${pilotProfile.nombre_piloto} quitado de oficiales.`
      );
      await loadGlobalData();
    } catch (err) {
      showToast(err?.message || "No se pudo actualizar estado de piloto.");
    }
  };

  const handleCreateTournament = async (e) => {
    e.preventDefault();
    if (!isAdmin || !newTournamentName.trim()) return;
    try {
      const created = await db.insert("campeonatos", {
        nombre: newTournamentName.trim(),
        descripcion: newTournamentDesc.trim(),
        activo: 1
      });
      setNewTournamentName("");
      setNewTournamentDesc("");
      if (created?.id) setSelectedTournamentId(String(created.id));
      showToast("Campeonato creado.");
      await loadGlobalData();
    } catch (err) {
      showToast(err?.message || "Error al crear campeonato.");
    }
  };

  const handleCreateTournamentDate = async (e) => {
    e.preventDefault();
    if (!isAdmin || !selectedTournamentId) return;
    try {
      const created = await db.insert("campeonato_fechas", {
        campeonato_id: selectedTournamentId,
        numero_fecha: Number(newDateNum) || tournamentDates.length + 1,
        titulo_fecha: newDateTitle.trim() || `Fecha ${newDateNum || tournamentDates.length + 1}`,
        fecha_programada: newDateScheduled || null,
        estado: "PROGRAMADA"
      });
      setNewDateNum("");
      setNewDateTitle("");
      setNewDateScheduled("");
      if (created?.id) setSelectedDateId(String(created.id));
      showToast("Fecha agregada al campeonato.");
      await loadGlobalData();
    } catch (err) {
      showToast(err?.message || "Error al agregar fecha.");
    }
  };

  const handleCreateEvent = async (e) => {
    e.preventDefault();
    if (!isAdmin || !newEventTitle.trim()) return;
    try {
      await db.insert("eventos", {
        titulo: newEventTitle.trim(),
        fecha: newEventDate.trim(),
        horario: newEventSchedule.trim(),
        categorias: newEventCats.trim(),
        modelos_autos: newEventCars.trim(),
        pais_origen: newEventCountry.trim(),
        archivado: 0
      });
      setNewEventTitle("");
      setNewEventDate("");
      setNewEventSchedule("");
      setNewEventCats("");
      setNewEventCars("");
      setNewEventCountry("");
      showToast("Evento publicado.");
      await loadGlobalData();
    } catch (err) {
      showToast(err?.message || "Error al publicar evento.");
    }
  };

  const handleRegisterToEvent = async (e) => {
    e.preventDefault();
    if (!profile?.nombre_piloto) {
      showToast("Iniciá sesión y configurá tu nombre de piloto para inscribirte.");
      return;
    }
    const targetEvId = regEventId || events[0]?.id;
    if (!targetEvId) return;
    try {
      await db.insert("inscripciones", {
        evento_id: targetEvId,
        nombre_piloto: profile.nombre_piloto,
        categoria_seleccionada: regCatChoice.trim(),
        auto_seleccionado: regCarChoice.trim(),
        pais_origen: profile.nacionalidad || "",
        steam_id: profile.steam_id || ""
      });
      setRegCarChoice("");
      setRegCatChoice("");
      showToast("Inscripción registrada.");
      await loadGlobalData();
    } catch (err) {
      showToast(err?.message || "Error al inscribirse.");
    }
  };

  const handleSetEventAttendance = async (eventId, estado) => {
    if (!profile?.nombre_piloto) {
      showToast("Iniciá sesión para marcar asistencia.");
      return;
    }
    try {
      const existing = eventAttendances.find(
        (a) =>
          String(a.evento_id) === String(eventId) &&
          normalizeStr(a.piloto_nombre) === normalizeStr(profile.nombre_piloto)
      );
      if (existing) {
        await db.update("asistencias_eventos", existing.id, { estado });
      } else {
        await db.insert("asistencias_eventos", {
          evento_id: eventId,
          piloto_nombre: profile.nombre_piloto,
          estado
        });
      }
      showToast(`Asistencia actualizada: ${estado}.`);
      await loadGlobalData();
    } catch (err) {
      showToast(err?.message || "No se pudo actualizar asistencia.");
    }
  };

  const handleCreateCalendarItem = async (e) => {
    e.preventDefault();
    if (!isAdmin || !newCalTitle.trim()) return;
    try {
      await db.insert("calendario", {
        titulo: newCalTitle.trim(),
        fecha: newCalDate.trim(),
        descripcion: newCalDesc.trim()
      });
      setNewCalTitle("");
      setNewCalDate("");
      setNewCalDesc("");
      showToast("Actividad agregada al calendario.");
      await loadGlobalData();
    } catch (err) {
      showToast(err?.message || "Error al agregar actividad.");
    }
  };

  const handleCreateHallOfFame = async (e) => {
    e.preventDefault();
    if (!isAdmin || !newHofName.trim()) return;
    try {
      await db.insert("salon_fama", {
        nombre: newHofName.trim(),
        nacionalidad: newHofNat.trim() || "Argentina",
        campeonatos: newHofChampionships.trim(),
        foto: newHofPhoto.trim()
      });
      setNewHofName("");
      setNewHofChampionships("");
      setNewHofPhoto("");
      showToast("Piloto agregado al Salón de la Fama.");
      await loadGlobalData();
    } catch (err) {
      showToast(err?.message || "Error al guardar en Salón de la Fama.");
    }
  };

  const handleSaveTeamConfig = async (e) => {
    e.preventDefault();
    if (!isAdmin) return;
    try {
      const existing = await db.select("configuracion_equipo");
      const rows = extractArray(existing);
      const payload = {
        instagram: editInstagram.trim(),
        discord: editDiscord.trim(),
        tiktok: editTiktok.trim(),
        historia_texto: editStory.trim(),
        inicio_badge: editBadge.trim(),
        inicio_titulo: editHeroTitle.trim(),
        updated_at: new Date().toISOString()
      };
      if (rows.length > 0 && rows[0].id) {
        await db.update("configuracion_equipo", rows[0].id, payload);
      } else {
        await db.insert("configuracion_equipo", payload);
      }
      showToast("Configuración del equipo guardada.");
      await loadGlobalData();
    } catch (err) {
      showToast(err?.message || "Error al guardar configuración.");
    }
  };

  const handleCreateNews = async (e) => {
    e.preventDefault();
    if (!isAdmin || !newNewsTitle.trim()) return;
    try {
      await db.insert("noticias", {
        titulo: newNewsTitle.trim(),
        fecha_texto: newNewsDateText.trim() || "NOVEDAD",
        resumen: newNewsSummary.trim(),
        contenido: newNewsContent.trim(),
        imagen_url: newNewsImage.trim(),
        orden: newsList.length + 1,
        activa: 1
      });
      setNewNewsTitle("");
      setNewNewsDateText("");
      setNewNewsSummary("");
      setNewNewsContent("");
      setNewNewsImage("");
      showToast("Noticia publicada en el carrusel.");
      await loadGlobalData();
    } catch (err) {
      showToast(err?.message || "Error al publicar noticia.");
    }
  };

  const standingsTable = useMemo(() => {
    if (!selectedTournamentId) return [];
    const dateIds = new Set(
      tournamentDates
        .filter((d) => String(d.campeonato_id) === String(selectedTournamentId))
        .map((d) => String(d.id))
    );
    const filtered = tournamentResults.filter(
      (r) => String(r.campeonato_id) === String(selectedTournamentId) || dateIds.has(String(r.fecha_id))
    );
    const map = {};
    filtered.forEach((row) => {
      const pilot = row.piloto_nombre || row.driverName || "Piloto";
      const key = normalizeStr(pilot) || pilot;
      const pts = Number(row.puntos_total ?? row.puntos ?? 0) || 0;
      if (!map[key]) {
        map[key] = { pilot, points: 0, wins: 0, podiums: 0 };
      }
      map[key].points += pts;
      if (Number(row.posicion_final ?? row.posicion) === 1) map[key].wins += 1;
      if (Number(row.posicion_final ?? row.posicion) <= 3) map[key].podiums += 1;
    });
    return Object.values(map).sort((a, b) => b.points - a.points);
  }, [selectedTournamentId, tournamentDates, tournamentResults]);

  const navItems = [
    { id: "inicio", label: "Inicio", icon: Flame },
    { id: "campeonatos", label: "Campeonatos", icon: Trophy },
    { id: "eventos", label: "Eventos", icon: Flag },
    { id: "calendario", label: "Calendario", icon: Calendar },
    { id: "livetiming", label: "Live Timing", icon: Radio },
    { id: "resultados", label: "Resultados", icon: FileText },
    { id: "rally", label: "Rally Server", icon: Car },
    { id: "pilotos", label: "Pilotos", icon: Users },
    { id: "salon", label: "Salón de la Fama", icon: Award },
    { id: "nosotros", label: "Nosotros", icon: Shield }
  ];

  const currentSlide = newsList[activeSlideIdx] || newsList[0] || DEFAULT_NEWS_SLIDES[0];

  return (
    <div className="min-h-screen bg-[#07090d] text-slate-100 flex flex-col">
      <header className="sticky top-0 z-40 bg-[#0b0f17]/95 backdrop-blur-md border-b border-slate-800/90">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setSection("inicio")}
            className="flex items-center gap-2.5 text-left group"
          >
            <div className="w-9 h-9 rounded-xl bg-amber-500 text-slate-950 font-black flex items-center justify-center text-sm shadow-lg shadow-amber-500/20">
              EC
            </div>
            <div>
              <div className="text-xs sm:text-sm font-black tracking-wider text-white group-hover:text-amber-300 transition">
                ESPÍNDOLA COMPETICIÓN
              </div>
              <div className="text-[10px] font-bold uppercase tracking-widest text-amber-400/90">
                SIMRACING & RALLY
              </div>
            </div>
          </button>

          <nav className="hidden xl:flex items-center gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSection(item.id)}
                  className={`px-2.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                    active
                      ? "bg-amber-500 text-slate-950 shadow"
                      : "text-slate-300 hover:bg-slate-800/80 hover:text-white"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            {user ? (
              <>
                <button
                  type="button"
                  onClick={() => setSection("perfil")}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition flex items-center gap-1.5 ${
                    section === "perfil"
                      ? "bg-amber-500 text-slate-950 border-amber-400"
                      : "bg-slate-900 text-slate-200 border-slate-700 hover:border-amber-400"
                  }`}
                >
                  <User className="w-3.5 h-3.5" />
                  <span className="max-w-[110px] truncate">
                    {profile?.nombre_piloto || user.email}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  title="Cerrar sesión"
                  className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-rose-400 transition"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setAuthError("");
                  setAuthMode("login");
                  setAuthModalOpen(true);
                }}
                className="px-3.5 py-2 rounded-xl text-xs font-extrabold bg-amber-500 text-slate-950 hover:bg-amber-400 transition"
              >
                Iniciar Sesión
              </button>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="xl:hidden p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-200"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="xl:hidden bg-[#0c1018] border-t border-slate-800 px-3 py-3 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSection(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-2 ${
                    active
                      ? "bg-amber-500 text-slate-950"
                      : "text-slate-300 hover:bg-slate-800"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </button>
              );
            })}
          </div>
        )}
      </header>

      {adminToast && (
        <div className="max-w-7xl mx-auto w-full px-3 sm:px-6 pt-3">
          <div className="bg-amber-500/15 border border-amber-400/50 text-amber-200 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold flex items-center justify-between">
            <span>{adminToast}</span>
            <button
              type="button"
              onClick={() => setAdminToast("")}
              className="text-xs text-amber-300 hover:text-white"
            >
              Cerrar
            </button>
          </div>
        </div>
      )}

      <main className="flex-1">
        {section === "inicio" && (
          <div className="max-w-7xl mx-auto px-3 sm:px-6 py-6 space-y-6">
            <div className="bg-gradient-to-br from-[#101622] via-[#0c1018] to-[#080b10] border border-slate-800/90 rounded-3xl p-6 sm:p-10 shadow-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wider bg-amber-500/15 text-amber-300 border border-amber-500/30 mb-3">
                <Sparkles className="w-3.5 h-3.5" />
                {teamConfig.inicio_badge || DEFAULT_TEAM_CONFIG.inicio_badge}
              </div>

              <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-white">
                {teamConfig.inicio_titulo || DEFAULT_TEAM_CONFIG.inicio_titulo}
              </h1>

              <p className="text-sm sm:text-base text-slate-300 max-w-2xl mt-3 leading-relaxed">
                {teamConfig.historia_texto || DEFAULT_TEAM_CONFIG.historia_texto}
              </p>

              <div className="flex flex-wrap items-center gap-3 mt-6">
                <button
                  type="button"
                  onClick={() => setSection("livetiming")}
                  className="px-4 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold bg-amber-500 text-slate-950 hover:bg-amber-400 transition flex items-center gap-2"
                >
                  <Radio className="w-4 h-4" />
                  Ir al Live Timing
                </button>
                <button
                  type="button"
                  onClick={() => setSection("campeonatos")}
                  className="px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-slate-900 text-white hover:bg-slate-800 border border-slate-700 transition flex items-center gap-2"
                >
                  <Trophy className="w-4 h-4 text-amber-400" />
                  Ver Campeonatos
                </button>
              </div>
            </div>

            {currentSlide && (
              <div className="bg-[#0d1118] border border-slate-800/90 rounded-2xl p-5 sm:p-6 space-y-4 shadow-xl">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
                    {currentSlide.fecha_texto || "NOVEDAD"}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {newsList.map((sl, idx) => (
                      <button
                        key={sl.id || idx}
                        type="button"
                        onClick={() => setActiveSlideIdx(idx)}
                        className={`h-2 rounded-full transition-all ${
                          idx === activeSlideIdx ? "w-6 bg-amber-400" : "w-2 bg-slate-700"
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <h2 className="text-xl sm:text-2xl font-black text-white">
                    {currentSlide.titulo}
                  </h2>
                  {currentSlide.resumen && (
                    <p className="text-sm text-amber-200/90 font-medium mt-1">
                      {currentSlide.resumen}
                    </p>
                  )}
                  {currentSlide.contenido && (
                    <p className="text-xs sm:text-sm text-slate-400 mt-2 leading-relaxed">
                      {currentSlide.contenido}
                    </p>
                  )}
                </div>
              </div>
            )}

            {isAdmin && (
              <div className="bg-[#0d1118] border border-amber-500/30 rounded-2xl p-5 space-y-3">
                <h3 className="text-sm font-extrabold uppercase tracking-wider text-amber-300">
                  Publicar Noticia en Carrusel (Admin)
                </h3>
                <form onSubmit={handleCreateNews} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <input
                    type="text"
                    value={newNewsTitle}
                    onChange={(e) => setNewNewsTitle(e.target.value)}
                    placeholder="Título de la noticia"
                    className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                  />
                  <input
                    type="text"
                    value={newNewsDateText}
                    onChange={(e) => setNewNewsDateText(e.target.value)}
                    placeholder="Etiqueta / Fecha"
                    className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                  />
                  <input
                    type="text"
                    value={newNewsSummary}
                    onChange={(e) => setNewNewsSummary(e.target.value)}
                    placeholder="Resumen breve"
                    className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                  />
                  <button
                    type="submit"
                    className="bg-amber-500 text-slate-950 font-extrabold text-xs rounded-xl px-4 py-2 hover:bg-amber-400 transition"
                  >
                    Publicar Noticia
                  </button>
                </form>
              </div>
            )}
          </div>
        )}

        {section === "campeonatos" && (
          <div className="max-w-7xl mx-auto px-3 sm:px-6 py-6 space-y-6">
            <div className="bg-[#0d1118] border border-slate-800/90 rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-2xl font-black text-white flex items-center gap-2">
                    <Trophy className="w-6 h-6 text-amber-400" />
                    Campeonatos y Posiciones
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
                    Consultá las tablas acumuladas de cada torneo y administrá fechas.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={selectedTournamentId}
                    onChange={(e) => setSelectedTournamentId(e.target.value)}
                    className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs sm:text-sm text-white"
                  >
                    {tournaments.length === 0 && <option value="">Sin campeonatos</option>}
                    {tournaments.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.nombre || t.titulo || `Campeonato ${t.id}`}
                      </option>
                    ))}
                  </select>

                  <select
                    value={selectedDateId}
                    onChange={(e) => setSelectedDateId(e.target.value)}
                    className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs sm:text-sm text-white"
                  >
                    {tournamentDates
                      .filter((d) => String(d.campeonato_id) === String(selectedTournamentId))
                      .map((d, i) => (
                        <option key={d.id} value={d.id}>
                          Fecha {d.numero_fecha || d.orden || i + 1}
                          {d.titulo_fecha || d.nombre ? ` - ${d.titulo_fecha || d.nombre}` : ""}
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              {isAdmin && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-4 border-t border-slate-800">
                  <form onSubmit={handleCreateTournament} className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 space-y-2.5">
                    <div className="text-xs font-extrabold uppercase text-amber-300">
                      Crear Nuevo Campeonato
                    </div>
                    <input
                      type="text"
                      value={newTournamentName}
                      onChange={(e) => setNewTournamentName(e.target.value)}
                      placeholder="Nombre del campeonato"
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                    />
                    <input
                      type="text"
                      value={newTournamentDesc}
                      onChange={(e) => setNewTournamentDesc(e.target.value)}
                      placeholder="Descripción opcional"
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-xl text-xs font-extrabold bg-amber-500 text-slate-950 hover:bg-amber-400"
                    >
                      Crear Campeonato
                    </button>
                  </form>

                  <form onSubmit={handleCreateTournamentDate} className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 space-y-2.5">
                    <div className="text-xs font-extrabold uppercase text-amber-300">
                      Agregar Fecha al Campeonato Seleccionado
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <input
                        type="number"
                        value={newDateNum}
                        onChange={(e) => setNewDateNum(e.target.value)}
                        placeholder="N°"
                        className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                      />
                      <input
                        type="text"
                        value={newDateTitle}
                        onChange={(e) => setNewDateTitle(e.target.value)}
                        placeholder="Título de fecha"
                        className="col-span-2 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                      />
                    </div>
                    <input
                      type="text"
                      value={newDateScheduled}
                      onChange={(e) => setNewDateScheduled(e.target.value)}
                      placeholder="Fecha programada (ej: 2026-12-10)"
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-xl text-xs font-extrabold bg-emerald-500 text-slate-950 hover:bg-emerald-400"
                    >
                      Agregar Fecha
                    </button>
                  </form>
                </div>
              )}

              <div className="overflow-x-auto pt-2">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead>
                    <tr className="bg-slate-900/90 border-b border-slate-800 text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                      <th className="py-2.5 px-3">Pos</th>
                      <th className="py-2.5 px-3">Piloto</th>
                      <th className="py-2.5 px-3 text-center">Victorias</th>
                      <th className="py-2.5 px-3 text-center">Podios</th>
                      <th className="py-2.5 px-3 text-right">Puntos</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {standingsTable.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-8 text-center text-slate-400">
                          No hay puntos registrados para este campeonato todavía.
                        </td>
                      </tr>
                    ) : (
                      standingsTable.map((row, idx) => (
                        <tr key={row.pilot + idx} className="hover:bg-slate-900/50">
                          <td className="py-2.5 px-3 font-mono font-black text-amber-400">
                            {idx + 1}
                          </td>
                          <td className="py-2.5 px-3 font-bold text-white">{row.pilot}</td>
                          <td className="py-2.5 px-3 text-center font-mono text-emerald-300">
                            {row.wins}
                          </td>
                          <td className="py-2.5 px-3 text-center font-mono text-sky-300">
                            {row.podiums}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono font-black text-amber-300">
                            {row.points}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {section === "eventos" && (
          <div className="max-w-7xl mx-auto px-3 sm:px-6 py-6 space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 space-y-4">
                <div className="bg-[#0d1118] border border-slate-800/90 rounded-2xl p-5">
                  <h1 className="text-2xl font-black text-white flex items-center gap-2">
                    <Flag className="w-6 h-6 text-amber-400" />
                    Eventos Especiales y Carreras
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
                    Confirmá tu asistencia o inscribite en los eventos programados.
                  </p>
                </div>

                {events.length === 0 ? (
                  <div className="bg-[#0d1118] border border-slate-800 rounded-2xl p-8 text-center text-slate-400 text-sm">
                    No hay eventos activos en este momento.
                  </div>
                ) : (
                  events.map((ev) => {
                    const evRegs = registrations.filter((r) => String(r.evento_id) === String(ev.id));
                    const myAtt = eventAttendances.find(
                      (a) =>
                        String(a.evento_id) === String(ev.id) &&
                        normalizeStr(a.piloto_nombre) === normalizeStr(profile?.nombre_piloto)
                    );
                    return (
                      <div
                        key={ev.id}
                        className="bg-[#0d1118] border border-slate-800/90 rounded-2xl p-5 space-y-3"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <h2 className="text-lg font-black text-white">{ev.titulo}</h2>
                            <p className="text-xs text-slate-400 mt-0.5">
                              {ev.fecha || "Fecha por confirmar"} {ev.horario ? `• ${ev.horario}` : ""}
                            </p>
                          </div>
                          <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-slate-800 text-amber-300">
                            {evRegs.length} inscriptos
                          </span>
                        </div>

                        {(ev.categorias || ev.modelos_autos || ev.pais_origen) && (
                          <div className="text-xs text-slate-300 space-y-1">
                            {ev.categorias && <div>Categorías: {ev.categorias}</div>}
                            {ev.modelos_autos && <div>Autos: {ev.modelos_autos}</div>}
                            {ev.pais_origen && <div>País / Región: {ev.pais_origen}</div>}
                          </div>
                        )}

                        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-800/80">
                          <span className="text-xs text-slate-400 mr-1">Tu asistencia:</span>
                          {["CONFIRMO", "DUDA", "NO ASISTO"].map((st) => (
                            <button
                              key={st}
                              type="button"
                              onClick={() => handleSetEventAttendance(ev.id, st)}
                              className={`px-3 py-1 rounded-lg text-xs font-bold transition ${
                                myAtt?.estado === st
                                  ? "bg-amber-500 text-slate-950"
                                  : "bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-700"
                              }`}
                            >
                              {st}
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <div className="lg:col-span-5 space-y-5">
                <form
                  onSubmit={handleRegisterToEvent}
                  className="bg-[#0d1118] border border-slate-800/90 rounded-2xl p-5 space-y-3"
                >
                  <h3 className="text-base font-black text-white flex items-center gap-2">
                    <UserPlus className="w-4 h-4 text-amber-400" />
                    Inscribirse a un Evento
                  </h3>
                  <select
                    value={regEventId}
                    onChange={(e) => setRegEventId(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                  >
                    {events.map((ev) => (
                      <option key={ev.id} value={ev.id}>
                        {ev.titulo}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={regCatChoice}
                    onChange={(e) => setRegCatChoice(e.target.value)}
                    placeholder="Categoría / Clase"
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                  />
                  <input
                    type="text"
                    value={regCarChoice}
                    onChange={(e) => setRegCarChoice(e.target.value)}
                    placeholder="Auto / Vehículo"
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                  />
                  <button
                    type="submit"
                    className="w-full py-2 rounded-xl text-xs font-extrabold bg-amber-500 text-slate-950 hover:bg-amber-400 transition"
                  >
                    Confirmar Inscripción
                  </button>
                </form>

                {isAdmin && (
                  <form
                    onSubmit={handleCreateEvent}
                    className="bg-[#0d1118] border border-amber-500/30 rounded-2xl p-5 space-y-2.5"
                  >
                    <h3 className="text-sm font-extrabold uppercase text-amber-300">
                      Nuevo Evento (Admin)
                    </h3>
                    <input
                      type="text"
                      value={newEventTitle}
                      onChange={(e) => setNewEventTitle(e.target.value)}
                      placeholder="Título del evento"
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={newEventDate}
                        onChange={(e) => setNewEventDate(e.target.value)}
                        placeholder="Fecha"
                        className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                      />
                      <input
                        type="text"
                        value={newEventSchedule}
                        onChange={(e) => setNewEventSchedule(e.target.value)}
                        placeholder="Horario"
                        className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                      />
                    </div>
                    <input
                      type="text"
                      value={newEventCats}
                      onChange={(e) => setNewEventCats(e.target.value)}
                      placeholder="Categorías"
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                    />
                    <input
                      type="text"
                      value={newEventCars}
                      onChange={(e) => setNewEventCars(e.target.value)}
                      placeholder="Modelos de autos"
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                    />
                    <button
                      type="submit"
                      className="w-full py-2 rounded-xl text-xs font-extrabold bg-emerald-500 text-slate-950 hover:bg-emerald-400 transition"
                    >
                      Publicar Evento
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        )}

        {section === "calendario" && (
          <div className="max-w-7xl mx-auto px-3 sm:px-6 py-6 space-y-6">
            <div className="bg-[#0d1118] border border-slate-800/90 rounded-2xl p-5 sm:p-6 space-y-4">
              <h1 className="text-2xl font-black text-white flex items-center gap-2">
                <Calendar className="w-6 h-6 text-amber-400" />
                Calendario de Actividades
              </h1>

              {isAdmin && (
                <form
                  onSubmit={handleCreateCalendarItem}
                  className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 bg-slate-900/60 border border-slate-800 rounded-xl p-4"
                >
                  <input
                    type="text"
                    value={newCalTitle}
                    onChange={(e) => setNewCalTitle(e.target.value)}
                    placeholder="Actividad / Fecha"
                    className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                  />
                  <input
                    type="text"
                    value={newCalDate}
                    onChange={(e) => setNewCalDate(e.target.value)}
                    placeholder="Fecha (ej: 2026-12-15)"
                    className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                  />
                  <input
                    type="text"
                    value={newCalDesc}
                    onChange={(e) => setNewCalDesc(e.target.value)}
                    placeholder="Descripción"
                    className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                  />
                  <button
                    type="submit"
                    className="bg-amber-500 text-slate-950 font-extrabold text-xs rounded-xl px-4 py-2 hover:bg-amber-400"
                  >
                    Agregar al Calendario
                  </button>
                </form>
              )}

              <div className="space-y-3">
                {calendarItems.length === 0 ? (
                  <div className="text-sm text-slate-400 py-6 text-center">
                    No hay actividades cargadas en el calendario.
                  </div>
                ) : (
                  calendarItems.map((item) => (
                    <div
                      key={item.id}
                      className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div>
                        <div className="text-xs font-bold text-amber-400">{item.fecha || "Fecha"}</div>
                        <div className="text-base font-extrabold text-white">{item.titulo}</div>
                        {item.descripcion && (
                          <div className="text-xs text-slate-400 mt-0.5">{item.descripcion}</div>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {section === "livetiming" && (
          <LiveTiming profile={profile} isAdmin={isAdmin} user={user} />
        )}

        {section === "resultados" && (
          <Resultados profile={profile} isAdmin={isAdmin} user={user} />
        )}

        {section === "rally" && (
          <ResultadoRallyServer profile={profile} isAdmin={isAdmin} user={user} />
        )}

        {section === "pilotos" && (
          <div className="max-w-7xl mx-auto px-3 sm:px-6 py-6 space-y-6">
            <div className="bg-[#0d1118] border border-slate-800/90 rounded-2xl p-5 sm:p-6 space-y-4">
              <h1 className="text-2xl font-black text-white flex items-center gap-2">
                <Users className="w-6 h-6 text-amber-400" />
                Roster de Pilotos
              </h1>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {allProfiles.map((p) => {
                  const official = Number(p.es_oficial) === 1 || p.es_oficial === true;
                  return (
                    <div
                      key={p.id}
                      className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="text-sm font-extrabold text-white">
                            {p.nombre_piloto || "Piloto"}
                          </h3>
                          <p className="text-xs text-slate-400">
                            {p.nacionalidad || "Argentina"}
                            {p.provincia ? ` • ${p.provincia}` : ""}
                          </p>
                        </div>
                        {official && (
                          <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                            OFICIAL
                          </span>
                        )}
                      </div>

                      {p.equipo && (
                        <div className="text-xs text-slate-300">Equipo: {p.equipo}</div>
                      )}

                      {isAdmin && (
                        <div className="pt-2 border-t border-slate-800 flex justify-end">
                          <button
                            type="button"
                            onClick={() => handleToggleOfficialPilot(p)}
                            className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-slate-800 text-amber-300 hover:bg-slate-700"
                          >
                            {official ? "Quitar Oficial" : "Marcar Oficial"}
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {section === "salon" && (
          <div className="max-w-7xl mx-auto px-3 sm:px-6 py-6 space-y-6">
            <div className="bg-[#0d1118] border border-slate-800/90 rounded-2xl p-5 sm:p-6 space-y-4">
              <h1 className="text-2xl font-black text-white flex items-center gap-2">
                <Award className="w-6 h-6 text-amber-400" />
                Salón de la Fama
              </h1>

              {isAdmin && (
                <form
                  onSubmit={handleCreateHallOfFame}
                  className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 bg-slate-900/60 border border-slate-800 rounded-xl p-4"
                >
                  <input
                    type="text"
                    value={newHofName}
                    onChange={(e) => setNewHofName(e.target.value)}
                    placeholder="Nombre del campeón"
                    className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                  />
                  <input
                    type="text"
                    value={newHofNat}
                    onChange={(e) => setNewHofNat(e.target.value)}
                    placeholder="Nacionalidad"
                    className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                  />
                  <input
                    type="text"
                    value={newHofChampionships}
                    onChange={(e) => setNewHofChampionships(e.target.value)}
                    placeholder="Títulos / Campeonatos"
                    className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                  />
                  <button
                    type="submit"
                    className="bg-amber-500 text-slate-950 font-extrabold text-xs rounded-xl px-4 py-2 hover:bg-amber-400"
                  >
                    Agregar al Salón
                  </button>
                </form>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {hallOfFame.map((item) => (
                  <div
                    key={item.id}
                    className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 space-y-1.5"
                  >
                    <div className="text-base font-black text-amber-300">{item.nombre}</div>
                    <div className="text-xs text-slate-400">{item.nacionalidad || "Argentina"}</div>
                    {item.campeonatos && (
                      <div className="text-xs text-slate-200 font-semibold pt-1">
                        {item.campeonatos}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {section === "nosotros" && (
          <div className="max-w-5xl mx-auto px-3 sm:px-6 py-6 space-y-6">
            <div className="bg-[#0d1118] border border-slate-800/90 rounded-2xl p-6 space-y-4">
              <h1 className="text-2xl font-black text-white flex items-center gap-2">
                <Shield className="w-6 h-6 text-amber-400" />
                Sobre Espíndola Competición
              </h1>
              <p className="text-sm text-slate-300 leading-relaxed">
                {teamConfig.historia_texto || DEFAULT_TEAM_CONFIG.historia_texto}
              </p>

              <div className="flex flex-wrap gap-3 pt-2">
                {teamConfig.instagram && (
                  <a
                    href={teamConfig.instagram}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-900 border border-slate-700 text-amber-300 hover:border-amber-400"
                  >
                    Instagram
                  </a>
                )}
                {teamConfig.discord && (
                  <a
                    href={teamConfig.discord}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-900 border border-slate-700 text-indigo-300 hover:border-indigo-400"
                  >
                    Discord
                  </a>
                )}
                {teamConfig.tiktok && (
                  <a
                    href={teamConfig.tiktok}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-900 border border-slate-700 text-emerald-300 hover:border-emerald-400"
                  >
                    TikTok
                  </a>
                )}
              </div>
            </div>

            {isAdmin && (
              <form
                onSubmit={handleSaveTeamConfig}
                className="bg-[#0d1118] border border-amber-500/30 rounded-2xl p-6 space-y-3"
              >
                <h2 className="text-sm font-extrabold uppercase text-amber-300">
                  Editar Configuración del Equipo (Admin)
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={editBadge}
                    onChange={(e) => setEditBadge(e.target.value)}
                    placeholder="Badge de inicio"
                    className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                  />
                  <input
                    type="text"
                    value={editHeroTitle}
                    onChange={(e) => setEditHeroTitle(e.target.value)}
                    placeholder="Título principal"
                    className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                  />
                  <input
                    type="text"
                    value={editInstagram}
                    onChange={(e) => setEditInstagram(e.target.value)}
                    placeholder="URL Instagram"
                    className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                  />
                  <input
                    type="text"
                    value={editDiscord}
                    onChange={(e) => setEditDiscord(e.target.value)}
                    placeholder="URL Discord"
                    className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
                <textarea
                  rows={4}
                  value={editStory}
                  onChange={(e) => setEditStory(e.target.value)}
                  placeholder="Historia / presentación del equipo"
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl text-xs font-extrabold bg-amber-500 text-slate-950 hover:bg-amber-400"
                >
                  Guardar Configuración
                </button>
              </form>
            )}
          </div>
        )}

        {section === "perfil" && (
          <div className="max-w-3xl mx-auto px-3 sm:px-6 py-6">
            <div className="bg-[#0d1118] border border-slate-800/90 rounded-2xl p-6 space-y-4">
              <h1 className="text-2xl font-black text-white">Perfil de Piloto</h1>
              {!profile ? (
                <div className="text-sm text-slate-400">
                  Iniciá sesión para ver y editar tu perfil de piloto.
                </div>
              ) : (
                <form onSubmit={handleSaveProfile} className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 mb-1">
                        Nombre de Piloto
                      </label>
                      <input
                        type="text"
                        value={profilePilotName}
                        onChange={(e) => setProfilePilotName(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 mb-1">
                        Equipo
                      </label>
                      <input
                        type="text"
                        value={profileTeam}
                        onChange={(e) => setProfileTeam(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 mb-1">
                        Nacionalidad
                      </label>
                      <input
                        type="text"
                        value={profileNationality}
                        onChange={(e) => setProfileNationality(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 mb-1">
                        Provincia
                      </label>
                      <input
                        type="text"
                        value={profileProvince}
                        onChange={(e) => setProfileProvince(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 mb-1">
                        Teléfono
                      </label>
                      <input
                        type="text"
                        value={profilePhone}
                        onChange={(e) => setProfilePhone(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 mb-1">
                        Steam ID
                      </label>
                      <input
                        type="text"
                        value={profileSteamId}
                        onChange={(e) => setProfileSteamId(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                      />
                    </div>
                  </div>

                  {profileMsg && (
                    <div className="text-xs font-semibold text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 px-3 py-2 rounded-xl">
                      {profileMsg}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={profileSaving}
                    className="px-4 py-2 rounded-xl text-xs font-extrabold bg-amber-500 text-slate-950 hover:bg-amber-400 disabled:opacity-50"
                  >
                    {profileSaving ? "Guardando..." : "Guardar Perfil"}
                  </button>
                </form>
              )}
            </div>
          </div>
        )}
      </main>

      {authModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#0e131d] border border-slate-700 rounded-2xl w-full max-w-md p-6 space-y-4 my-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode("login");
                    setAuthError("");
                  }}
                  className={`px-3 py-1 rounded-lg text-xs font-extrabold ${
                    authMode === "login"
                      ? "bg-amber-500 text-slate-950"
                      : "bg-slate-800 text-slate-300"
                  }`}
                >
                  Ingresar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode("register");
                    setAuthError("");
                  }}
                  className={`px-3 py-1 rounded-lg text-xs font-extrabold ${
                    authMode === "register"
                      ? "bg-amber-500 text-slate-950"
                      : "bg-slate-800 text-slate-300"
                  }`}
                >
                  Registrarse
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode("forgot");
                    setAuthError("");
                    setForgotMessage("");
                  }}
                  className={`px-3 py-1 rounded-lg text-xs font-extrabold ${
                    authMode === "forgot"
                      ? "bg-amber-500 text-slate-950"
                      : "bg-slate-800 text-slate-300"
                  }`}
                >
                  Recuperar
                </button>
              </div>

              <button
                type="button"
                onClick={() => setAuthModalOpen(false)}
                className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {authError && (
              <div className="text-xs font-semibold text-rose-300 bg-rose-500/15 border border-rose-500/40 px-3 py-2 rounded-xl">
                {authError}
              </div>
            )}

            {forgotMessage && (
              <div className="text-xs font-semibold text-emerald-300 bg-emerald-500/15 border border-emerald-500/40 px-3 py-2 rounded-xl">
                {forgotMessage}
              </div>
            )}

            {authMode === "login" && (
              <form onSubmit={handleLoginSubmit} className="space-y-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 mb-1">
                    Correo electrónico
                  </label>
                  <input
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="piloto@correo.com"
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 mb-1">
                    Contraseña
                  </label>
                  <div className="relative">
                    <input
                      type={showLoginPass ? "text" : "password"}
                      required
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 pr-9 text-xs text-white"
                    />
                    <button
                      type="button"
                      onClick={() => setShowLoginPass((prev) => !prev)}
                      className="text-slate-400 hover:text-white absolute right-2.5 top-1/2 -translate-y-1/2"
                    >
                      {showLoginPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full py-2.5 rounded-xl text-xs font-extrabold bg-amber-500 text-slate-950 hover:bg-amber-400 disabled:opacity-50"
                >
                  {authLoading ? "Ingresando..." : "Iniciar Sesión"}
                </button>
              </form>
            )}

            {authMode === "register" && (
              <form onSubmit={handleRegisterSubmit} className="space-y-2.5">
                <input
                  type="text"
                  required
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  placeholder="Nombre de piloto"
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                />
                <input
                  type="email"
                  required
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  placeholder="Correo electrónico"
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                />
                <input
                  type="password"
                  required
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  placeholder="Contraseña (mín. 6 caracteres)"
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={regNationality}
                    onChange={(e) => setRegNationality(e.target.value)}
                    placeholder="Nacionalidad"
                    className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                  />
                  <input
                    type="text"
                    value={regProvince}
                    onChange={(e) => setRegProvince(e.target.value)}
                    placeholder="Provincia"
                    className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
                <input
                  type="text"
                  value={regTeam}
                  onChange={(e) => setRegTeam(e.target.value)}
                  placeholder="Equipo (opcional)"
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                />
                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full py-2.5 rounded-xl text-xs font-extrabold bg-emerald-500 text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
                >
                  {authLoading ? "Creando cuenta..." : "Crear Cuenta"}
                </button>
              </form>
            )}

            {authMode === "forgot" && (
              <>
                {forgotStep === "request" ? (
                  <form onSubmit={handleForgotRequest} className="space-y-3">
                    <input
                      type="email"
                      required
                      value={forgotEmail}
                      onChange={(e) => setForgotEmail(e.target.value)}
                      placeholder="Tu correo registrado"
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                    />
                    <button
                      type="submit"
                      disabled={authLoading}
                      className="w-full py-2.5 rounded-xl text-xs font-extrabold bg-amber-500 text-slate-950 hover:bg-amber-400 disabled:opacity-50"
                    >
                      {authLoading ? "Enviando código..." : "Enviar Código de 6 Dígitos"}
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleForgotReset} className="space-y-3">
                    <input
                      type="text"
                      required
                      maxLength={6}
                      value={forgotCode}
                      onChange={(e) => setForgotCode(e.target.value)}
                      placeholder="Código de 6 dígitos"
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs font-mono text-white"
                    />
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={forgotNewPass}
                      onChange={(e) => setForgotNewPass(e.target.value)}
                      placeholder="Nueva contraseña (mín. 6 caracteres)"
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                    />
                    <button
                      type="submit"
                      disabled={authLoading}
                      className="w-full py-2.5 rounded-xl text-xs font-extrabold bg-emerald-500 text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
                    >
                      {authLoading ? "Restableciendo..." : "Restablecer Contraseña"}
                    </button>
                  </form>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}