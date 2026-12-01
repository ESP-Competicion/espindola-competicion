import { useState, useEffect } from 'react';
import { api } from './api';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

async function hashearPassword(password) {
  const data = new TextEncoder().encode(password);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function postAuthEndpoint(ruta, payload) {
  const res = await fetch(`${API_BASE_URL}${ruta}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = text;
  }
  if (!res.ok) {
    const msg = (json && (json.error || json.message)) || `Error HTTP ${res.status}`;
    throw new Error(msg);
  }
  return json;
}

export default function CambiarPasswordModal({ onClose, emailInicial = '' }) {
  const [paso, setPaso] = useState('solicitar'); // 'solicitar' | 'confirmar'
  const [email, setEmail] = useState(emailInicial);
  const [codigoCorreo, setCodigoCorreo] = useState('');
  const [nuevaPassword, setNuevaPassword] = useState('');
  const [confirmarPassword, setConfirmarPassword] = useState('');
  const [cargando, setCargando] = useState(false);
  const [mensaje, setMensaje] = useState('');

  useEffect(() => {
    if (emailInicial) {
      setEmail(emailInicial);
    }
  }, [emailInicial]);

  const handleEnviarCodigo = async () => {
    const emailNormalizado = email.trim().toLowerCase();
    if (!emailNormalizado) {
      alert('Ingresá tu correo electrónico registrado.');
      return;
    }

    setCargando(true);
    setMensaje('');
    try {
      const resp = await postAuthEndpoint('/api/auth/forgot-password', {
        email: emailNormalizado
      });
      setPaso('confirmar');
      setMensaje(
        resp?.message ||
          'Si el correo está registrado, enviamos un código de 6 dígitos a tu Gmail. Revisá también Spam.'
      );
    } catch (err) {
      alert(err.message || 'No se pudo enviar el código de verificación.');
    } finally {
      setCargando(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const emailNormalizado = email.trim().toLowerCase();
    if (!emailNormalizado) return;

    setCargando(true);
    setMensaje('');

    try {
      if (paso === 'solicitar') {
        await handleEnviarCodigo();
        return;
      }

      const codigoLimpio = codigoCorreo.trim();
      if (!/^\d{6}$/.test(codigoLimpio)) {
        alert('Ingresá el código de 6 dígitos que llegó a tu Gmail.');
        setCargando(false);
        return;
      }
      if (nuevaPassword.length < 6) {
        alert('La nueva contraseña debe tener al menos 6 caracteres.');
        setCargando(false);
        return;
      }
      if (nuevaPassword !== confirmarPassword) {
        alert('Las contraseñas nuevas no coinciden.');
        setCargando(false);
        return;
      }

      const nuevoHash = await hashearPassword(nuevaPassword);
      await postAuthEndpoint('/api/auth/reset-password', {
        email: emailNormalizado,
        code: codigoLimpio,
        newPasswordHash: nuevoHash
      });

      if (typeof api.logout === 'function') {
        api.logout();
      }
      alert('¡Contraseña actualizada con éxito! Ya podés iniciar sesión con tu nueva clave.');
      onClose();
    } catch (err) {
      alert('No se pudo actualizar la contraseña: ' + (err.message || 'Error desconocido'));
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4">
      <div className="bg-neutral-900 border border-[#38bdf8]/40 rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4 font-sans text-white">
        <div className="flex justify-between items-center border-b border-white/10 pb-3">
          <div>
            <h2 className="font-wrc text-xl text-[#38bdf8] uppercase tracking-wide">
              Recuperar Contraseña
            </h2>
            <p className="text-neutral-400 text-xs mt-0.5">
              {paso === 'solicitar'
                ? 'Te enviamos un código de 6 dígitos a tu Gmail registrado.'
                : 'Confirmá el código recibido y creá tu nueva contraseña.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-neutral-400 hover:text-white text-sm px-2 py-1 cursor-pointer"
          >
            ✕
          </button>
        </div>

        {mensaje && (
          <div className="bg-[#38bdf8]/15 border border-[#38bdf8]/40 text-sky-200 text-xs p-3 rounded-xl">
            {mensaje}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="block text-xs font-bold text-neutral-300 uppercase mb-1">
              Correo Electrónico <span className="text-[#38bdf8]">*</span>
            </label>
            <input
              type="email"
              placeholder="tu@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={paso === 'confirmar'}
              required
              className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-4 py-2.5 text-sm text-white focus:border-[#38bdf8] outline-none disabled:opacity-60"
            />
          </div>

          {paso === 'confirmar' && (
            <>
              <div>
                <label className="block text-xs font-bold text-[#38bdf8] uppercase mb-1">
                  Código de 6 Dígitos <span className="text-[#38bdf8]">*</span>
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="123456"
                  value={codigoCorreo}
                  onChange={(e) => setCodigoCorreo(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  required
                  className="w-full bg-neutral-950 border border-[#38bdf8]/40 rounded-xl px-4 py-2.5 text-sm text-white font-mono tracking-[0.35em] focus:border-[#38bdf8] outline-none"
                />
                <div className="flex justify-between items-center mt-1.5 text-[11px] text-neutral-400">
                  <span>El código vence en 15 minutos.</span>
                  <button
                    type="button"
                    disabled={cargando}
                    onClick={handleEnviarCodigo}
                    className="text-[#38bdf8] hover:underline cursor-pointer"
                  >
                    Reenviar código
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-neutral-300 uppercase mb-1">
                  Nueva Contraseña <span className="text-[#38bdf8]">*</span>
                </label>
                <input
                  type="password"
                  placeholder="••••••••"
                  value={nuevaPassword}
                  onChange={(e) => setNuevaPassword(e.target.value)}
                  required
                  className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-4 py-2.5 text-sm text-white focus:border-[#38bdf8] outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-neutral-300 uppercase mb-1">
                  Confirmar Nueva Contraseña <span className="text-[#38bdf8]">*</span>
                </label>
                <input
                  type="password"
                  placeholder="••••••••"
                  value={confirmarPassword}
                  onChange={(e) => setConfirmarPassword(e.target.value)}
                  required
                  className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-4 py-2.5 text-sm text-white focus:border-[#38bdf8] outline-none"
                />
              </div>
            </>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-xs px-4 py-2.5 rounded-xl cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={cargando}
              className="bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-black text-xs px-5 py-2.5 rounded-xl cursor-pointer"
            >
              {cargando
                ? 'Procesando...'
                : paso === 'solicitar'
                  ? 'Enviar Código al Gmail'
                  : 'Restablecer Contraseña'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}