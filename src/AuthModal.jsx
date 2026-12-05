import { useState } from 'react';
import { api } from './api';

const CODIGO_OFICIAL_EQUIPO = '010-VITO';

const PAISES_DISPONIBLES = [
  'ARGENTINA',
  'BRASIL',
  'URUGUAY',
  'PARAGUAY',
  'CHILE',
  'PERÚ',
  'BOLIVIA',
  'COLOMBIA',
  'MÉXICO',
  'ESPAÑA',
  'ISLAS CANARIAS',
  'ESTADOS UNIDOS',
  'ITALIA',
  'FRANCIA',
  'OTRO'
];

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

export default function AuthModal({ onClose, onLoginExitoso, onAuthSuccess }) {
  // 'login' | 'registro' | 'recuperar'
  const [modo, setModo] = useState('login');
  const [pasoRecuperacion, setPasoRecuperacion] = useState('solicitar'); // 'solicitar' | 'confirmar'
  const [email, setEmail] = useState('');
  const [nombreApellido, setNombreApellido] = useState('');
  const [telefono, setTelefono] = useState('');
  const [pais, setPais] = useState('ARGENTINA');
  const [equipo, setEquipo] = useState('');
  const [codigoOficial, setCodigoOficial] = useState('');
  const [password, setPassword] = useState('');
  const [confirmarPassword, setConfirmarPassword] = useState('');
  const [codigoCorreo, setCodigoCorreo] = useState('');
  const [nuevaPassword, setNuevaPassword] = useState('');
  const [confirmarNuevaPassword, setConfirmarNuevaPassword] = useState('');
  const [cargando, setCargando] = useState(false);
  const [mensajeEstado, setMensajeEstado] = useState('');

  const resetearFlujoRecuperacion = () => {
    setPasoRecuperacion('solicitar');
    setCodigoCorreo('');
    setNuevaPassword('');
    setConfirmarNuevaPassword('');
    setMensajeEstado('');
  };

  const cambiarModo = (nuevoModo) => {
    setModo(nuevoModo);
    setMensajeEstado('');
    if (nuevoModo === 'recuperar') {
      resetearFlujoRecuperacion();
    }
  };

  const handleEnviarCodigoRecuperacion = async () => {
    const emailNormalizado = email.trim().toLowerCase();
    if (!emailNormalizado) {
      alert('Ingresá tu correo electrónico registrado.');
      return;
    }

    setCargando(true);
    setMensajeEstado('');
    try {
      const resp = await postAuthEndpoint('/api/auth/forgot-password', {
        email: emailNormalizado
      });
      setPasoRecuperacion('confirmar');
      setMensajeEstado(
        resp?.message ||
          'Si el correo está registrado, enviamos un código de 6 dígitos a tu Gmail. Revisá también Spam.'
      );
    } catch (err) {
      alert(err.message || 'No se pudo enviar el código de recuperación.');
    } finally {
      setCargando(false);
    }
  };

  const handleAuth = async (e) => {
    e.preventDefault();
    const emailNormalizado = email.trim().toLowerCase();
    if (!emailNormalizado) return;

    setCargando(true);
    setMensajeEstado('');

    try {
      if (modo === 'login') {
        const { data, error } = await api.login(emailNormalizado, password);
        if (error || !data?.user) {
          alert(error?.message || 'Correo o contraseña incorrectos.');
          setCargando(false);
          return;
        }

        const notificarLogin = onLoginExitoso || onAuthSuccess;
        if (notificarLogin) {
          notificarLogin({
            ...data.user,
            id: data.user.id,
            email: data.user.email || emailNormalizado,
            isAdmin: Boolean(data.isAdmin)
          });
        }
        onClose();
        return;
      }

      if (modo === 'registro') {
        const nombreLimpio = nombreApellido.trim().toUpperCase();
        const telefonoLimpio = telefono.trim();
        const paisLimpio = pais.trim().toUpperCase();
        const equipoIngresado = equipo.trim().toUpperCase();
        const codigoIngresado = codigoOficial.trim().toUpperCase();

        if (!nombreLimpio) {
          alert('Ingresá tu nombre y apellido.');
          setCargando(false);
          return;
        }
        if (!telefonoLimpio) {
          alert('Ingresá tu teléfono.');
          setCargando(false);
          return;
        }
        if (!paisLimpio) {
          alert('Seleccioná tu país.');
          setCargando(false);
          return;
        }
        if (!equipoIngresado) {
          alert('Ingresá el equipo al que pertenecés.');
          setCargando(false);
          return;
        }
        if (password.length < 6) {
          alert('La contraseña debe tener al menos 6 caracteres.');
          setCargando(false);
          return;
        }
        if (password !== confirmarPassword) {
          alert('Las contraseñas no coinciden.');
          setCargando(false);
          return;
        }

        const { data: existentes, error: errBuscar } = await api.from('perfiles').select({
          eq_email: emailNormalizado
        });
        if (errBuscar) throw errBuscar;

        const piloto = Array.isArray(existentes) && existentes.length > 0 ? existentes[0] : null;
        if (piloto) {
          alert('Ya existe un perfil registrado con ese correo. Iniciá sesión o recuperá tu contraseña.');
          cambiarModo('login');
          setCargando(false);
          return;
        }

        const esOficial = codigoIngresado !== '' && codigoIngresado === CODIGO_OFICIAL_EQUIPO ? 1 : 0;
        const equipoFinal = esOficial === 1 ? 'ESPÍNDOLA COMPETICIÓN' : equipoIngresado;

        const hash = await hashearPassword(password);
        const idNuevo = crypto.randomUUID();

        const { data: creado, error } = await api.from('perfiles').insert({
          id: idNuevo,
          email: emailNormalizado,
          nombre_piloto: nombreLimpio,
          telefono: telefonoLimpio,
          nacionalidad: paisLimpio,
          equipo: equipoFinal,
          es_oficial: esOficial,
          password_hash: hash
        });
        if (error) throw error;

        const loginResp = await api.login(emailNormalizado, password);
        const cuenta = loginResp?.data?.user || creado || { id: idNuevo, email: emailNormalizado };

        const notificarRegistro = onLoginExitoso || onAuthSuccess;
        if (notificarRegistro) {
          notificarRegistro({
            ...(typeof cuenta === 'object' && cuenta !== null ? cuenta : {}),
            id: cuenta.id,
            email: emailNormalizado,
            isAdmin: Boolean(loginResp?.data?.isAdmin)
          });
        }

        alert(
          esOficial === 1
            ? '¡Cuenta creada! Código validado: quedaste registrado como PILOTO OFICIAL de Espíndola Competición.'
            : '¡Cuenta creada con éxito! Quedaste registrado como PILOTO INVITADO.'
        );
        onClose();
      } else if (modo === 'recuperar') {
        if (pasoRecuperacion === 'solicitar') {
          await handleEnviarCodigoRecuperacion();
          return;
        }

        const codigoLimpio = codigoCorreo.trim();
        if (!/^\d{6}$/.test(codigoLimpio)) {
          alert('Ingresá el código de 6 dígitos que llegó a tu correo.');
          setCargando(false);
          return;
        }
        if (nuevaPassword.length < 6) {
          alert('La nueva contraseña debe tener al menos 6 caracteres.');
          setCargando(false);
          return;
        }
        if (nuevaPassword !== confirmarNuevaPassword) {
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

        api.logout();
        alert('¡Contraseña restablecida con éxito! Ahora iniciá sesión con tu nueva clave.');
        setPassword('');
        resetearFlujoRecuperacion();
        setModo('login');
      }
    } catch (err) {
      alert('Error en la autenticación: ' + (err.message || 'Error desconocido'));
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4">
      <div className="bg-neutral-900 border border-[#38bdf8]/40 rounded-3xl p-7 max-w-md w-full shadow-2xl relative font-sans max-h-[92vh] overflow-y-auto">
        <h2 className="font-wrc text-2xl font-black text-[#38bdf8] mb-1.5 uppercase tracking-wide">
          {modo === 'registro' && 'Crear Cuenta de Piloto'}
          {modo === 'login' && 'Acceso Pilotos'}
          {modo === 'recuperar' && 'Recuperar Contraseña'}
        </h2>

        <p className="text-neutral-400 text-xs mb-5 font-sans">
          {modo === 'registro' && 'Completá tus datos para competir como invitado o ingresá tu código de equipo oficial.'}
          {modo === 'login' && 'Ingresá con tu correo y contraseña.'}
          {modo === 'recuperar' &&
            (pasoRecuperacion === 'solicitar'
              ? 'Ingresá tu correo registrado y te enviaremos un código de verificación a tu Gmail.'
              : 'Ingresá el código que te llegó al Gmail y elegí tu nueva contraseña.')}
        </p>

        {mensajeEstado && (
          <div className="mb-4 bg-[#38bdf8]/15 border border-[#38bdf8]/40 text-sky-200 text-xs p-3 rounded-xl">
            {mensajeEstado}
          </div>
        )}

        <form onSubmit={handleAuth} className="space-y-3.5">
          {modo === 'registro' && (
            <div>
              <label className="block text-xs font-bold text-neutral-300 uppercase mb-1">
                Nombre y Apellido <span className="text-[#38bdf8]">*</span>
              </label>
              <input
                type="text"
                placeholder="Ej: Leonardo Espíndola"
                value={nombreApellido}
                onChange={(e) => setNombreApellido(e.target.value)}
                className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-4 py-2.5 text-sm text-white focus:border-[#38bdf8] outline-none"
                required
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-neutral-300 uppercase mb-1">
              Correo Electrónico <span className="text-[#38bdf8]">*</span>
            </label>
            <input
              type="email"
              placeholder="tu@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={modo === 'recuperar' && pasoRecuperacion === 'confirmar'}
              className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-4 py-2.5 text-sm text-white focus:border-[#38bdf8] outline-none disabled:opacity-60"
              required
            />
          </div>

          {modo === 'registro' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-neutral-300 uppercase mb-1">
                    Teléfono <span className="text-[#38bdf8]">*</span>
                  </label>
                  <input
                    type="tel"
                    placeholder="+54 9 376..."
                    value={telefono}
                    onChange={(e) => setTelefono(e.target.value)}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-4 py-2.5 text-sm text-white focus:border-[#38bdf8] outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-neutral-300 uppercase mb-1">
                    País <span className="text-[#38bdf8]">*</span>
                  </label>
                  <select
                    value={pais}
                    onChange={(e) => setPais(e.target.value)}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2.5 text-sm text-white focus:border-[#38bdf8] outline-none cursor-pointer"
                    required
                  >
                    {PAISES_DISPONIBLES.map((itemPais) => (
                      <option key={itemPais} value={itemPais}>
                        {itemPais}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-neutral-300 uppercase mb-1">
                  Equipo al que pertenece <span className="text-[#38bdf8]">*</span>
                </label>
                <input
                  type="text"
                  placeholder="Ej: Equipo Invitado / SimRacing Team"
                  value={equipo}
                  onChange={(e) => setEquipo(e.target.value)}
                  className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-4 py-2.5 text-sm text-white focus:border-[#38bdf8] outline-none"
                  required
                />
              </div>

              <div className="bg-neutral-950/80 border border-[#38bdf8]/30 rounded-2xl p-3.5 space-y-1.5">
                <label className="block text-xs font-bold text-[#38bdf8] uppercase">
                  Código Piloto Oficial (Opcional — Solo Espíndola Competición)
                </label>
                <input
                  type="text"
                  placeholder="Dejá vacío si entrás como invitado"
                  value={codigoOficial}
                  onChange={(e) => setCodigoOficial(e.target.value)}
                  className="w-full bg-neutral-900 border border-neutral-700 rounded-xl px-3.5 py-2 text-sm text-white font-mono focus:border-[#38bdf8] outline-none"
                />
                <p className="text-[11px] text-neutral-400">
                  Si tenés el código del equipo, ingresalo acá para figurar en Pilotos Oficiales.
                </p>
              </div>
            </>
          )}

          {modo === 'login' && (
            <div>
              <label className="block text-xs font-bold text-neutral-300 uppercase mb-1">
                Contraseña
              </label>
              <input
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-4 py-2.5 text-sm text-white focus:border-[#38bdf8] outline-none"
                required
              />
            </div>
          )}

          {modo === 'registro' && (
            <>
              <div>
                <label className="block text-xs font-bold text-neutral-300 uppercase mb-1">
                  Contraseña <span className="text-[#38bdf8]">*</span>
                </label>
                <input
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-4 py-2.5 text-sm text-white focus:border-[#38bdf8] outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-neutral-300 uppercase mb-1">
                  Confirmar Contraseña <span className="text-[#38bdf8]">*</span>
                </label>
                <input
                  type="password"
                  placeholder="••••••••"
                  value={confirmarPassword}
                  onChange={(e) => setConfirmarPassword(e.target.value)}
                  className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-4 py-2.5 text-sm text-white focus:border-[#38bdf8] outline-none"
                  required
                />
              </div>
            </>
          )}

          {modo === 'recuperar' && pasoRecuperacion === 'confirmar' && (
            <>
              <div>
                <label className="block text-xs font-bold text-[#38bdf8] uppercase mb-1">
                  Código de 6 Dígitos (Gmail) <span className="text-[#38bdf8]">*</span>
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="123456"
                  value={codigoCorreo}
                  onChange={(e) => setCodigoCorreo(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  className="w-full bg-neutral-950 border border-[#38bdf8]/40 rounded-xl px-4 py-2.5 text-sm text-white font-mono tracking-[0.35em] focus:border-[#38bdf8] outline-none"
                  required
                />
                <div className="flex justify-between items-center mt-1.5 text-[11px] text-neutral-400">
                  <span>Vence en 15 minutos.</span>
                  <button
                    type="button"
                    disabled={cargando}
                    onClick={handleEnviarCodigoRecuperacion}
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
                  className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-4 py-2.5 text-sm text-white focus:border-[#38bdf8] outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-neutral-300 uppercase mb-1">
                  Confirmar Nueva Contraseña <span className="text-[#38bdf8]">*</span>
                </label>
                <input
                  type="password"
                  placeholder="••••••••"
                  value={confirmarNuevaPassword}
                  onChange={(e) => setConfirmarNuevaPassword(e.target.value)}
                  className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-4 py-2.5 text-sm text-white focus:border-[#38bdf8] outline-none"
                  required
                />
              </div>
            </>
          )}

          <button
            type="submit"
            disabled={cargando}
            className="w-full bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-wrc font-black text-base uppercase py-3 rounded-xl transition shadow-lg shadow-[#38bdf8]/20 tracking-wider mt-2 cursor-pointer"
          >
            {cargando
              ? 'Procesando...'
              : modo === 'registro'
                ? 'Crear Cuenta'
                : modo === 'login'
                  ? 'Iniciar Sesión'
                  : pasoRecuperacion === 'solicitar'
                    ? 'Enviar Código al Gmail'
                    : 'Restablecer Contraseña'}
          </button>
        </form>

        <div className="mt-5 pt-4 border-t border-neutral-800 flex flex-wrap justify-between items-center gap-2 text-xs">
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => cambiarModo(modo === 'login' ? 'registro' : 'login')}
              className="text-[#38bdf8] hover:underline font-medium cursor-pointer"
            >
              {modo === 'login' ? 'Crear cuenta' : 'Iniciar sesión'}
            </button>
            {modo !== 'recuperar' && (
              <button
                type="button"
                onClick={() => cambiarModo('recuperar')}
                className="text-neutral-300 hover:text-white hover:underline cursor-pointer"
              >
                Recuperar contraseña
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-neutral-500 hover:text-white cursor-pointer"
          >
            Cancelar
          </button>
        </div>
      </div>
    </div>
  );
}