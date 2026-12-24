// modelos_autos se guarda como "RALLY2:CITROEN C3,SKODA RS;A1:GOL POWER"
const partes = (t) => String(t || '').split(',').map((x) => x.trim()).filter(Boolean);

const grupos = (texto) =>
  String(texto || '')
    .split(';')
    .filter((g) => g.includes(':'))
    .map((g) => {
      const i = g.indexOf(':');
      return [g.slice(0, i).trim().toUpperCase(), g.slice(i + 1)];
    });

// Autos de una categoría. Los eventos viejos (lista simple) muestran todos.
export function autosDe(texto, categoria) {
  if (!String(texto || '').includes(':')) return partes(texto).map((a) => a.toUpperCase());
  const grupo = grupos(texto).find(([c]) => c === String(categoria || '').trim().toUpperCase());
  return partes(grupo?.[1]).map((a) => a.toUpperCase());
}

export function textoAutos(texto) {
  if (!String(texto || '').includes(':')) return texto || '';
  return grupos(texto).map(([c, a]) => `${c}: ${partes(a).join(', ')}`).join(' | ');
}

export default function AutosPorCategoria({ categorias, value, onChange }) {
  const cats = partes(categorias).map((c) => c.toUpperCase());
  const clase = 'w-full bg-neutral-950 border border-white/15 rounded-lg px-3 py-1.5 text-xs text-white outline-none focus:border-[#38bdf8]';
  if (!cats.length) {
    return <p className="font-wrc text-[11px] text-neutral-400">ESCRIBÍ LAS CATEGORÍAS PARA CARGAR SUS AUTOS</p>;
  }
  const actual = Object.fromEntries(grupos(value));

  const cambiar = (cat, autos) => {
    const nuevo = { ...actual, [cat]: autos.replace(/[;:]/g, '') };
    onChange(cats.filter((c) => nuevo[c]).map((c) => `${c}:${nuevo[c]}`).join(';'));
  };

  return (
    <div className="space-y-1.5">
      {value && !value.includes(':') && (
        <p className="font-wrc text-[10px] text-amber-300">AUTOS SIN CATEGORÍA: {value}. CARGALOS ABAJO.</p>
      )}
      {cats.map((c) => (
        <label key={c} className="block font-wrc text-[10px] text-[#38bdf8]">
          AUTOS {c} (SEPARADOS POR COMA)
          <input type="text" value={actual[c] || ''} onChange={(e) => cambiar(c, e.target.value)} className={clase} />
        </label>
      ))}
    </div>
  );
}
