import { useState, useEffect, useRef } from "react";
import { db } from "./api";
import { jsPDF } from "jspdf";
import {
  FileText,
  Trophy,
  Plus,
  Trash2,
  Edit3,
  ChevronDown,
  ChevronUp,
  Search,
  Award,
  CheckCircle2,
  X,
  Calendar,
  Flag,
  ShieldAlert,
  Sparkles,
  Download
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

const parseTiempoMs = (val) => {
  if (val === null || val === undefined || val === "") return null;
  if (typeof val === "number") {
    if (!Number.isFinite(val) || val <= 0) return null;
    return val > 10000 ? val : val * 1000;
  }
  const s = String(val).trim();
  if (!s || s === "-" || s.toLowerCase() === "dnf" || s.toLowerCase() === "dsq") return null;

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

const formatTiempo = (ms) => {
  if (!ms || !Number.isFinite(ms) || ms <= 0) return "--:--.---";
  const totalMs = Math.round(ms);
  const mins = Math.floor(totalMs / 60000);
  const secs = Math.floor((totalMs % 60000) / 1000);
  const millis = totalMs % 1000;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}.${String(millis).padStart(3, "0")}`;
};

const formatDiff = (ms) => {
  if (ms === null || ms === undefined || !Number.isFinite(ms) || ms <= 0) return "—";
  const secs = ms / 1000;
  if (secs < 60) return `+${secs.toFixed(3)}s`;
  const mins = Math.floor(secs / 60);
  const rem = (secs % 60).toFixed(3).padStart(6, "0");
  return `+${mins}:${rem}`;
};

const getSessionRows = (item) => {
  if (!item) return [];
  let raw = item.datos_json ?? item.datos ?? item.filas ?? item.resultados ?? [];
  if (typeof raw === "string") {
    try {
      raw = JSON.parse(raw);
    } catch {
      raw = [];
    }
  }
  if (Array.isArray(raw)) return raw;
  if (raw && typeof raw === "object" && Array.isArray(raw.rows)) return raw.rows;
  return [];
};

const getRowDriver = (r) =>
  r.driverName ||
  r.driver_name ||
  r.piloto ||
  r.piloto_nombre ||
  r.nombre_piloto ||
  r.nombre ||
  r.name ||
  "Piloto";

const getRowCar = (r) =>
  r.carName || r.car_name || r.auto || r.vehiculo || r.car || "";

const getRowTimeRaw = (r) =>
  r.totalTime ||
  r.total_time ||
  r.tiempo ||
  r.tiempo_total ||
  r.bestLapFormatted ||
  r.bestLap ||
  r.mejor_vuelta ||
  r.lastLapFormatted ||
  "";

const getRowStatus = (r) => {
  const s = String(r.status || r.estado || "OK").toUpperCase();
  if (s.includes("DSQ") || s.includes("DESCAL")) return "DSQ";
  if (s.includes("DNF") || s.includes("ABAND") || s.includes("RETIR")) return "DNF";
  return "OK";
};

const getRowPenalty = (r) =>
  r.penalty || r.sancion || r.sancion_aplicada || "";

export default function Resultados({ profile, isAdmin, user }) {
  const canEdit = Boolean(isAdmin || profile?.es_admin || profile?.role === "admin");

  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedSessionId, setSelectedSessionId] = useState(null);
  const [expandedRowIdx, setExpandedRowIdx] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [officialPilots, setOfficialPilots] = useState([]);

  const [tournaments, setTournaments] = useState([]);
  const [tournamentDates, setTournamentDates] = useState([]);
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [assignSessionItem, setAssignSessionItem] = useState(null);
  const [assignTournamentId, setAssignTournamentId] = useState("");
  const [assignDateId, setAssignDateId] = useState("");
  const [assignPointsMap, setAssignPointsMap] = useState({
    1: 25, 2: 18, 3: 15, 4: 12, 5: 10, 6: 8, 7: 6, 8: 4, 9: 2, 10: 1
  });
  const [assigning, setAssigning] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState("");

  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newTrack, setNewTrack] = useState("");
  const [newType, setNewType] = useState("CARRERA");
  const [newDate, setNewDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [newRows, setNewRows] = useState([
    { pos: 1, driverName: "", carName: "", time: "", penalty: "", status: "OK" }
  ]);
  const [savingNew, setSavingNew] = useState(false);

  const [editModalItem, setEditModalItem] = useState(null);
  const [editTitle, setEditTitle] = useState("");
  const [editTrack, setEditTrack] = useState("");
  const [editType, setEditType] = useState("CARRERA");
  const [editDate, setEditDate] = useState("");
  const [editRows, setEditRows] = useState([]);
  const [savingEdit, setSavingEdit] = useState(false);

  const pdfTargetRef = useRef(null);

  const loadAllData = async () => {
    setLoading(true);
    try {
      const [resSessions, resProfiles, resTournaments, resDates] = await Promise.all([
        db.select("resultados_sesiones", { order: "fecha.desc" }).catch(() => []),
        db.select("perfiles").catch(() => []),
        db.select("campeonatos").catch(() => []),
        db.select("campeonato_fechas").catch(() => [])
      ]);

      const sessList = extractRows(resSessions);
      const profList = extractRows(resProfiles).filter(
        (p) => p.es_oficial === 1 || p.es_oficial === true || p.es_oficial === "1"
      );
      const tourList = extractRows(resTournaments);
      const dateList = extractRows(resDates);

      setSessions(sessList);
      setOfficialPilots(profList);
      setTournaments(tourList);
      setTournamentDates(dateList);

      if (sessList.length > 0) {
        setSelectedSessionId((prev) => {
          if (prev && sessList.some((s) => String(s.id) === String(prev))) return prev;
          return sessList[0].id;
        });
      } else {
        setSelectedSessionId(null);
      }

      if (tourList.length > 0 && !assignTournamentId) {
        setAssignTournamentId(String(tourList[0].id));
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAllData();
  }, []);

  useEffect(() => {
    if (!assignTournamentId) {
      setAssignDateId("");
      return;
    }
    const matchingDates = tournamentDates.filter(
      (d) => String(d.campeonato_id) === String(assignTournamentId)
    );
    if (matchingDates.length > 0) {
      setAssignDateId(String(matchingDates[0].id));
    } else {
      setAssignDateId("");
    }
  }, [assignTournamentId, tournamentDates]);

  const officialSet = new Set(
    officialPilots.map((p) => normalize(p.nombre_piloto || p.nombre || p.name))
  );

  const selectedSession =
    sessions.find((s) => String(s.id) === String(selectedSessionId)) || sessions[0] || null;

  const rawRows = getSessionRows(selectedSession);

  const processedRows = rawRows.map((r, idx) => {
    const driver = getRowDriver(r);
    const car = getRowCar(r);
    const timeRaw = getRowTimeRaw(r);
    const ms = parseTiempoMs(timeRaw) ?? parseTiempoMs(r.bestLapMs) ?? parseTiempoMs(r.timeMs);
    const status = getRowStatus(r);
    const penalty = getRowPenalty(r);
    const pos = Number(r.pos ?? r.posicion) || idx + 1;
    const isOfficial = officialSet.has(normalize(driver));
    return {
      ...r,
      _idx: idx,
      _pos: pos,
      _driver: driver,
      _car: car,
      _timeRaw: timeRaw || (ms ? formatTiempo(ms) : "—"),
      _ms: ms,
      _status: status,
      _penalty: penalty,
      _isOfficial: isOfficial
    };
  });

  const validTimes = processedRows
    .filter((r) => r._status === "OK" && r._ms && r._ms > 0)
    .map((r) => r._ms);
  const fastestMs = validTimes.length > 0 ? Math.min(...validTimes) : null;
  const leaderOkRow = processedRows.find((r) => r._status === "OK" && r._ms && r._ms > 0) || processedRows[0];
  const leaderMs = leaderOkRow?._ms || null;

  const filteredRows = processedRows.filter((r) => {
    if (statusFilter !== "ALL" && r._status !== statusFilter) return false;
    if (searchQuery.trim()) {
      const q = normalize(searchQuery);
      const matchDriver = normalize(r._driver).includes(q);
      const matchCar = normalize(r._car).includes(q);
      if (!matchDriver && !matchCar) return false;
    }
    return true;
  });

  const handleExportPdf = () => {
    if (!selectedSession) return;
    const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
    const title = selectedSession.titulo || selectedSession.pista || "Resultado de Sesión";
    const track = selectedSession.pista || "Circuito / Tramo";
    const sType = selectedSession.sesion_tipo || "SESIÓN";
    const dateStr = selectedSession.fecha
      ? new Date(selectedSession.fecha).toLocaleDateString("es-AR")
      : new Date().toLocaleDateString("es-AR");

    doc.setFillColor(12, 16, 24);
    doc.rect(0, 0, 210, 34, "F");

    doc.setTextColor(245, 158, 11);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    doc.text("ESPÍNDOLA COMPETICIÓN — RESULTADOS OFICIALES", 14, 15);

    doc.setTextColor(226, 232, 240);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.text(`${title}  |  ${track}  |  ${sType}  |  Fecha: ${dateStr}`, 14, 25);

    let y = 44;
    doc.setFillColor(30, 41, 59);
    doc.rect(14, y - 5, 182, 8, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.text("POS", 16, y);
    doc.text("PILOTO", 30, y);
    doc.text("AUTO", 95, y);
    doc.text("TIEMPO", 142, y);
    doc.text("DIF / ESTADO", 170, y);

    y += 8;
    doc.setFont("helvetica", "normal");

    processedRows.forEach((r, i) => {
      if (y > 275) {
        doc.addPage();
        y = 20;
      }
      if (i % 2 === 1) {
        doc.setFillColor(241, 245, 249);
        doc.rect(14, y - 4.5, 182, 7, "F");
      }
      doc.setTextColor(15, 23, 42);
      const posLabel = r._status !== "OK" ? r._status : String(r._pos);
      const diffLabel =
        r._status !== "OK"
          ? r._status
          : i === 0 || !leaderMs || !r._ms
          ? "LÍDER"
          : formatDiff(Math.max(0, r._ms - leaderMs));

      doc.text(posLabel, 16, y);
      doc.text(String(r._driver).slice(0, 32), 30, y);
      doc.text(String(r._car || "—").slice(0, 22), 95, y);
      doc.text(String(r._timeRaw || "—").slice(0, 14), 142, y);
      doc.text(String(diffLabel).slice(0, 14), 170, y);
      y += 7;
    });

    const safeName = String(title)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_|_$/g, "");
    doc.save(`${safeName || "resultado_sesion"}.pdf`);
  };

  const openAssignModal = (sessionItem) => {
    setAssignSessionItem(sessionItem);
    setAssignModalOpen(true);
    setFeedbackMsg("");
  };

  const handleConfirmAssignPoints = async (e) => {
    e.preventDefault();
    if (!assignSessionItem || !assignTournamentId || !assignDateId) {
      setFeedbackMsg("Seleccioná un campeonato y una fecha.");
      return;
    }
    const rows = getSessionRows(assignSessionItem);
    if (rows.length === 0) {
      setFeedbackMsg("La sesión seleccionada no tiene filas de pilotos.");
      return;
    }

    setAssigning(true);
    setFeedbackMsg("");
    try {
      for (let i = 0; i < rows.length; i++) {
        const r = rows[i];
        const status = getRowStatus(r);
        const pos = Number(r.pos ?? r.posicion) || i + 1;
        const pts = status === "OK" ? Number(assignPointsMap[pos] ?? 0) : 0;
        const driverName = getRowDriver(r);
        await db.insert("campeonato_resultados_fecha", {
          campeonato_id: assignTournamentId,
          fecha_id: assignDateId,
          piloto_nombre: driverName,
          posicion_final: pos,
          puntos_total: pts
        });
      }
      setFeedbackMsg(
        `Puntos asignados correctamente desde "${assignSessionItem.titulo || assignSessionItem.pista}".`
      );
      setAssignModalOpen(false);
    } catch (err) {
      setFeedbackMsg(`Error al asignar puntos: ${err?.message || ""}`);
    } finally {
      setAssigning(false);
    }
  };

  const handleCreateSession = async (e) => {
    e.preventDefault();
    setSavingNew(true);
    setFeedbackMsg("");
    try {
      const cleanRows = newRows
        .filter((r) => r.driverName.trim())
        .map((r, i) => ({
          pos: Number(r.pos) || i + 1,
          driverName: r.driverName.trim(),
          carName: r.carName.trim(),
          totalTime: r.time.trim(),
          penalty: r.penalty.trim(),
          status: r.status || "OK"
        }));

      const created = await db.insert("resultados_sesiones", {
        titulo: newTitle.trim() || `${newTrack.trim() || "Sesión"} - ${newType}`,
        pista: newTrack.trim() || "Circuito / Tramo",
        sesion_tipo: newType,
        fecha: newDate ? new Date(newDate).toISOString() : new Date().toISOString(),
        datos_json: JSON.stringify(cleanRows)
      });

      setCreateModalOpen(false);
      setNewTitle("");
      setNewTrack("");
      setNewRows([{ pos: 1, driverName: "", carName: "", time: "", penalty: "", status: "OK" }]);
      await loadAllData();
      if (created?.id) setSelectedSessionId(created.id);
      setFeedbackMsg("Resultado creado y guardado correctamente.");
    } catch (err) {
      setFeedbackMsg(`Error al guardar resultado: ${err?.message || ""}`);
    } finally {
      setSavingNew(false);
    }
  };

  const openEditModal = (item) => {
    setEditModalItem(item);
    setEditTitle(item.titulo || item.pista || "");
    setEditTrack(item.pista || "");
    setEditType(item.sesion_tipo || "CARRERA");
    setEditDate(item.fecha ? String(item.fecha).slice(0, 10) : new Date().toISOString().slice(0, 10));
    const rows = getSessionRows(item);
    setEditRows(
      rows.length > 0
        ? rows.map((r, i) => ({
            pos: Number(r.pos ?? r.posicion) || i + 1,
            driverName: getRowDriver(r),
            carName: getRowCar(r),
            time: getRowTimeRaw(r),
            penalty: getRowPenalty(r),
            status: getRowStatus(r)
          }))
        : [{ pos: 1, driverName: "", carName: "", time: "", penalty: "", status: "OK" }]
    );
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editModalItem) return;
    setSavingEdit(true);
    setFeedbackMsg("");
    try {
      const cleanRows = editRows
        .filter((r) => r.driverName.trim())
        .map((r, i) => ({
          pos: Number(r.pos) || i + 1,
          driverName: r.driverName.trim(),
          carName: r.carName.trim(),
          totalTime: r.time.trim(),
          penalty: r.penalty.trim(),
          status: r.status || "OK"
        }));

      await db.update("resultados_sesiones", editModalItem.id, {
        titulo: editTitle.trim() || `${editTrack.trim() || "Sesión"} - ${editType}`,
        pista: editTrack.trim() || "Circuito / Tramo",
        sesion_tipo: editType,
        fecha: editDate ? new Date(editDate).toISOString() : editModalItem.fecha,
        datos_json: JSON.stringify(cleanRows)
      });

      setEditModalItem(null);
      await loadAllData();
      setFeedbackMsg("Resultado actualizado correctamente.");
    } catch (err) {
      setFeedbackMsg(`Error al actualizar: ${err?.message || ""}`);
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeleteSession = async (id) => {
    if (!window.confirm("¿Eliminar este resultado de sesión?")) return;
    try {
      await db.delete("resultados_sesiones", id);
      if (String(selectedSessionId) === String(id)) setSelectedSessionId(null);
      await loadAllData();
      setFeedbackMsg("Resultado eliminado.");
    } catch (err) {
      setFeedbackMsg(`No se pudo eliminar: ${err?.message || ""}`);
    }
  };

  return (
    <div className="min-h-screen bg-[#07090d] text-slate-100 pb-16">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 pt-5 space-y-5">
        <div className="bg-gradient-to-br from-[#0e131d] via-[#0b0f17] to-[#090c12] border border-slate-800/90 rounded-2xl p-4 sm:p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 shadow-xl">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold uppercase tracking-wider bg-amber-500/15 text-amber-300 border border-amber-500/30 mb-2">
              <Trophy className="w-3 h-3" />
              CLASIFICACIONES OFICIALES
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              Resultados de Carreras y Tramos
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
              Consultá clasificaciones, tiempos, diferencias, exportá en PDF y gestioná puntajes de campeonatos.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {selectedSession && (
              <button
                type="button"
                onClick={handleExportPdf}
                className="px-3.5 py-2 rounded-xl text-xs font-extrabold bg-slate-800 text-white hover:bg-slate-700 border border-slate-700 transition flex items-center gap-1.5"
              >
                <Download className="w-4 h-4 text-amber-400" />
                Exportar PDF
              </button>
            )}

            {canEdit && (
              <>
                {selectedSession && (
                  <button
                    type="button"
                    onClick={() => openAssignModal(selectedSession)}
                    className="px-3.5 py-2 rounded-xl text-xs font-extrabold bg-emerald-500 text-slate-950 hover:bg-emerald-400 transition flex items-center gap-1.5"
                  >
                    <Award className="w-4 h-4" />
                    Asignar Puntos a Torneo
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setCreateModalOpen(true)}
                  className="px-3.5 py-2 rounded-xl text-xs font-extrabold bg-amber-500 text-slate-950 hover:bg-amber-400 transition flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  Nuevo Resultado
                </button>
              </>
            )}
          </div>
        </div>

        {feedbackMsg && (
          <div className="bg-amber-500/15 border border-amber-400/40 text-amber-200 px-4 py-3 rounded-2xl flex items-center justify-between gap-3 text-xs sm:text-sm font-semibold">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
              <span>{feedbackMsg}</span>
            </div>
            <button
              type="button"
              onClick={() => setFeedbackMsg("")}
              className="text-xs text-amber-300 hover:text-white"
            >
              Cerrar
            </button>
          </div>
        )}

        {loading ? (
          <div className="bg-[#0d1118] border border-slate-800 rounded-2xl p-10 text-center text-slate-400 text-sm">
            Cargando resultados oficiales...
          </div>
        ) : sessions.length === 0 ? (
          <div className="bg-[#0d1118] border border-slate-800 rounded-2xl p-10 text-center space-y-2">
            <FileText className="w-8 h-8 text-slate-500 mx-auto" />
            <h2 className="text-lg font-bold text-white">No hay resultados cargados</h2>
            <p className="text-sm text-slate-400">
              {canEdit
                ? "Podés crear un resultado manual o guardar una sesión desde el LiveTiming."
                : "Todavía no se han publicado resultados de sesiones."}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-4 space-y-2.5 max-h-[680px] overflow-y-auto pr-1">
              {sessions.map((s) => {
                const active = selectedSession && String(selectedSession.id) === String(s.id);
                return (
                  <div
                    key={s.id}
                    onClick={() => {
                      setSelectedSessionId(s.id);
                      setExpandedRowIdx(null);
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
                            {s.sesion_tipo || "SESIÓN"}
                          </span>
                          {s.fecha && (
                            <span className="text-[11px] text-slate-400 inline-flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              {new Date(s.fecha).toLocaleDateString("es-AR")}
                            </span>
                          )}
                        </div>
                        <h3 className="text-sm font-extrabold text-white mt-1.5 truncate">
                          {s.titulo || s.pista || "Sesión"}
                        </h3>
                        {s.pista && (
                          <p className="text-xs text-slate-400 truncate mt-0.5">{s.pista}</p>
                        )}
                      </div>

                      {canEdit && (
                        <div
                          className="flex items-center gap-1 shrink-0"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() => openAssignModal(s)}
                            title="Asignar puntos a torneo"
                            className="p-1.5 rounded-lg bg-slate-800 text-emerald-300 hover:bg-slate-700"
                          >
                            <Award className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(s)}
                            title="Editar resultado"
                            className="p-1.5 rounded-lg bg-slate-800 text-amber-300 hover:bg-slate-700"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteSession(s.id)}
                            title="Eliminar resultado"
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

            <div className="lg:col-span-8 space-y-4" ref={pdfTargetRef}>
              {selectedSession && (
                <div className="bg-[#0d1118] border border-slate-800/90 rounded-2xl p-4 sm:p-5 space-y-4 shadow-xl">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <span className="text-[11px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
                          {selectedSession.sesion_tipo || "SESIÓN"}
                        </span>
                        {selectedSession.fecha && (
                          <span className="text-xs text-slate-400">
                            {new Date(selectedSession.fecha).toLocaleString("es-AR")}
                          </span>
                        )}
                      </div>
                      <h2 className="text-xl sm:text-2xl font-black text-white">
                        {selectedSession.titulo || selectedSession.pista}
                      </h2>
                      {selectedSession.pista && (
                        <p className="text-xs sm:text-sm text-slate-400">{selectedSession.pista}</p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder="Buscar piloto o auto..."
                          className="bg-slate-900 border border-slate-700 rounded-xl pl-8 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
                        />
                      </div>

                      <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        className="bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-amber-400"
                      >
                        <option value="ALL">Todos</option>
                        <option value="OK">Clasificados (OK)</option>
                        <option value="DNF">Abandonos (DNF)</option>
                        <option value="DSQ">Descalificados (DSQ)</option>
                      </select>
                    </div>
                  </div>

                  {filteredRows.length === 0 ? (
                    <div className="text-center py-8 text-sm text-slate-400">
                      No hay registros que coincidan con el filtro seleccionado.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs sm:text-sm">
                        <thead>
                          <tr className="bg-slate-900/95 border-b border-slate-800 text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                            <th className="py-2.5 px-3 w-14">Pos</th>
                            <th className="py-2.5 px-3">Piloto</th>
                            <th className="py-2.5 px-3 hidden md:table-cell">Auto</th>
                            <th className="py-2.5 px-3 text-right">Tiempo</th>
                            <th className="py-2.5 px-3 text-right hidden sm:table-cell">Diferencia</th>
                            <th className="py-2.5 px-3 text-center w-10"></th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/70">
                          {filteredRows.map((r, i) => {
                            const isFastest = fastestMs && r._ms === fastestMs && r._status === "OK";
                            const isFirstOk = i === 0 && r._status === "OK";
                            const diffStr =
                              r._status === "DNF"
                                ? "DNF"
                                : r._status === "DSQ"
                                ? "DSQ"
                                : isFirstOk || !leaderMs || !r._ms
                                ? "LÍDER"
                                : formatDiff(Math.max(0, r._ms - leaderMs));

                            const expanded = expandedRowIdx === r._idx;

                            return (
                              <>
                                <tr
                                  key={`${r._idx}-${r._driver}`}
                                  onClick={() => setExpandedRowIdx(expanded ? null : r._idx)}
                                  className="cursor-pointer hover:bg-slate-900/65 transition"
                                >
                                  <td className="py-2.5 px-3 font-mono font-black">
                                    {r._status === "OK" ? (
                                      <span
                                        className={`inline-flex items-center justify-center w-7 h-7 rounded-lg text-xs ${
                                          r._pos === 1
                                            ? "bg-amber-400 text-slate-950"
                                            : r._pos === 2
                                            ? "bg-slate-300 text-slate-950"
                                            : r._pos === 3
                                            ? "bg-amber-700 text-white"
                                            : "bg-slate-800 text-slate-200"
                                        }`}
                                      >
                                        {r._pos}
                                      </span>
                                    ) : (
                                      <span
                                        className={`px-2 py-0.5 rounded text-[11px] font-extrabold ${
                                          r._status === "DSQ"
                                            ? "bg-rose-500/20 text-rose-300"
                                            : "bg-amber-500/20 text-amber-300"
                                        }`}
                                      >
                                        {r._status}
                                      </span>
                                    )}
                                  </td>

                                  <td className="py-2.5 px-3">
                                    <div className="flex items-center gap-2 flex-wrap">
                                      <span className="font-bold text-white">{r._driver}</span>
                                      {r._isOfficial && (
                                        <span className="text-[10px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                                          OFICIAL
                                        </span>
                                      )}
                                      {r._penalty && (
                                        <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300">
                                          {r._penalty}
                                        </span>
                                      )}
                                    </div>
                                    <div className="md:hidden text-[11px] text-slate-400 mt-0.5">
                                      {r._car}
                                    </div>
                                  </td>

                                  <td className="py-2.5 px-3 text-slate-300 hidden md:table-cell">
                                    {r._car || "—"}
                                  </td>

                                  <td className="py-2.5 px-3 text-right font-mono font-bold">
                                    <span
                                      className={`px-2 py-0.5 rounded ${
                                        isFastest
                                          ? "bg-purple-500/25 text-purple-200 border border-purple-400/40"
                                          : "text-emerald-300"
                                      }`}
                                    >
                                      {r._timeRaw}
                                    </span>
                                  </td>

                                  <td className="py-2.5 px-3 text-right font-mono text-slate-400 hidden sm:table-cell">
                                    {diffStr === "LÍDER" ? (
                                      <span className="text-amber-400 font-bold">LÍDER</span>
                                    ) : (
                                      diffStr
                                    )}
                                  </td>

                                  <td className="py-2.5 px-3 text-center text-slate-400">
                                    {expanded ? (
                                      <ChevronUp className="w-4 h-4 inline" />
                                    ) : (
                                      <ChevronDown className="w-4 h-4 inline" />
                                    )}
                                  </td>
                                </tr>

                                {expanded && (
                                  <tr key={`${r._idx}-extra`} className="bg-slate-900/60">
                                    <td colSpan={6} className="px-4 py-3 text-xs text-slate-300">
                                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                        <div>
                                          <span className="text-slate-500 block">Estado</span>
                                          <span className="font-bold text-white">{r._status}</span>
                                        </div>
                                        <div>
                                          <span className="text-slate-500 block">Auto</span>
                                          <span className="font-semibold text-white">
                                            {r._car || "—"}
                                          </span>
                                        </div>
                                        <div>
                                          <span className="text-slate-500 block">Sanción</span>
                                          <span className="font-semibold text-rose-300">
                                            {r._penalty || "Ninguna"}
                                          </span>
                                        </div>
                                        <div>
                                          <span className="text-slate-500 block">Piloto Oficial</span>
                                          <span className="font-semibold text-amber-300">
                                            {r._isOfficial ? "Sí" : "Invitado / General"}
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
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {assignModalOpen && canEdit && (
          <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-[#0e131d] border border-slate-700 rounded-2xl w-full max-w-2xl p-5 sm:p-6 space-y-4 my-auto">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <h3 className="text-lg font-black text-white">Asignar Puntos a Campeonato</h3>
                <button
                  type="button"
                  onClick={() => setAssignModalOpen(false)}
                  className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleConfirmAssignPoints} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">
                      Campeonato
                    </label>
                    <select
                      value={assignTournamentId}
                      onChange={(e) => setAssignTournamentId(e.target.value)}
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
                      value={assignDateId}
                      onChange={(e) => setAssignDateId(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                    >
                      {tournamentDates
                        .filter((d) => String(d.campeonato_id) === String(assignTournamentId))
                        .map((d, idx) => (
                          <option key={d.id} value={d.id}>
                            Fecha {d.numero_fecha || d.orden || idx + 1}
                            {d.nombre || d.titulo_fecha ? ` - ${d.nombre || d.titulo_fecha}` : ""}
                          </option>
                        ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-5 sm:grid-cols-10 gap-2">
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((pos) => (
                    <div key={pos} className="bg-slate-900 border border-slate-800 rounded-xl p-2">
                      <label className="block text-[10px] font-bold text-slate-400 text-center">
                        {pos}°
                      </label>
                      <input
                        type="number"
                        value={assignPointsMap[pos] ?? 0}
                        onChange={(e) =>
                          setAssignPointsMap((prev) => ({
                            ...prev,
                            [pos]: Number(e.target.value)
                          }))
                        }
                        className="w-full mt-1 bg-slate-950 border border-slate-700 rounded-lg px-1.5 py-1 text-center text-xs font-mono font-bold text-amber-300"
                      />
                    </div>
                  ))}
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setAssignModalOpen(false)}
                    className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-800 text-slate-300"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={assigning}
                    className="px-4 py-2 rounded-xl text-xs font-extrabold bg-emerald-500 text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
                  >
                    {assigning ? "Asignando..." : "Confirmar Puntajes"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {createModalOpen && canEdit && (
          <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-[#0e131d] border border-slate-700 rounded-2xl w-full max-w-3xl p-5 sm:p-6 space-y-4 my-auto">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <h3 className="text-lg font-black text-white">Nuevo Resultado de Sesión</h3>
                <button
                  type="button"
                  onClick={() => setCreateModalOpen(false)}
                  className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleCreateSession} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-400 mb-1">
                      Título
                    </label>
                    <input
                      type="text"
                      value={newTitle}
                      onChange={(e) => setNewTitle(e.target.value)}
                      placeholder="Ej: Final Fecha 2"
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-400 mb-1">
                      Circuito / Tramo
                    </label>
                    <input
                      type="text"
                      value={newTrack}
                      onChange={(e) => setNewTrack(e.target.value)}
                      placeholder="Ej: Autódromo Posadas"
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-400 mb-1">
                      Tipo
                    </label>
                    <select
                      value={newType}
                      onChange={(e) => setNewType(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                    >
                      <option value="CARRERA">CARRERA</option>
                      <option value="CLASIFICACIÓN">CLASIFICACIÓN</option>
                      <option value="TRAMO RALLY">TRAMO RALLY</option>
                      <option value="PRÁCTICA">PRÁCTICA</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-400 mb-1">
                      Fecha
                    </label>
                    <input
                      type="date"
                      value={newDate}
                      onChange={(e) => setNewDate(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                    />
                  </div>
                </div>

                <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                  {newRows.map((r, idx) => (
                    <div
                      key={idx}
                      className="grid grid-cols-12 gap-2 items-center bg-slate-900/70 p-2 rounded-xl border border-slate-800"
                    >
                      <input
                        type="number"
                        value={r.pos}
                        onChange={(e) => {
                          const copy = [...newRows];
                          copy[idx].pos = e.target.value;
                          setNewRows(copy);
                        }}
                        className="col-span-2 sm:col-span-1 bg-slate-950 border border-slate-700 rounded-lg px-2 py-1.5 text-xs text-center font-mono"
                      />
                      <input
                        type="text"
                        value={r.driverName}
                        onChange={(e) => {
                          const copy = [...newRows];
                          copy[idx].driverName = e.target.value;
                          setNewRows(copy);
                        }}
                        placeholder="Piloto"
                        className="col-span-5 sm:col-span-3 bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
                      />
                      <input
                        type="text"
                        value={r.carName}
                        onChange={(e) => {
                          const copy = [...newRows];
                          copy[idx].carName = e.target.value;
                          setNewRows(copy);
                        }}
                        placeholder="Auto"
                        className="col-span-5 sm:col-span-3 bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
                      />
                      <input
                        type="text"
                        value={r.time}
                        onChange={(e) => {
                          const copy = [...newRows];
                          copy[idx].time = e.target.value;
                          setNewRows(copy);
                        }}
                        placeholder="01:24.510"
                        className="col-span-6 sm:col-span-2 bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono text-white"
                      />
                      <select
                        value={r.status}
                        onChange={(e) => {
                          const copy = [...newRows];
                          copy[idx].status = e.target.value;
                          setNewRows(copy);
                        }}
                        className="col-span-4 sm:col-span-2 bg-slate-950 border border-slate-700 rounded-lg px-2 py-1.5 text-xs text-white"
                      >
                        <option value="OK">OK</option>
                        <option value="DNF">DNF</option>
                        <option value="DSQ">DSQ</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => setNewRows((prev) => prev.filter((_, i) => i !== idx))}
                        className="col-span-2 sm:col-span-1 text-rose-400 hover:text-rose-300 flex justify-center py-1"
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
                      setNewRows((prev) => [
                        ...prev,
                        { pos: prev.length + 1, driverName: "", carName: "", time: "", penalty: "", status: "OK" }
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
                      onClick={() => setCreateModalOpen(false)}
                      className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-800 text-slate-300"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={savingNew}
                      className="px-4 py-2 rounded-xl text-xs font-extrabold bg-amber-500 text-slate-950 hover:bg-amber-400 disabled:opacity-50"
                    >
                      {savingNew ? "Guardando..." : "Guardar Resultado"}
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        )}

        {editModalItem && canEdit && (
          <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-[#0e131d] border border-slate-700 rounded-2xl w-full max-w-3xl p-5 sm:p-6 space-y-4 my-auto">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <h3 className="text-lg font-black text-white">Editar Resultado</h3>
                <button
                  type="button"
                  onClick={() => setEditModalItem(null)}
                  className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSaveEdit} className="space-y-4">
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
                      Tipo
                    </label>
                    <select
                      value={editType}
                      onChange={(e) => setEditType(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                    >
                      <option value="CARRERA">CARRERA</option>
                      <option value="CLASIFICACIÓN">CLASIFICACIÓN</option>
                      <option value="TRAMO RALLY">TRAMO RALLY</option>
                      <option value="PRÁCTICA">PRÁCTICA</option>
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
                        className="col-span-5 sm:col-span-3 bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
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
                        value={r.time}
                        onChange={(e) => {
                          const copy = [...editRows];
                          copy[idx].time = e.target.value;
                          setEditRows(copy);
                        }}
                        className="col-span-6 sm:col-span-2 bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono text-white"
                      />
                      <select
                        value={r.status}
                        onChange={(e) => {
                          const copy = [...editRows];
                          copy[idx].status = e.target.value;
                          setEditRows(copy);
                        }}
                        className="col-span-4 sm:col-span-2 bg-slate-950 border border-slate-700 rounded-lg px-2 py-1.5 text-xs text-white"
                      >
                        <option value="OK">OK</option>
                        <option value="DNF">DNF</option>
                        <option value="DSQ">DSQ</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => setEditRows((prev) => prev.filter((_, i) => i !== idx))}
                        className="col-span-2 sm:col-span-1 text-rose-400 hover:text-rose-300 flex justify-center py-1"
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
                        { pos: prev.length + 1, driverName: "", carName: "", time: "", penalty: "", status: "OK" }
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
                      onClick={() => setEditModalItem(null)}
                      className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-800 text-slate-300"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={savingEdit}
                      className="px-4 py-2 rounded-xl text-xs font-extrabold bg-amber-500 text-slate-950 hover:bg-amber-400 disabled:opacity-50"
                    >
                      {savingEdit ? "Guardando..." : "Guardar Cambios"}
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