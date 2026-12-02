import { useState, useEffect, useRef } from "react";
import { db } from "./api";
import {
  Activity,
  Radio,
  Car,
  Trophy,
  AlertTriangle,
  WifiOff,
  CheckCircle2,
  Clock,
  Flag,
  Layers,
  ShieldAlert,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Plus,
  Trash2,
  Edit3,
  Save,
  X,
  Calendar,
  Award,
  Zap,
  Filter
} from "lucide-react";

const normalize = (str) => {
  if (!str) return "";
  return String(str)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "")
    .trim();
};

const extractRows = (data) => {
  if (!data) return [];
  if (Array.isArray(data)) return data;
  if (Array.isArray(data.rows)) return data.rows;
  if (Array.isArray(data.data)) return data.data;
  if (Array.isArray(data.drivers)) return data.drivers;
  if (Array.isArray(data.leaderboard)) return data.leaderboard;
  if (Array.isArray(data.standings)) return data.standings;
  if (Array.isArray(data.results)) return data.results;
  if (Array.isArray(data.cars)) return data.cars;
  if (typeof data === "object") {
    const foundArray = Object.values(data).find((v) => Array.isArray(v));
    if (foundArray) return foundArray;
  }
  return [];
};

const parseLapMs = (val) => {
  if (val === null || val === undefined || val === "") return null;
  if (typeof val === "number") {
    if (!Number.isFinite(val) || val <= 0) return null;
    if (val > 10000) return val;
    return val * 1000;
  }
  const s = String(val).trim();
  if (!s || s === "-" || s.toLowerCase() === "null" || s.toLowerCase() === "nan") return null;

  if (s.includes(":")) {
    const parts = s.split(":").map((p) => p.trim());
    if (parts.length === 2) {
      const mins = parseFloat(parts[0]);
      const secs = parseFloat(parts[1]);
      if (!Number.isNaN(mins) && !Number.isNaN(secs)) {
        const ms = (mins * 60 + secs) * 1000;
        return ms > 0 ? ms : null;
      }
    } else if (parts.length === 3) {
      const hrs = parseFloat(parts[0]);
      const mins = parseFloat(parts[1]);
      const secs = parseFloat(parts[2]);
      if (!Number.isNaN(hrs) && !Number.isNaN(mins) && !Number.isNaN(secs)) {
        const ms = (hrs * 3600 + mins * 60 + secs) * 1000;
        return ms > 0 ? ms : null;
      }
    }
  }

  const num = parseFloat(s.replace(",", "."));
  if (Number.isNaN(num) || num <= 0) return null;
  return num > 10000 ? num : num * 1000;
};

const formatLapTime = (ms) => {
  if (!ms || !Number.isFinite(ms) || ms <= 0) return "--:--.---";
  const totalMs = Math.round(ms);
  const minutes = Math.floor(totalMs / 60000);
  const seconds = Math.floor((totalMs % 60000) / 1000);
  const millis = totalMs % 1000;
  const mm = String(minutes).padStart(2, "0");
  const ss = String(seconds).padStart(2, "0");
  const mmm = String(millis).padStart(3, "0");
  return `${mm}:${ss}.${mmm}`;
};

const formatGap = (ms) => {
  if (ms === null || ms === undefined || !Number.isFinite(ms) || ms <= 0) return "—";
  const secs = ms / 1000;
  if (secs < 60) return `+${secs.toFixed(3)}s`;
  const mins = Math.floor(secs / 60);
  const rem = (secs % 60).toFixed(3).padStart(6, "0");
  return `+${mins}:${rem}`;
};

const getDriverName = (row) =>
  row.driverName ||
  row.driver_name ||
  row.pilotName ||
  row.pilot_name ||
  row.nombre_piloto ||
  row.piloto ||
  row.name ||
  row.player ||
  row.driver ||
  "Piloto";

const getCarName = (row) =>
  row.carName ||
  row.car_name ||
  row.carModel ||
  row.car_model ||
  row.auto ||
  row.vehiculo ||
  row.vehicle ||
  row.car ||
  "";

const getNationality = (row) =>
  row.nationality ||
  row.country ||
  row.pais ||
  row.flag ||
  row.nation ||
  "";

const getPos = (row, fallbackIdx) => {
  const raw =
    row.pos ??
    row.position ??
    row.rank ??
    row.puesto ??
    row.posicion;
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? n : fallbackIdx + 1;
};

const getLaps = (row) => {
  const raw = row.laps ?? row.lapCount ?? row.lap_count ?? row.vueltas ?? row.completedLaps;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 ? n : 0;
};

const getBestLapMs = (row) =>
  parseLapMs(
    row.bestLap ??
      row.best_lap ??
      row.bestLapTime ??
      row.best_lap_time ??
      row.mejorVuelta ??
      row.mejor_vuelta ??
      row.best
  );

const getLastLapMs = (row) =>
  parseLapMs(
    row.lastLap ??
      row.last_lap ??
      row.lastLapTime ??
      row.last_lap_time ??
      row.ultimaVuelta ??
      row.ultima_vuelta ??
      row.last
  );

const getSector1 = (row) =>
  row.s1 ?? row.sector1 ?? row.sector_1 ?? row.split1 ?? row.t1 ?? null;

const getSector2 = (row) =>
  row.s2 ?? row.sector2 ?? row.sector_2 ?? row.split2 ?? row.t2 ?? null;

const getSector3 = (row) =>
  row.s3 ?? row.sector3 ?? row.sector_3 ?? row.split3 ?? row.t3 ?? null;

const getPits = (row) => {
  const raw = row.pits ?? row.pitCount ?? row.pit_count ?? row.pitStops ?? row.pit_stops ?? row.boxes;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 ? n : 0;
};

const getInPit = (row) =>
  Boolean(row.inPit ?? row.in_pit ?? row.inPits ?? row.in_pits ?? row.isInPit ?? false);

const getConnected = (row) => {
  if (row.connected === false || row.isConnected === false || row.online === false) return false;
  return true;
};

const getSessionType = (meta, rows) => {
  const raw =
    meta?.sessionType ||
    meta?.session_type ||
    meta?.session ||
    meta?.type ||
    meta?.mode ||
    rows?.[0]?.sessionType ||
    rows?.[0]?.session_type ||
    "";
  const s = String(raw).toLowerCase();
  if (s.includes("qual") || s.includes("clasif")) return "CLASIFICACIÓN";
  if (s.includes("prac") || s.includes("entren") || s.includes("free")) return "PRÁCTICA";
  if (s.includes("race") || s.includes("carr") || s.includes("final")) return "CARRERA";
  return raw ? String(raw).toUpperCase() : "SESIÓN EN VIVO";
};

const getTrackName = (meta, rows) =>
  meta?.track ||
  meta?.trackName ||
  meta?.track_name ||
  meta?.circuit ||
  meta?.circuitName ||
  meta?.circuit_name ||
  meta?.pista ||
  rows?.[0]?.track ||
  rows?.[0]?.trackName ||
  rows?.[0]?.circuit ||
  "Circuito / Tramo";

const getServerName = (meta, rows) =>
  meta?.serverName ||
  meta?.server_name ||
  meta?.server ||
  meta?.roomName ||
  rows?.[0]?.serverName ||
  rows?.[0]?.server_name ||
  "ESPÍNDOLA COMPETICIÓN SERVER";

const getSessionStatus = (meta, rows, isOnline) => {
  if (!isOnline) return "OFFLINE";
  const raw = String(
    meta?.status || meta?.state || meta?.sessionStatus || meta?.phase || ""
  ).toLowerCase();
  if (raw.includes("finish") || raw.includes("end") || raw.includes("finaliz")) return "FINALIZADA";
  if (raw.includes("wait") || raw.includes("lobb") || raw.includes("esper")) return "EN ESPERA";
  if (rows.length > 0) return "EN CURSO";
  return "EN VIVO";
};

const getFlag = (meta) => {
  const raw = String(meta?.flag || meta?.flagState || meta?.flag_state || "").toLowerCase();
  if (raw.includes("red") || raw.includes("roja")) return { label: "BANDERA ROJA", color: "red" };
  if (raw.includes("yellow") || raw.includes("amarilla") || raw.includes("sc") || raw.includes("safety"))
    return { label: "BANDERA AMARILLA", color: "yellow" };
  if (raw.includes("check") || raw.includes("cuadros")) return { label: "CUADROS", color: "white" };
  return { label: "BANDERA VERDE", color: "green" };
};

const getWeather = (meta) => {
  const temp =
    meta?.ambientTemp ??
    meta?.ambient_temp ??
    meta?.airTemp ??
    meta?.air_temp ??
    meta?.temp ??
    null;
  const road =
    meta?.roadTemp ??
    meta?.road_temp ??
    meta?.trackTemp ??
    meta?.track_temp ??
    null;
  const cond =
    meta?.weather ||
    meta?.weatherCondition ||
    meta?.weather_condition ||
    meta?.clima ||
    "";
  return { temp, road, cond };
};

const getTimeLeft = (meta) => {
  const raw =
    meta?.timeLeft ??
    meta?.time_left ??
    meta?.remainingTime ??
    meta?.remaining_time ??
    meta?.sessionTimeLeft ??
    null;
  if (raw === null || raw === undefined || raw === "") return null;
  if (typeof raw === "number") {
    const mins = Math.floor(raw / 60);
    const secs = Math.floor(raw % 60);
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return String(raw);
};

const normalizeFlagColor = (color) => {
  if (!color) return "green";
  const c = String(color).toLowerCase();
  if (c.includes("red") || c.includes("roja")) return "red";
  if (c.includes("yellow") || c.includes("amarilla")) return "yellow";
  if (c.includes("check") || c.includes("cuadros")) return "white";
  return "green";
};

const getFlagLabelFromColor = (color) => {
  const norm = normalizeFlagColor(color);
  if (norm === "red") return "BANDERA ROJA";
  if (norm === "yellow") return "BANDERA AMARILLA";
  if (norm === "white") return "CUADROS";
  return "BANDERA VERDE";
};

export default function LiveTiming({ profile, isAdmin, user }) {
  const canEdit = Boolean(isAdmin || profile?.es_admin || profile?.role === "admin");

  const [drivers, setDrivers] = useState([]);
  const [meta, setMeta] = useState({});
  const [isOnline, setIsOnline] = useState(false);
  const [lastUpdate, setLastUpdate] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [expandedDriver, setExpandedDriver] = useState(null);
  const [onlyOfficial, setOnlyOfficial] = useState(false);
  const [searchFilter, setSearchFilter] = useState("");
  const [officialPilots, setOfficialPilots] = useState([]);
  const [activeTab, setActiveTab] = useState("live");

  const [savedResults, setSavedResults] = useState([]);
  const [loadingSaved, setLoadingSaved] = useState(false);
  const [selectedSaved, setSelectedSaved] = useState(null);
  const [savingResult, setSavingResult] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState("");

  const [editingResult, setEditingResult] = useState(null);
  const [editTitle, setEditTitle] = useState("");
  const [editTrack, setEditTrack] = useState("");
  const [editDate, setEditDate] = useState("");
  const [editSessionType, setEditSessionType] = useState("CARRERA");
  const [editRows, setEditRows] = useState([]);
  const [updatingResult, setUpdatingResult] = useState(false);

  const [manualModalOpen, setManualModalOpen] = useState(false);
  const [manualTitle, setManualTitle] = useState("");
  const [manualTrack, setManualTrack] = useState("");
  const [manualDate, setManualDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [manualSessionType, setManualSessionType] = useState("CARRERA");
  const [manualRows, setManualRows] = useState([
    { pos: 1, driverName: "", carName: "", nationality: "", bestLap: "", totalTime: "", status: "OK" }
  ]);
  const [creatingManual, setCreatingManual] = useState(false);

  const [tournaments, setTournaments] = useState([]);
  const [selectedTournamentId, setSelectedTournamentId] = useState("");
  const [tournamentDates, setTournamentDates] = useState([]);
  const [selectedDateId, setSelectedDateId] = useState("");
  const [tournamentStandings, setTournamentStandings] = useState([]);
  const [dateResultsList, setDateResultsList] = useState([]);
  const [loadingTournament, setLoadingTournament] = useState(false);
  const [pointSystem, setPointSystem] = useState({
    1: 25, 2: 18, 3: 15, 4: 12, 5: 10, 6: 8, 7: 6, 8: 4, 9: 2, 10: 1
  });
  const [assigningPoints, setAssigningPoints] = useState(false);
  const [tournamentFeedback, setTournamentFeedback] = useState("");

  const [liveFlagOverride, setLiveFlagOverride] = useState(null);
  const [liveBannerMsg, setLiveBannerMsg] = useState("");
  const [liveBannerInput, setLiveBannerInput] = useState("");

  const prevBestRef = useRef({});
  const [flashMap, setFlashMap] = useState({});

  useEffect(() => {
    let active = true;
    const loadOfficials = async () => {
      try {
        const res = await db.select("perfiles", { eq: { es_oficial: 1 } });
        const rows = extractRows(res);
        if (active) setOfficialPilots(rows);
      } catch {
        try {
          const allRes = await db.select("perfiles");
          const allRows = extractRows(allRes).filter(
            (p) => p.es_oficial === 1 || p.es_oficial === true || p.es_oficial === "1"
          );
          if (active) setOfficialPilots(allRows);
        } catch {
          // silencioso
        }
      }
    };
    loadOfficials();
    return () => {
      active = false;
    };
  }, []);

  const fetchSavedResults = async () => {
    setLoadingSaved(true);
    try {
      const res = await db.select("resultados_sesiones", { order: "fecha.desc" });
      const rows = extractRows(res);
      setSavedResults(rows);
      if (rows.length > 0 && !selectedSaved) {
        setSelectedSaved(rows[0]);
      }
    } catch {
      setSavedResults([]);
    } finally {
      setLoadingSaved(false);
    }
  };

  useEffect(() => {
    if (activeTab === "results" || activeTab === "tournaments") {
      fetchSavedResults();
    }
  }, [activeTab]);

  useEffect(() => {
    let active = true;
    const loadTournaments = async () => {
      if (activeTab !== "tournaments") return;
      setLoadingTournament(true);
      try {
        const res = await db.select("campeonatos");
        const list = extractRows(res);
        if (active) {
          setTournaments(list);
          if (list.length > 0 && !selectedTournamentId) {
            setSelectedTournamentId(String(list[0].id));
          }
        }
      } catch {
        if (active) setTournaments([]);
      } finally {
        if (active) setLoadingTournament(false);
      }
    };
    loadTournaments();
    return () => {
      active = false;
    };
  }, [activeTab]);

  useEffect(() => {
    let active = true;
    const loadDatesAndStandings = async () => {
      if (activeTab !== "tournaments" || !selectedTournamentId) return;
      setLoadingTournament(true);
      setTournamentFeedback("");
      try {
        const datesRes = await db.select("campeonato_fechas", {
          eq: { campeonato_id: selectedTournamentId }
        });
        const datesList = extractRows(datesRes).sort(
          (a, b) => (Number(a.numero_fecha || a.orden || 0) - Number(b.numero_fecha || b.orden || 0))
        );
        if (active) {
          setTournamentDates(datesList);
          if (datesList.length > 0) {
            const exists = datesList.some((d) => String(d.id) === String(selectedDateId));
            if (!exists) setSelectedDateId(String(datesList[0].id));
          } else {
            setSelectedDateId("");
          }
        }

        try {
          const ptsRes = await db.select("campeonato_puntos", {
            eq: { campeonato_id: selectedTournamentId }
          });
          const ptsRows = extractRows(ptsRes);
          if (ptsRows.length > 0 && active) {
            const map = {};
            ptsRows.forEach((pr) => {
              const pos = Number(pr.posicion ?? pr.puesto);
              const pts = Number(pr.puntos ?? pr.puntaje);
              if (pos > 0 && !Number.isNaN(pts)) map[pos] = pts;
            });
            if (Object.keys(map).length > 0) setPointSystem(map);
          }
        } catch {
          // usa default
        }

        try {
          const resStandings = await db.select("campeonato_resultados_fecha");
          const allRes = extractRows(resStandings);
          const dateIdsSet = new Set(datesList.map((d) => String(d.id)));
          const filtered = allRes.filter(
            (r) => String(r.campeonato_id) === String(selectedTournamentId) || dateIdsSet.has(String(r.fecha_id))
          );
          if (active) {
            setDateResultsList(filtered);
            const totalsMap = {};
            filtered.forEach((item) => {
              const pilot = item.piloto_nombre || item.driverName || "Piloto";
              const key = normalize(pilot) || pilot;
              const pts = Number(item.puntos_total ?? item.puntos ?? 0) || 0;
              if (!totalsMap[key]) {
                totalsMap[key] = {
                  pilot,
                  points: 0,
                  wins: 0,
                  podiums: 0,
                  entries: 0
                };
              }
              totalsMap[key].points += pts;
              totalsMap[key].entries += 1;
              if (Number(item.posicion_final ?? item.posicion) === 1) totalsMap[key].wins += 1;
              if (Number(item.posicion_final ?? item.posicion) <= 3) totalsMap[key].podiums += 1;
            });
            const sortedStandings = Object.values(totalsMap).sort((a, b) => b.points - a.points);
            setTournamentStandings(sortedStandings);
          }
        } catch {
          if (active) {
            setDateResultsList([]);
            setTournamentStandings([]);
          }
        }
      } finally {
        if (active) setLoadingTournament(false);
      }
    };
    loadDatesAndStandings();
    return () => {
      active = false;
    };
  }, [activeTab, selectedTournamentId, selectedDateId]);

  useEffect(() => {
    let active = true;

    const fetchLiveTiming = async () => {
      try {
        const res = await fetch("/api/livetiming", { cache: "no-store" });
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const data = await res.json();
        if (!active) return;

        const rawRows = extractRows(data);
        const metaObj =
          data && typeof data === "object" && !Array.isArray(data)
            ? data.meta || data.session || data.info || data
            : {};

        const newFlashes = {};
        rawRows.forEach((r, idx) => {
          const id = r.id || r.steamId || r.steam_id || `${getDriverName(r)}-${idx}`;
          const best = getBestLapMs(r);
          if (best && prevBestRef.current[id] && best < prevBestRef.current[id]) {
            newFlashes[id] = "purple";
          } else if (best && !prevBestRef.current[id]) {
            newFlashes[id] = "green";
          }
          if (best) prevBestRef.current[id] = best;
        });

        setDrivers(rawRows);
        setMeta(metaObj);
        setIsOnline(true);
        setErrorMsg("");
        setLastUpdate(new Date());

        if (Object.keys(newFlashes).length > 0) {
          setFlashMap((prev) => ({ ...prev, ...newFlashes }));
          setTimeout(() => {
            if (!active) return;
            setFlashMap((prev) => {
              const copy = { ...prev };
              Object.keys(newFlashes).forEach((k) => delete copy[k]);
              return copy;
            });
          }, 1600);
        }
      } catch {
        if (!active) return;
        setIsOnline(false);
        setErrorMsg("Sin conexión con el servidor en vivo (/api/livetiming).");
      }
    };

    fetchLiveTiming();
    const interval = setInterval(fetchLiveTiming, 2500);

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  const officialSet = new Set(
    officialPilots.map((p) => normalize(p.nombre_piloto || p.nombre || p.name))
  );

  const enrichedDrivers = drivers
    .map((row, idx) => {
      const name = getDriverName(row);
      const isOfficial = officialSet.has(normalize(name));
      const bestMs = getBestLapMs(row);
      const lastMs = getLastLapMs(row);
      const pos = getPos(row, idx);
      const laps = getLaps(row);
      const pits = getPits(row);
      const inPit = getInPit(row);
      const connected = getConnected(row);
      return {
        ...row,
        _uid: row.id || row.steamId || row.steam_id || `${name}-${idx}`,
        _name: name,
        _car: getCarName(row),
        _nat: getNationality(row),
        _pos: pos,
        _laps: laps,
        _bestMs: bestMs,
        _lastMs: lastMs,
        _s1: getSector1(row),
        _s2: getSector2(row),
        _s3: getSector3(row),
        _pits: pits,
        _inPit: inPit,
        _connected: connected,
        _isOfficial: isOfficial
      };
    })
    .sort((a, b) => a._pos - b._pos);

  const validBestTimes = enrichedDrivers
    .map((d) => d._bestMs)
    .filter((t) => t && t > 0);
  const overallBestMs = validBestTimes.length > 0 ? Math.min(...validBestTimes) : null;
  const leaderBestMs = enrichedDrivers[0]?._bestMs || overallBestMs || null;

  const filteredDrivers = enrichedDrivers.filter((d) => {
    if (onlyOfficial && !d._isOfficial) return false;
    if (searchFilter.trim()) {
      const q = normalize(searchFilter);
      const matchName = normalize(d._name).includes(q);
      const matchCar = normalize(d._car).includes(q);
      if (!matchName && !matchCar) return false;
    }
    return true;
  });

  const sessionType = getSessionType(meta, drivers);
  const trackName = getTrackName(meta, drivers);
  const serverName = getServerName(meta, drivers);
  const sessionStatus = getSessionStatus(meta, drivers, isOnline);
  const autoFlag = getFlag(meta);
  const flag = liveFlagOverride
    ? { label: getFlagLabelFromColor(liveFlagOverride), color: normalizeFlagColor(liveFlagOverride) }
    : autoFlag;
  const weather = getWeather(meta);
  const timeLeft = getTimeLeft(meta);

  const handleSaveCurrentSession = async () => {
    if (enrichedDrivers.length === 0) {
      setSaveFeedback("No hay pilotos en la sesión actual para guardar.");
      return;
    }
    setSavingResult(true);
    setSaveFeedback("");
    try {
      const payload = {
        titulo: `${trackName} - ${sessionType}`,
        pista: trackName,
        sesion_tipo: sessionType,
        fecha: new Date().toISOString(),
        datos_json: JSON.stringify(
          enrichedDrivers.map((d, i) => ({
            pos: d._pos || i + 1,
            driverName: d._name,
            carName: d._car,
            nationality: d._nat,
            laps: d._laps,
            bestLapMs: d._bestMs,
            bestLapFormatted: formatLapTime(d._bestMs),
            lastLapMs: d._lastMs,
            lastLapFormatted: formatLapTime(d._lastMs),
            pits: d._pits,
            isOfficial: d._isOfficial
          }))
        )
      };
      await db.insert("resultados_sesiones", payload);
      setSaveFeedback("Resultado guardado en el historial correctamente.");
      await fetchSavedResults();
    } catch (err) {
      setSaveFeedback(`Error al guardar resultado: ${err?.message || "verificá la conexión"}`);
    } finally {
      setSavingResult(false);
    }
  };

  const openEditResult = (item) => {
    setEditingResult(item);
    setEditTitle(item.titulo || item.pista || "Resultado de sesión");
    setEditTrack(item.pista || "");
    setEditSessionType(item.sesion_tipo || "CARRERA");
    const rawDate = item.fecha ? String(item.fecha).slice(0, 10) : new Date().toISOString().slice(0, 10);
    setEditDate(rawDate);

    let parsedRows = [];
    try {
      const rawJson = typeof item.datos_json === "string" ? JSON.parse(item.datos_json) : item.datos_json;
      if (Array.isArray(rawJson)) parsedRows = rawJson;
    } catch {
      parsedRows = [];
    }
    setEditRows(
      parsedRows.length > 0
        ? parsedRows.map((r, i) => ({
            pos: r.pos ?? i + 1,
            driverName: r.driverName || r.piloto || "",
            carName: r.carName || r.auto || "",
            bestLapFormatted: r.bestLapFormatted || formatLapTime(r.bestLapMs) || "",
            totalTime: r.totalTime || r.lastLapFormatted || "",
            status: r.status || "OK"
          }))
        : [{ pos: 1, driverName: "", carName: "", bestLapFormatted: "", totalTime: "", status: "OK" }]
    );
  };

  const handleUpdateResult = async (e) => {
    e.preventDefault();
    if (!editingResult) return;
    setUpdatingResult(true);
    try {
      const cleanedRows = editRows
        .filter((r) => r.driverName.trim())
        .map((r, idx) => ({
          ...r,
          pos: Number(r.pos) || idx + 1,
          bestLapMs: parseLapMs(r.bestLapFormatted)
        }));
      await db.update("resultados_sesiones", editingResult.id, {
        titulo: editTitle.trim() || `${editTrack} - ${editSessionType}`,
        pista: editTrack.trim(),
        sesion_tipo: editSessionType,
        fecha: editDate ? new Date(editDate).toISOString() : editingResult.fecha,
        datos_json: JSON.stringify(cleanedRows)
      });
      setEditingResult(null);
      await fetchSavedResults();
    } catch (err) {
      alert(`No se pudo actualizar el resultado: ${err?.message || ""}`);
    } finally {
      setUpdatingResult(false);
    }
  };

  const handleDeleteResult = async (id) => {
    if (!window.confirm("¿Seguro que querés eliminar este resultado guardado?")) return;
    try {
      await db.delete("resultados_sesiones", id);
      if (selectedSaved?.id === id) setSelectedSaved(null);
      await fetchSavedResults();
    } catch (err) {
      alert(`Error al eliminar: ${err?.message || ""}`);
    }
  };

  const handleCreateManualResult = async (e) => {
    e.preventDefault();
    setCreatingManual(true);
    try {
      const rowsToSave = manualRows
        .filter((r) => r.driverName.trim())
        .map((r, idx) => ({
          pos: Number(r.pos) || idx + 1,
          driverName: r.driverName.trim(),
          carName: r.carName.trim(),
          bestLapFormatted: r.bestLap.trim() || "--:--.---",
          bestLapMs: parseLapMs(r.bestLap),
          totalTime: r.totalTime.trim(),
          status: r.status || "OK"
        }));

      const payload = {
        titulo: manualTitle.trim() || `${manualTrack.trim() || "Sesión"} - ${manualSessionType}`,
        pista: manualTrack.trim() || "Circuito / Tramo",
        sesion_tipo: manualSessionType,
        fecha: manualDate ? new Date(manualDate).toISOString() : new Date().toISOString(),
        datos_json: JSON.stringify(rowsToSave)
      };
      await db.insert("resultados_sesiones", payload);
      setManualModalOpen(false);
      setManualTitle("");
      setManualTrack("");
      setManualRows([{ pos: 1, driverName: "", carName: "", nationality: "", bestLap: "", totalTime: "", status: "OK" }]);
      await fetchSavedResults();
    } catch (err) {
      alert(`Error al crear resultado manual: ${err?.message || ""}`);
    } finally {
      setCreatingManual(false);
    }
  };

  const handleAssignTournamentPoints = async () => {
    if (!selectedTournamentId || !selectedDateId) {
      setTournamentFeedback("Seleccioná un campeonato y una fecha.");
      return;
    }
    const sourceResult = selectedSaved || savedResults[0];
    if (!sourceResult) {
      setTournamentFeedback("No hay un resultado de sesión disponible para asignar puntos.");
      return;
    }

    setAssigningPoints(true);
    setTournamentFeedback("");
    try {
      let rows = [];
      try {
        const parsed =
          typeof sourceResult.datos_json === "string"
            ? JSON.parse(sourceResult.datos_json)
            : sourceResult.datos_json;
        if (Array.isArray(parsed)) rows = parsed;
      } catch {
        rows = [];
      }

      if (rows.length === 0) {
        setTournamentFeedback("El resultado seleccionado no tiene posiciones válidas.");
        setAssigningPoints(false);
        return;
      }

      for (let i = 0; i < rows.length; i++) {
        const r = rows[i];
        const pos = Number(r.pos) || i + 1;
        const pts = Number(pointSystem[pos] ?? 0);
        const pilotName = r.driverName || r.piloto || `Piloto ${pos}`;
        await db.insert("campeonato_resultados_fecha", {
          campeonato_id: selectedTournamentId,
          fecha_id: selectedDateId,
          piloto_nombre: pilotName,
          posicion_final: pos,
          puntos_total: pts
        });
      }

      setTournamentFeedback(
        `Puntos asignados correctamente a la fecha desde "${sourceResult.titulo || sourceResult.pista}".`
      );
      const resStandings = await db.select("campeonato_resultados_fecha");
      const allRes = extractRows(resStandings);
      const dateIdsSet = new Set(tournamentDates.map((d) => String(d.id)));
      const filtered = allRes.filter(
        (r) => String(r.campeonato_id) === String(selectedTournamentId) || dateIdsSet.has(String(r.fecha_id))
      );
      setDateResultsList(filtered);
      const totalsMap = {};
      filtered.forEach((item) => {
        const pilot = item.piloto_nombre || item.driverName || "Piloto";
        const key = normalize(pilot) || pilot;
        const pts = Number(item.puntos_total ?? item.puntos ?? 0) || 0;
        if (!totalsMap[key]) {
          totalsMap[key] = { pilot, points: 0, wins: 0, podiums: 0, entries: 0 };
        }
        totalsMap[key].points += pts;
        totalsMap[key].entries += 1;
        if (Number(item.posicion_final ?? item.posicion) === 1) totalsMap[key].wins += 1;
        if (Number(item.posicion_final ?? item.posicion) <= 3) totalsMap[key].podiums += 1;
      });
      setTournamentStandings(Object.values(totalsMap).sort((a, b) => b.points - a.points));
    } catch (err) {
      setTournamentFeedback(`Error al asignar puntos: ${err?.message || ""}`);
    } finally {
      setAssigningPoints(false);
    }
  };

  let parsedSelectedRows = [];
  if (selectedSaved) {
    try {
      const raw =
        typeof selectedSaved.datos_json === "string"
          ? JSON.parse(selectedSaved.datos_json)
          : selectedSaved.datos_json;
      if (Array.isArray(raw)) parsedSelectedRows = raw;
    } catch {
      parsedSelectedRows = [];
    }
  }

  return (
    <div className="min-h-screen bg-[#07090d] text-slate-100 pb-16">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 pt-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 bg-[#0d1118] border border-slate-800/90 rounded-2xl p-3 sm:p-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab("live")}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold tracking-wide transition flex items-center gap-2 ${
                activeTab === "live"
                  ? "bg-amber-500 text-slate-950 shadow-lg shadow-amber-500/20"
                  : "bg-slate-900/90 text-slate-300 hover:bg-slate-800 border border-slate-800"
              }`}
            >
              <Radio className="w-4 h-4" />
              EN VIVO
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("results")}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold tracking-wide transition flex items-center gap-2 ${
                activeTab === "results"
                  ? "bg-amber-500 text-slate-950 shadow-lg shadow-amber-500/20"
                  : "bg-slate-900/90 text-slate-300 hover:bg-slate-800 border border-slate-800"
              }`}
            >
              <Trophy className="w-4 h-4" />
              RESULTADOS
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("tournaments")}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold tracking-wide transition flex items-center gap-2 ${
                activeTab === "tournaments"
                  ? "bg-amber-500 text-slate-950 shadow-lg shadow-amber-500/20"
                  : "bg-slate-900/90 text-slate-300 hover:bg-slate-800 border border-slate-800"
              }`}
            >
              <Award className="w-4 h-4" />
              TORNEOS
            </button>
          </div>

          {canEdit && (
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-400 bg-amber-500/10 border border-amber-500/30 px-3 py-1.5 rounded-xl">
              <Zap className="w-3.5 h-3.5" />
              MODO ADMINISTRADOR ACTIVO
            </div>
          )}
        </div>

        {liveBannerMsg && (
          <div className="bg-amber-500/15 border border-amber-400/50 text-amber-200 px-4 py-3 rounded-2xl flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-sm font-semibold">
              <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
              <span>{liveBannerMsg}</span>
            </div>
            {canEdit && (
              <button
                type="button"
                onClick={() => setLiveBannerMsg("")}
                className="text-xs text-amber-300 hover:text-white px-2 py-1 rounded-lg bg-amber-500/20"
              >
                Ocultar
              </button>
            )}
          </div>
        )}

        {activeTab === "live" && (
          <>
            <div className="bg-gradient-to-br from-[#0e131d] via-[#0b0f17] to-[#090c12] border border-slate-800/90 rounded-2xl p-4 sm:p-6 shadow-2xl">
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-slate-800/80 pb-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5 mb-1.5">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold uppercase tracking-wider bg-amber-500/15 text-amber-300 border border-amber-500/30">
                      <Layers className="w-3 h-3" />
                      {sessionType}
                    </span>

                    {isOnline ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold uppercase tracking-wider bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                        ONLINE • {sessionStatus}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold uppercase tracking-wider bg-rose-500/15 text-rose-300 border border-rose-500/30">
                        <WifiOff className="w-3 h-3" />
                        OFFLINE
                      </span>
                    )}

                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold uppercase tracking-wider border ${
                        flag.color === "red"
                          ? "bg-red-500/20 text-red-200 border-red-500/40"
                          : flag.color === "yellow"
                          ? "bg-yellow-500/20 text-yellow-200 border-yellow-500/40"
                          : flag.color === "white"
                          ? "bg-slate-100/20 text-white border-slate-200/40"
                          : "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                      }`}
                    >
                      <Flag className="w-3 h-3" />
                      {flag.label}
                    </span>
                  </div>

                  <h1 className="text-xl sm:text-2xl lg:text-3xl font-black tracking-tight text-white">
                    {trackName}
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-400 mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span>{serverName}</span>
                    {timeLeft && (
                      <span className="inline-flex items-center gap-1 text-amber-300 font-semibold">
                        <Clock className="w-3.5 h-3.5" />
                        Restante: {timeLeft}
                      </span>
                    )}
                    {weather.cond && <span>• {weather.cond}</span>}
                    {weather.temp !== null && weather.temp !== undefined && (
                      <span>• Amb: {weather.temp}°C</span>
                    )}
                    {weather.road !== null && weather.road !== undefined && (
                      <span>• Pista: {weather.road}°C</span>
                    )}
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row lg:flex-col items-start sm:items-center lg:items-end justify-between gap-2 text-xs text-slate-400">
                  <div className="flex items-center gap-1.5">
                    <Activity className="w-3.5 h-3.5 text-emerald-400" />
                    <span>
                      {lastUpdate
                        ? `Actualizado: ${lastUpdate.toLocaleTimeString("es-AR")}`
                        : "Esperando telemetría..."}
                    </span>
                  </div>
                  <div className="text-slate-300 font-semibold">
                    Pilotos en pista:{" "}
                    <span className="text-white font-extrabold">{enrichedDrivers.length}</span>
                  </div>
                </div>
              </div>

              {canEdit && (
                <div className="mt-4 pt-4 border-t border-slate-800/70 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mr-1">
                      Bandera en vivo:
                    </span>
                    {[
                      { id: "green", label: "Verde", cls: "bg-emerald-500/20 text-emerald-300 border-emerald-500/40" },
                      { id: "yellow", label: "Amarilla", cls: "bg-yellow-500/20 text-yellow-200 border-yellow-500/40" },
                      { id: "red", label: "Roja", cls: "bg-red-500/20 text-red-200 border-red-500/40" },
                      { id: "white", label: "Cuadros", cls: "bg-slate-200/20 text-white border-slate-300/40" }
                    ].map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => setLiveFlagOverride(b.id)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition ${b.cls} ${
                          normalizeFlagColor(flag.color) === b.id ? "ring-2 ring-amber-400" : "opacity-80 hover:opacity-100"
                        }`}
                      >
                        {b.label}
                      </button>
                    ))}
                    {liveFlagOverride && (
                      <button
                        type="button"
                        onClick={() => setLiveFlagOverride(null)}
                        className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-800 text-slate-300 hover:text-white"
                      >
                        Auto
                      </button>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 flex-1 max-w-md">
                    <input
                      type="text"
                      value={liveBannerInput}
                      onChange={(e) => setLiveBannerInput(e.target.value)}
                      placeholder="Mensaje de dirección de carrera..."
                      className="flex-1 min-w-[180px] bg-slate-900/90 border border-slate-700/80 rounded-xl px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
                    />
                    <button
                      type="button"
                      onClick={() => setLiveBannerMsg(liveBannerInput.trim())}
                      className="px-3 py-1.5 rounded-xl text-xs font-bold bg-amber-500 text-slate-950 hover:bg-amber-400 transition"
                    >
                      Publicar
                    </button>
                    {liveBannerMsg && (
                      <button
                        type="button"
                        onClick={() => {
                          setLiveBannerMsg("");
                          setLiveBannerInput("");
                        }}
                        className="px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-slate-800 text-slate-300 hover:text-white"
                      >
                        Limpiar
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={handleSaveCurrentSession}
                    disabled={savingResult}
                    className="px-3.5 py-2 rounded-xl text-xs font-extrabold bg-emerald-500 text-slate-950 hover:bg-emerald-400 disabled:opacity-50 transition flex items-center gap-1.5"
                  >
                    <Save className="w-3.5 h-3.5" />
                    {savingResult ? "Guardando..." : "Guardar Resultado de Sesión"}
                  </button>
                </div>
              )}

              {saveFeedback && (
                <div className="mt-3 text-xs font-semibold text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 px-3 py-2 rounded-xl">
                  {saveFeedback}
                </div>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
                <div className="bg-slate-900/75 border border-slate-800/80 rounded-xl p-3">
                  <div className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                    Mejor Vuelta Sesión
                  </div>
                  <div className="text-base sm:text-lg font-mono font-black text-purple-300 mt-0.5">
                    {formatLapTime(overallBestMs)}
                  </div>
                </div>

                <div className="bg-slate-900/75 border border-slate-800/80 rounded-xl p-3">
                  <div className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                    Líder Actual
                  </div>
                  <div className="text-base sm:text-lg font-extrabold text-white truncate mt-0.5">
                    {enrichedDrivers[0]?._name || "—"}
                  </div>
                </div>

                <div className="bg-slate-900/75 border border-slate-800/80 rounded-xl p-3">
                  <div className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                    Pilotos Oficiales
                  </div>
                  <div className="text-base sm:text-lg font-black text-amber-400 mt-0.5">
                    {enrichedDrivers.filter((d) => d._isOfficial).length}
                  </div>
                </div>

                <div className="bg-slate-900/75 border border-slate-800/80 rounded-xl p-3">
                  <div className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                    En Boxes / Pit
                  </div>
                  <div className="text-base sm:text-lg font-black text-sky-300 mt-0.5">
                    {enrichedDrivers.filter((d) => d._inPit).length}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#0d1118] border border-slate-800/80 rounded-2xl p-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setOnlyOfficial((prev) => !prev)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition flex items-center gap-1.5 ${
                    onlyOfficial
                      ? "bg-amber-500 text-slate-950 border-amber-400"
                      : "bg-slate-900 text-slate-300 border-slate-700 hover:border-slate-500"
                  }`}
                >
                  <Filter className="w-3.5 h-3.5" />
                  {onlyOfficial ? "Mostrando: Solo Oficiales" : "Todos los Pilotos"}
                </button>
              </div>

              <input
                type="text"
                value={searchFilter}
                onChange={(e) => setSearchFilter(e.target.value)}
                placeholder="Buscar piloto o auto..."
                className="w-full sm:w-64 bg-slate-900/90 border border-slate-700/80 rounded-xl px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
              />
            </div>

            {!isOnline && drivers.length === 0 ? (
              <div className="bg-[#0d1118] border border-rose-500/30 rounded-2xl p-8 text-center space-y-2">
                <AlertTriangle className="w-8 h-8 text-rose-400 mx-auto" />
                <h2 className="text-lg font-extrabold text-white">
                  Servidor de LiveTiming Desconectado
                </h2>
                <p className="text-sm text-slate-400 max-w-md mx-auto">
                  {errorMsg || "No se pudo obtener información en tiempo real del servidor."}
                </p>
              </div>
            ) : filteredDrivers.length === 0 ? (
              <div className="bg-[#0d1118] border border-slate-800 rounded-2xl p-8 text-center text-slate-400 text-sm">
                No hay pilotos que coincidan con el filtro actual.
              </div>
            ) : (
              <div className="bg-[#0d1118] border border-slate-800/90 rounded-2xl overflow-hidden shadow-xl">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-900/95 border-b border-slate-800 text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                        <th className="py-3 px-3 sm:px-4 w-14">Pos</th>
                        <th className="py-3 px-3 sm:px-4">Piloto</th>
                        <th className="py-3 px-3 sm:px-4 hidden md:table-cell">Auto</th>
                        <th className="py-3 px-3 sm:px-4 text-center">Vueltas</th>
                        <th className="py-3 px-3 sm:px-4 text-right">Mejor Vuelta</th>
                        <th className="py-3 px-3 sm:px-4 text-right hidden sm:table-cell">Última Vuelta</th>
                        <th className="py-3 px-3 sm:px-4 text-right hidden lg:table-cell">Gap</th>
                        <th className="py-3 px-3 sm:px-4 text-center hidden sm:table-cell">Boxes</th>
                        <th className="py-3 px-3 sm:px-4 text-center w-10"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70 text-xs sm:text-sm">
                      {filteredDrivers.map((d, idx) => {
                        const isLeader = d._pos === 1 || idx === 0;
                        const isOverallBest = overallBestMs && d._bestMs === overallBestMs;
                        const gapMs =
                          !isLeader && leaderBestMs && d._bestMs
                            ? Math.max(0, d._bestMs - leaderBestMs)
                            : null;
                        const flash = flashMap[d._uid];
                        const isExpanded = expandedDriver === d._uid;

                        return (
                          <>
                            <tr
                              key={d._uid}
                              onClick={() => setExpandedDriver(isExpanded ? null : d._uid)}
                              className={`cursor-pointer transition ${
                                flash === "purple"
                                  ? "bg-purple-500/20"
                                  : flash === "green"
                                  ? "bg-emerald-500/15"
                                  : "hover:bg-slate-900/70"
                              } ${!d._connected ? "opacity-55" : ""}`}
                            >
                              <td className="py-3 px-3 sm:px-4 font-mono font-black">
                                <span
                                  className={`inline-flex items-center justify-center w-7 h-7 rounded-lg text-xs ${
                                    d._pos === 1
                                      ? "bg-amber-400 text-slate-950"
                                      : d._pos === 2
                                      ? "bg-slate-300 text-slate-950"
                                      : d._pos === 3
                                      ? "bg-amber-700 text-white"
                                      : "bg-slate-800/90 text-slate-200"
                                  }`}
                                >
                                  {d._pos}
                                </span>
                              </td>

                              <td className="py-3 px-3 sm:px-4">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="font-bold text-white">{d._name}</span>
                                  {d._nat && (
                                    <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
                                      {d._nat}
                                    </span>
                                  )}
                                  {d._isOfficial && (
                                    <span className="text-[10px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                                      OFICIAL
                                    </span>
                                  )}
                                  {d._inPit && (
                                    <span className="text-[10px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300 border border-sky-500/30">
                                      PIT
                                    </span>
                                  )}
                                  {!d._connected && (
                                    <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300">
                                      OFF
                                    </span>
                                  )}
                                </div>
                                <div className="md:hidden text-[11px] text-slate-400 mt-0.5">
                                  {d._car}
                                </div>
                              </td>

                              <td className="py-3 px-3 sm:px-4 hidden md:table-cell text-slate-300">
                                <span className="inline-flex items-center gap-1.5">
                                  <Car className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                                  <span className="truncate max-w-[200px]">{d._car || "—"}</span>
                                </span>
                              </td>

                              <td className="py-3 px-3 sm:px-4 text-center font-mono font-bold text-slate-200">
                                {d._laps}
                              </td>

                              <td className="py-3 px-3 sm:px-4 text-right font-mono font-bold">
                                <span
                                  className={`px-2 py-0.5 rounded ${
                                    isOverallBest
                                      ? "bg-purple-500/25 text-purple-200 border border-purple-400/40"
                                      : "text-emerald-300"
                                  }`}
                                >
                                  {formatLapTime(d._bestMs)}
                                </span>
                              </td>

                              <td className="py-3 px-3 sm:px-4 text-right font-mono text-slate-300 hidden sm:table-cell">
                                {formatLapTime(d._lastMs)}
                              </td>

                              <td className="py-3 px-3 sm:px-4 text-right font-mono text-slate-400 hidden lg:table-cell">
                                {isLeader ? (
                                  <span className="text-amber-400 font-bold">LÍDER</span>
                                ) : (
                                  formatGap(gapMs)
                                )}
                              </td>

                              <td className="py-3 px-3 sm:px-4 text-center font-mono text-slate-300 hidden sm:table-cell">
                                {d._pits}
                              </td>

                              <td className="py-3 px-3 sm:px-4 text-center text-slate-400">
                                {isExpanded ? (
                                  <ChevronUp className="w-4 h-4 inline" />
                                ) : (
                                  <ChevronDown className="w-4 h-4 inline" />
                                )}
                              </td>
                            </tr>

                            {isExpanded && (
                              <tr key={`${d._uid}-details`} className="bg-slate-900/60">
                                <td colSpan={9} className="px-4 py-3 text-xs text-slate-300">
                                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                    <div>
                                      <span className="text-slate-500 block">Sector 1</span>
                                      <span className="font-mono font-semibold text-white">
                                        {d._s1 || "—"}
                                      </span>
                                    </div>
                                    <div>
                                      <span className="text-slate-500 block">Sector 2</span>
                                      <span className="font-mono font-semibold text-white">
                                        {d._s2 || "—"}
                                      </span>
                                    </div>
                                    <div>
                                      <span className="text-slate-500 block">Sector 3</span>
                                      <span className="font-mono font-semibold text-white">
                                        {d._s3 || "—"}
                                      </span>
                                    </div>
                                    <div>
                                      <span className="text-slate-500 block">Auto / Vehículo</span>
                                      <span className="font-semibold text-white">
                                        {d._car || "—"}
                                      </span>
                                    </div>
                                  </div>
                                </td>
                              </tr>
                            )}
                          </>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}

        {activeTab === "results" && (
          <div className="space-y-5">
            <div className="bg-[#0d1118] border border-slate-800/90 rounded-2xl p-4 sm:p-6 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-xl sm:text-2xl font-black text-white flex items-center gap-2">
                  <Trophy className="w-6 h-6 text-amber-400" />
                  Resultados de Sesiones y Tramos
                </h2>
                <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
                  Historial de sesiones guardadas y carga manual de resultados oficiales.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {canEdit && (
                  <>
                    <button
                      type="button"
                      onClick={() => setManualModalOpen(true)}
                      className="px-3.5 py-2 rounded-xl text-xs font-extrabold bg-amber-500 text-slate-950 hover:bg-amber-400 transition flex items-center gap-1.5"
                    >
                      <Plus className="w-4 h-4" />
                      Cargar Resultado Manual
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveCurrentSession}
                      disabled={savingResult}
                      className="px-3.5 py-2 rounded-xl text-xs font-extrabold bg-emerald-500 text-slate-950 hover:bg-emerald-400 disabled:opacity-50 transition flex items-center gap-1.5"
                    >
                      <Save className="w-4 h-4" />
                      {savingResult ? "Guardando..." : "Guardar Live Actual"}
                    </button>
                  </>
                )}
              </div>
            </div>

            {saveFeedback && (
              <div className="text-xs font-semibold text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 px-4 py-2.5 rounded-xl">
                {saveFeedback}
              </div>
            )}

            {loadingSaved ? (
              <div className="bg-[#0d1118] border border-slate-800 rounded-2xl p-8 text-center text-slate-400 text-sm">
                Cargando historial de resultados...
              </div>
            ) : savedResults.length === 0 ? (
              <div className="bg-[#0d1118] border border-slate-800 rounded-2xl p-8 text-center text-slate-400 text-sm">
                Todavía no hay resultados guardados en la base de datos.
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <div className="lg:col-span-4 space-y-2.5 max-h-[620px] overflow-y-auto pr-1">
                  {savedResults.map((item) => {
                    const isSelected = selectedSaved?.id === item.id;
                    return (
                      <div
                        key={item.id}
                        onClick={() => setSelectedSaved(item)}
                        className={`p-3.5 rounded-2xl border cursor-pointer transition ${
                          isSelected
                            ? "bg-amber-500/10 border-amber-400/70"
                            : "bg-[#0d1118] border-slate-800 hover:border-slate-700"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-800 text-amber-300">
                              {item.sesion_tipo || "SESIÓN"}
                            </span>
                            <h3 className="text-sm font-extrabold text-white mt-1">
                              {item.titulo || item.pista || "Resultado de sesión"}
                            </h3>
                            <p className="text-xs text-slate-400 mt-0.5 flex items-center gap-1.5">
                              <Calendar className="w-3 h-3" />
                              {item.fecha
                                ? new Date(item.fecha).toLocaleDateString("es-AR")
                                : "Sin fecha"}
                              {item.pista ? ` • ${item.pista}` : ""}
                            </p>
                          </div>

                          {canEdit && (
                            <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                              <button
                                type="button"
                                onClick={() => openEditResult(item)}
                                title="Editar resultado"
                                className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-amber-300"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteResult(item.id)}
                                title="Eliminar resultado"
                                className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-rose-400"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="lg:col-span-8 bg-[#0d1118] border border-slate-800/90 rounded-2xl p-4 sm:p-5">
                  {selectedSaved ? (
                    <>
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3 mb-4">
                        <div>
                          <h3 className="text-lg font-black text-white">
                            {selectedSaved.titulo || selectedSaved.pista}
                          </h3>
                          <p className="text-xs text-slate-400">
                            {selectedSaved.sesion_tipo || "SESIÓN"} •{" "}
                            {selectedSaved.fecha
                              ? new Date(selectedSaved.fecha).toLocaleString("es-AR")
                              : ""}
                          </p>
                        </div>

                        {canEdit && (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => openEditResult(selectedSaved)}
                              className="px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-800 text-amber-300 hover:bg-slate-700 flex items-center gap-1"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              Editar
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteResult(selectedSaved.id)}
                              className="px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-800 text-rose-300 hover:bg-slate-700 flex items-center gap-1"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              Borrar
                            </button>
                          </div>
                        )}
                      </div>

                      {parsedSelectedRows.length === 0 ? (
                        <div className="text-sm text-slate-400 py-6 text-center">
                          No hay filas detalladas en este registro.
                        </div>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full text-left border-collapse text-xs sm:text-sm">
                            <thead>
                              <tr className="bg-slate-900/90 border-b border-slate-800 text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                                <th className="py-2.5 px-3">Pos</th>
                                <th className="py-2.5 px-3">Piloto</th>
                                <th className="py-2.5 px-3 hidden sm:table-cell">Auto</th>
                                <th className="py-2.5 px-3 text-right">Mejor Vuelta</th>
                                <th className="py-2.5 px-3 text-right hidden md:table-cell">Tiempo / Detalle</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-800/70">
                              {parsedSelectedRows.map((r, idx) => (
                                <tr key={idx} className="hover:bg-slate-900/50">
                                  <td className="py-2.5 px-3 font-mono font-extrabold text-amber-400">
                                    {r.pos ?? idx + 1}
                                  </td>
                                  <td className="py-2.5 px-3 font-bold text-white">
                                    {r.driverName || r.piloto || "Piloto"}
                                  </td>
                                  <td className="py-2.5 px-3 text-slate-300 hidden sm:table-cell">
                                    {r.carName || r.auto || "—"}
                                  </td>
                                  <td className="py-2.5 px-3 text-right font-mono text-emerald-300">
                                    {r.bestLapFormatted || formatLapTime(r.bestLapMs)}
                                  </td>
                                  <td className="py-2.5 px-3 text-right font-mono text-slate-400 hidden md:table-cell">
                                    {r.totalTime || r.lastLapFormatted || "—"}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="text-sm text-slate-400 py-8 text-center">
                      Seleccioná una sesión de la lista para ver los resultados.
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === "tournaments" && (
          <div className="space-y-5">
            <div className="bg-[#0d1118] border border-slate-800/90 rounded-2xl p-4 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl sm:text-2xl font-black text-white flex items-center gap-2">
                    <Award className="w-6 h-6 text-amber-400" />
                    Torneos y Puntajes
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
                    Tabla de posiciones del campeonato y asignación de puntos por fecha.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                    Campeonato
                  </label>
                  <select
                    value={selectedTournamentId}
                    onChange={(e) => setSelectedTournamentId(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs sm:text-sm text-white focus:outline-none focus:border-amber-400"
                  >
                    {tournaments.length === 0 && (
                      <option value="">No hay campeonatos cargados</option>
                    )}
                    {tournaments.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.nombre || t.titulo || `Campeonato ${t.id}`}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                    Fecha del Campeonato
                  </label>
                  <select
                    value={selectedDateId}
                    onChange={(e) => setSelectedDateId(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs sm:text-sm text-white focus:outline-none focus:border-amber-400"
                  >
                    {tournamentDates.length === 0 && (
                      <option value="">Sin fechas registradas</option>
                    )}
                    {tournamentDates.map((d, idx) => (
                      <option key={d.id} value={d.id}>
                        Fecha {d.numero_fecha || d.orden || idx + 1}
                        {d.nombre || d.titulo_fecha ? ` - ${d.nombre || d.titulo_fecha}` : ""}
                      </option>
                    ))}
                  </select>
                </div>

                {canEdit && (
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                      Resultado base para puntaje
                    </label>
                    <select
                      value={selectedSaved?.id || ""}
                      onChange={(e) => {
                        const found = savedResults.find((r) => String(r.id) === e.target.value);
                        if (found) setSelectedSaved(found);
                      }}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs sm:text-sm text-white focus:outline-none focus:border-amber-400"
                    >
                      {savedResults.length === 0 && (
                        <option value="">No hay resultados guardados</option>
                      )}
                      {savedResults.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.titulo || r.pista || `Sesión ${r.id}`}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {canEdit && (
                <div className="pt-3 border-t border-slate-800/80 space-y-3">
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Escala de Puntos por Posición (1° a 10°)
                  </div>
                  <div className="grid grid-cols-5 sm:grid-cols-10 gap-2">
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((pos) => (
                      <div key={pos} className="bg-slate-900/90 border border-slate-800 rounded-xl p-2">
                        <label className="block text-[10px] font-bold text-slate-400 text-center">
                          {pos}°
                        </label>
                        <input
                          type="number"
                          value={pointSystem[pos] ?? 0}
                          onChange={(e) =>
                            setPointSystem((prev) => ({
                              ...prev,
                              [pos]: Number(e.target.value)
                            }))
                          }
                          className="w-full mt-1 bg-slate-950 border border-slate-700 rounded-lg px-1.5 py-1 text-center text-xs font-mono font-bold text-amber-300"
                        />
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={handleAssignTournamentPoints}
                      disabled={assigningPoints}
                      className="px-4 py-2 rounded-xl text-xs font-extrabold bg-amber-500 text-slate-950 hover:bg-amber-400 disabled:opacity-50 transition flex items-center gap-1.5"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      {assigningPoints ? "Asignando puntos..." : "Asignar Puntos a la Fecha"}
                    </button>
                  </div>
                </div>
              )}

              {tournamentFeedback && (
                <div className="text-xs font-semibold text-amber-200 bg-amber-500/15 border border-amber-500/40 px-4 py-2.5 rounded-xl">
                  {tournamentFeedback}
                </div>
              )}
            </div>

            <div className="bg-[#0d1118] border border-slate-800/90 rounded-2xl p-4 sm:p-6">
              <h3 className="text-lg font-black text-white mb-4">
                Tabla General del Campeonato
              </h3>

              {loadingTournament ? (
                <div className="text-sm text-slate-400 py-6 text-center">
                  Cargando tabla del torneo...
                </div>
              ) : tournamentStandings.length === 0 ? (
                <div className="text-sm text-slate-400 py-6 text-center">
                  Aún no hay puntajes cargados para este campeonato.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs sm:text-sm">
                    <thead>
                      <tr className="bg-slate-900/90 border-b border-slate-800 text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                        <th className="py-2.5 px-3">Pos</th>
                        <th className="py-2.5 px-3">Piloto</th>
                        <th className="py-2.5 px-3 text-center">Fechas</th>
                        <th className="py-2.5 px-3 text-center">Victorias</th>
                        <th className="py-2.5 px-3 text-center">Podios</th>
                        <th className="py-2.5 px-3 text-right">Puntos</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70">
                      {tournamentStandings.map((row, idx) => (
                        <tr key={row.pilot + idx} className="hover:bg-slate-900/60">
                          <td className="py-2.5 px-3 font-mono font-black text-amber-400">
                            {idx + 1}
                          </td>
                          <td className="py-2.5 px-3 font-bold text-white">{row.pilot}</td>
                          <td className="py-2.5 px-3 text-center font-mono text-slate-300">
                            {row.entries}
                          </td>
                          <td className="py-2.5 px-3 text-center font-mono text-emerald-300">
                            {row.wins}
                          </td>
                          <td className="py-2.5 px-3 text-center font-mono text-sky-300">
                            {row.podiums}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono font-black text-amber-300 text-base">
                            {row.points}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {manualModalOpen && canEdit && (
          <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-[#0e131d] border border-slate-700 rounded-2xl w-full max-w-3xl p-5 sm:p-6 space-y-4 my-auto">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <h3 className="text-lg font-black text-white">Cargar Resultado Manual</h3>
                <button
                  type="button"
                  onClick={() => setManualModalOpen(false)}
                  className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleCreateManualResult} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-400 mb-1">
                      Título
                    </label>
                    <input
                      type="text"
                      value={manualTitle}
                      onChange={(e) => setManualTitle(e.target.value)}
                      placeholder="Ej: PE1 San Ignacio"
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-400 mb-1">
                      Circuito / Tramo
                    </label>
                    <input
                      type="text"
                      value={manualTrack}
                      onChange={(e) => setManualTrack(e.target.value)}
                      placeholder="Ej: Rally Misiones"
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-400 mb-1">
                      Tipo Sesión
                    </label>
                    <select
                      value={manualSessionType}
                      onChange={(e) => setManualSessionType(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                    >
                      <option value="CARRERA">CARRERA</option>
                      <option value="CLASIFICACIÓN">CLASIFICACIÓN</option>
                      <option value="PRÁCTICA">PRÁCTICA</option>
                      <option value="TRAMO RALLY">TRAMO RALLY</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-400 mb-1">
                      Fecha
                    </label>
                    <input
                      type="date"
                      value={manualDate}
                      onChange={(e) => setManualDate(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                    />
                  </div>
                </div>

                <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                  {manualRows.map((r, idx) => (
                    <div
                      key={idx}
                      className="grid grid-cols-12 gap-2 items-center bg-slate-900/70 p-2 rounded-xl border border-slate-800"
                    >
                      <input
                        type="number"
                        value={r.pos}
                        onChange={(e) => {
                          const copy = [...manualRows];
                          copy[idx].pos = e.target.value;
                          setManualRows(copy);
                        }}
                        placeholder="Pos"
                        className="col-span-2 sm:col-span-1 bg-slate-950 border border-slate-700 rounded-lg px-2 py-1.5 text-xs text-center font-mono"
                      />
                      <input
                        type="text"
                        value={r.driverName}
                        onChange={(e) => {
                          const copy = [...manualRows];
                          copy[idx].driverName = e.target.value;
                          setManualRows(copy);
                        }}
                        placeholder="Nombre Piloto"
                        className="col-span-5 sm:col-span-4 bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
                      />
                      <input
                        type="text"
                        value={r.carName}
                        onChange={(e) => {
                          const copy = [...manualRows];
                          copy[idx].carName = e.target.value;
                          setManualRows(copy);
                        }}
                        placeholder="Auto"
                        className="col-span-5 sm:col-span-3 bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
                      />
                      <input
                        type="text"
                        value={r.bestLap}
                        onChange={(e) => {
                          const copy = [...manualRows];
                          copy[idx].bestLap = e.target.value;
                          setManualRows(copy);
                        }}
                        placeholder="01:23.456"
                        className="col-span-6 sm:col-span-3 bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono text-white"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setManualRows((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="col-span-6 sm:col-span-1 text-rose-400 hover:text-rose-300 flex justify-center py-1"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() =>
                      setManualRows((prev) => [
                        ...prev,
                        {
                          pos: prev.length + 1,
                          driverName: "",
                          carName: "",
                          nationality: "",
                          bestLap: "",
                          totalTime: "",
                          status: "OK"
                        }
                      ])
                    }
                    className="px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-800 text-slate-200 hover:bg-slate-700 flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Agregar Piloto
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setManualModalOpen(false)}
                      className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-800 text-slate-300"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={creatingManual}
                      className="px-4 py-2 rounded-xl text-xs font-extrabold bg-amber-500 text-slate-950 hover:bg-amber-400 disabled:opacity-50"
                    >
                      {creatingManual ? "Guardando..." : "Guardar Resultado"}
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        )}

        {editingResult && canEdit && (
          <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-[#0e131d] border border-slate-700 rounded-2xl w-full max-w-3xl p-5 sm:p-6 space-y-4 my-auto">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <h3 className="text-lg font-black text-white">Editar Resultado Guardado</h3>
                <button
                  type="button"
                  onClick={() => setEditingResult(null)}
                  className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleUpdateResult} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-400 mb-1">
                      Título
                    </label>
                    <input
                      type="text"
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-400 mb-1">
                      Circuito / Tramo
                    </label>
                    <input
                      type="text"
                      value={editTrack}
                      onChange={(e) => setEditTrack(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-400 mb-1">
                      Tipo Sesión
                    </label>
                    <select
                      value={editSessionType}
                      onChange={(e) => setEditSessionType(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                    >
                      <option value="CARRERA">CARRERA</option>
                      <option value="CLASIFICACIÓN">CLASIFICACIÓN</option>
                      <option value="PRÁCTICA">PRÁCTICA</option>
                      <option value="TRAMO RALLY">TRAMO RALLY</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-400 mb-1">
                      Fecha
                    </label>
                    <input
                      type="date"
                      value={editDate}
                      onChange={(e) => setEditDate(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                    />
                  </div>
                </div>

                <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                  {editRows.map((r, idx) => (
                    <div
                      key={idx}
                      className="grid grid-cols-12 gap-2 items-center bg-slate-900/70 p-2 rounded-xl border border-slate-800"
                    >
                      <input
                        type="number"
                        value={r.pos}
                        onChange={(e) => {
                          const copy = [...editRows];
                          copy[idx].pos = e.target.value;
                          setEditRows(copy);
                        }}
                        className="col-span-2 sm:col-span-1 bg-slate-950 border border-slate-700 rounded-lg px-2 py-1.5 text-xs text-center font-mono"
                      />
                      <input
                        type="text"
                        value={r.driverName}
                        onChange={(e) => {
                          const copy = [...editRows];
                          copy[idx].driverName = e.target.value;
                          setEditRows(copy);
                        }}
                        className="col-span-5 sm:col-span-4 bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
                      />
                      <input
                        type="text"
                        value={r.carName}
                        onChange={(e) => {
                          const copy = [...editRows];
                          copy[idx].carName = e.target.value;
                          setEditRows(copy);
                        }}
                        className="col-span-5 sm:col-span-3 bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
                      />
                      <input
                        type="text"
                        value={r.bestLapFormatted}
                        onChange={(e) => {
                          const copy = [...editRows];
                          copy[idx].bestLapFormatted = e.target.value;
                          setEditRows(copy);
                        }}
                        className="col-span-6 sm:col-span-3 bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono text-white"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setEditRows((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="col-span-6 sm:col-span-1 text-rose-400 hover:text-rose-300 flex justify-center py-1"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() =>
                      setEditRows((prev) => [
                        ...prev,
                        {
                          pos: prev.length + 1,
                          driverName: "",
                          carName: "",
                          bestLapFormatted: "",
                          totalTime: "",
                          status: "OK"
                        }
                      ])
                    }
                    className="px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-800 text-slate-200 hover:bg-slate-700 flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Agregar Fila
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingResult(null)}
                      className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-800 text-slate-300"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={updatingResult}
                      className="px-4 py-2 rounded-xl text-xs font-extrabold bg-amber-500 text-slate-950 hover:bg-amber-400 disabled:opacity-50"
                    >
                      {updatingResult ? "Actualizando..." : "Guardar Cambios"}
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}