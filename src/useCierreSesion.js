import { useEffect, useRef } from 'react';

const MINUTOS_SIN_ACTIVIDAD = 60; // cambiá este número si querés otro tiempo
const CLAVE = 'esp_ultima_actividad';

// El pase del Worker lleva su fecha de vencimiento (exp)
function paseVencido(token) {
  try {
    const datos = token.split('.')[0].replace(/-/g, '+').replace(/_/g, '/');
    return Date.now() > JSON.parse(atob(datos)).exp;
  } catch {
    return true;
  }
}

export default function useCierreSesion({ api, usuario, pausarInactividad, onCerrar }) {
  const ref = useRef({});
  ref.current = { pausarInactividad, onCerrar };

  useEffect(() => {
    if (!usuario) return;
    const token = api.getSessionToken();

    const leer = () => {
      try {
        return JSON.parse(localStorage.getItem(CLAVE)) || {};
      } catch {
        return {};
      }
    };
    const anotar = () => {
      try {
        localStorage.setItem(CLAVE, JSON.stringify({ token, hora: Date.now() }));
      } catch {
        // sin storage no se controla la inactividad
      }
    };

    let cerrado = false;
    const revisar = () => {
      if (cerrado) return;
      const ultima = leer();
      const inactivo = ultima.token === token && Date.now() - ultima.hora > MINUTOS_SIN_ACTIVIDAD * 60000;
      if (!token || paseVencido(token) || (inactivo && !ref.current.pausarInactividad)) {
        cerrado = true;
        ref.current.onCerrar();
        alert('Tu sesión se cerró. Volvé a iniciar sesión.');
      }
    };
    const actividad = () => {
      revisar(); // primero revisar: volver después de horas no renueva la sesión
      if (!cerrado) anotar();
    };

    revisar();
    if (!cerrado && leer().token !== token) anotar();

    const eventos = ['pointerdown', 'keydown', 'scroll', 'touchstart'];
    eventos.forEach((e) => window.addEventListener(e, actividad, { passive: true }));
    const intervalo = setInterval(() => {
      // mientras el escaneo está activo cuenta como actividad
      if (ref.current.pausarInactividad) anotar();
      revisar();
    }, 30000);

    return () => {
      clearInterval(intervalo);
      eventos.forEach((e) => window.removeEventListener(e, actividad));
    };
  }, [usuario]);
}