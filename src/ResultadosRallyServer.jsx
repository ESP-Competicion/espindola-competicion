import { useState, useEffect } from "react";
import { db } from "./api";
import {
  Flag,
  Clock,
  Trophy,
  Plus,
  Trash2,
  Edit3,
  Save,
  X,
  CheckCircle2,
  Award,
  Car,
  User,
  Calendar,
  MapPin,
  AlertCircle,
  SlidersHorizontal,
  ListOrdered,
  FileSpreadsheet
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
  if (Array.isArray(data.results)) return data.results;
  if (typeof data === "object") {
    const found = Object.values(data).find((v) => Array.isArray(v));
    if (found) return found;
  }
  return [];
};

const parseStageTimeMs = (val) => {
  if (val === null || val === undefined || val === "") return null;
  if (typeof val === "number") {
    if (!Number.isFinite(val) || val <= 0) return null;
    return val > 10000 ? val : val * 1000;
  }
  const s = String(val).trim();
  if (!s || s === "-" || ["dnf", "ret", "aband", "dsq", "dns"].includes(s.toLowerCase())) {
    return null;
  }

  if (s.includes(":")) {
    const parts = s.split(":").map((p) => p.trim());
    if (parts.length === 2) {
      const m = parseFloat(parts[0]);
      const sec = parseFloat(parts[1].replace(",", "."));
      if (!Number.isNaN(m) && !Number.isNaN(sec)) {
        const ms = (m * 60 + sec) * 1000;
        return ms > 0 ? ms : null;
      }
    } else if (parts.length === 3) {
      const h = parseFloat(parts[0]);
      const m = parseFloat(parts[1]);
      const sec = parseFloat(parts[2].replace(",", "."));
      if (!Number.isNaN(h) && !Number.isNaN(m) && !Number.isNaN(sec)) {
        const ms = (h * 3600 + m * 60 + sec) * 1000;
        return ms > 0 ? ms : null;
      }
    }
  }

  const num = parseFloat(s.replace(",", "."));
  if (Number.isNaN(num) || num <= 0) return null;
  return num > 10000 ? num : num * 1000;
};

const formatStageTime = (ms) => {
  if (!ms || !Number.isFinite(ms) || ms <= 0) return "--:--.---";
  const totalMs = Math.round(ms);
  const hrs = Math.floor(totalMs / 3600000);
  const mins = Math.floor((totalMs % 3600000) / 60000);
  const secs = Math.floor((totalMs % 60000) / 1000);
  const millis = totalMs % 1000;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}.${String(millis).padStart(3, "0")}`;
  }
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}.${String(millis).padStart(3, "0")}`;
};

const formatGapTime = (ms) => {
  if (ms === null || ms === undefined || !Number.isFinite(ms) || ms <= 0) return "—";
  const secs = ms / 1000;
  if (secs < 60) return `+${secs.toFixed(3)}s`;
  const mins = Math.floor(secs / 60);
  const rem = (secs % 60).toFixed(3).padStart(6, "0");
  return `+${mins}:${rem}`;
};

const getRallyPayload = (record) => {
  if (!record) return { stages: [], entries: [], meta: {} };
  let raw = record.datos_json ?? record.datos ?? record.json ?? null;
  if (typeof raw === "string") {
    try {
      raw = JSON.parse(raw);
    } catch {
      raw = null;
    }
  }
  if (!raw || typeof raw !== "object") {
    return { stages: [], entries: [], meta: {} };
  }
  if (Array.isArray(raw)) {
    return {
      stages: [{ id: "pe1", name: record.pista || "PE1", distanceKm: "" }],
      entries: raw,
      meta: {}
    };
  }
  const stages = Array.isArray(raw.stages)
    ? raw.stages
    : Array.isArray(raw.tramos)
    ? raw.tramos
    : [];
  const entries = Array.isArray(raw.entries)
    ? raw.entries
    : Array.isArray(raw.pilotos)
    ? raw.pilotos
    : Array.isArray(raw.drivers)
    ? raw.drivers
    : Array.isArray(raw.rows)
    ? raw.rows
    : [];
  return {
    stages,
    entries,
    meta: raw.meta || {}
  };
};

export default function ResultadoRallyServer({ profile, isAdmin, user }) {
  const canEdit = Boolean(isAdmin || profile?.es_admin || profile?.role === "admin");

  const [rallies, setRallies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedRallyId, setSelectedRallyId] = useState(null);
  const [activeStageFilter, setActiveStageFilter] = useState("ALL");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [officialPilots, setOfficialPilots] = useState([]);
  const [feedback, setFeedback] = useState("");

  const [tournaments, setTournaments] = useState([]);
  const [tournamentDates, setTournamentDates] = useState([]);
  const [pointsModalOpen, setPointsModalOpen] = useState(false);
  const [pointsRallyItem, setPointsRallyItem] = useState(null);
  const [selectedTournamentId, setSelectedTournamentId] = useState("");
  const [selectedDateId, setSelectedDateId] = useState("");
  const [stagePointsScale, setStagePointsScale] = useState({
    1: 5, 2: 4, 3: 3, 4: 2, 5: 1
  });
  const [overallPointsScale, setOverallPointsScale] = useState({
    1: 25, 2: 18, 3: 15, 4: 12, 5: 10, 6: 8, 7: 6, 8: 4, 9: 2, 10: 1
  });
  const [savingPoints, setSavingPoints] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingRally, setEditingRally] = useState(null);
  const [rallyTitle, setRallyTitle] = useState("");
  const [rallyLocation, setRallyLocation] = useState("");
  const [rallyDate, setRallyDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [stagesList, setStagesList] = useState([
    { id: "pe1", name: "PE1 - Tramo 1", distanceKm: "" }
  ]);
  const [pilotEntries, setPilotEntries] = useState([
    {
      driverName: "",
      carName: "",
      category: "RC2",
      status: "OK",
      penaltySeconds: 0,
      stageTimes: { pe1: "" }
    }
  ]);
  const [savingRally, setSavingRally] = useState(false);

  const loadRallies = async () => {
    setLoading(true);
    try {
      const [resAll, resProfiles, resTournaments, resDates] = await Promise.all([
        db.select("resultados_sesiones", { order: "fecha.desc" }).catch(() => []),
        db.select("perfiles").catch(() => []),
        db.select("campeonatos").catch(() => []),
        db.select("campeonato_fechas").catch(() => [])
      ]);

      const allRows = extractRows(resAll);
      const rallyOnly = allRows.filter((item) => {
        const t = String(item.sesion_tipo || item.tipo || "").toLowerCase();
        const tit = String(item.titulo || "").toLowerCase();
        if (t.includes("rally") || t.includes("tramo") || tit.includes("rally") || tit.includes("pe")) {
          return true;
        }
        const payload = getRallyPayload(item);
        return payload.stages.length > 0 && payload.entries.length > 0;
      });

      const finalList = rallyOnly.length > 0 ? rallyOnly : allRows;
      setRallies(finalList);

      const officials = extractRows(resProfiles).filter(
        (p) => p.es_oficial === 1 || p.es_oficial === true || p.es_oficial === "1"
      );
      setOfficialPilots(officials);

      const tList = extractRows(resTournaments);
      setTournaments(tList);
      if (tList.length > 0 && !selectedTournamentId) {
        setSelectedTournamentId(String(tList[0].id));
      }

      setTournamentDates(extractRows(resDates));

      if (finalList.length > 0) {
        setSelectedRallyId((prev) => {
          if (prev && finalList.some((r) => String(r.id) === String(prev))) return prev;
          return finalList[0].id;
        });
      } else {
        setSelectedRallyId(null);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRallies();
  }, []);

  useEffect(() => {
    if (!selectedTournamentId) {
      setSelectedDateId("");
      return;
    }
    const matching = tournamentDates.filter(
      (d) => String(d.campeonato_id) === String(selectedTournamentId)
    );
    if (matching.length > 0) {
      setSelectedDateId(String(matching[0].id));
    } else {
      setSelectedDateId("");
    }
  }, [selectedTournamentId, tournamentDates]);

  const officialSet = new Set(
    officialPilots.map((p) => normalize(p.nombre_piloto || p.nombre || p.name))
  );

  const currentRally =
    rallies.find((r) => String(r.id) === String(selectedRallyId)) || rallies[0] || null;

  const { stages: currentStages, entries: currentEntries } = getRallyPayload(currentRally);

  const categoriesSet = new Set();
  currentEntries.forEach((e) => {
    if (e.category || e.categoria) categoriesSet.add(String(e.category || e.categoria).trim());
  });
  const availableCategories = Array.from(categoriesSet);

  const computedEntries = currentEntries
    .map((entry, idx) => {
      const driverName =
        entry.driverName ||
        entry.driver_name ||
        entry.piloto ||
        entry.nombre_piloto ||
        entry.nombre ||
        `Piloto ${idx + 1}`;
      const carName =
        entry.carName || entry.car_name || entry.auto || entry.vehiculo || "";
      const category = entry.category || entry.categoria || "GENERAL";
      const rawStatus = String(entry.status || entry.estado || "OK").toUpperCase();
      const status =
        rawStatus.includes("RET") || rawStatus.includes("ABAND") || rawStatus.includes("DNF")
          ? "RET"
          : rawStatus.includes("DSQ") || rawStatus.includes("DESCAL")
          ? "DSQ"
          : "OK";
      const penaltySec = Number(entry.penaltySeconds ?? entry.sancion_seg ?? 0) || 0;
      const penaltyMs = penaltySec > 0 ? penaltySec * 1000 : 0;

      const stageTimesMap = entry.stageTimes || entry.tiempos_tramos || entry.times || {};
      const parsedStages = {};
      let sumMs = 0;
      let hasAnyStageTime = false;

      currentStages.forEach((st, sIdx) => {
        const stKey = st.id || `pe${sIdx + 1}`;
        const rawVal =
          stageTimesMap[stKey] ??
          stageTimesMap[`pe${sIdx + 1}`] ??
          stageTimesMap[st.name] ??
          entry[stKey] ??
          null;
        const ms = parseStageTimeMs(rawVal);
        parsedStages[stKey] = ms;
        if (ms && ms > 0) {
          sumMs += ms;
          hasAnyStageTime = true;
        }
      });

      const explicitTotalMs = parseStageTimeMs(entry.totalTimeMs ?? entry.totalTime ?? entry.tiempo_total);
      const totalMs =
        status === "OK"
          ? (hasAnyStageTime ? sumMs : explicitTotalMs || 0) + penaltyMs
          : null;

      return {
        ...entry,
        _idx: idx,
        _driverName: driverName,
        _carName: carName,
        _category: category,
        _status: status,
        _penaltySec: penaltySec,
        _parsedStages: parsedStages,
        _totalMs: totalMs,
        _isOfficial: officialSet.has(normalize(driverName))
      };
    })
    .filter((item) => {
      if (categoryFilter !== "ALL" && item._category !== categoryFilter) return false;
      return true;
    })
    .sort((a, b) => {
      if (a._status !== "OK" && b._status === "OK") return 1;
      if (a._status === "OK" && b._status !== "OK") return -1;
      if (a._status !== "OK" && b._status !== "OK") return a._idx - b._idx;
      if (!a._totalMs && !b._totalMs) return a._idx - b._idx;
      if (!a._totalMs) return 1;
      if (!b._totalMs) return -1;
      return a._totalMs - b._totalMs;
    });

  const activeStageObj =
    activeStageFilter !== "ALL"
      ? currentStages.find((s, idx) => String(s.id || `pe${idx + 1}`) === String(activeStageFilter))
      : null;

  const activeStageKey = activeStageObj
    ? String(activeStageObj.id || "pe1")
    : null;

  const stageLeaderboard = activeStageKey
    ? [...computedEntries]
        .map((item) => ({
          ...item,
          _stageMs: item._parsedStages[activeStageKey] || null
        }))
        .sort((a, b) => {
          if (!a._stageMs && !b._stageMs) return a._idx - b._idx;
          if (!a._stageMs) return 1;
          if (!b._stageMs) return -1;
          return a._stageMs - b._stageMs;
        })
    : [];

  const displayRows = activeStageKey ? stageLeaderboard : computedEntries;
  const firstValidMs = activeStageKey
    ? stageLeaderboard.find((r) => r._stageMs && r._stageMs > 0)?._stageMs || null
    : computedEntries.find((r) => r._status === "OK" && r._totalMs && r._totalMs > 0)?._totalMs || null;

  const openCreateModal = () => {
    setEditingRally(null);
    setRallyTitle("");
    setRallyLocation("");
    setRallyDate(new Date().toISOString().slice(0, 10));
    setStagesList([{ id: "pe1", name: "PE1 - Tramo 1", distanceKm: "" }]);
    setPilotEntries([
      {
        driverName: "",
        carName: "",
        category: "RC2",
        status: "OK",
        penaltySeconds: 0,
        stageTimes: { pe1: "" }
      }
    ]);
    setModalOpen(true);
  };

  const openEditModal = (item) => {
    setEditingRally(item);
    setRallyTitle(item.titulo || "");
    setRallyLocation(item.pista || "");
    setRallyDate(item.fecha ? String(item.fecha).slice(0, 10) : new Date().toISOString().slice(0, 10));
    const payload = getRallyPayload(item);
    const stList =
      payload.stages.length > 0
        ? payload.stages.map((s, i) => ({
            id: s.id || `pe${i + 1}`,
            name: s.name || s.nombre || `PE${i + 1}`,
            distanceKm: s.distanceKm ?? s.km ?? ""
          }))
        : [{ id: "pe1", name: "PE1 - Tramo 1", distanceKm: "" }];

    setStagesList(stList);

    const pList =
      payload.entries.length > 0
        ? payload.entries.map((e, i) => {
            const stMap = e.stageTimes || e.tiempos_tramos || e.times || {};
            const formattedStageTimes = {};
            stList.forEach((st, sIdx) => {
              const key = st.id || `pe${sIdx + 1}`;
              const val = stMap[key] ?? stMap[`pe${sIdx + 1}`] ?? stMap[st.name] ?? e[key] ?? "";
              formattedStageTimes[key] =
                typeof val === "number" ? formatStageTime(val) : String(val || "");
            });
            return {
              driverName:
                e.driverName || e.driver_name || e.piloto || e.nombre_piloto || `Piloto ${i + 1}`,
              carName: e.carName || e.car_name || e.auto || "",
              category: e.category || e.categoria || "RC2",
              status: e.status || e.estado || "OK",
              penaltySeconds: Number(e.penaltySeconds ?? e.sancion_seg ?? 0) || 0,
              stageTimes: formattedStageTimes
            };
          })
        : [
            {
              driverName: "",
              carName: "",
              category: "RC2",
              status: "OK",
              penaltySeconds: 0,
              stageTimes: { [stList[0].id]: "" }
            }
          ];

    setPilotEntries(pList);
    setModalOpen(true);
  };

  const handleAddStage = () => {
    const nextIdx = stagesList.length + 1;
    const newId = `pe${nextIdx}_${Date.now().toString().slice(-4)}`;
    const newStage = { id: newId, name: `PE${nextIdx} - Tramo ${nextIdx}`, distanceKm: "" };
    setStagesList((prev) => [...prev, newStage]);
    setPilotEntries((prev) =>
      prev.map((p) => ({
        ...p,
        stageTimes: { ...(p.stageTimes || {}), [newId]: "" }
      }))
    );
  };

  const handleRemoveStage = (stageId) => {
    if (stagesList.length <= 1) return;
    setStagesList((prev) => prev.filter((s) => s.id !== stageId));
    setPilotEntries((prev) =>
      prev.map((p) => {
        const copyTimes = { ...(p.stageTimes || {}) };
        delete copyTimes[stageId];
        return { ...p, stageTimes: copyTimes };
      })
    );
  };

  const handleAddPilotRow = () => {
    const emptyTimes = {};
    stagesList.forEach((s) => {
      emptyTimes[s.id] = "";
    });
    setPilotEntries((prev) => [
      ...prev,
      {
        driverName: "",
        carName: "",
        category: "RC2",
        status: "OK",
        penaltySeconds: 0,
        stageTimes: emptyTimes
      }
    ]);
  };

  const handleSaveRally = async (e) => {
    e.preventDefault();
    setSavingRally(true);
    setFeedback("");
    try {
      const cleanEntries = pilotEntries
        .filter((p) => p.driverName.trim())
        .map((p) => ({
          driverName: p.driverName.trim(),
          carName: p.carName.trim(),
          category: p.category.trim() || "GENERAL",
          status: p.status || "OK",
          penaltySeconds: Number(p.penaltySeconds) || 0,
          stageTimes: p.stageTimes || {}
        }));

      const jsonPayload = {
        stages: stagesList,
        entries: cleanEntries
      };

      const recordPayload = {
        titulo: rallyTitle.trim() || `${rallyLocation.trim() || "Rally"} - Clasificación`,
        pista: rallyLocation.trim() || "Tramo / Rally",
        sesion_tipo: "RALLY",
        fecha: rallyDate ? new Date(rallyDate).toISOString() : new Date().toISOString(),
        datos_json: JSON.stringify(jsonPayload)
      };

      if (editingRally) {
        await db.update("resultados_sesiones", editingRally.id, recordPayload);
        setFeedback("Rally actualizado correctamente.");
      } else {
        const created = await db.insert("resultados_sesiones", recordPayload);
        if (created?.id) setSelectedRallyId(created.id);
        setFeedback("Rally guardado correctamente.");
      }

      setModalOpen(false);
      await loadRallies();
    } catch (err) {
      setFeedback(`Error al guardar rally: ${err?.message || ""}`);
    } finally {
      setSavingRally(false);
    }
  };

  const handleDeleteRally = async (id) => {
    if (!window.confirm("¿Seguro que querés borrar este resultado de rally?")) return;
    try {
      await db.delete("resultados_sesiones", id);
      if (String(selectedRallyId) === String(id)) setSelectedRallyId(null);
      await loadRallies();
      setFeedback("Resultado de rally eliminado.");
    } catch (err) {
      setFeedback(`Error al eliminar: ${err?.message || ""}`);
    }
  };

  const openPointsModal = (rallyItem) => {
    setPointsRallyItem(rallyItem);
    setPointsModalOpen(true);
    setFeedback("");
  };

  const handleAssignRallyPoints = async (e) => {
    e.preventDefault();
    if (!pointsRallyItem || !selectedTournamentId || !selectedDateId) {
      setFeedback("Seleccioná campeonato y fecha.");
      return;
    }

    setSavingPoints(true);
    setFeedback("");
    try {
      const { stages, entries } = getRallyPayload(pointsRallyItem);
      const pointsByPilot = {};

      const addPts = (name, pts) => {
        if (!name || !pts) return;
        const key = normalize(name) || name;
        if (!pointsByPilot[key]) {
          pointsByPilot[key] = { pilotName: name, total: 0, stagesPts: 0, overallPts: 0 };
        }
        pointsByPilot[key].total += pts;
      };

      const rankedOverall = entries
        .map((ent, idx) => {
          const dName = ent.driverName || ent.driver_name || ent.piloto || `Piloto ${idx + 1}`;
          const stMap = ent.stageTimes || ent.tiempos_tramos || ent.times || {};
          const rawStatus = String(ent.status || ent.estado || "OK").toUpperCase();
          const isOk = !rawStatus.includes("RET") && !rawStatus.includes("DSQ") && !rawStatus.includes("DNF");
          let sum = 0;
          stages.forEach((st, sIdx) => {
            const key = st.id || `pe${sIdx + 1}`;
            const ms = parseStageTimeMs(stMap[key] ?? stMap[`pe${sIdx + 1}`] ?? ent[key]);
            if (ms && ms > 0) sum += ms;
          });
          const penMs = (Number(ent.penaltySeconds ?? ent.sancion_seg ?? 0) || 0) * 1000;
          return { dName, isOk, totalMs: isOk && sum > 0 ? sum + penMs : null };
        })
        .filter((x) => x.isOk && x.totalMs)
        .sort((a, b) => a.totalMs - b.totalMs);

      rankedOverall.forEach((item, idx) => {
        const pts = Number(overallPointsScale[idx + 1] ?? 0);
        if (pts > 0) {
          addPts(item.dName, pts);
          const key = normalize(item.dName) || item.dName;
          pointsByPilot[key].overallPts += pts;
        }
      });

      stages.forEach((st, sIdx) => {
        const key = st.id || `pe${sIdx + 1}`;
        const stageRanked = entries
          .map((ent, idx) => {
            const dName = ent.driverName || ent.driver_name || ent.piloto || `Piloto ${idx + 1}`;
            const stMap = ent.stageTimes || ent.tiempos_tramos || ent.times || {};
            const ms = parseStageTimeMs(stMap[key] ?? stMap[`pe${sIdx + 1}`] ?? ent[key]);
            return { dName, ms };
          })
          .filter((x) => x.ms && x.ms > 0)
          .sort((a, b) => a.ms - b.ms);

        stageRanked.forEach((item, idx) => {
          const pts = Number(stagePointsScale[idx + 1] ?? 0);
          if (pts > 0) {
            addPts(item.dName, pts);
            const pKey = normalize(item.dName) || item.dName;
            pointsByPilot[pKey].stagesPts += pts;
          }
        });
      });

      const finalRanking = Object.values(pointsByPilot).sort((a, b) => b.total - a.total);
      for (let i = 0; i < finalRanking.length; i++) {
        const p = finalRanking[i];
        await db.insert("campeonato_resultados_fecha", {
          campeonato_id: selectedTournamentId,
          fecha_id: selectedDateId,
          piloto_nombre: p.pilotName,
          posicion_final: i + 1,
          puntos_total: p.total
        });
      }

      setFeedback("Puntajes de general y tramos asignados correctamente.");
      setPointsModalOpen(false);
    } catch (err) {
      setFeedback(`Error al asignar puntos: ${err?.message || ""}`);
    } finally {
      setSavingPoints(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#07090d] text-slate-100 pb-16">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 pt-5 space-y-5">
        <div className="bg-gradient-to-br from-[#0e131d] via-[#0b0f17] to-[#090c12] border border-slate-800/90 rounded-2xl p-4 sm:p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 shadow-xl">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold uppercase tracking-wider bg-amber-500/15 text-amber-300 border border-amber-500/30 mb-2">
              <Flag className="w-3 h-3" />
              RALLY • TRAMOS Y GENERAL
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              Resultados de Rally Server
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
              Tiempos por prueba especial (PE), clasificación general acumulada, penalizaciones y puntos.
            </p>
          </div>

          {canEdit && (
            <div className="flex flex-wrap items-center gap-2">
              {currentRally && (
                <button
                  type="button"
                  onClick={() => openPointsModal(currentRally)}
                  className="px-3.5 py-2 rounded-xl text-xs font-extrabold bg-emerald-500 text-slate-950 hover:bg-emerald-400 transition flex items-center gap-1.5"
                >
                  <Award className="w-4 h-4" />
                  Asignar Puntos Rally
                </button>
              )}
              <button
                type="button"
                onClick={openCreateModal}
                className="px-3.5 py-2 rounded-xl text-xs font-extrabold bg-amber-500 text-slate-950 hover:bg-amber-400 transition flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                Cargar Rally
              </button>
            </div>
          )}
        </div>

        {feedback && (
          <div className="bg-amber-500/15 border border-amber-400/40 text-amber-200 px-4 py-3 rounded-2xl flex items-center justify-between gap-3 text-xs sm:text-sm font-semibold">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
              <span>{feedback}</span>
            </div>
            <button
              type="button"
              onClick={() => setFeedback("")}
              className="text-xs text-amber-300 hover:text-white"
            >
              Cerrar
            </button>
          </div>
        )}

        {loading ? (
          <div className="bg-[#0d1118] border border-slate-800 rounded-2xl p-10 text-center text-slate-400 text-sm">
            Cargando resultados de rally...
          </div>
        ) : rallies.length === 0 ? (
          <div className="bg-[#0d1118] border border-slate-800 rounded-2xl p-10 text-center space-y-2">
            <FileSpreadsheet className="w-8 h-8 text-slate-500 mx-auto" />
            <h2 className="text-lg font-bold text-white">No hay rallies cargados</h2>
            <p className="text-sm text-slate-400">
              {canEdit
                ? "Usá el botón 'Cargar Rally' para registrar un rally con sus tramos (PE) y tiempos."
                : "Todavía no se publicaron resultados de rally."}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-4 space-y-2.5 max-h-[680px] overflow-y-auto pr-1">
              {rallies.map((r) => {
                const active = currentRally && String(currentRally.id) === String(r.id);
                return (
                  <div
                    key={r.id}
                    onClick={() => {
                      setSelectedRallyId(r.id);
                      setActiveStageFilter("ALL");
                      setCategoryFilter("ALL");
                    }}
                    className={`p-3.5 rounded-2xl border cursor-pointer transition ${
                      active
                        ? "bg-amber-500/12 border-amber-400/70 shadow-lg shadow-amber-500/10"
                        : "bg-[#0d1118] border-slate-800 hover:border-slate-700"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-800 text-amber-300">
                            RALLY
                          </span>
                          {r.fecha && (
                            <span className="text-[11px] text-slate-400 inline-flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              {new Date(r.fecha).toLocaleDateString("es-AR")}
                            </span>
                          )}
                        </div>
                        <h3 className="text-sm font-extrabold text-white mt-1.5 truncate">
                          {r.titulo || r.pista || "Rally"}
                        </h3>
                        {r.pista && (
                          <p className="text-xs text-slate-400 truncate mt-0.5 flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-slate-500" />
                            {r.pista}
                          </p>
                        )}
                      </div>

                      {canEdit && (
                        <div
                          className="flex items-center gap-1 shrink-0"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() => openPointsModal(r)}
                            title="Asignar puntos"
                            className="p-1.5 rounded-lg bg-slate-800 text-emerald-300 hover:bg-slate-700"
                          >
                            <Award className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(r)}
                            title="Editar rally"
                            className="p-1.5 rounded-lg bg-slate-800 text-amber-300 hover:bg-slate-700"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteRally(r.id)}
                            title="Eliminar rally"
                            className="p-1.5 rounded-lg bg-slate-800 text-rose-400 hover:bg-slate-700"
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

            <div className="lg:col-span-8 space-y-4">
              {currentRally && (
                <div className="bg-[#0d1118] border border-slate-800/90 rounded-2xl p-4 sm:p-5 space-y-4 shadow-xl">
                  <div className="border-b border-slate-800 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h2 className="text-xl sm:text-2xl font-black text-white">
                        {currentRally.titulo || currentRally.pista}
                      </h2>
                      <p className="text-xs sm:text-sm text-slate-400">
                        {currentRally.pista || "Rally"} •{" "}
                        {currentRally.fecha
                          ? new Date(currentRally.fecha).toLocaleDateString("es-AR")
                          : ""}
                      </p>
                    </div>

                    {availableCategories.length > 0 && (
                      <div className="flex items-center gap-2">
                        <SlidersHorizontal className="w-3.5 h-3.5 text-slate-400" />
                        <select
                          value={categoryFilter}
                          onChange={(e) => setCategoryFilter(e.target.value)}
                          className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-amber-400"
                        >
                          <option value="ALL">Todas las Clases</option>
                          {availableCategories.map((cat) => (
                            <option key={cat} value={cat}>
                              Clase {cat}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveStageFilter("ALL")}
                      className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition ${
                        activeStageFilter === "ALL"
                          ? "bg-amber-500 text-slate-950"
                          : "bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800"
                      }`}
                    >
                      GENERAL RALLY
                    </button>
                    {currentStages.map((st, idx) => {
                      const stKey = String(st.id || `pe${idx + 1}`);
                      const isAct = String(activeStageFilter) === stKey;
                      return (
                        <button
                          key={stKey}
                          type="button"
                          onClick={() => setActiveStageFilter(stKey)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                            isAct
                              ? "bg-amber-500 text-slate-950"
                              : "bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800"
                          }`}
                        >
                          {st.name || st.nombre || `PE${idx + 1}`}
                          {st.distanceKm ? ` (${st.distanceKm} km)` : ""}
                        </button>
                      );
                    })}
                  </div>

                  {displayRows.length === 0 ? (
                    <div className="text-center py-8 text-sm text-slate-400">
                      No hay pilotos cargados para este filtro.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs sm:text-sm">
                        <thead>
                          <tr className="bg-slate-900/95 border-b border-slate-800 text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                            <th className="py-2.5 px-3 w-14">Pos</th>
                            <th className="py-2.5 px-3">Piloto</th>
                            <th className="py-2.5 px-3 hidden sm:table-cell">Clase / Auto</th>
                            <th className="py-2.5 px-3 text-right">
                              {activeStageKey ? "Tiempo PE" : "Tiempo Total"}
                            </th>
                            <th className="py-2.5 px-3 text-right hidden md:table-cell">Diferencia</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/70">
                          {displayRows.map((r, idx) => {
                            const isRet = !activeStageKey && r._status === "RET";
                            const isDsq = !activeStageKey && r._status === "DSQ";
                            const timeMs = activeStageKey ? r._stageMs : r._totalMs;
                            const isLeader =
                              !isRet &&
                              !isDsq &&
                              timeMs &&
                              firstValidMs &&
                              timeMs === firstValidMs &&
                              idx === 0;
                            const diffStr = isRet
                              ? "RET"
                              : isDsq
                              ? "DSQ"
                              : !timeMs
                              ? "—"
                              : idx === 0 || !firstValidMs
                              ? "LÍDER"
                              : formatGapTime(Math.max(0, timeMs - firstValidMs));

                            return (
                              <tr
                                key={`${r._idx}-${r._driverName}`}
                                className="hover:bg-slate-900/60 transition"
                              >
                                <td className="py-2.5 px-3 font-mono font-black">
                                  {isRet || isDsq ? (
                                    <span
                                      className={`px-2 py-0.5 rounded text-[11px] ${
                                        isDsq
                                          ? "bg-rose-500/20 text-rose-300"
                                          : "bg-amber-500/20 text-amber-300"
                                      }`}
                                    >
                                      {isDsq ? "DSQ" : "RET"}
                                    </span>
                                  ) : (
                                    <span
                                      className={`inline-flex items-center justify-center w-7 h-7 rounded-lg text-xs ${
                                        idx === 0
                                          ? "bg-amber-400 text-slate-950"
                                          : idx === 1
                                          ? "bg-slate-300 text-slate-950"
                                          : idx === 2
                                          ? "bg-amber-700 text-white"
                                          : "bg-slate-800 text-slate-200"
                                      }`}
                                    >
                                      {idx + 1}
                                    </span>
                                  )}
                                </td>

                                <td className="py-2.5 px-3">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span className="font-bold text-white">{r._driverName}</span>
                                    {r._isOfficial && (
                                      <span className="text-[10px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                                        OFICIAL
                                      </span>
                                    )}
                                    {!activeStageKey && r._penaltySec > 0 && (
                                      <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300">
                                        +{r._penaltySec}s PEN
                                      </span>
                                    )}
                                  </div>
                                  <div className="sm:hidden text-[11px] text-slate-400 mt-0.5">
                                    {r._category} {r._carName ? `• ${r._carName}` : ""}
                                  </div>
                                </td>

                                <td className="py-2.5 px-3 text-slate-300 hidden sm:table-cell">
                                  <span className="text-xs font-bold px-2 py-0.5 rounded bg-slate-800 text-amber-300 mr-1.5">
                                    {r._category}
                                  </span>
                                  <span>{r._carName || ""}</span>
                                </td>

                                <td className="py-2.5 px-3 text-right font-mono font-bold text-emerald-300">
                                  {timeMs ? formatStageTime(timeMs) : "—"}
                                </td>

                                <td className="py-2.5 px-3 text-right font-mono text-slate-400 hidden md:table-cell">
                                  {diffStr === "LÍDER" ? (
                                    <span className="text-amber-400 font-bold">LÍDER</span>
                                  ) : (
                                    diffStr
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {modalOpen && canEdit && (
          <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-[#0e131d] border border-slate-700 rounded-2xl w-full max-w-5xl p-5 sm:p-6 space-y-4 my-auto">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <h3 className="text-lg font-black text-white">
                  {editingRally ? "Editar Rally" : "Cargar Nuevo Rally"}
                </h3>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSaveRally} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-400 mb-1">
                      Nombre del Rally
                    </label>
                    <input
                      type="text"
                      value={rallyTitle}
                      onChange={(e) => setRallyTitle(e.target.value)}
                      placeholder="Ej: Rally de Misiones - Fecha 3"
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-400 mb-1">
                      Ubicación / Tramos
                    </label>
                    <input
                      type="text"
                      value={rallyLocation}
                      onChange={(e) => setRallyLocation(e.target.value)}
                      placeholder="Ej: Alem / Cerro Azul"
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-400 mb-1">
                      Fecha
                    </label>
                    <input
                      type="date"
                      value={rallyDate}
                      onChange={(e) => setRallyDate(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                    />
                  </div>
                </div>

                <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
                      Tramos / Pruebas Especiales (PE)
                    </span>
                    <button
                      type="button"
                      onClick={handleAddStage}
                      className="px-2.5 py-1 rounded-lg text-xs font-bold bg-slate-800 text-white hover:bg-slate-700 flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Agregar PE
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                    {stagesList.map((st, idx) => (
                      <div
                        key={st.id}
                        className="flex items-center gap-1.5 bg-slate-950 border border-slate-800 rounded-xl p-2"
                      >
                        <input
                          type="text"
                          value={st.name}
                          onChange={(e) => {
                            const copy = [...stagesList];
                            copy[idx].name = e.target.value;
                            setStagesList(copy);
                          }}
                          placeholder={`PE${idx + 1}`}
                          className="flex-1 bg-transparent text-xs font-semibold text-white focus:outline-none"
                        />
                        <input
                          type="text"
                          value={st.distanceKm}
                          onChange={(e) => {
                            const copy = [...stagesList];
                            copy[idx].distanceKm = e.target.value;
                            setStagesList(copy);
                          }}
                          placeholder="km"
                          className="w-14 bg-slate-900 border border-slate-700 rounded px-1.5 py-1 text-xs text-center text-slate-300"
                        />
                        {stagesList.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveStage(st.id)}
                            className="text-rose-400 hover:text-rose-300 p-1"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                  {pilotEntries.map((p, pIdx) => (
                    <div
                      key={pIdx}
                      className="bg-slate-900/70 border border-slate-800 rounded-xl p-2.5 space-y-2"
                    >
                      <div className="grid grid-cols-12 gap-2 items-center">
                        <input
                          type="text"
                          value={p.driverName}
                          onChange={(e) => {
                            const copy = [...pilotEntries];
                            copy[pIdx].driverName = e.target.value;
                            setPilotEntries(copy);
                          }}
                          placeholder="Piloto"
                          className="col-span-6 sm:col-span-3 bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
                        />
                        <input
                          type="text"
                          value={p.carName}
                          onChange={(e) => {
                            const copy = [...pilotEntries];
                            copy[pIdx].carName = e.target.value;
                            setPilotEntries(copy);
                          }}
                          placeholder="Auto"
                          className="col-span-6 sm:col-span-3 bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
                        />
                        <input
                          type="text"
                          value={p.category}
                          onChange={(e) => {
                            const copy = [...pilotEntries];
                            copy[pIdx].category = e.target.value;
                            setPilotEntries(copy);
                          }}
                          placeholder="Clase"
                          className="col-span-4 sm:col-span-2 bg-slate-950 border border-slate-700 rounded-lg px-2 py-1.5 text-xs text-white"
                        />
                        <input
                          type="number"
                          value={p.penaltySeconds}
                          onChange={(e) => {
                            const copy = [...pilotEntries];
                            copy[pIdx].penaltySeconds = e.target.value;
                            setPilotEntries(copy);
                          }}
                          placeholder="Pen (s)"
                          className="col-span-4 sm:col-span-1 bg-slate-950 border border-slate-700 rounded-lg px-2 py-1.5 text-xs text-center font-mono text-rose-300"
                        />
                        <select
                          value={p.status}
                          onChange={(e) => {
                            const copy = [...pilotEntries];
                            copy[pIdx].status = e.target.value;
                            setPilotEntries(copy);
                          }}
                          className="col-span-3 sm:col-span-2 bg-slate-950 border border-slate-700 rounded-lg px-2 py-1.5 text-xs text-white"
                        >
                          <option value="OK">OK</option>
                          <option value="RET">RET</option>
                          <option value="DSQ">DSQ</option>
                        </select>
                        <button
                          type="button"
                          onClick={() =>
                            setPilotEntries((prev) => prev.filter((_, i) => i !== pIdx))
                          }
                          className="col-span-1 text-rose-400 hover:text-rose-300 flex justify-center"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {stagesList.map((st, sIdx) => (
                          <div key={st.id} className="flex items-center gap-1 bg-slate-950 border border-slate-800 rounded-lg px-2 py-1">
                            <span className="text-[10px] font-bold text-slate-400">
                              PE{sIdx + 1}:
                            </span>
                            <input
                              type="text"
                              value={p.stageTimes?.[st.id] ?? ""}
                              onChange={(e) => {
                                const copy = [...pilotEntries];
                                copy[pIdx].stageTimes = {
                                  ...(copy[pIdx].stageTimes || {}),
                                  [st.id]: e.target.value
                                };
                                setPilotEntries(copy);
                              }}
                              placeholder="04:12.340"
                              className="w-24 bg-transparent text-xs font-mono text-emerald-300 focus:outline-none"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <button
                    type="button"
                    onClick={handleAddPilotRow}
                    className="px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-800 text-slate-200 hover:bg-slate-700 flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Agregar Piloto
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setModalOpen(false)}
                      className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-800 text-slate-300"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={savingRally}
                      className="px-4 py-2 rounded-xl text-xs font-extrabold bg-amber-500 text-slate-950 hover:bg-amber-400 disabled:opacity-50"
                    >
                      {savingRally ? "Guardando..." : "Guardar Rally"}
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        )}

        {pointsModalOpen && canEdit && (
          <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-[#0e131d] border border-slate-700 rounded-2xl w-full max-w-2xl p-5 sm:p-6 space-y-4 my-auto">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <h3 className="text-lg font-black text-white">Asignar Puntos de Rally</h3>
                <button
                  type="button"
                  onClick={() => setPointsModalOpen(false)}
                  className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleAssignRallyPoints} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">
                      Campeonato
                    </label>
                    <select
                      value={selectedTournamentId}
                      onChange={(e) => setSelectedTournamentId(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                    >
                      {tournaments.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.nombre || t.titulo || `Campeonato ${t.id}`}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">
                      Fecha
                    </label>
                    <select
                      value={selectedDateId}
                      onChange={(e) => setSelectedDateId(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                    >
                      {tournamentDates
                        .filter((d) => String(d.campeonato_id) === String(selectedTournamentId))
                        .map((d, idx) => (
                          <option key={d.id} value={d.id}>
                            Fecha {d.numero_fecha || d.orden || idx + 1}
                            {d.nombre || d.titulo_fecha ? ` - ${d.nombre || d.titulo_fecha}` : ""}
                          </option>
                        ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="text-xs font-bold uppercase text-slate-400">
                    Puntos General (1° a 10°)
                  </div>
                  <div className="grid grid-cols-5 sm:grid-cols-10 gap-2">
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((pos) => (
                      <div key={pos} className="bg-slate-900 border border-slate-800 rounded-xl p-1.5">
                        <label className="block text-[10px] font-bold text-slate-400 text-center">
                          {pos}°
                        </label>
                        <input
                          type="number"
                          value={overallPointsScale[pos] ?? 0}
                          onChange={(e) =>
                            setOverallPointsScale((prev) => ({
                              ...prev,
                              [pos]: Number(e.target.value)
                            }))
                          }
                          className="w-full mt-1 bg-slate-950 border border-slate-700 rounded px-1 py-1 text-center text-xs font-mono text-amber-300"
                        />
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="text-xs font-bold uppercase text-slate-400">
                    Puntos por Tramo / PE (1° a 5°)
                  </div>
                  <div className="grid grid-cols-5 gap-2">
                    {[1, 2, 3, 4, 5].map((pos) => (
                      <div key={pos} className="bg-slate-900 border border-slate-800 rounded-xl p-1.5">
                        <label className="block text-[10px] font-bold text-slate-400 text-center">
                          {pos}° PE
                        </label>
                        <input
                          type="number"
                          value={stagePointsScale[pos] ?? 0}
                          onChange={(e) =>
                            setStagePointsScale((prev) => ({
                              ...prev,
                              [pos]: Number(e.target.value)
                            }))
                          }
                          className="w-full mt-1 bg-slate-950 border border-slate-700 rounded px-1 py-1 text-center text-xs font-mono text-emerald-300"
                        />
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setPointsModalOpen(false)}
                    className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-800 text-slate-300"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={savingPoints}
                    className="px-4 py-2 rounded-xl text-xs font-extrabold bg-emerald-500 text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
                  >
                    {savingPoints ? "Asignando..." : "Asignar Puntos"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}