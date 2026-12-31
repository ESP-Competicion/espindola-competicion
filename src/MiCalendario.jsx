import { useState, useEffect, useCallback } from 'react';
import { api } from './api';

const TABLA = 'mi_calendario';
const PAISES = ['AR','ES','PT','FR','IT','MC','GB','FI','SE','EE','PL','GR','SA','KE','JP','NZ','CL','PY','UY','BR','PE','MX'];
const SIMRALLY = {
  Dakar: ['01-09 Prólogo','01-11 1ª etapa','01-12 2ª etapa','01-13 3ª etapa','01-14 4ª etapa','01-15 5ª etapa Marathon','01-18 6ª etapa','01-19 7ª etapa','01-20 8ª etapa','01-21 9ª etapa','01-22 10ª etapa'],
  RallySprint: ['02-27 1º RallySprint','04-10 2º RallySprint','04-24 3º RallySprint','05-29 4º RallySprint','06-12 5º RallySprint','07-31 1º RallySprint','09-18 2º RallySprint','10-02 3º RallySprint','10-16 4º RallySprint','11-27 5º RallySprint']
};
const VACIO = { campeonato: '', comunidad: '', categoria: '', pais: '', lineas: '' };
const CAMPO = 'mc-campo';
const BOTON = 'mc-boton';
const ESTILO = `
.mc{min-height:100vh;color:#fff;position:relative;isolation:isolate;background:#01070d}
.mc:before{content:"";position:fixed;inset:0;z-index:-2;background:radial-gradient(90% 55% at 100% 0,rgba(4,130,200,.6),transparent 70%),radial-gradient(90% 55% at 0 100%,rgba(4,110,180,.55),transparent 70%),linear-gradient(rgba(1,7,13,.86),rgba(1,7,13,.92)),var(--foto,none) center/cover,#01070d}
.mc:after{content:"";position:fixed;inset:-50%;z-index:-1;pointer-events:none;background-image:linear-gradient(rgba(120,200,255,.1) 1px,transparent 1px),linear-gradient(90deg,rgba(120,200,255,.1) 1px,transparent 1px);background-size:48px 48px;transform:rotate(-20deg)}
.mc-main{max-width:640px;margin:auto;padding:16px}
.mc-head{display:grid;grid-template-columns:80px 1fr 80px;align-items:center;gap:8px;margin-bottom:12px}
.mc-head h1{text-align:center;font-size:clamp(1.3rem,6vw,2.1rem)}
.mc-card{background:rgba(3,22,40,.95);backdrop-filter:blur(8px);border:1px solid rgba(4,174,254,.45);border-radius:12px;padding:12px;margin-bottom:12px}
.mc-stats{display:grid;grid-template-columns:repeat(3,1fr);text-align:center;font-size:.75rem}
.mc-stats b{display:block;font-size:2.6rem;color:#04aefe}
.mc-campo{background:#03121f;color:#fff;border:1px solid #04aefe;border-radius:8px;padding:8px;font-size:.8rem;max-width:100%}
.mc-boton{background:#04aefe;color:#fff;border-radius:8px;padding:9px;cursor:pointer}
.mc-boton:disabled{opacity:.5}
.mc-fila{display:flex;align-items:center;gap:8px;border-top:1px solid rgba(4,174,254,.3);padding:8px 0;margin-top:8px;font-size:1rem}
.mc summary{font-size:1.15rem}
`;

// Logos y fondo: se guardan solo en este navegador
function achicar(archivo, max) {
  return createImageBitmap(archivo).then((b) => {
    const k = Math.min(1, max / Math.max(b.width, b.height));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(b.width * k));
    c.height = Math.max(1, Math.round(b.height * k));
    c.getContext('2d').drawImage(b, 0, 0, c.width, c.height);
    return c.toDataURL('image/webp', 0.8);
  });
}

// "15/03 Nombre" o "15/03/2027 Nombre"
function leerLinea(linea) {
  const m = linea.match(/^(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?\s+(.+)$/);
  if (!m) return null;
  const [, d, mes, anio = '2027', carrera] = m;
  const f = new Date(Date.UTC(+anio, mes - 1, +d));
  if (f.getUTCMonth() !== mes - 1) return null;
  return { fecha: f.toISOString().slice(0, 10), carrera };
}

export default function MiCalendario({ usuario }) {
  const [filas, setFilas] = useState([]);
  const [form, setForm] = useState(VACIO);
  const [opciones, setOpciones] = useState(false);
  const [aviso, setAviso] = useState('CARGANDO...');
  const [ocupado, setOcupado] = useState(false);
  const claveImg = `mc_imagenes_${usuario.id}`;
  const [imagenes, setImagenes] = useState(() => {
    try { return JSON.parse(localStorage.getItem(claveImg)) || {}; } catch { return {}; }
  });
  const [destino, setDestino] = useState('MI LOGO');
  const [categoria, setCategoria] = useState('');

  async function subirImagen(archivo) {
    if (!archivo) return;
    try {
      const nuevas = { ...imagenes, [destino]: await achicar(archivo, destino === 'FONDO' ? 1100 : 320) };
      localStorage.setItem(claveImg, JSON.stringify(nuevas));
      setImagenes(nuevas);
    } catch { setAviso('NO SE PUDO GUARDAR LA IMAGEN'); }
  }

  const cargar = useCallback(async () => {
    const { data, error } = await api.from(TABLA).eq('perfil_id', usuario.id).order('fecha.asc').select();
    if (error) return setAviso(`NO SE PUDO CARGAR: ${error.message}`);
    setFilas(data);
    setAviso('');
  }, [usuario.id]);

  useEffect(() => { cargar(); }, [cargar]);

  async function guardar(tareas) {
    setOcupado(true);
    let fallo = null;
    for (const tarea of tareas) {
      const { error } = await tarea();
      if (error) { fallo = error; break; }
    }
    await cargar();
    if (fallo) setAviso(`NO SE PUDO GUARDAR: ${fallo.message}`);
    setOcupado(false);
    return !fallo;
  }

  const insertar = (fila) => () => api.from(TABLA).insert({ perfil_id: usuario.id, corrida: false, ...fila });
  const cambiar = (id, datos) => guardar([() => api.from(TABLA).eq('id', id).update(datos)]);

  async function agregar() {
    const { lineas, ...datos } = form;
    const textos = lineas.split('\n').map((l) => l.trim()).filter(Boolean);
    const leidas = textos.map(leerLinea);
    if (!textos.length || leidas.includes(null)) return setAviso('USÁ UNA CARRERA POR LÍNEA: DÍA/MES NOMBRE');
    if (await guardar(leidas.map((l) => insertar({ ...datos, ...l })))) setForm(VACIO);
  }

  const sumarSimrally = (nombre) => guardar(SIMRALLY[nombre].map((x) => insertar({
    campeonato: nombre, comunidad: 'SIMRALLY', categoria: '', pais: '',
    fecha: `2027-${x.slice(0, 5)}`, carrera: x.slice(6)
  })));

  const grupos = {};
  filas.forEach((f) => {
    const clave = [f.comunidad, f.campeonato || 'Fechas sueltas'].filter(Boolean).join(' · ');
    (grupos[clave] ||= []).push(f);
  });
  const del2027 = filas.filter((f) => String(f.fecha).startsWith('2027'));
  const corridas = del2027.filter((f) => f.corrida).length;

  const campeonatos = [...new Set(filas.map((f) => f.campeonato).filter(Boolean))];

  const tarjeta = ([nombre, lista]) => (
    <details key={nombre} className="mc-card">
      <summary className="font-wrc cursor-pointer">
        {imagenes[lista[0].campeonato] && <img src={imagenes[lista[0].campeonato]} alt="" className="inline h-7 mr-2" />}
        {nombre.toUpperCase()} ({lista.filter((f) => f.corrida).length}/{lista.length}) {lista[0].categoria}
      </summary>
      {lista.map((f) => (
        <div key={f.id} className="mc-fila">
          <input type="checkbox" className="w-5 h-5 accent-[#04aefe]" aria-label={`Corrida: ${f.carrera}`} checked={Boolean(f.corrida)} disabled={ocupado} onChange={(e) => cambiar(f.id, { corrida: e.target.checked })} />
          <div className="flex-1 min-w-0">
            <p className="truncate">{f.carrera}</p>
            <p className="text-xs">
              {String(f.fecha).slice(0, 10).split('-').reverse().join('/')}
              {f.pais && <img src={`https://flagcdn.com/24x18/${f.pais.toLowerCase()}.png`} alt={f.pais} className="inline ml-2 h-3" />}
            </p>
          </div>
          {Boolean(f.corrida) && (
            <input type="number" min="1" placeholder="Puesto" aria-label={`Puesto en ${f.carrera}`} className="mc-campo w-20" defaultValue={f.puesto || ''}
              onBlur={(e) => { const puesto = parseInt(e.target.value, 10) || null; if (puesto !== (f.puesto || null)) cambiar(f.id, { puesto }); }} />
          )}
          {opciones && (
            <>
              <select className="mc-campo w-20" aria-label={`País de ${f.carrera}`} value={f.pais || ''} onChange={(e) => cambiar(f.id, { pais: e.target.value })}>
                <option value="">País</option>
                {PAISES.map((p) => <option key={p}>{p}</option>)}
              </select>
              <button type="button" aria-label={`Borrar ${f.carrera}`} disabled={ocupado} onClick={() => guardar([() => api.from(TABLA).eq('id', f.id).delete()])}>✕</button>
            </>
          )}
        </div>
      ))}
    </details>
  );

  const lista = Object.entries(grupos);
  const esSimrally = ([, l]) => l[0].comunidad === 'SIMRALLY';

  return (
    <div className="mc" style={{ '--foto': imagenes.FONDO ? `url(${imagenes.FONDO})` : 'none' }}>
      <style>{ESTILO}</style>
      <div className="mc-main">
        <header className="mc-head">
          <div>{imagenes['MI LOGO'] && <img src={imagenes['MI LOGO']} alt="Mi logo" className="max-h-14" />}</div>
          <h1 className="font-wrc">CALENDARIO 2027</h1>
          <button type="button" aria-label="Opciones" onClick={() => setOpciones(!opciones)} className="text-xl justify-self-end cursor-pointer">⚙️</button>
        </header>

        <div className="mc-card mc-stats font-wrc">
          <div><b>{corridas}</b>CORRIDAS</div>
          <div><b>{del2027.length - corridas}</b>PENDIENTES</div>
          <div><b>{del2027.length}</b>ANOTADAS</div>
        </div>
        {aviso && <p role="status" className="mc-card font-wrc text-xs">{aviso}</p>}

        {opciones && (
          <>
            <div className="mc-card flex flex-col gap-2">
              {[['campeonato', 'Campeonato (vacío = fecha suelta)'], ['comunidad', 'Comunidad'], ['categoria', 'Categoría']].map(([k, texto]) => (
                <input key={k} className={CAMPO} placeholder={texto} value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
              ))}
              <select className={CAMPO} value={form.pais} onChange={(e) => setForm({ ...form, pais: e.target.value })}>
                <option value="">Sin país</option>
                {PAISES.map((p) => <option key={p}>{p}</option>)}
              </select>
              <textarea className={CAMPO} rows={4} placeholder={'15/03 Fecha 1\n29/03 Fecha 2'} value={form.lineas} onChange={(e) => setForm({ ...form, lineas: e.target.value })} />
              <button type="button" className={BOTON} disabled={ocupado} onClick={agregar}>AGREGAR</button>
              {Object.keys(SIMRALLY).filter((n) => !filas.some((f) => f.comunidad === 'SIMRALLY' && f.campeonato === n)).map((n) => (
                <button key={n} type="button" className={BOTON} disabled={ocupado} onClick={() => sumarSimrally(n)}>SUMAR {n.toUpperCase()} (SIMRALLY)</button>
              ))}
            </div>
            <div className="mc-card flex flex-col gap-2">
              <select className={CAMPO} aria-label="Elegir" value={destino} onChange={(e) => setDestino(e.target.value)}>
                {['MI LOGO', 'FONDO', 'SIMRALLY', ...campeonatos].map((n) => <option key={n}>{n}</option>)}
              </select>
              <input type="file" accept="image/*" aria-label="Subir imagen" onChange={(e) => subirImagen(e.target.files[0])} />
              {campeonatos.includes(destino) && (
                <>
                  <input className={CAMPO} placeholder="Categoría" value={categoria} onChange={(e) => setCategoria(e.target.value)} />
                  <button type="button" className={BOTON} disabled={ocupado}
                    onClick={() => guardar(filas.filter((f) => f.campeonato === destino).map((f) => () => api.from(TABLA).eq('id', f.id).update({ categoria })))}>GUARDAR CATEGORÍA</button>
                </>
              )}
            </div>
          </>
        )}

        {lista.some(esSimrally) && (
          <details className="mc-card">
            <summary className="cursor-pointer list-none">{imagenes.SIMRALLY ? <img src={imagenes.SIMRALLY} alt="SIMRALLY" className="mx-auto max-h-20 max-w-full my-2" /> : <span className="block text-center font-wrc text-2xl">SIMRALLY</span>}</summary>
            {lista.filter(esSimrally).map(tarjeta)}
          </details>
        )}
        {lista.filter((g) => !esSimrally(g)).map(tarjeta)}
      </div>
    </div>
  );
}