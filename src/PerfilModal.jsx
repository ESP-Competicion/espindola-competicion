import { useState, useEffect } from 'react';
import { api } from './api';
import SubirImagen from './SubirImagen';

function obtenerFechaLocalYYYYMMDD(dateObj = new Date()) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function construirFechaCalendarioCumple(fechaNac) {
  if (!fechaNac || !/^\d{4}-\d{2}-\d{2}$/.test(fechaNac)) return null;
  const [, mes, dia] = fechaNac.split('-');
  const hoy = new Date();
  const anioActual = hoy.getFullYear();
  const candidato = `${anioActual}-${mes}-${dia}`;
  const hoyStr = obtenerFechaLocalYYYYMMDD(hoy);
  const anioFinal = candidato < hoyStr ? anioActual + 1 : anioActual;
  return `${anioFinal}-${mes}-${dia}`;
}

async function sincronizarCumpleanosCalendario(nombrePiloto, fechaNac) {
  if (!nombrePiloto || !fechaNac) return;
  const fechaEvento = construirFechaCalendarioCumple(fechaNac);
  if (!fechaEvento) return;

  const tituloCumple = `🎂 Cumpleaños de ${nombrePiloto}`;

  try {
    const { data: existentes } = await api.from('calendario').select();
    const lista = Array.isArray(existentes) ? existentes : [];
    const yaExiste = lista.find(
      (ev) =>
        String(ev.titulo || '').toLowerCase() === tituloCumple.toLowerCase() ||
        String(ev.titulo || '').toLowerCase().includes(`cumpleaños de ${nombrePiloto.toLowerCase()}`)
    );

    if (yaExiste?.id) {
      await api
        .from('calendario')
        .eq('id', yaExiste.id)
        .update({
          titulo: tituloCumple,
          fecha: fechaEvento,
          descripcion: `Cumpleaños de ${nombrePiloto} (${fechaNac})`
        });
    } else {
      await api.from('calendario').insert([
        {
          titulo: tituloCumple,
          fecha: fechaEvento,
          descripcion: `Cumpleaños de ${nombrePiloto} (${fechaNac})`
        }
      ]);
    }
  } catch (err) {
    console.warn('No se pudo sincronizar automáticamente al calendario:', err);
  }
}

export default function PerfilModal({
  usuario,
  perfil,
  onClose,
  onPerfilGuardado,
  onActualizado,
  onGuardado,
  onAbrirCambiarPassword
}) {
  const [nombrePiloto, setNombrePiloto] = useState(perfil?.nombre_piloto || '');
  const [steamId, setSteamId] = useState(perfil?.steam_id || '');
  const [nacionalidad, setNacionalidad] = useState(perfil?.nacionalidad || 'Argentina 🇦🇷');
  const [provincia, setProvincia] = useState(perfil?.provincia || '');
  const [telefono, setTelefono] = useState(perfil?.telefono || '');
  const [cumpleanos, setCumpleanos] = useState(perfil?.cumpleanos || '');
  const [avatarUrl, setAvatarUrl] = useState(perfil?.avatar_url || '');
  const [guardando, setGuardando] = useState(false);
  const [mensajeEstado, setMensajeEstado] = useState({ tipo: '', texto: '' });

  useEffect(() => {
    let activo = true;
    async function cargar() {
      if (!usuario?.id) return;
      const { data } = await api
        .from('perfiles')
        .eq('id', usuario.id)
        .single()
        .select();

      if (activo && data) {
        setNombrePiloto(data.nombre_piloto || '');
        setSteamId(data.steam_id || '');
        setNacionalidad(data.nacionalidad || 'Argentina 🇦🇷');
        setProvincia(data.provincia || '');
        setTelefono(data.telefono || '');
        setCumpleanos(data.cumpleanos || '');
        setAvatarUrl(data.avatar_url || '');
      }
    }
    cargar();
    return () => {
      activo = false;
    };
  }, [usuario]);

  const handleGuardar = async (e) => {
    e.preventDefault();
    if (!usuario?.id) return;
    setGuardando(true);
    setMensajeEstado({ tipo: '', texto: '' });

    try {
      const nombreLimpio = nombrePiloto.trim();
      if (!nombreLimpio) {
        setMensajeEstado({ tipo: 'error', texto: 'Ingresá tu nombre y apellido.' });
        return;
      }

      const fotoLimpia = (avatarUrl || '').trim() || null;
      const cumpleLimpio = (cumpleanos || '').trim() || null;

      const { error } = await api
        .from('perfiles')
        .eq('id', usuario.id)
        .update({
          nombre_piloto: nombreLimpio,
          steam_id: steamId.trim(),
          nacionalidad: nacionalidad.trim(),
          provincia: provincia.trim(),
          telefono: telefono.trim(),
          cumpleanos: cumpleLimpio,
          avatar_url: fotoLimpia,
          updated_at: new Date().toISOString()
        });

      if (error) {
        setMensajeEstado({ tipo: 'error', texto: `Error al guardar perfil: ${error.message}` });
        return;
      }

      if (fotoLimpia && nombreLimpio) {
        await api
          .from('salon_fama')
          .eq('nombre', nombreLimpio.toUpperCase())
          .update({ foto: fotoLimpia });
      }

      if (cumpleLimpio && nombreLimpio) {
        await sincronizarCumpleanosCalendario(nombreLimpio, cumpleLimpio);
      }

      if (typeof onPerfilGuardado === 'function') await onPerfilGuardado();
      if (typeof onActualizado === 'function') await onActualizado();
      if (typeof onGuardado === 'function') await onGuardado();
      onClose();
    } catch (err) {
      console.error('Error inesperado al guardar perfil:', err);
      setMensajeEstado({ tipo: 'error', texto: 'Ocurrió un error inesperado al guardar el perfil.' });
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4">
      <div className="bg-neutral-900 border border-[#38bdf8]/40 rounded-3xl p-8 max-w-lg w-full shadow-2xl relative font-sans max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-3 mb-2">
          <h2 className="font-wrc text-2xl font-black text-[#38bdf8] uppercase tracking-wide">
            Configurar Perfil de Piloto
          </h2>
          {typeof onAbrirCambiarPassword === 'function' && (
            <button
              type="button"
              onClick={onAbrirCambiarPassword}
              className="text-[11px] font-wrc text-sky-300 hover:text-white bg-neutral-950 border border-white/15 px-3 py-1.5 rounded-xl transition cursor-pointer shrink-0"
            >
              CAMBIAR CONTRASEÑA
            </button>
          )}
        </div>

        <p className="text-neutral-400 text-xs mb-5">
          Actualizá tus datos personales y subí tu foto para tu perfil, miembros y Salón de la Fama.
        </p>

        {mensajeEstado.texto && (
          <div
            className={`mb-4 px-3.5 py-2.5 rounded-xl text-xs border ${
              mensajeEstado.tipo === 'error'
                ? 'bg-red-950/70 border-red-500/40 text-red-200'
                : 'bg-emerald-950/70 border-emerald-500/40 text-emerald-200'
            }`}
          >
            {mensajeEstado.texto}
          </div>
        )}

        <form onSubmit={handleGuardar} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-neutral-300 uppercase mb-1">Nombre y Apellido</label>
            <input
              type="text"
              value={nombrePiloto}
              onChange={(e) => setNombrePiloto(e.target.value)}
              placeholder="Ej: Leonardo Espíndola"
              className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-4 py-2.5 text-sm text-white focus:border-[#38bdf8] outline-none"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-neutral-300 uppercase mb-1">País</label>
              <input
                type="text"
                value={nacionalidad}
                onChange={(e) => setNacionalidad(e.target.value)}
                placeholder="Ej: Argentina 🇦🇷"
                className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-4 py-2.5 text-sm text-white focus:border-[#38bdf8] outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-neutral-300 uppercase mb-1">Provincia</label>
              <input
                type="text"
                value={provincia}
                onChange={(e) => setProvincia(e.target.value)}
                placeholder="Ej: Misiones"
                className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-4 py-2.5 text-sm text-white focus:border-[#38bdf8] outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-neutral-300 uppercase mb-1">Número de Teléfono (WhatsApp)</label>
              <input
                type="text"
                value={telefono}
                onChange={(e) => setTelefono(e.target.value)}
                placeholder="Ej: +54 9 376..."
                className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-4 py-2.5 text-sm text-white focus:border-[#38bdf8] outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-neutral-300 uppercase mb-1">Fecha de Cumpleaños</label>
              <input
                type="date"
                value={cumpleanos}
                onChange={(e) => setCumpleanos(e.target.value)}
                className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-4 py-2.5 text-sm text-white focus:border-[#38bdf8] outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-neutral-300 uppercase mb-1">Steam ID 64</label>
            <input
              type="text"
              value={steamId}
              onChange={(e) => setSteamId(e.target.value)}
              placeholder="Ej: 76561199..."
              className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-4 py-2.5 text-sm text-white focus:border-[#38bdf8] outline-none font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-neutral-300 uppercase mb-1">Foto de Perfil</label>
            <SubirImagen
              valorActual={avatarUrl}
              onImagenSubida={(url) => setAvatarUrl(url)}
              carpeta="avatars"
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-neutral-800">
            <button
              type="button"
              onClick={onClose}
              className="bg-neutral-800 hover:bg-neutral-700 text-neutral-300 font-wrc text-sm uppercase px-5 py-2.5 rounded-xl transition cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={guardando}
              className="bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-wrc font-black text-sm uppercase px-6 py-2.5 rounded-xl transition shadow-lg shadow-[#38bdf8]/20 cursor-pointer"
            >
              {guardando ? 'Guardando...' : 'Guardar Perfil'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}