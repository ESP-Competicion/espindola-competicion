import { useState, useEffect, useCallback } from 'react';
import { api } from './api';

const TABLA = 'mi_calendario';
const PAISES = { AR: 'Argentina', AU: 'Australia', AT: 'Austria', BE: 'Bélgica', BR: 'Brasil', CL: 'Chile', HR: 'Croacia', EE: 'Estonia', FI: 'Finlandia', FR: 'Francia', DE: 'Alemania', GR: 'Grecia', IE: 'Irlanda', IT: 'Italia', JP: 'Japón', KE: 'Kenia', MX: 'México', MC: 'Mónaco', NZ: 'Nueva Zelanda', PY: 'Paraguay', PE: 'Perú', PL: 'Polonia', PT: 'Portugal', GB: 'Reino Unido', SA: 'Arabia Saudita', SE: 'Suecia', TR: 'Turquía', ES: 'España', US: 'Estados Unidos', UY: 'Uruguay' };
const VACIO = { campeonato: '', comunidad: '', categoria: '', pais: '', lineas: '', logo: null };
const PANEL = 'bg-neutral-950/75 backdrop-blur-md border border-white/15 rounded-2xl shadow-2xl';
const CAMPO = 'w-full bg-black/70 border border-white/20 rounded-lg px-3 py-2 text-xs text-white';
const BOTON = 'px-4 py-2 rounded-full font-wrc text-xs bg-[#38bdf8] text-slate-950 cursor-pointer disabled:opacity-50';

const Bandera = ({ pais }) => pais
  ? <img src={`https://flagcdn.com/w40/${pais.toLowerCase()}.png`} alt={PAISES[pais] || pais} title={PAISES[pais]} className="inline-block h-3.5 w-auto rounded-sm" />
  : null;

const SelectorPais = ({ valor, onCambio }) => (
  <div className="flex items-center gap-2">
    <select className={CAMPO} aria-label="País" value={valor} onChange={(e) => onCambio(e.target.value)}>
      <option value="">País del campeonato</option>
      {Object.entries(PAISES).map(([c, n]) => <option key={c} value={c}>{n}</option>)}
    </select>
    <Bandera pais={valor} />
  </div>
);

const fechaTexto = (f) => String(f).slice(0, 10).split('-').reverse().join('/');

// "15/03 Nombre" o "15/03/2027 Nombre"
function leerLinea(linea) {
  const m = linea.match(/^(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?\s+(.+)$/);
  if (!m) return null;
  const [, d, mes, anio = '2027', carrera] = m;
  const f = new Date(Date.UTC(+anio, mes - 1, +d));
  if (f.getUTCMonth() !== mes - 1) return null;
  return { fecha: f.toISOString().slice(0, 10), carrera };
}

function achicar(archivo) {
  return createImageBitmap(archivo).then((b) => {
    const k = Math.min(1, 240 / Math.max(b.width, b.height));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(b.width * k));
    c.height = Math.max(1, Math.round(b.height * k));
    c.getContext('2d').drawImage(b, 0, 0, c.width, c.height);
    return c.toDataURL('image/webp', 0.85);
  });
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

  function guardarImagen(clave, dato) {
    const nuevas = { ...imagenes, [clave]: dato };
    try { localStorage.setItem(claveImg, JSON.stringify(nuevas)); setImagenes(nuevas); }
    catch { setAviso('NO SE PUDO GUARDAR LA IMAGEN'); }
  }

  async function elegirImagen(archivo, usar) {
    if (!archivo) return;
    try { usar(await achicar(archivo)); } catch { setAviso('ESA IMAGEN NO SE PUDO LEER'); }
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

  const actualizar = (id, datos) => () => api.from(TABLA).eq('id', id).update(datos);
  const borrar = (id) => () => api.from(TABLA).eq('id', id).delete();
  const claveLogo = (f) => (f.comunidad || f.campeonato || 'SUELTAS').toUpperCase();

  async function crear() {
    const { lineas, logo, ...datos } = form;
    const textos = lineas.split('\n').map((l) => l.trim()).filter(Boolean);
    const leidas = textos.map(leerLinea);
    if (!textos.length || leidas.includes(null)) return setAviso('CARGÁ UNA CARRERA POR LÍNEA: DÍA/MES NOMBRE');
    const ok = await guardar(leidas.map((l) => () => api.from(TABLA).insert({ ...datos, ...l, perfil_id: usuario.id, corrida: false })));
    if (!ok) return;
    if (logo) guardarImagen(claveLogo(datos), logo);
    setForm(VACIO);
  }

  const ahora = new Date();
  const hoy = Date.UTC(ahora.getFullYear(), ahora.getMonth(), ahora.getDate());
  const corridas = filas.filter((f) => f.corrida).length;
  const proximo = filas.find((f) => !f.corrida && Date.parse(String(f.fecha).slice(0, 10)) >= hoy);
  const dias = proximo ? Math.round((Date.parse(String(proximo.fecha).slice(0, 10)) - hoy) / 86400000) : 0;

  const grupos = {};
  filas.forEach((f) => (grupos[`${f.comunidad || ''}|${f.campeonato || ''}`] ||= []).push(f));

  return (
    <div className="w-full max-w-6xl mx-auto space-y-3 text-white font-wrc">
      <div className={`${PANEL} grid grid-cols-[5rem_1fr_5rem] items-center px-4 py-3`}>
        <div>{imagenes['MI LOGO'] && <img src={imagenes['MI LOGO']} alt="Mi logo" className="max-h-14 max-w-20 object-contain" />}</div>
        <h2 className="text-center text-xl md:text-3xl text-[#38bdf8]">CALENDARIO 2027</h2>
        <button type="button" aria-label="Opciones" onClick={() => setOpciones(!opciones)} className="justify-self-end text-2xl cursor-pointer">⚙️</button>
      </div>

      <div className={`${PANEL} grid grid-cols-3 text-center py-3 text-[11px]`}>
        {[['TOTALES', filas.length], ['CORRIDAS', corridas], ['PENDIENTES', filas.length - corridas]].map(([t, n]) => (
          <div key={t}><p className="text-3xl text-[#38bdf8]">{n}</p>{t}</div>
        ))}
      </div>

      {proximo && (
        <div className={`${PANEL} flex flex-wrap items-center justify-between gap-2 px-4 py-3`}>
          <span className="bg-[#38bdf8] text-slate-950 rounded px-2 py-1 text-[11px]">PRÓXIMO EVENTO</span>
          <span className="text-sm flex-1">{proximo.carrera} <Bandera pais={proximo.pais} /> · {fechaTexto(proximo.fecha)}</span>
          <span className="text-[#38bdf8] text-sm">{dias === 0 ? '¡ES HOY!' : dias === 1 ? 'FALTA 1 DÍA' : `FALTAN ${dias} DÍAS`}</span>
        </div>
      )}

      {aviso && <p role="status" className={`${PANEL} px-4 py-2 text-xs text-amber-300`}>{aviso}</p>}

      {opciones && (
        <div className={`${PANEL} p-4 grid md:grid-cols-2 gap-3`}>
          <div className="space-y-2">
            <p className="text-sm">NUEVO CAMPEONATO O FECHA SUELTA</p>
            {[['campeonato', 'Campeonato (vacío = fecha suelta)'], ['comunidad', 'Comunidad'], ['categoria', 'Categoría o auto']].map(([k, t]) => (
              <input key={k} className={CAMPO} placeholder={t} value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
            ))}
            <SelectorPais valor={form.pais} onCambio={(pais) => setForm({ ...form, pais })} />
            <label className="block text-[11px]">LOGO DE LA COMUNIDAD
              <input type="file" accept="image/*" className={CAMPO} onChange={(e) => elegirImagen(e.target.files[0], (logo) => setForm((f) => ({ ...f, logo })))} />
            </label>
            {form.logo && <img src={form.logo} alt="Logo elegido" className="max-h-12" />}
          </div>
          <div className="space-y-2 flex flex-col">
            <p className="text-sm">CARRERAS (UNA POR LÍNEA)</p>
            <textarea className={`${CAMPO} flex-1`} rows={6} placeholder={'15/03 Nombre de la carrera\n29/03 Nombre de la carrera'} value={form.lineas} onChange={(e) => setForm({ ...form, lineas: e.target.value })} />
            <button type="button" className={BOTON} disabled={ocupado} onClick={crear}>CREAR</button>
            <label className="block text-[11px]">MI LOGO PERSONAL
              <input type="file" accept="image/*" className={CAMPO} onChange={(e) => elegirImagen(e.target.files[0], (d) => guardarImagen('MI LOGO', d))} />
            </label>
          </div>
        </div>
      )}

      {!filas.length && !aviso && <p className={`${PANEL} py-8 text-center text-xs text-neutral-300`}>TODAVÍA NO TENÉS CARRERAS. TOCÁ LA ⚙️ PARA CREAR TU CALENDARIO.</p>}

      {Object.entries(grupos).map(([clave, lista]) => {
        const f0 = lista[0];
        const logo = imagenes[claveLogo(f0)];
        return (
          <details key={clave} className={`${PANEL} overflow-hidden`}>
            <summary className="flex items-center gap-3 px-4 py-3 cursor-pointer bg-sky-950/40">
              {logo && <img src={logo} alt={f0.comunidad || ''} className="h-9 max-w-24 object-contain" />}
              <Bandera pais={f0.pais} />
              <span className="flex-1 text-sm">{(f0.campeonato || 'Fechas sueltas').toUpperCase()}
                <span className="block text-[11px] text-neutral-400">{[f0.comunidad, f0.categoria].filter(Boolean).join(' · ')}</span>
              </span>
              <span className="text-[#38bdf8] text-sm">{lista.filter((f) => f.corrida).length}/{lista.length}</span>
            </summary>

            {opciones && (
              <form key={`${f0.pais}-${f0.categoria}`} className="p-3 grid md:grid-cols-4 gap-2 border-t border-white/10"
                onSubmit={(e) => {
                  e.preventDefault();
                  const datos = { pais: e.target.pais.value, categoria: e.target.categoria.value };
                  guardar(lista.map((f) => actualizar(f.id, datos)));
                }}>
                <select name="pais" className={CAMPO} defaultValue={f0.pais || ''}>
                  <option value="">Sin país</option>
                  {Object.entries(PAISES).map(([c, n]) => <option key={c} value={c}>{n}</option>)}
                </select>
                <input name="categoria" className={CAMPO} placeholder="Categoría o auto" defaultValue={f0.categoria || ''} />
                <input type="file" accept="image/*" aria-label="Logo de la comunidad" className={CAMPO} onChange={(e) => elegirImagen(e.target.files[0], (d) => guardarImagen(claveLogo(f0), d))} />
                <div className="flex gap-2">
                  <button type="submit" className={BOTON} disabled={ocupado}>GUARDAR</button>
                  <button type="button" className="text-xs text-red-400 cursor-pointer" disabled={ocupado}
                    onClick={() => { if (window.confirm(`¿Borrar las ${lista.length} carreras de este campeonato?`)) guardar(lista.map((f) => borrar(f.id))); }}>BORRAR TODO</button>
                </div>
              </form>
            )}

            {lista.map((f) => (
              <div key={f.id} className="flex items-center gap-3 border-t border-white/10 px-4 py-2 text-xs">
                <input type="checkbox" className="w-5 h-5 accent-[#38bdf8]" aria-label={`Corrida: ${f.carrera}`} checked={Boolean(f.corrida)} disabled={ocupado} onChange={(e) => guardar([actualizar(f.id, { corrida: e.target.checked })])} />
                <span className="w-20 text-neutral-400">{fechaTexto(f.fecha)}</span>
                <span className="flex-1 min-w-0 truncate">{f.carrera}</span>
                {Boolean(f.corrida) && (
                  <input type="number" min="1" placeholder="Puesto" aria-label={`Puesto en ${f.carrera}`} className={`${CAMPO} !w-20`} defaultValue={f.puesto || ''}
                    onBlur={(e) => { const puesto = parseInt(e.target.value, 10) || null; if (puesto !== (f.puesto || null)) guardar([actualizar(f.id, { puesto })]); }} />
                )}
                {opciones && <button type="button" aria-label={`Borrar ${f.carrera}`} className="cursor-pointer" disabled={ocupado} onClick={() => guardar([borrar(f.id)])}>✕</button>}
              </div>
            ))}
          </details>
        );
      })}
    </div>
  );
}