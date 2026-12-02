// Nota: En tu proyecto real este archivo es `src/App.jsx`.
// Incluye:
// 1. Botón "🏁 FINALIZAR EVENTO" en EVENTOS que mueve el evento a RESULTADOS (archivado = 1).
// 2. Pestaña RESULTADOS con tarjetas de eventos finalizados, filtro por campeonato y botón "VER RESULTADOS".
// 3. Vista completa de ResultadosRallyServer al abrir un evento desde RESULTADOS, con botón "← VOLVER A RESULTADOS".

import { useState, useEffect, useCallback } from 'react';
import { api } from './api';
import LiveTiming from './LiveTiming';
import ResultadosRallyServer from './ResultadosRallyServer';
import Campeonatos from './Campeonatos';

const ADMIN_EMAILS = [
  'espindolacompeticion@gmail.com',
  'admin@espindolacompeticion.com',
  'piloto@espindolacompeticion.com'
];

const DEFAULT_INICIO_BADGE = 'TEMPORADA OFICIAL 2027 • 10 AÑOS DE ESPÍNDOLA COMPETICIÓN';
const DEFAULT_FOOTER_TEXTO =
  'Simracing profesional, rally y competiciones en Assetto Corsa. Diez años construyendo comunidad, precisión y pasión por el motor.';
const DEFAULT_HISTORIA = `ESPÍNDOLA COMPETICIÓN NACIÓ COMO UN PROYECTO APASIONADO POR EL AUTOMOVILISMO Y EL SIMRACING, CON EL OBJETIVO DE CONSTRUIR UNA COMUNIDAD SERIA, COMPETITIVA Y CERCANA.

CON EL PASO DE LAS TEMPORADAS, EL EQUIPO FUE CRECIENDO EN ORGANIZACIÓN, DESARROLLO DE CAMPEONATOS, TRANSMISIONES, TELEMETRÍA Y TRABAJO EN EQUIPO, CONSOLIDÁNDOSE COMO UN REFERENTE EN EVENTOS DE RALLY Y PISTA DENTRO DE ASSETTO CORSA.

HOY, CELEBRANDO 10 AÑOS DE ESPÍNDOLA COMPETICIÓN Y PROYECTANDO LA TEMPORADA OFICIAL 2027, SEGUIMOS IMPULSANDO NUEVOS DESAFÍOS, FORMANDO PILOTOS Y COMPARTIENDO LA MISMA PASIÓN POR CADA TRAMO Y CADA CURVA.`;

const FOTOS_FALLBACK = [
  'https://files.catbox.moe/9h1x8t.jpg',
  'https://files.catbox.moe/5v2k3p.jpg',
  'https://files.catbox.moe/7n4m8w.jpg',
  'https://files.catbox.moe/2b6y9z.jpg'
];

const BANDERAS_POR_PAIS = {
  ARGENTINA: { codigo: 'AR', nombre: 'ARGENTINA', iso: 'AR' },
  AR: { codigo: 'AR', nombre: 'ARGENTINA', iso: 'AR' },
  ARG: { codigo: 'AR', nombre: 'ARGENTINA', iso: 'AR' },
  URUGUAY: { codigo: 'UY', nombre: 'URUGUAY', iso: 'UY' },
  UY: { codigo: 'UY', nombre: 'URUGUAY', iso: 'UY' },
  URU: { codigo: 'UY', nombre: 'URUGUAY', iso: 'UY' },
  BRASIL: { codigo: 'BR', nombre: 'BRASIL', iso: 'BR' },
  BRAZIL: { codigo: 'BR', nombre: 'BRASIL', iso: 'BR' },
  BR: { codigo: 'BR', nombre: 'BRASIL', iso: 'BR' },
  BRA: { codigo: 'BR', nombre: 'BRASIL', iso: 'BR' },
  CHILE: { codigo: 'CL', nombre: 'CHILE', iso: 'CL' },
  CL: { codigo: 'CL', nombre: 'CHILE', iso: 'CL' },
  CHI: { codigo: 'CL', nombre: 'CHILE', iso: 'CL' },
  PARAGUAY: { codigo: 'PY', nombre: 'PARAGUAY', iso: 'PY' },
  PY: { codigo: 'PY', nombre: 'PARAGUAY', iso: 'PY' },
  PAR: { codigo: 'PY', nombre: 'PARAGUAY', iso: 'PY' },
  PERU: { codigo: 'PE', nombre: 'PERÚ', iso: 'PE' },
  PERÚ: { codigo: 'PE', nombre: 'PERÚ', iso: 'PE' },
  PE: { codigo: 'PE', nombre: 'PERÚ', iso: 'PE' },
  PER: { codigo: 'PE', nombre: 'PERÚ', iso: 'PE' },
  BOLIVIA: { codigo: 'BO', nombre: 'BOLIVIA', iso: 'BO' },
  BO: { codigo: 'BO', nombre: 'BOLIVIA', iso: 'BO' },
  COLOMBIA: { codigo: 'CO', nombre: 'COLOMBIA', iso: 'CO' },
  CO: { codigo: 'CO', nombre: 'COLOMBIA', iso: 'CO' },
  MEXICO: { codigo: 'MX', nombre: 'MÉXICO', iso: 'MX' },
  MÉXICO: { codigo: 'MX', nombre: 'MÉXICO', iso: 'MX' },
  MX: { codigo: 'MX', nombre: 'MÉXICO', iso: 'MX' },
  ESPAÑA: { codigo: 'ES', nombre: 'ESPAÑA', iso: 'ES' },
  ESPANA: { codigo: 'ES', nombre: 'ESPAÑA', iso: 'ES' },
  ES: { codigo: 'ES', nombre: 'ESPAÑA', iso: 'ES' },
  ESP: { codigo: 'ES', nombre: 'ESPAÑA', iso: 'ES' },
  ITALIA: { codigo: 'IT', nombre: 'ITALIA', iso: 'IT' },
  IT: { codigo: 'IT', nombre: 'ITALIA', iso: 'IT' },
  ITA: { codigo: 'IT', nombre: 'ITALIA', iso: 'IT' },
  ESTADOS_UNIDOS: { codigo: 'US', nombre: 'ESTADOS UNIDOS', iso: 'US' },
  USA: { codigo: 'US', nombre: 'ESTADOS UNIDOS', iso: 'US' },
  US: { codigo: 'US', nombre: 'ESTADOS UNIDOS', iso: 'US' },
  EEUU: { codigo: 'US', nombre: 'ESTADOS UNIDOS', iso: 'US' },
  PORTUGAL: { codigo: 'PT', nombre: 'PORTUGAL', iso: 'PT' },
  PT: { codigo: 'PT', nombre: 'PORTUGAL', iso: 'PT' },
  FRANCIA: { codigo: 'FR', nombre: 'FRANCIA', iso: 'FR' },
  FR: { codigo: 'FR', nombre: 'FRANCIA', iso: 'FR' },
  ALEMANIA: { codigo: 'DE', nombre: 'ALEMANIA', iso: 'DE' },
  DE: { codigo: 'DE', nombre: 'ALEMANIA', iso: 'DE' },
  REINO_UNIDO: { codigo: 'GB', nombre: 'REINO UNIDO', iso: 'GB' },
  UK: { codigo: 'GB', nombre: 'REINO UNIDO', iso: 'GB' },
  GB: { codigo: 'GB', nombre: 'REINO UNIDO', iso: 'GB' },
  JAPON: { codigo: 'JP', nombre: 'JAPÓN', iso: 'JP' },
  JAPÓN: { codigo: 'JP', nombre: 'JAPÓN', iso: 'JP' },
  JP: { codigo: 'JP', nombre: 'JAPÓN', iso: 'JP' },
  FINLANDIA: { codigo: 'FI', nombre: 'FINLANDIA', iso: 'FI' },
  FI: { codigo: 'FI', nombre: 'FINLANDIA', iso: 'FI' },
  SUECIA: { codigo: 'SE', nombre: 'SUECIA', iso: 'SE' },
  SE: { codigo: 'SE', nombre: 'SUECIA', iso: 'SE' },
  NORUEGA: { codigo: 'NO', nombre: 'NORUEGA', iso: 'NO' },
  NO: { codigo: 'NO', nombre: 'NORUEGA', iso: 'NO' },
  POLONIA: { codigo: 'PL', nombre: 'POLONIA', iso: 'PL' },
  PL: { codigo: 'PL', nombre: 'POLONIA', iso: 'PL' },
  GRECIA: { codigo: 'GR', nombre: 'GRECIA', iso: 'GR' },
  GR: { codigo: 'GR', nombre: 'GRECIA', iso: 'GR' },
  KENIA: { codigo: 'KE', nombre: 'KENIA', iso: 'KE' },
  KE: { codigo: 'KE', nombre: 'KENIA', iso: 'KE' },
  JORDANIA: { codigo: 'JO', nombre: 'JORDANIA', iso: 'JO' },
  JO: { codigo: 'JO', nombre: 'JORDANIA', iso: 'JO' }
};

const PAISES_RALLY_OPCIONES = [
  { codigo: '', nombre: 'SIN BANDERA / GENERAL' },
  { codigo: 'AR', nombre: 'ARGENTINA' },
  { codigo: 'BR', nombre: 'BRASIL' },
  { codigo: 'UY', nombre: 'URUGUAY' },
  { codigo: 'CL', nombre: 'CHILE' },
  { codigo: 'PY', nombre: 'PARAGUAY' },
  { codigo: 'PE', nombre: 'PERÚ' },
  { codigo: 'BO', nombre: 'BOLIVIA' },
  { codigo: 'CO', nombre: 'COLOMBIA' },
  { codigo: 'MX', nombre: 'MÉXICO' },
  { codigo: 'ES', nombre: 'ESPAÑA' },
  { codigo: 'PT', nombre: 'PORTUGAL' },
  { codigo: 'IT', nombre: 'ITALIA' },
  { codigo: 'FR', nombre: 'FRANCIA' },
  { codigo: 'DE', nombre: 'ALEMANIA' },
  { codigo: 'GB', nombre: 'REINO UNIDO' },
  { codigo: 'FI', nombre: 'FINLANDIA' },
  { codigo: 'SE', nombre: 'SUECIA' },
  { codigo: 'PL', nombre: 'POLONIA' },
  { codigo: 'GR', nombre: 'GRECIA' },
  { codigo: 'KE', nombre: 'KENIA' },
  { codigo: 'JP', nombre: 'JAPÓN' },
  { codigo: 'US', nombre: 'ESTADOS UNIDOS' }
];

function resolverInfoPais(valorPais) {
  const limpio = String(valorPais || '').trim().toUpperCase();
  if (!limpio) return null;

  if (BANDERAS_POR_PAIS[limpio]) {
    return BANDERAS_POR_PAIS[limpio];
  }

  const normalizado = limpio.replace(/\s+/g, '_');
  if (BANDERAS_POR_PAIS[normalizado]) {
    return BANDERAS_POR_PAIS[normalizado];
  }

  const sinAcentos = limpio.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (BANDERAS_POR_PAIS[sinAcentos]) {
    return BANDERAS_POR_PAIS[sinAcentos];
  }

  return null;
}

function renderBanderaRally(valorPais) {
  const info = resolverInfoPais(valorPais);
  if (!info) return null;
  const isoLower = info.iso.toLowerCase();

  return (
    <span className="inline-flex items-center gap-1 bg-black/75 border border-white/25 rounded px-1.5 py-0.5 leading-none shrink-0">
      <img
        src={`https://flagcdn.com/w20/${isoLower}.png`}
        srcSet={`https://flagcdn.com/w40/${isoLower}.png 2x`}
        alt={info.nombre}
        className="w-4 h-3 object-cover rounded-[2px] border border-white/20"
        loading="lazy"
      />
      <span className="font-wrc text-[9px] text-white tracking-wider">{info.codigo}</span>
    </span>
  );
}

function extraerPaisYDescripcionCarrera(carrera) {
  const descRaw = String(carrera?.descripcion || '').trim();
  const match = descRaw.match(/^\[PAIS:([^\]]+)\]\s*(.*)$/i);
  if (match) {
    return {
      pais: match[1].trim().toUpperCase(),
      descripcionLimpia: match[2].trim()
    };
  }
  return {
    pais: '',
    descripcionLimpia: descRaw
  };
}

function componerDescripcionConPais(pais, descripcion) {
  const descLimpia = String(descripcion || '').trim();
  const paisLimpio = String(pais || '').trim().toUpperCase();
  if (!paisLimpio) return descLimpia;
  return descLimpia ? `[PAIS:${paisLimpio}] ${descLimpia}` : `[PAIS:${paisLimpio}]`;
}

function extraerPaisEvento(ev) {
  const modelos = String(ev?.modelos_autos || '').trim();
  const match = modelos.match(/\[PAIS:([^\]]+)\]/i);
  if (match) return match[1].trim().toUpperCase();
  return '';
}

function componerModelosConPais(modelosAutos, pais) {
  const sinTag = String(modelosAutos || '').replace(/\[PAIS:[^\]]+\]/gi, '').trim();
  const paisLimpio = String(pais || '').trim().toUpperCase();
  if (!paisLimpio) return sinTag;
  return sinTag ? `${sinTag} [PAIS:${paisLimpio}]` : `[PAIS:${paisLimpio}]`;
}

function limpiarModelosParaMostrar(modelosAutos) {
  return String(modelosAutos || '').replace(/\[PAIS:[^\]]+\]/gi, '').trim();
}

function obtenerBanderaPais(nacionalidad) {
  const limpio = (nacionalidad || '').toString().trim().toUpperCase();
  if (!limpio) return '🇦🇷 ARGENTINA';
  const info = resolverInfoPais(limpio);
  if (info) {
    const emojis = {
      AR: '🇦🇷', UY: '🇺🇾', BR: '🇧🇷', CL: '🇨🇱', PY: '🇵🇾', PE: '🇵🇪',
      BO: '🇧🇴', CO: '🇨🇴', MX: '🇲🇽', ES: '🇪🇸', IT: '🇮🇹', US: '🇺🇸',
      PT: '🇵🇹', FR: '🇫🇷', DE: '🇩🇪', GB: '🇬🇧', JP: '🇯🇵', FI: '🇫🇮',
      SE: '🇸🇪', NO: '🇳🇴', PL: '🇵🇱', GR: '🇬🇷', KE: '🇰🇪', JO: '🇯🇴'
    };
    return `${emojis[info.codigo] || '🏁'} ${info.nombre}`;
  }
  return `🏁 ${limpio}`;
}

function esPilotoArgentino(nacionalidad) {
  const info = resolverInfoPais(nacionalidad);
  return info?.codigo === 'AR' || !nacionalidad;
}

function ordenarPorNacionalidad(lista) {
  return [...lista].sort((a, b) => {
    const aEsArg = esPilotoArgentino(a.nacionalidad || a.pais_origen);
    const bEsArg = esPilotoArgentino(b.nacionalidad || b.pais_origen);
    if (aEsArg && !bEsArg) return -1;
    if (!aEsArg && bEsArg) return 1;
    const nacA = (a.nacionalidad || a.pais_origen || 'ARGENTINA').toString().toUpperCase();
    const nacB = (b.nacionalidad || b.pais_origen || 'ARGENTINA').toString().toUpperCase();
    const cmpNac = nacA.localeCompare(nacB);
    if (cmpNac !== 0) return cmpNac;
    const nomA = (a.nombre_piloto || '').toString().toUpperCase();
    const nomB = (b.nombre_piloto || '').toString().toUpperCase();
    return nomA.localeCompare(nomB);
  });
}

function normalizarUrlImagen(url) {
  if (!url || typeof url !== 'string') return '';
  let clean = url.trim().replace(/^["']|["']$/g, '');
  if (!clean) return '';

  const driveFileMatch = clean.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/i);
  if (driveFileMatch?.[1]) {
    return `https://drive.google.com/uc?export=view&id=${driveFileMatch[1]}`;
  }

  const driveOpenMatch = clean.match(/drive\.google\.com\/open\?id=([a-zA-Z0-9_-]+)/i);
  if (driveOpenMatch?.[1]) {
    return `https://drive.google.com/uc?export=view&id=${driveOpenMatch[1]}`;
  }

  return clean;
}

function obtenerFotoFama(piloto) {
  const inicial = (piloto?.nombre || 'E').charAt(0).toUpperCase();
  const foto = normalizarUrlImagen(piloto?.foto);
  if (foto) return foto;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160">
    <rect width="160" height="160" rx="80" fill="#171717"/>
    <circle cx="80" cy="80" r="74" fill="none" stroke="#38bdf8" stroke-width="4"/>
    <text x="80" y="98" text-anchor="middle" fill="#38bdf8" font-family="Arial, sans-serif" font-size="60" font-weight="bold">${inicial}</text>
  </svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

function obtenerImagenEvento(ev, mapaLocal = {}) {
  if (ev?.id && mapaLocal[ev.id]) {
    return normalizarUrlImagen(mapaLocal[ev.id]);
  }
  const url = normalizarUrlImagen(ev?.imagen_url);
  if (url) return url;
  return '/FondoTaller.png';
}

function cargarImagenCanvas(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => {
      if (src !== '/FondoTaller.png') {
        const fallbackImg = new Image();
        fallbackImg.crossOrigin = 'anonymous';
        fallbackImg.onload = () => resolve(fallbackImg);
        fallbackImg.onerror = () => resolve(null);
        fallbackImg.src = '/FondoTaller.png';
      } else {
        resolve(null);
      }
    };
    img.src = src;
  });
}

function dibujarImagenCover(ctx, img, x, y, w, h) {
  if (!img) return;
  const imgRatio = img.width / img.height;
  const boxRatio = w / h;
  let drawW = w;
  let drawH = h;
  let offsetX = x;
  let offsetY = y;

  if (imgRatio > boxRatio) {
    drawH = h;
    drawW = h * imgRatio;
    offsetX = x - (drawW - w) / 2;
  } else {
    drawW = w;
    drawH = w / imgRatio;
    offsetY = y - (drawH - h) / 2;
  }

  ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
}

function dibujarTarjetaPodioCanvas(ctx, piloto, puesto, x, y, w, h, imgAvatar) {
  const esPrimero = puesto === 1;
  const esSegundo = puesto === 2;

  ctx.save();
  ctx.fillStyle = esPrimero ? 'rgba(14, 116, 144, 0.28)' : 'rgba(15, 23, 42, 0.85)';
  ctx.strokeStyle = esPrimero ? '#38bdf8' : esSegundo ? '#cbd5e1' : '#0284c7';
  ctx.lineWidth = esPrimero ? 3.5 : 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 20);
  ctx.fill();
  ctx.stroke();

  const badgeW = esPrimero ? 170 : 150;
  const badgeH = 30;
  const badgeX = x + (w - badgeW) / 2;
  const badgeY = y - badgeH / 2;

  ctx.fillStyle = esPrimero ? '#38bdf8' : esSegundo ? '#e2e8f0' : '#0369a1';
  ctx.beginPath();
  ctx.roundRect(badgeX, badgeY, badgeW, badgeH, 15);
  ctx.fill();

  ctx.fillStyle = esPrimero || esSegundo ? '#090d16' : '#ffffff';
  ctx.font = 'bold 14px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const medalla = puesto === 1 ? '🥇' : puesto === 2 ? '🥈' : '🥉';
  ctx.fillText(`${medalla} ${puesto}º PUESTO`, x + w / 2, badgeY + badgeH / 2 + 1);

  const radio = esPrimero ? 52 : 44;
  const cx = x + w / 2;
  const cy = y + 78;

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radio, 0, Math.PI * 2);
  ctx.closePath();
  ctx.clip();
  if (imgAvatar) {
    dibujarImagenCover(ctx, imgAvatar, cx - radio, cy - radio, radio * 2, radio * 2);
  } else {
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(cx - radio, cy - radio, radio * 2, radio * 2);
  }
  ctx.restore();

  ctx.strokeStyle = esPrimero ? '#38bdf8' : '#94a3b8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, radio, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = esPrimero ? '#38bdf8' : '#ffffff';
  ctx.font = `900 ${esPrimero ? 24 : 20}px Arial, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText(String(piloto.nombre || 'PILOTO').toUpperCase(), cx, cy + radio + 26, w - 24);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = 'bold 12px Arial, sans-serif';
  ctx.fillText(String(piloto.nacionalidad || 'ARGENTINA').toUpperCase(), cx, cy + radio + 48, w - 24);

  const boxW = w - 36;
  const boxH = 38;
  const boxX = x + 18;
  const boxY = y + h - boxH - 18;

  ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(boxX, boxY, boxW, boxH, 10);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#e0f2fe';
  ctx.font = 'bold 14px Arial, sans-serif';
  ctx.fillText(`TÍTULOS: ${piloto.campeonatos || 0} 🏆`, cx, boxY + boxH / 2 + 1, boxW - 12);

  ctx.restore();
}

async function descargarImagenSalonFama({ hallFama, totalTitulos, obtenerFoto, formato = '16:9' }) {
  if (!Array.isArray(hallFama) || hallFama.length === 0) return;

  const esVertical = formato === '9:16';
  const width = esVertical ? 1080 : 1920;
  const height = esVertical ? 1920 : 1080;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  const [imgFondo, imgLogo, ...imgsPodio] = await Promise.all([
    cargarImagenCanvas('/FondoTaller.png'),
    cargarImagenCanvas('/logo.svg'),
    ...hallFama.slice(0, 3).map((p) => cargarImagenCanvas(obtenerFoto(p)))
  ]);

  if (imgFondo) {
    dibujarImagenCover(ctx, imgFondo, 0, 0, width, height);
  } else {
    ctx.fillStyle = '#050505';
    ctx.fillRect(0, 0, width, height);
  }

  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, 'rgba(5, 5, 5, 0.84)');
  grad.addColorStop(0.5, 'rgba(5, 5, 5, 0.72)');
  grad.addColorStop(1, 'rgba(5, 5, 5, 0.92)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(28, 28, width - 56, height - 56);

  if (imgLogo) {
    const logoH = esVertical ? 54 : 58;
    const logoW = Math.min(260, (imgLogo.width / (imgLogo.height || 1)) * logoH);
    ctx.drawImage(imgLogo, 64, 56, logoW, logoH);
  }

  const badgeTotalW = esVertical ? 280 : 320;
  const badgeTotalH = 68;
  const badgeTotalX = width - 64 - badgeTotalW;
  const badgeTotalY = 52;

  ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(badgeTotalX, badgeTotalY, badgeTotalW, badgeTotalH, 14);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#94a3b8';
  ctx.font = 'bold 12px Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('CAMPEONATOS EN TOTAL', badgeTotalX + 18, badgeTotalY + 24);

  ctx.fillStyle = '#38bdf8';
  ctx.font = '900 24px Arial, sans-serif';
  ctx.fillText(`${totalTitulos} TÍTULOS 🏆`, badgeTotalX + 18, badgeTotalY + 52);

  const tituloY = esVertical ? 175 : 155;
  ctx.fillStyle = '#38bdf8';
  ctx.font = `900 ${esVertical ? 46 : 52}px Arial, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText('SALÓN DE LA FAMA', width / 2, tituloY);

  ctx.fillStyle = '#e2e8f0';
  ctx.font = `bold ${esVertical ? 18 : 20}px Arial, sans-serif`;
  ctx.fillText('PODIO DE CAMPEONES • ESPÍNDOLA COMPETICIÓN', width / 2, tituloY + 34);

  const podioTop = esVertical ? 275 : 255;

  if (esVertical) {
    const cardW = 860;
    const cardH = 225;
    const cardX = (width - cardW) / 2;

    hallFama.slice(0, 3).forEach((piloto, idx) => {
      const yPos = podioTop + idx * (cardH + 34);
      ctx.save();
      ctx.fillStyle = idx === 0 ? 'rgba(14, 116, 144, 0.30)' : 'rgba(15, 23, 42, 0.88)';
      ctx.strokeStyle = idx === 0 ? '#38bdf8' : idx === 1 ? '#cbd5e1' : '#0284c7';
      ctx.lineWidth = idx === 0 ? 3.5 : 2;
      ctx.beginPath();
      ctx.roundRect(cardX, yPos, cardW, cardH, 20);
      ctx.fill();
      ctx.stroke();

      const medalla = idx === 0 ? '🥇 1º' : idx === 1 ? '🥈 2º' : '🥉 3º';
      ctx.fillStyle = idx === 0 ? '#38bdf8' : '#ffffff';
      ctx.font = '900 24px Arial, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(medalla, cardX + 28, yPos + 45);

      const radio = 54;
      const cx = cardX + 175;
      const cy = yPos + cardH / 2 + 6;
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, radio, 0, Math.PI * 2);
      ctx.closePath();
      ctx.clip();
      if (imgsPodio[idx]) {
        dibujarImagenCover(ctx, imgsPodio[idx], cx - radio, cy - radio, radio * 2, radio * 2);
      }
      ctx.restore();

      ctx.strokeStyle = idx === 0 ? '#38bdf8' : '#94a3b8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, radio, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = idx === 0 ? '#38bdf8' : '#ffffff';
      ctx.font = '900 32px Arial, sans-serif';
      ctx.fillText(String(piloto.nombre || 'PILOTO').toUpperCase(), cx + 82, cy - 12, 420);

      ctx.fillStyle = '#cbd5e1';
      ctx.font = 'bold 18px Arial, sans-serif';
      ctx.fillText(String(piloto.nacionalidad || 'ARGENTINA').toUpperCase(), cx + 82, cy + 22, 420);

      ctx.fillStyle = '#38bdf8';
      ctx.font = '900 28px Arial, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(`${piloto.campeonatos || 0} TÍTULOS 🏆`, cardX + cardW - 28, cy + 8);
      ctx.restore();
    });

    const extras = hallFama.slice(3, 7);
    if (extras.length > 0) {
      const listTop = podioTop + 3 * (225 + 34) + 12;
      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 20px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('RANKING COMPLETO', width / 2, listTop);

      extras.forEach((p, i) => {
        const rowY = listTop + 36 + i * 38;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
        ctx.fillRect(cardX, rowY - 22, cardW, 32);

        ctx.fillStyle = '#38bdf8';
        ctx.font = 'bold 18px Arial, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(`#${i + 4}`, cardX + 20, rowY);

        ctx.fillStyle = '#ffffff';
        ctx.fillText(String(p.nombre || '').toUpperCase(), cardX + 80, rowY, 520);

        ctx.fillStyle = '#38bdf8';
        ctx.textAlign = 'right';
        ctx.fillText(`${p.campeonatos || 0} TÍTULOS 🏆`, cardX + cardW - 20, rowY);
      });
    }
  } else {
    const colW = 460;
    const gap = 36;
    const totalW = colW * 3 + gap * 2;
    const startX = (width - totalW) / 2;

    if (hallFama[1]) {
      dibujarTarjetaPodioCanvas(ctx, hallFama[1], 2, startX, podioTop + 45, colW, 255, imgsPodio[1]);
    }
    if (hallFama[0]) {
      dibujarTarjetaPodioCanvas(ctx, hallFama[0], 1, startX + colW + gap, podioTop + 15, colW, 285, imgsPodio[0]);
    }
    if (hallFama[2]) {
      dibujarTarjetaPodioCanvas(ctx, hallFama[2], 3, startX + (colW + gap) * 2, podioTop + 45, colW, 255, imgsPodio[2]);
    }

    const extras = hallFama.slice(3, 9);
    if (extras.length > 0) {
      const listTop = podioTop + 345;
      ctx.fillStyle = 'rgba(10, 15, 25, 0.86)';
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(startX, listTop, totalW, 270, 16);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 16px Arial, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('RANKING COMPLETO DEL SALÓN DE LA FAMA', startX + 24, listTop + 32);

      extras.forEach((p, i) => {
        const col = i < 3 ? 0 : 1;
        const fila = i % 3;
        const rx = startX + 24 + col * (totalW / 2);
        const ry = listTop + 72 + fila * 56;

        ctx.fillStyle = '#38bdf8';
        ctx.font = 'bold 16px Arial, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(`#${i + 4}`, rx, ry);

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 18px Arial, sans-serif';
        ctx.fillText(String(p.nombre || '').toUpperCase(), rx + 48, ry, 360);

        ctx.fillStyle = '#7dd3fc';
        ctx.font = 'bold 16px Arial, sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText(`${p.campeonatos || 0} TÍTULOS 🏆`, rx + totalW / 2 - 48, ry);
      });
    }
  }

  ctx.fillStyle = '#94a3b8';
  ctx.font = '14px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ESPÍNDOLA COMPETICIÓN • TEMPORADA OFICIAL 2027', width / 2, height - 48);

  const link = document.createElement('a');
  const sufijo = esVertical ? '9x16' : '16x9';
  link.download = `salon-de-la-fama-espindola-${sufijo}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

function obtenerOffsetHorarioUsuario() {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    if (tz) {
      const ahora = new Date();
      const partesArg = new Intl.DateTimeFormat('en-US', {
        timeZone: 'America/Argentina/Buenos_Aires',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      }).formatToParts(ahora);

      const partesLocal = new Intl.DateTimeFormat('en-US', {
        timeZone: tz,
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      }).formatToParts(ahora);

      const hArg = Number(partesArg.find((p) => p.type === 'hour')?.value ?? 0);
      const mArg = Number(partesArg.find((p) => p.type === 'minute')?.value ?? 0);
      const hLoc = Number(partesLocal.find((p) => p.type === 'hour')?.value ?? 0);
      const mLoc = Number(partesLocal.find((p) => p.type === 'minute')?.value ?? 0);

      let diffMin = (hLoc * 60 + mLoc) - (hArg * 60 + mArg);
      if (diffMin > 720) diffMin -= 1440;
      if (diffMin < -720) diffMin += 1440;

      const sign = diffMin >= 0 ? '+' : '-';
      const absMin = Math.abs(diffMin);
      const hrs = Math.floor(absMin / 60);
      const mins = absMin % 60;
      const etiqueta =
        diffMin === 0
          ? 'HORA ARG'
          : mins === 0
            ? `TU HORA (${sign}${hrs}H VS ARG)`
            : `TU HORA (${sign}${hrs}H${mins}M VS ARG)`;

      return { diffMin, etiqueta };
    }
  } catch {
    // Fallback por offset del navegador respecto a UTC-3
  }

  const offsetNavegadorMin = -new Date().getTimezoneOffset();
  const offsetArgMin = -180;
  const diffMin = offsetNavegadorMin - offsetArgMin;
  const sign = diffMin >= 0 ? '+' : '-';
  const absMin = Math.abs(diffMin);
  const hrs = Math.floor(absMin / 60);
  const mins = absMin % 60;

  return {
    diffMin,
    etiqueta:
      diffMin === 0
        ? 'HORA ARG'
        : mins === 0
          ? `TU HORA (${sign}${hrs}H VS ARG)`
          : `TU HORA (${sign}${hrs}H${mins}M VS ARG)`
  };
}

function convertirHorarioDesdeArgentina(fechaStr, horarioStr) {
  const raw = String(horarioStr || '').trim();
  const { diffMin, etiqueta } = obtenerOffsetHorarioUsuario();

  if (!raw) {
    return {
      horaArgentina: 'A CONFIRMAR',
      horaConvertida: 'A CONFIRMAR',
      esMismaHora: true,
      etiquetaZona: etiqueta
    };
  }

  const match24 = raw.match(/(\d{1,2})\s*[:.]\s*(\d{2})/);
  const matchHoraSola = !match24 ? raw.match(/\b(\d{1,2})\s*(?:HS|H|HRS)?\b/i) : null;

  let horas = null;
  let minutos = 0;

  if (match24) {
    horas = Number(match24[1]);
    minutos = Number(match24[2]);
  } else if (matchHoraSola) {
    horas = Number(matchHoraSola[1]);
    minutos = 0;
  }

  if (horas === null || Number.isNaN(horas) || horas < 0 || horas > 23 || minutos < 0 || minutos > 59) {
    return {
      horaArgentina: raw.toUpperCase(),
      horaConvertida: raw.toUpperCase(),
      esMismaHora: true,
      etiquetaZona: etiqueta
    };
  }

  const totalMinArg = horas * 60 + minutos;
  const totalMinLocal = (((totalMinArg + diffMin) % 1440) + 1440) % 1440;
  const hLocal = Math.floor(totalMinLocal / 60);
  const mLocal = totalMinLocal % 60;

  const argFormateada = `${String(horas).padStart(2, '0')}:${String(minutos).padStart(2, '0')} HS`;
  const localFormateada = `${String(hLocal).padStart(2, '0')}:${String(mLocal).padStart(2, '0')} HS`;

  return {
    horaArgentina: argFormateada,
    horaConvertida: localFormateada,
    esMismaHora: diffMin === 0,
    etiquetaZona: etiqueta
  };
}

function SubirImagen({ onUpload, currentUrl = '', inicial = 'E' }) {
  const [subiendo, setSubiendo] = useState(false);
  const [modoLink, setModoLink] = useState(false);
  const [linkInput, setLinkInput] = useState(currentUrl || '');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    setLinkInput(currentUrl || '');
  }, [currentUrl]);

  const procesarArchivo = (file) => {
    if (!file) return;
    setErrorMsg('');

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_WIDTH = 400;
        let width = img.width;
        let height = img.height;

        if (width > MAX_WIDTH) {
          height = (height * MAX_WIDTH) / width;
          width = MAX_WIDTH;
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);

        const dataUrl = canvas.toDataURL('image/jpeg', 0.72);
        onUpload(dataUrl);
        setLinkInput(dataUrl);
        setSubiendo(false);
      };
      img.onerror = () => {
        setErrorMsg('No se pudo leer la imagen.');
        setSubiendo(false);
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setSubiendo(true);
    procesarArchivo(file);
  };

  const handlePaste = (e) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.indexOf('image') !== -1) {
        const blob = items[i].getAsFile();
        if (blob) {
          e.preventDefault();
          setSubiendo(true);
          procesarArchivo(blob);
          return;
        }
      }
    }
  };

  const handleAplicarLink = () => {
    const limpia = normalizarUrlImagen(linkInput);
    if (!limpia) {
      setErrorMsg('Pegá un link directo o URL de imagen.');
      return;
    }
    setErrorMsg('');
    onUpload(limpia);
    setModoLink(false);
  };

  const vistaPrevia = normalizarUrlImagen(currentUrl);

  return (
    <div onPaste={handlePaste} className="space-y-1.5">
      <div className="flex flex-wrap items-center gap-2">
        <div className="w-9 h-9 rounded-full bg-neutral-800 border border-[#38bdf8]/50 flex items-center justify-center overflow-hidden flex-shrink-0 font-wrc text-[#38bdf8] text-sm">
          {vistaPrevia ? (
            <img
              src={vistaPrevia}
              alt=""
              onError={(e) => {
                e.currentTarget.style.display = 'none';
                if (e.currentTarget.nextSibling) {
                  e.currentTarget.nextSibling.style.display = 'flex';
                }
              }}
              className="w-full h-full object-cover"
            />
          ) : null}
          <span
            style={{ display: vistaPrevia ? 'none' : 'flex' }}
            className="w-full h-full items-center justify-center"
          >
            {inicial}
          </span>
        </div>

        <label className="cursor-pointer bg-neutral-800 hover:bg-neutral-700 text-[#38bdf8] text-[10px] font-bold py-1.5 px-3 rounded-lg border border-neutral-700 transition flex items-center gap-1.5 shadow">
          <span>{subiendo ? 'OPTIMIZANDO...' : '📁 ARCHIVO'}</span>
          <input
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            disabled={subiendo}
            className="hidden"
          />
        </label>

        <button
          type="button"
          onClick={() => {
            setModoLink(!modoLink);
            setErrorMsg('');
          }}
          className="cursor-pointer bg-neutral-900 hover:bg-neutral-800 text-sky-300 text-[10px] font-bold py-1.5 px-3 rounded-lg border border-[#38bdf8]/40 transition flex items-center gap-1"
        >
          <span>🔗 LINK</span>
        </button>

        {vistaPrevia && (
          <button
            type="button"
            onClick={() => {
              onUpload('');
              setLinkInput('');
              setErrorMsg('');
            }}
            className="text-red-400 hover:text-red-300 text-[10px] px-2 py-1 rounded hover:bg-red-500/10 transition cursor-pointer"
          >
            QUITAR
          </button>
        )}
      </div>

      {modoLink && (
        <div className="flex flex-col sm:flex-row gap-1.5 pt-1">
          <input
            type="text"
            value={linkInput}
            onChange={(e) => setLinkInput(e.target.value)}
            placeholder="https://... (o pegá una imagen con Ctrl+V)"
            className="flex-1 bg-neutral-950 border border-[#38bdf8]/40 rounded-lg px-2.5 py-1 text-[11px] text-white outline-none focus:border-[#38bdf8]"
          />
          <button
            type="button"
            onClick={handleAplicarLink}
            className="bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-black text-[10px] px-3 py-1 rounded-lg cursor-pointer"
          >
            USAR LINK
          </button>
        </div>
      )}

      {errorMsg && (
        <p className="text-[10px] text-red-400 font-medium">{errorMsg}</p>
      )}
    </div>
  );
}

function AuthModal({ onClose, onSuccess, aviso = '' }) {
  const [modoRegistro, setModoRegistro] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [nombrePiloto, setNombrePiloto] = useState('');
  const [equipo, setEquipo] = useState('');
  const [nacionalidad, setNacionalidad] = useState('ARGENTINA');
  const [provincia, setProvincia] = useState('');
  const [steamId, setSteamId] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (modoRegistro) {
        const { data, error: signUpErr } = await api.auth.signUp({
          email,
          password,
          options: {
            data: {
              nombre_piloto: nombrePiloto.toUpperCase()
            }
          }
        });

        if (signUpErr) {
          setError(signUpErr.message);
          setLoading(false);
          return;
        }

        const userObj = data?.user || { email };

        try {
          await api.from('perfiles').upsert(
            [
              {
                id: userObj.id || `user_${Date.now()}`,
                email: email.toLowerCase(),
                nombre_piloto: (nombrePiloto || email.split('@')[0]).toUpperCase(),
                equipo: (equipo || 'INVITADO').toUpperCase(),
                nacionalidad: (nacionalidad || 'ARGENTINA').toUpperCase(),
                provincia: (provincia || '').toUpperCase(),
                steam_id: (steamId || '').trim()
              }
            ],
            { onConflict: 'email' }
          );
        } catch {
          // Si no se puede upsertar en perfiles, continuar con el login
        }

        onSuccess(userObj);
      } else {
        const { data, error: signInErr } = await api.auth.signInWithPassword({
          email,
          password
        });

        if (signInErr) {
          setError(signInErr.message);
          setLoading(false);
          return;
        }

        const userObj = data?.user || { email };
        onSuccess(userObj);
      }
    } catch {
      setError('Error inesperado al autenticar.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
      <div className="bg-neutral-900 border border-[#38bdf8]/40 rounded-2xl p-6 max-w-md w-full shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto normal-case">
        <div className="flex justify-between items-center border-b border-white/10 pb-3">
          <div>
            <span className="text-[10px] text-[#38bdf8] font-bold uppercase">ESPÍNDOLA COMPETICIÓN</span>
            <h3 className="font-wrc text-xl text-white uppercase">
              {modoRegistro ? 'REGISTRAR PILOTO' : 'INICIAR SESIÓN'}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="text-neutral-400 hover:text-white text-sm px-2 py-1 rounded-lg hover:bg-white/5 cursor-pointer"
          >
            ✕
          </button>
        </div>

        {aviso && (
          <div className="bg-[#38bdf8]/15 border border-[#38bdf8]/40 text-sky-200 text-xs px-3 py-2 rounded-xl font-medium">
            {aviso}
          </div>
        )}

        {error && (
          <div className="bg-red-500/15 border border-red-500/40 text-red-300 text-xs px-3 py-2 rounded-xl">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          {modoRegistro && (
            <>
              <div>
                <label className="block text-[10px] text-neutral-300 font-bold uppercase mb-1">Nombre y Apellido</label>
                <input
                  type="text"
                  value={nombrePiloto}
                  onChange={(e) => setNombrePiloto(e.target.value)}
                  required
                  placeholder="EJ: LEANDRO ESPÍNDOLA"
                  className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] text-neutral-300 font-bold uppercase mb-1">Equipo</label>
                  <input
                    type="text"
                    value={equipo}
                    onChange={(e) => setEquipo(e.target.value)}
                    placeholder="ESPÍNDOLA COMPETICIÓN"
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-neutral-300 font-bold uppercase mb-1">Nacionalidad / País</label>
                  <input
                    type="text"
                    value={nacionalidad}
                    onChange={(e) => setNacionalidad(e.target.value)}
                    placeholder="ARGENTINA"
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] text-neutral-300 font-bold uppercase mb-1">Provincia</label>
                  <input
                    type="text"
                    value={provincia}
                    onChange={(e) => setProvincia(e.target.value)}
                    placeholder="MISIONES"
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-neutral-300 font-bold uppercase mb-1">Steam ID 64</label>
                  <input
                    type="text"
                    value={steamId}
                    onChange={(e) => setSteamId(e.target.value)}
                    placeholder="7656119..."
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white font-mono outline-none focus:border-[#38bdf8]"
                  />
                </div>
              </div>
            </>
          )}

          <div>
            <label className="block text-[10px] text-neutral-300 font-bold uppercase mb-1">Correo Electrónico</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="piloto@correo.com"
              className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white lowercase outline-none focus:border-[#38bdf8]"
            />
          </div>

          <div>
            <label className="block text-[10px] text-neutral-300 font-bold uppercase mb-1">Contraseña</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              placeholder="••••••••"
              className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-black uppercase text-xs py-2.5 rounded-xl transition shadow cursor-pointer disabled:opacity-50"
          >
            {loading ? 'PROCESANDO...' : modoRegistro ? 'CREAR CUENTA' : 'ENTRAR'}
          </button>
        </form>

        <div className="text-center pt-2 border-t border-white/10">
          <button
            type="button"
            onClick={() => {
              setModoRegistro(!modoRegistro);
              setError('');
            }}
            className="text-xs text-neutral-300 hover:text-[#38bdf8] transition cursor-pointer"
          >
            {modoRegistro ? '¿Ya tenés cuenta? Iniciá sesión' : '¿Sos nuevo piloto? Registrate acá'}
          </button>
        </div>
      </div>
    </div>
  );
}

function PerfilModal({ usuario, perfil, onClose, onUpdate, onLogout, onOpenCambiarPassword }) {
  const [nombrePiloto, setNombrePiloto] = useState(perfil?.nombre_piloto || '');
  const [equipo, setEquipo] = useState(perfil?.equipo || '');
  const [nacionalidad, setNacionalidad] = useState(perfil?.nacionalidad || 'ARGENTINA');
  const [provincia, setProvincia] = useState(perfil?.provincia || '');
  const [steamId, setSteamId] = useState(perfil?.steam_id || '');
  const [cumpleanos, setCumpleanos] = useState(perfil?.cumpleanos || '');
  const [avatarUrl, setAvatarUrl] = useState(perfil?.avatar_url || '');
  const [guardando, setGuardando] = useState(false);

  const handleGuardar = async (e) => {
    e.preventDefault();
    setGuardando(true);
    try {
      const datosActualizar = {
        id: perfil?.id || usuario.id || `user_${Date.now()}`,
        email: usuario.email.toLowerCase(),
        nombre_piloto: nombrePiloto.toUpperCase(),
        equipo: equipo.toUpperCase(),
        nacionalidad: nacionalidad.toUpperCase(),
        provincia: provincia.toUpperCase(),
        steam_id: steamId.trim(),
        cumpleanos: cumpleanos || null,
        avatar_url: normalizarUrlImagen(avatarUrl)
      };

      const { data, error } = await api
        .from('perfiles')
        .upsert([datosActualizar], { onConflict: 'email' })
        .select();

      if (error) {
        alert('Error al guardar perfil: ' + error.message);
      } else {
        onUpdate(data?.[0] || datosActualizar);
        onClose();
      }
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
      <div className="bg-neutral-900 border border-[#38bdf8]/40 rounded-2xl p-6 max-w-md w-full shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto normal-case">
        <div className="flex justify-between items-center border-b border-white/10 pb-3">
          <div>
            <span className="text-[10px] text-[#38bdf8] font-bold uppercase">CONFIGURACIÓN DE PILOTO</span>
            <h3 className="font-wrc text-xl text-white uppercase">EDITAR PERFIL</h3>
          </div>
          <button
            onClick={onClose}
            className="text-neutral-400 hover:text-white text-sm px-2 py-1 rounded-lg hover:bg-white/5 cursor-pointer"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleGuardar} className="space-y-3">
          <div>
            <label className="block text-[10px] text-neutral-300 font-bold uppercase mb-1">Nombre del Piloto</label>
            <input
              type="text"
              value={nombrePiloto}
              onChange={(e) => setNombrePiloto(e.target.value)}
              required
              className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] text-neutral-300 font-bold uppercase mb-1">Equipo</label>
              <input
                type="text"
                value={equipo}
                onChange={(e) => setEquipo(e.target.value)}
                className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
              />
            </div>
            <div>
              <label className="block text-[10px] text-neutral-300 font-bold uppercase mb-1">Nacionalidad / País</label>
              <input
                type="text"
                value={nacionalidad}
                onChange={(e) => setNacionalidad(e.target.value)}
                className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] text-neutral-300 font-bold uppercase mb-1">Provincia</label>
              <input
                type="text"
                value={provincia}
                onChange={(e) => setProvincia(e.target.value)}
                placeholder="MISIONES"
                className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
              />
            </div>
            <div>
              <label className="block text-[10px] text-neutral-300 font-bold uppercase mb-1">Cumpleaños</label>
              <input
                type="date"
                value={cumpleanos}
                onChange={(e) => setCumpleanos(e.target.value)}
                className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
              />
            </div>
          </div>

          <div>
            <label className="block text-[10px] text-neutral-300 font-bold uppercase mb-1">Steam ID 64</label>
            <input
              type="text"
              value={steamId}
              onChange={(e) => setSteamId(e.target.value)}
              placeholder="7656119..."
              className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white font-mono outline-none focus:border-[#38bdf8]"
            />
          </div>

          <div>
            <label className="block text-[10px] text-neutral-300 font-bold uppercase mb-1">Foto de Perfil</label>
            <SubirImagen
              currentUrl={avatarUrl}
              inicial={(nombrePiloto || usuario?.email || 'E').charAt(0).toUpperCase()}
              onUpload={(img) => setAvatarUrl(normalizarUrlImagen(img))}
            />
          </div>

          <div className="pt-2 border-t border-white/10 flex flex-col gap-2">
            <button
              type="submit"
              disabled={guardando}
              className="w-full bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-black uppercase text-xs py-2.5 rounded-xl transition shadow cursor-pointer disabled:opacity-50"
            >
              {guardando ? 'GUARDANDO...' : 'GUARDAR PERFIL'}
            </button>

            <button
              type="button"
              onClick={onOpenCambiarPassword}
              className="w-full bg-neutral-800 hover:bg-neutral-700 text-sky-300 border border-[#38bdf8]/30 font-bold uppercase text-[11px] py-2 rounded-xl transition cursor-pointer"
            >
              CAMBIAR CONTRASEÑA
            </button>

            <button
              type="button"
              onClick={onLogout}
              className="w-full bg-red-500/15 hover:bg-red-500/25 text-red-300 border border-red-500/30 font-bold uppercase text-[11px] py-2 rounded-xl transition cursor-pointer"
            >
              CERRAR SESIÓN
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function CambiarPasswordModal({ usuario, onClose }) {
  const [nuevaPassword, setNuevaPassword] = useState('');
  const [confirmarPassword, setConfirmarPassword] = useState('');
  const [guardando, setGuardando] = useState(false);

  const handleCambiar = async (e) => {
    e.preventDefault();
    if (nuevaPassword.length < 4) {
      alert('La contraseña debe tener al menos 4 caracteres.');
      return;
    }
    if (nuevaPassword !== confirmarPassword) {
      alert('Las contraseñas no coinciden.');
      return;
    }

    setGuardando(true);
    try {
      const { error } = await api.auth.updateUser({
        email: usuario?.email,
        password: nuevaPassword
      });

      if (error) {
        alert('No se pudo actualizar la contraseña: ' + error.message);
      } else {
        alert('¡Contraseña actualizada correctamente!');
        onClose();
      }
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
      <div className="bg-neutral-900 border border-[#38bdf8]/40 rounded-2xl p-6 max-w-sm w-full shadow-2xl space-y-4 normal-case">
        <div className="flex justify-between items-center border-b border-white/10 pb-3">
          <div>
            <span className="text-[10px] text-[#38bdf8] font-bold uppercase">SEGURIDAD</span>
            <h3 className="font-wrc text-xl text-white uppercase">CAMBIAR CONTRASEÑA</h3>
          </div>
          <button
            onClick={onClose}
            className="text-neutral-400 hover:text-white text-sm px-2 py-1 rounded-lg hover:bg-white/5 cursor-pointer"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleCambiar} className="space-y-3">
          <div>
            <label className="block text-[10px] text-neutral-300 font-bold uppercase mb-1">Nueva Contraseña</label>
            <input
              type="password"
              value={nuevaPassword}
              onChange={(e) => setNuevaPassword(e.target.value)}
              required
              placeholder="••••••••"
              className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
            />
          </div>

          <div>
            <label className="block text-[10px] text-neutral-300 font-bold uppercase mb-1">Confirmar Contraseña</label>
            <input
              type="password"
              value={confirmarPassword}
              onChange={(e) => setConfirmarPassword(e.target.value)}
              required
              placeholder="••••••••"
              className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-xs px-4 py-2 rounded-xl cursor-pointer"
            >
              CANCELAR
            </button>
            <button
              type="submit"
              disabled={guardando}
              className="bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-black text-xs px-4 py-2 rounded-xl cursor-pointer"
            >
              {guardando ? 'GUARDANDO...' : 'ACTUALIZAR'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function App() {
  const [pestanaActiva, setPestanaActiva] = useState('inicio');
  const [usuario, setUsuario] = useState(null);
  const [perfil, setPerfil] = useState(null);
  const [mostrarAuthModal, setMostrarAuthModal] = useState(false);
  const [mostrarPerfilModal, setMostrarPerfilModal] = useState(false);
  const [mostrarCambiarPasswordModal, setMostrarCambiarPasswordModal] = useState(false);
  const [pestanaPendiente, setPestanaPendiente] = useState(null);
  const [avisoSesion, setAvisoSesion] = useState('');
  const [vistaAdminActiva, setVistaAdminActiva] = useState(true);

  const [menuPrincipalAbierto, setMenuPrincipalAbierto] = useState(false);
  const [menuUsuarioAbierto, setMenuUsuarioAbierto] = useState(false);

  const [fotosRally, setFotosRally] = useState(FOTOS_FALLBACK);
  const [fondoActual, setFondoActual] = useState(0);

  const [noticias, setNoticias] = useState([]);
  const [slideActual, setSlideActual] = useState(0);
  const [noticiaLecturaModal, setNoticiaLecturaModal] = useState(null);
  const [mostrarFormNoticia, setMostrarFormNoticia] = useState(false);
  const [editandoNoticiaId, setEditandoNoticiaId] = useState(null);
  const [guardandoNoticia, setGuardandoNoticia] = useState(false);
  const [formNoticia, setFormNoticia] = useState({
    titulo: '',
    fecha_texto: '',
    resumen: '',
    contenido: '',
    imagen_url: '',
    orden: 1,
    visible: true
  });

  const [config, setConfig] = useState({
    historia_texto: DEFAULT_HISTORIA,
    inicio_badge: DEFAULT_INICIO_BADGE,
    inicio_subtitulo: '',
    inicio_descripcion: '',
    instagram: '',
    tiktok: '',
    discord: ''
  });
  const [editandoConfig, setEditandoConfig] = useState(false);

  const [eventos, setEventos] = useState([]);
  const [inscripciones, setInscripciones] = useState([]);
  const [campeonatosDisponibles, setCampeonatosDisponibles] = useState([]);
  const [subVistaEventos, setSubVistaEventos] = useState('activos');
  const [filtroCampeonatoEvento, setFiltroCampeonatoEvento] = useState('TODOS');
  const [eventoResultadoAbierto, setEventoResultadoAbierto] = useState(null);
  const [filtroCampeonatoResultado, setFiltroCampeonatoResultado] = useState('TODOS');
  const [imagenesEventosLocales, setImagenesEventosLocales] = useState({});
  const [eventoEditandoModal, setEventoEditandoModal] = useState(null);
  const [guardandoEdicionEvento, setGuardandoEdicionEvento] = useState(false);
  const [formEditarEvento, setFormEditarEvento] = useState({
    titulo: '',
    pais: '',
    fecha: '',
    horario: '',
    categorias: '',
    modelos_autos: '',
    imagen_url: '',
    campeonato_id: '',
    numero_fecha: 1
  });
  const [nuevoEvento, setNuevoEvento] = useState({
    titulo: '',
    pais: '',
    fecha: '',
    horario: '',
    categorias: '',
    modelos_autos: '',
    imagen_url: '',
    campeonato_id: '',
    numero_fecha: 1
  });

  const [eventoModalActivo, setEventoModalActivo] = useState(null);
  const [eventoListaModal, setEventoListaModal] = useState(null);
  const [eventoHistorialModal, setEventoHistorialModal] = useState(null);
  const [formInscripcion, setFormInscripcion] = useState({
    nombre_piloto: '',
    categoria_seleccionada: '',
    auto_seleccionado: '',
    pais_origen: '',
    steam_id: ''
  });
  const [enviandoInscripcion, setEnviandoInscripcion] = useState(false);

  const [calendario, setCalendario] = useState([]);
  const [subVistaCalendario, setSubVistaCalendario] = useState('oficial');
  const [carrerasOficiales, setCarrerasOficiales] = useState([]);
  const [participacionesOficiales, setParticipacionesOficiales] = useState([]);
  const [carreraParticipantesModal, setCarreraParticipantesModal] = useState(null);
  const [carreraEditandoModal, setCarreraEditandoModal] = useState(null);
  const [guardandoEdicionCarrera, setGuardandoEdicionCarrera] = useState(false);
  const [formEditarCarrera, setFormEditarCarrera] = useState({
    titulo: '',
    subtitulo: '',
    pais: '',
    fecha: '',
    horario: '',
    descripcion: '',
    imagen_url: ''
  });
  const [nuevaCarreraOficial, setNuevaCarreraOficial] = useState({
    titulo: '',
    subtitulo: '',
    pais: '',
    fecha: '',
    horario: '',
    descripcion: '',
    imagen_url: ''
  });
  const [fechaActualCalendario, setFechaActualCalendario] = useState(new Date(2027, 0, 1));
  const [diaSeleccionadoModal, setDiaSeleccionadoModal] = useState(null);
  const [asistentesEvento, setAsistentesEvento] = useState([]);
  const [enviandoParticipacionCalendario, setEnviandoParticipacionCalendario] = useState(false);
  const [nuevoCalendario, setNuevoCalendario] = useState({
    titulo: '',
    fecha: '',
    descripcion: ''
  });

  const [hallFama, setHallFama] = useState([]);
  const [totalCampeonatosEquipo, setTotalCampeonatosEquipo] = useState(0);
  const [nuevoPilotoFama, setNuevoPilotoFama] = useState({
    nombre: '',
    nacionalidad: 'ARGENTINA',
    campeonatos: '',
    foto: ''
  });
  const [editandoId, setEditandoId] = useState(null);

  const [miembros, setMiembros] = useState([]);
  const [miembroSeleccionadoAdmin, setMiembroSeleccionadoAdmin] = useState(null);
  const [guardandoMiembroAdmin, setGuardandoMiembroAdmin] = useState(false);
  const [formMiembroAdmin, setFormMiembroAdmin] = useState({
    nombre_piloto: '',
    equipo: '',
    es_oficial: 0,
    email: '',
    telefono: '',
    steam_id: '',
    cumpleanos: '',
    nacionalidad: 'ARGENTINA',
    provincia: '',
    avatar_url: ''
  });

  const esAdmin = Boolean(usuario && ADMIN_EMAILS.includes(usuario.email?.toLowerCase()));
  const esAdminEfectivo = esAdmin && vistaAdminActiva;
  const slidesActivos = noticias.filter((n) => n.visible !== false);

  const mostrarAvisoTemporal = (mensaje) => {
    setAvisoSesion(mensaje);
  };

  useEffect(() => {
    if (!avisoSesion) return;
    const timer = setTimeout(() => setAvisoSesion(''), 4500);
    return () => clearTimeout(timer);
  }, [avisoSesion]);

  const cargarPerfil = useCallback(async (email) => {
    if (!email) return;
    try {
      const { data } = await api
        .from('perfiles')
        .select('*')
        .eq('email', email.toLowerCase())
        .limit(1);

      if (data && data.length > 0) {
        setPerfil(data[0]);
      }
    } catch {
      // Silenciar error de perfil
    }
  }, []);

  useEffect(() => {
    let montado = true;

    api.auth.getSession().then(({ data }) => {
      if (!montado) return;
      if (data?.session?.user) {
        setUsuario(data.session.user);
        cargarPerfil(data.session.user.email);
      }
    });

    const { data: authListener } = api.auth.onAuthStateChange((_event, session) => {
      if (!montado) return;
      if (session?.user) {
        setUsuario(session.user);
        cargarPerfil(session.user.email);
      } else {
        setUsuario(null);
        setPerfil(null);
      }
    });

    return () => {
      montado = false;
      authListener?.subscription?.unsubscribe();
    };
  }, [cargarPerfil]);

  useEffect(() => {
    if (usuario && ADMIN_EMAILS.includes(usuario.email?.toLowerCase())) {
      setVistaAdminActiva(true);
    }
  }, [usuario]);

  useEffect(() => {
    const cargarFotosFondo = async () => {
      const { data } = await api.from('fotos_fondo').select('*');
      if (data && data.length > 0) {
        const urls = data.map((item) => item.url).filter(Boolean);
        if (urls.length > 0) {
          setFotosRally(urls);
        }
      }
    };
    cargarFotosFondo();
  }, []);

  useEffect(() => {
    if (fotosRally.length <= 1) return;
    const interval = setInterval(() => {
      setFondoActual((prev) => (prev + 1) % fotosRally.length);
    }, 6500);
    return () => clearInterval(interval);
  }, [fotosRally]);

  useEffect(() => {
    if (slidesActivos.length === 0) {
      setSlideActual(0);
      return;
    }
    if (slideActual >= slidesActivos.length) {
      setSlideActual(0);
    }
  }, [slidesActivos.length, slideActual]);

  useEffect(() => {
    if (pestanaActiva !== 'inicio' || slidesActivos.length <= 1) return;
    const interval = setInterval(() => {
      setSlideActual((prev) => (prev + 1) % slidesActivos.length);
    }, 8000);
    return () => clearInterval(interval);
  }, [pestanaActiva, slidesActivos.length]);

  const cargarConfig = async () => {
    const { data } = await api.from('config_equipo').select('*').limit(1);
    if (data && data.length > 0) {
      const fila = data[0];
      setConfig({
        historia_texto: fila.historia_texto || DEFAULT_HISTORIA,
        inicio_badge: fila.inicio_badge || DEFAULT_INICIO_BADGE,
        inicio_subtitulo: fila.inicio_subtitulo || '',
        inicio_descripcion: fila.inicio_descripcion || '',
        instagram: fila.instagram || '',
        tiktok: fila.tiktok || '',
        discord: fila.discord || ''
      });
    }
  };

  const cargarNoticias = async () => {
    const { data, error } = await api.from('noticias').select({ order: 'orden.asc' });
    if (!error && Array.isArray(data)) {
      setNoticias(data);
    }
  };

  const cargarCampeonatosSelect = async () => {
    const { data, error } = await api.from('campeonatos').select({ order: 'created_at.desc' });
    if (!error && Array.isArray(data)) {
      setCampeonatosDisponibles(data);
    }
  };

  const cargarEventos = async () => {
    const { data, error } = await api.from('eventos').select({ order: 'fecha.asc' });
    if (!error && Array.isArray(data)) {
      setEventos(data);
    }
  };

  const cargarInscripciones = async () => {
    const { data, error } = await api.from('inscripciones').select({ order: 'created_at.desc' });
    if (!error && Array.isArray(data)) {
      setInscripciones(data);
    }
  };

  const cargarCalendario = async () => {
    const { data, error } = await api.from('calendario_eventos').select({ order: 'fecha.asc' });
    if (!error && Array.isArray(data)) {
      setCalendario(data);
    }
  };

  const cargarCarrerasOficiales = async () => {
    const { data, error } = await api.from('calendario_oficial').select({ order: 'fecha.asc' });
    if (!error && Array.isArray(data)) {
      setCarrerasOficiales(data);
    }
  };

  const cargarParticipacionesOficiales = async () => {
    const { data, error } = await api
      .from('calendario_oficial_participantes')
      .select({ order: 'created_at.asc' });
    if (!error && Array.isArray(data)) {
      setParticipacionesOficiales(data);
    }
  };

  const cargarAsistentesCalendario = async (eventoCalId) => {
    if (!eventoCalId) return;
    const { data, error } = await api
      .from('calendario_asistentes')
      .select({ eq_calendario_evento_id: eventoCalId });
    if (!error && Array.isArray(data)) {
      setAsistentesEvento(data);
    }
  };

  const cargarSalonFama = async () => {
    const { data, error } = await api.from('salon_fama').select({ order: 'campeonatos.desc' });
    if (!error && Array.isArray(data)) {
      const ordenados = [...data].sort((a, b) => (Number(b.campeonatos) || 0) - (Number(a.campeonatos) || 0));
      setHallFama(ordenados);

      const sumaTotal = ordenados.reduce(
        (acc, item) => acc + (Number(item.campeonatos) || 0),
        0
      );
      setTotalCampeonatosEquipo(sumaTotal);
    }
  };

  const cargarMiembros = async () => {
    const { data, error } = await api.from('perfiles').select('*');
    if (!error && Array.isArray(data)) {
      setMiembros(data);
    }
  };

  useEffect(() => {
    cargarConfig();
    cargarNoticias();
    cargarSalonFama();
  }, []);

  useEffect(() => {
    if (pestanaActiva === 'historia') cargarConfig();
    if (pestanaActiva === 'eventos') {
      cargarEventos();
      cargarInscripciones();
      cargarCampeonatosSelect();
    }
    if (pestanaActiva === 'resultados') {
      cargarEventos();
      cargarInscripciones();
      cargarCampeonatosSelect();
    }
    if (pestanaActiva === 'calendario') {
      cargarCalendario();
      cargarCarrerasOficiales();
      cargarParticipacionesOficiales();
    }
    if (pestanaActiva === 'fama') cargarSalonFama();
    if (pestanaActiva === 'miembros') cargarMiembros();
    if (pestanaActiva === 'perfil' && usuario) cargarPerfil(usuario.email);
  }, [pestanaActiva, usuario, cargarPerfil]);

  const irAPestana = (nombrePestana) => {
    setMenuPrincipalAbierto(false);
    setMenuUsuarioAbierto(false);
    setEventoResultadoAbierto(null);

    const requiereSesion = ['eventos', 'livetiming', 'resultados', 'campeonato', 'calendario', 'perfil'];
    if (requiereSesion.includes(nombrePestana) && !usuario) {
      setPestanaPendiente(nombrePestana);
      mostrarAvisoTemporal('⚠️ Iniciá sesión con tu cuenta de piloto para acceder a esta sección.');
      setMostrarAuthModal(true);
      return;
    }
    setPestanaActiva(nombrePestana);
  };

  const handleSesionConfirmada = (userObj) => {
    if (userObj) {
      setUsuario(userObj);
      if (userObj.email) {
        cargarPerfil(userObj.email);
      }
    }
    if (pestanaPendiente) {
      setPestanaActiva(pestanaPendiente);
      setPestanaPendiente(null);
    }
  };

  const handleLogout = async () => {
    await api.auth.signOut();
    setUsuario(null);
    setPerfil(null);
    setMostrarPerfilModal(false);
    setEventoResultadoAbierto(null);
    if (['eventos', 'livetiming', 'resultados', 'campeonato', 'calendario', 'perfil'].includes(pestanaActiva)) {
      setPestanaActiva('inicio');
    }
  };

  const abrirNuevaNoticia = () => {
    setEditandoNoticiaId(null);
    setFormNoticia({
      titulo: '',
      fecha_texto: '',
      resumen: '',
      contenido: '',
      imagen_url: '',
      orden: noticias.length + 1,
      visible: true
    });
    setMostrarFormNoticia(true);
  };

  const abrirEditarNoticia = (noticia) => {
    setEditandoNoticiaId(noticia.id);
    setFormNoticia({
      titulo: noticia.titulo || '',
      fecha_texto: noticia.fecha_texto || '',
      resumen: noticia.resumen || '',
      contenido: noticia.contenido || '',
      imagen_url: noticia.imagen_url || '',
      orden: noticia.orden || 1,
      visible: noticia.visible !== false
    });
    setMostrarFormNoticia(true);
  };

  const handleGuardarNoticia = async (e) => {
    e.preventDefault();
    if (!esAdminEfectivo) return;
    if (!formNoticia.titulo.trim()) {
      alert('Ingresá un título para la noticia.');
      return;
    }

    setGuardandoNoticia(true);
    try {
      const payload = {
        titulo: formNoticia.titulo.trim().toUpperCase(),
        fecha_texto: formNoticia.fecha_texto.trim().toUpperCase(),
        resumen: formNoticia.resumen.trim(),
        contenido: formNoticia.contenido.trim(),
        imagen_url: normalizarUrlImagen(formNoticia.imagen_url),
        orden: Number(formNoticia.orden) || 1,
        visible: true
      };

      if (editandoNoticiaId) {
        const { error } = await api.from('noticias').eq('id', editandoNoticiaId).update(payload);
        if (error) {
          alert('Error al editar la noticia: ' + error.message);
          return;
        }
      } else {
        const { error } = await api.from('noticias').insert([payload]);
        if (error) {
          alert('Error al publicar la noticia: ' + error.message);
          return;
        }
      }

      setMostrarFormNoticia(false);
      setEditandoNoticiaId(null);
      await cargarNoticias();
      setSlideActual(0);
    } finally {
      setGuardandoNoticia(false);
    }
  };

  const handleEliminarNoticia = async (id) => {
    if (!esAdminEfectivo || !id) return;
    if (!confirm('¿Eliminar esta noticia del carrusel?')) return;

    const { error } = await api.from('noticias').eq('id', id).delete();
    if (error) {
      alert('Error al eliminar la noticia: ' + error.message);
      return;
    }
    await cargarNoticias();
    setSlideActual(0);
  };

  const handleToggleVisibleNoticias = async (hacerVisibles) => {
    if (!esAdminEfectivo || noticias.length === 0) return;

    for (const item of noticias) {
      await api.from('noticias').eq('id', item.id).update({ visible: hacerVisibles });
    }
    await cargarNoticias();
    setSlideActual(0);
  };

  const cambiarSlide = (delta) => {
    if (slidesActivos.length <= 1) return;
    setSlideActual((prev) => (prev + delta + slidesActivos.length) % slidesActivos.length);
  };

  const handleGuardarConfig = async (e) => {
    e.preventDefault();
    if (!esAdminEfectivo) return;

    const payload = {
      historia_texto: config.historia_texto,
      inicio_badge: config.inicio_badge || DEFAULT_INICIO_BADGE,
      inicio_subtitulo: config.inicio_subtitulo || '',
      inicio_descripcion: config.inicio_descripcion || '',
      instagram: config.instagram || '',
      tiktok: config.tiktok || '',
      discord: config.discord || ''
    };

    const { data: existentes } = await api.from('config_equipo').select('*').limit(1);

    let res;
    if (existentes && existentes.length > 0) {
      res = await api.from('config_equipo').eq('id', existentes[0].id).update(payload);
    } else {
      res = await api.from('config_equipo').insert([payload]);
    }

    if (res?.error) {
      alert('Error al guardar: ' + res.error.message);
      return;
    }

    setEditandoConfig(false);
    alert('¡Cambios guardados exitosamente!');
    await cargarConfig();
  };

  const handleCrearEvento = async (e) => {
    e.preventDefault();
    if (!esAdminEfectivo) return;

    const urlFinal = normalizarUrlImagen(nuevoEvento.imagen_url);
    const modelosConPais = componerModelosConPais(nuevoEvento.modelos_autos, nuevoEvento.pais);
    const payloadBase = {
      titulo: nuevoEvento.titulo.toUpperCase(),
      fecha: nuevoEvento.fecha,
      horario: nuevoEvento.horario.toUpperCase(),
      categorias: nuevoEvento.categorias.toUpperCase(),
      modelos_autos: modelosConPais.toUpperCase(),
      imagen_url: urlFinal,
      campeonato_id: nuevoEvento.campeonato_id || null,
      numero_fecha: nuevoEvento.campeonato_id ? (Number(nuevoEvento.numero_fecha) || 1) : null,
      archivado: 0
    };

    const { data: insertados, error } = await api.from('eventos').insert([payloadBase]).select();
    if (error) {
      alert('Error al crear evento: ' + error.message);
      return;
    }

    const creado = Array.isArray(insertados) ? insertados[0] : null;
    if (creado?.id && urlFinal) {
      setImagenesEventosLocales((prev) => ({ ...prev, [creado.id]: urlFinal }));
    }

    setNuevoEvento({
      titulo: '',
      pais: '',
      fecha: '',
      horario: '',
      categorias: '',
      modelos_autos: '',
      imagen_url: '',
      campeonato_id: '',
      numero_fecha: 1
    });
    setSubVistaEventos('activos');
    await cargarEventos();
  };

  const abrirEditarEvento = (ev) => {
    setEventoEditandoModal(ev);
    setFormEditarEvento({
      titulo: ev.titulo || '',
      pais: extraerPaisEvento(ev),
      fecha: ev.fecha || '',
      horario: ev.horario || '',
      categorias: ev.categorias || '',
      modelos_autos: limpiarModelosParaMostrar(ev.modelos_autos || ''),
      imagen_url: obtenerImagenEvento(ev, imagenesEventosLocales),
      campeonato_id: ev.campeonato_id || '',
      numero_fecha: ev.numero_fecha || 1
    });
  };

  const handleGuardarEdicionEvento = async (e) => {
    e.preventDefault();
    if (!esAdminEfectivo || !eventoEditandoModal?.id) return;

    setGuardandoEdicionEvento(true);
    try {
      const urlFinal = normalizarUrlImagen(formEditarEvento.imagen_url);
      const modelosConPais = componerModelosConPais(formEditarEvento.modelos_autos, formEditarEvento.pais);
      const payload = {
        titulo: formEditarEvento.titulo.trim().toUpperCase(),
        fecha: formEditarEvento.fecha,
        horario: formEditarEvento.horario.trim().toUpperCase(),
        categorias: formEditarEvento.categorias.trim().toUpperCase(),
        modelos_autos: modelosConPais.toUpperCase(),
        imagen_url: urlFinal,
        campeonato_id: formEditarEvento.campeonato_id || null,
        numero_fecha: formEditarEvento.campeonato_id ? (Number(formEditarEvento.numero_fecha) || 1) : null
      };

      const { error } = await api.from('eventos').eq('id', eventoEditandoModal.id).update(payload);
      if (error) {
        alert('Error al editar evento: ' + error.message);
        return;
      }

      if (urlFinal) {
        setImagenesEventosLocales((prev) => ({ ...prev, [eventoEditandoModal.id]: urlFinal }));
      }

      setEventoEditandoModal(null);
      await cargarEventos();
    } finally {
      setGuardandoEdicionEvento(false);
    }
  };

  const handleToggleArchivarEvento = async (ev) => {
    if (!esAdminEfectivo || !ev?.id) return;
    const nuevoEstado = Number(ev.archivado) === 1 ? 0 : 1;
    const { error } = await api.from('eventos').eq('id', ev.id).update({ archivado: nuevoEstado });
    if (error) {
      alert('Error al actualizar estado del evento: ' + error.message);
      return;
    }
    setEventos((prev) => prev.map((item) => (item.id === ev.id ? { ...item, archivado: nuevoEstado } : item)));
    await cargarEventos();
  };

  const handleFinalizarEvento = async (ev) => {
    if (!esAdminEfectivo || !ev?.id) return;
    if (!confirm(`¿Finalizar "${ev.titulo}" y moverlo a RESULTADOS?`)) return;

    const { error } = await api.from('eventos').eq('id', ev.id).update({ archivado: 1 });
    if (error) {
      alert('Error al finalizar el evento: ' + error.message);
      return;
    }

    setEventos((prev) => prev.map((item) => (item.id === ev.id ? { ...item, archivado: 1 } : item)));
    setEventoResultadoAbierto(null);
    setPestanaActiva('resultados');
    await cargarEventos();
    await cargarCampeonatosSelect();
  };

  const handleEliminarEvento = async (id) => {
    if (!esAdminEfectivo) return;
    if (!confirm('¿Seguro que querés eliminar este evento?')) return;
    const { error } = await api.from('eventos').eq('id', id).delete();
    if (error) {
      alert('Error al eliminar evento: ' + error.message);
      return;
    }
    await cargarEventos();
  };

  const abrirModalEvento = (ev) => {
    setEventoModalActivo(ev);
    const opcionesCat = (ev.categorias || '')
      .split(',')
      .map((c) => c.trim().toUpperCase())
      .filter(Boolean);
    const opcionesAuto = (ev.modelos_autos || '')
      .split(',')
      .map((a) => a.trim().toUpperCase())
      .filter(Boolean);

    setFormInscripcion({
      nombre_piloto: (perfil?.nombre_piloto || usuario?.email?.split('@')[0] || '').toUpperCase(),
      categoria_seleccionada: opcionesCat[0] || '',
      auto_seleccionado: opcionesAuto[0] || '',
      pais_origen: (perfil?.nacionalidad || 'ARGENTINA').toUpperCase(),
      steam_id: perfil?.steam_id || ''
    });
  };

  const handleEnviarInscripcion = async (e) => {
    e.preventDefault();
    if (!eventoModalActivo || !usuario) return;

    const nombreFinal = (perfil?.nombre_piloto || formInscripcion.nombre_piloto || '').trim().toUpperCase();
    const paisFinal = (perfil?.nacionalidad || formInscripcion.pais_origen || 'ARGENTINA').trim().toUpperCase();
    const steamFinal = (perfil?.steam_id || formInscripcion.steam_id || '').trim();

    setEnviandoInscripcion(true);
    try {
      const { error } = await api.from('inscripciones').insert([
        {
          evento_id: eventoModalActivo.id,
          user_id: usuario.id,
          nombre_piloto: nombreFinal,
          categoria_seleccionada: formInscripcion.categoria_seleccionada.trim().toUpperCase(),
          auto_seleccionado: formInscripcion.auto_seleccionado.trim().toUpperCase(),
          pais_origen: paisFinal,
          steam_id: steamFinal
        }
      ]);

      if (error) {
        alert('Error al inscribirse: ' + error.message);
      } else {
        alert('¡Inscripción confirmada correctamente!');
        setEventoModalActivo(null);
        await cargarInscripciones();
      }
    } finally {
      setEnviandoInscripcion(false);
    }
  };

  const handleCrearCalendario = async (e) => {
    e.preventDefault();
    if (!esAdminEfectivo) return;
    const { error } = await api.from('calendario_eventos').insert([
      {
        titulo: nuevoCalendario.titulo.toUpperCase(),
        fecha: nuevoCalendario.fecha,
        descripcion: nuevoCalendario.descripcion.toUpperCase()
      }
    ]);
    if (error) {
      alert('Error al crear fecha en calendario: ' + error.message);
      return;
    }
    setNuevoCalendario({ titulo: '', fecha: '', descripcion: '' });
    await cargarCalendario();
  };

  const handleEliminarCalendario = async (id) => {
    if (!esAdminEfectivo) return;
    const { error } = await api.from('calendario_eventos').eq('id', id).delete();
    if (error) {
      alert('Error al eliminar fecha del calendario: ' + error.message);
      return;
    }
    await cargarCalendario();
  };

  const handleCrearCarreraOficial = async (e) => {
    e.preventDefault();
    if (!esAdminEfectivo) return;
    const descripcionCompuesta = componerDescripcionConPais(
      nuevaCarreraOficial.pais,
      nuevaCarreraOficial.descripcion
    );
    const { error } = await api.from('calendario_oficial').insert([
      {
        titulo: nuevaCarreraOficial.titulo.trim().toUpperCase(),
        subtitulo: nuevaCarreraOficial.subtitulo.trim().toUpperCase(),
        fecha: nuevaCarreraOficial.fecha,
        horario: nuevaCarreraOficial.horario.trim().toUpperCase(),
        descripcion: descripcionCompuesta.toUpperCase(),
        imagen_url: normalizarUrlImagen(nuevaCarreraOficial.imagen_url)
      }
    ]);
    if (error) {
      alert('Error al agregar carrera oficial: ' + error.message);
      return;
    }
    setNuevaCarreraOficial({
      titulo: '',
      subtitulo: '',
      pais: '',
      fecha: '',
      horario: '',
      descripcion: '',
      imagen_url: ''
    });
    await cargarCarrerasOficiales();
  };

  const abrirEditarCarreraOficial = (carrera) => {
    const { pais, descripcionLimpia } = extraerPaisYDescripcionCarrera(carrera);
    setCarreraEditandoModal(carrera);
    setFormEditarCarrera({
      titulo: carrera.titulo || '',
      subtitulo: carrera.subtitulo || '',
      pais,
      fecha: carrera.fecha || '',
      horario: carrera.horario || '',
      descripcion: descripcionLimpia,
      imagen_url: normalizarUrlImagen(carrera.imagen_url)
    });
  };

  const handleGuardarEdicionCarreraOficial = async (e) => {
    e.preventDefault();
    if (!esAdminEfectivo || !carreraEditandoModal?.id) return;

    setGuardandoEdicionCarrera(true);
    try {
      const descripcionCompuesta = componerDescripcionConPais(
        formEditarCarrera.pais,
        formEditarCarrera.descripcion
      );
      const { error } = await api
        .from('calendario_oficial')
        .eq('id', carreraEditandoModal.id)
        .update({
          titulo: formEditarCarrera.titulo.trim().toUpperCase(),
          subtitulo: formEditarCarrera.subtitulo.trim().toUpperCase(),
          fecha: formEditarCarrera.fecha,
          horario: formEditarCarrera.horario.trim().toUpperCase(),
          descripcion: descripcionCompuesta.toUpperCase(),
          imagen_url: normalizarUrlImagen(formEditarCarrera.imagen_url)
        });

      if (error) {
        alert('Error al editar carrera oficial: ' + error.message);
        return;
      }

      setCarreraEditandoModal(null);
      await cargarCarrerasOficiales();
    } finally {
      setGuardandoEdicionCarrera(false);
    }
  };

  const handleEliminarCarreraOficial = async (id) => {
    if (!esAdminEfectivo) return;
    if (!confirm('¿Eliminar esta carrera del calendario oficial?')) return;
    const { error } = await api.from('calendario_oficial').eq('id', id).delete();
    if (error) {
      alert('Error al eliminar carrera oficial: ' + error.message);
      return;
    }
    await cargarCarrerasOficiales();
    await cargarParticipacionesOficiales();
  };

  const handleToggleParticipoOficial = async (carrera) => {
    if (!usuario) {
      mostrarAvisoTemporal('⚠️ Iniciá sesión para confirmar tu participación.');
      setMostrarAuthModal(true);
      return;
    }

    const nombrePiloto = (perfil?.nombre_piloto || usuario.email?.split('@')[0] || 'PILOTO').trim().toUpperCase();
    const yaEsta = participacionesOficiales.some(
      (p) =>
        String(p.carrera_id) === String(carrera.id) &&
        String(p.piloto_nombre || '').trim().toUpperCase() === nombrePiloto
    );

    if (yaEsta) {
      const registro = participacionesOficiales.find(
        (p) =>
          String(p.carrera_id) === String(carrera.id) &&
          String(p.piloto_nombre || '').trim().toUpperCase() === nombrePiloto
      );
      if (registro?.id) {
        await api.from('calendario_oficial_participantes').eq('id', registro.id).delete();
      }
      await cargarParticipacionesOficiales();
      return;
    }

    const { error } = await api.from('calendario_oficial_participantes').insert([
      {
        carrera_id: carrera.id,
        user_id: usuario.id,
        piloto_nombre: nombrePiloto,
        equipo: (perfil?.equipo || '').toUpperCase(),
        pais_origen: (perfil?.nacionalidad || 'ARGENTINA').toUpperCase(),
        steam_id: (perfil?.steam_id || '').trim()
      }
    ]);

    if (error) {
      alert('Error al confirmar participación: ' + error.message);
      return;
    }
    await cargarParticipacionesOficiales();
  };

  const handleToggleParticipoCalendario = async () => {
    if (!diaSeleccionadoModal) return;
    if (!usuario) {
      mostrarAvisoTemporal('⚠️ Iniciá sesión para marcar que participás.');
      setMostrarAuthModal(true);
      return;
    }

    const nombrePiloto = (perfil?.nombre_piloto || usuario.email?.split('@')[0] || 'PILOTO').trim().toUpperCase();
    const existente = asistentesEvento.find(
      (a) => String(a.piloto_nombre || '').trim().toUpperCase() === nombrePiloto
    );

    setEnviandoParticipacionCalendario(true);
    try {
      if (existente?.id) {
        await api.from('calendario_asistentes').eq('id', existente.id).delete();
      } else {
        await api.from('calendario_asistentes').insert([
          {
            calendario_evento_id: diaSeleccionadoModal.id,
            user_id: usuario.id,
            piloto_nombre: nombrePiloto
          }
        ]);
      }
      await cargarAsistentesCalendario(diaSeleccionadoModal.id);
    } finally {
      setEnviandoParticipacionCalendario(false);
    }
  };

  const handleGuardarPilotoFama = async (e) => {
    e.preventDefault();
    if (!esAdminEfectivo) return;

    const payload = {
      nombre: nuevoPilotoFama.nombre.toUpperCase(),
      nacionalidad: nuevoPilotoFama.nacionalidad.toUpperCase(),
      campeonatos: Number(nuevoPilotoFama.campeonatos) || 0,
      foto: normalizarUrlImagen(nuevoPilotoFama.foto)
    };

    if (editandoId !== null) {
      await api.from('salon_fama').eq('id', editandoId).update(payload);
      setEditandoId(null);
    } else {
      await api.from('salon_fama').insert([payload]);
    }

    setNuevoPilotoFama({ nombre: '', nacionalidad: 'ARGENTINA', campeonatos: '', foto: '' });
    await cargarSalonFama();
  };

  const handleEditarPilotoFama = (piloto) => {
    if (!esAdminEfectivo) return;
    setEditandoId(piloto.id);
    setNuevoPilotoFama({
      nombre: piloto.nombre || '',
      nacionalidad: piloto.nacionalidad || 'ARGENTINA',
      campeonatos: piloto.campeonatos || '',
      foto: piloto.foto || ''
    });
  };

  const handleEliminarPilotoFama = async (id) => {
    if (!esAdminEfectivo) return;
    if (!confirm('¿Eliminar piloto del salón de la fama?')) return;
    await api.from('salon_fama').eq('id', id).delete();
    await cargarSalonFama();
  };

  const abrirModalMiembroAdmin = (m) => {
    const oficialVal = Number(m.es_oficial) === 1 ? 1 : 0;
    setMiembroSeleccionadoAdmin(m);
    setFormMiembroAdmin({
      nombre_piloto: m.nombre_piloto || '',
      equipo: m.equipo || (oficialVal === 1 ? 'ESPÍNDOLA COMPETICIÓN' : 'INVITADO'),
      es_oficial: oficialVal,
      email: m.email || '',
      telefono: m.telefono || '',
      steam_id: m.steam_id || '',
      cumpleanos: m.cumpleanos || '',
      nacionalidad: m.nacionalidad || m.pais_origen || 'ARGENTINA',
      provincia: m.provincia || '',
      avatar_url: m.avatar_url || ''
    });
  };

  const handleGuardarMiembroAdmin = async (e) => {
    e.preventDefault();
    if (!esAdminEfectivo || !miembroSeleccionadoAdmin) return;

    setGuardandoMiembroAdmin(true);
    try {
      const oficialVal = Number(formMiembroAdmin.es_oficial) === 1 ? 1 : 0;
      const equipoLimpio =
        (formMiembroAdmin.equipo || '').trim().toUpperCase() ||
        (oficialVal === 1 ? 'ESPÍNDOLA COMPETICIÓN' : 'INVITADO');

      const datosActualizados = {
        nombre_piloto: (formMiembroAdmin.nombre_piloto || '').trim().toUpperCase(),
        equipo: equipoLimpio,
        es_oficial: oficialVal,
        email: (formMiembroAdmin.email || '').trim().toLowerCase(),
        telefono: (formMiembroAdmin.telefono || '').trim(),
        steam_id: (formMiembroAdmin.steam_id || '').trim(),
        cumpleanos: formMiembroAdmin.cumpleanos || null,
        nacionalidad: (formMiembroAdmin.nacionalidad || 'ARGENTINA').trim().toUpperCase(),
        provincia: (formMiembroAdmin.provincia || '').trim().toUpperCase(),
        avatar_url: normalizarUrlImagen(formMiembroAdmin.avatar_url)
      };

      const { error } = await api
        .from('perfiles')
        .eq('id', miembroSeleccionadoAdmin.id)
        .update(datosActualizados);

      if (error) {
        alert('Error al actualizar miembro: ' + error.message);
        return;
      }

      if (
        perfil &&
        (String(perfil.id) === String(miembroSeleccionadoAdmin.id) ||
          perfil.email?.toLowerCase() === miembroSeleccionadoAdmin.email?.toLowerCase())
      ) {
        setPerfil({ ...perfil, ...datosActualizados });
      }

      setMiembroSeleccionadoAdmin(null);
      await cargarMiembros();
    } finally {
      setGuardandoMiembroAdmin(false);
    }
  };

  const cambiarMes = (delta) => {
    setFechaActualCalendario((prev) => new Date(prev.getFullYear(), prev.getMonth() + delta, 1));
  };

  const obtenerDiasDelMes = () => {
    const año = fechaActualCalendario.getFullYear();
    const mes = fechaActualCalendario.getMonth();
    const primerDiaIndex = new Date(año, mes, 1).getDay();
    const totalDias = new Date(año, mes + 1, 0).getDate();

    const dias = [];
    for (let i = 0; i < (primerDiaIndex === 0 ? 6 : primerDiaIndex - 1); i++) {
      dias.push(null);
    }
    for (let d = 1; d <= totalDias; d++) {
      const mesStr = String(mes + 1).padStart(2, '0');
      const diaStr = String(d).padStart(2, '0');
      const fechaFormato = `${año}-${mesStr}-${diaStr}`;

      const eventosDelDia = calendario.filter((c) => c.fecha === fechaFormato);
      dias.push({ dia: d, fecha: fechaFormato, eventos: eventosDelDia });
    }
    return dias;
  };

  const nombresMeses = [
    'ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO',
    'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'
  ];

  const restoPilotos = hallFama.slice(3);
  const inicialUsuario = perfil?.nombre_piloto
    ? perfil.nombre_piloto.charAt(0).toUpperCase()
    : usuario?.email
      ? usuario.email.charAt(0).toUpperCase()
      : 'E';

  const nombrePilotoActualNormalizado = (
    perfil?.nombre_piloto ||
    usuario?.email?.split('@')[0] ||
    ''
  ).trim().toUpperCase();

  const usuarioYaParticipaEnDia = Boolean(
    usuario &&
    asistentesEvento.some(
      (a) => String(a.piloto_nombre || '').trim().toUpperCase() === nombrePilotoActualNormalizado
    )
  );

  const inscriptosModalEvento = eventoListaModal
    ? inscripciones.filter((ins) => String(ins.evento_id) === String(eventoListaModal.id))
    : [];

  const participantesCarreraModal = carreraParticipantesModal
    ? participacionesOficiales.filter((p) => String(p.carrera_id) === String(carreraParticipantesModal.id))
    : [];

  const eventosActivos = eventos.filter((ev) => Number(ev.archivado) !== 1);
  const eventosArchivados = eventos.filter((ev) => Number(ev.archivado) === 1);

  const eventosFiltrados = (subVistaEventos === 'activos' ? eventosActivos : eventosArchivados).filter((ev) => {
    if (filtroCampeonatoEvento === 'TODOS') return true;
    if (filtroCampeonatoEvento === 'SIN_CAMPEONATO') return !ev.campeonato_id;
    return String(ev.campeonato_id) === String(filtroCampeonatoEvento);
  });

  const obtenerNombreCampeonato = (campeonatoId) => {
    if (!campeonatoId) return null;
    const found = campeonatosDisponibles.find((c) => String(c.id) === String(campeonatoId));
    return found?.nombre || null;
  };

  const pilotosOficiales = ordenarPorNacionalidad(
    miembros.filter((m) => Number(m.es_oficial) === 1)
  );
  const pilotosInvitados = ordenarPorNacionalidad(
    miembros.filter((m) => Number(m.es_oficial) !== 1)
  );

  const renderTarjetaMiembro = (m, esOficialTarjeta) => {
    const nombrePiloto = (m.nombre_piloto || 'PILOTO SIN NOMBRE').toUpperCase();
    const inicial = m.nombre_piloto ? m.nombre_piloto.charAt(0).toUpperCase() : 'E';
    const provinciaTexto = (m.provincia || '').toString().trim().toUpperCase();
    const equipoTexto = (
      m.equipo || (esOficialTarjeta ? 'ESPÍNDOLA COMPETICIÓN' : 'PILOTO INVITADO')
    ).toString().trim().toUpperCase();

    return (
      <div
        key={m.id}
        className={`backdrop-blur-md border rounded-xl p-3 shadow-lg flex items-center justify-between gap-2.5 ${
          esOficialTarjeta
            ? 'bg-neutral-900/70 border-[#38bdf8]/35'
            : 'bg-neutral-900/50 border-white/10'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-10 h-10 rounded-full bg-neutral-800 border border-[#38bdf8]/50 flex items-center justify-center overflow-hidden font-wrc text-[#38bdf8] text-sm flex-shrink-0">
            {m.avatar_url ? (
              <img
                src={m.avatar_url}
                alt=""
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                  if (e.currentTarget.nextSibling) {
                    e.currentTarget.nextSibling.style.display = 'flex';
                  }
                }}
                className="w-full h-full object-cover"
              />
            ) : null}
            <span
              style={{ display: m.avatar_url ? 'none' : 'flex' }}
              className="w-full h-full items-center justify-center"
            >
              {inicial}
            </span>
          </div>

          <div className="space-y-0.5 overflow-hidden leading-tight">
            <div className="flex items-center gap-1.5 min-w-0">
              <h3 className="font-wrc text-sm text-white truncate">{nombrePiloto}</h3>
              {esOficialTarjeta && (
                <span className="text-[8px] font-wrc bg-[#38bdf8]/20 text-[#38bdf8] border border-[#38bdf8]/40 px-1.5 py-0.5 rounded shrink-0">
                  OFICIAL
                </span>
              )}
            </div>
            <p className="text-[10px] font-wrc uppercase truncate">
              <span className="text-[#38bdf8]">EQUIPO:</span>{' '}
              <span className={esOficialTarjeta ? 'text-sky-200 font-bold' : 'text-neutral-200'}>
                {equipoTexto}
              </span>
            </p>
            <p className="text-[10px] font-wrc uppercase truncate">
              <span className="text-[#38bdf8]">PAÍS:</span>{' '}
              <span className="text-white">{obtenerBanderaPais(m.nacionalidad || m.pais_origen)}</span>
            </p>
            {provinciaTexto && (
              <p className="text-[10px] font-wrc uppercase truncate">
                <span className="text-[#38bdf8]">PROVINCIA:</span>{' '}
                <span className="text-neutral-200">{provinciaTexto}</span>
              </p>
            )}
          </div>
        </div>

        {esAdminEfectivo && (
          <button
            type="button"
            onClick={() => abrirModalMiembroAdmin(m)}
            className="bg-[#38bdf8]/15 hover:bg-[#38bdf8] text-[#38bdf8] hover:text-slate-950 border border-[#38bdf8]/40 font-wrc text-[10px] font-black px-2.5 py-1.5 rounded-lg transition cursor-pointer shrink-0"
          >
            VER / EDITAR
          </button>
        )}
      </div>
    );
  };

  const renderIconosRedes = () => (
    <div className="flex items-center gap-3">
      {config.instagram && (
        <a
          href={config.instagram}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Instagram"
          title="Instagram"
          className="text-white/85 hover:text-[#38bdf8] transition transform hover:scale-110"
        >
          <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
            <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
          </svg>
        </a>
      )}
      {config.tiktok && (
        <a
          href={config.tiktok}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="TikTok"
          title="TikTok"
          className="text-white/85 hover:text-[#38bdf8] transition transform hover:scale-110"
        >
          <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
            <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
          </svg>
        </a>
      )}
      {config.discord && (
        <a
          href={config.discord}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Discord"
          title="Discord"
          className="text-white/85 hover:text-[#38bdf8] transition transform hover:scale-110"
        >
          <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
            <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994.021-.041.001-.09-.041-.106a13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
          </svg>
        </a>
      )}
    </div>
  );

  const slideActualData = slidesActivos[slideActual] || null;
  const textoResumenSlide = slideActualData
    ? (slideActualData.resumen || slideActualData.contenido || '').trim()
    : '';

  return (
    <div className="min-h-screen bg-[#050505] text-white font-sans relative overflow-x-hidden selection:bg-sky-400 selection:text-slate-950 flex flex-col justify-between uppercase text-xs md:text-sm">

      <div className="fixed inset-0 pointer-events-none z-0">
        {fotosRally.map((foto, index) => (
          <div
            key={index}
            className={`absolute inset-0 bg-cover bg-center transition-opacity duration-1000 ease-in-out ${
              index === fondoActual ? 'opacity-75 scale-105' : 'opacity-0 scale-100'
            }`}
            style={{ backgroundImage: `url(${foto})` }}
          />
        ))}
        <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/15 to-black/85 pointer-events-none"></div>
      </div>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Barlow+Condensed:ital,wght@0,700;0,800;0,900;1,700&display=swap');

        .font-wrc {
          font-family: 'Barlow Condensed', sans-serif !important;
          letter-spacing: 0.05em;
          text-transform: uppercase;
          font-weight: 800;
        }
      `}</style>

      {avisoSesion && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-[60] bg-neutral-950/95 border border-[#38bdf8] text-white px-4 py-2.5 rounded-2xl shadow-[0_0_25px_rgba(56,189,248,0.4)] backdrop-blur-xl flex items-center gap-3">
          <span className="font-wrc text-xs md:text-sm text-[#38bdf8] tracking-wider">
            {avisoSesion}
          </span>
          <button
            type="button"
            onClick={() => setAvisoSesion('')}
            className="text-neutral-400 hover:text-white text-xs pl-1 cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      <header className="relative z-50 w-full max-w-[1400px] mx-auto px-4 pt-4 flex flex-wrap items-center justify-between gap-3">

        <button
          onClick={() => irAPestana('inicio')}
          className="cursor-pointer group flex items-center focus:outline-none"
          title="Ir al inicio"
        >
          <img
            src="/logo.svg"
            alt="Logo Espíndola Competición"
            onError={(e) => { e.target.src = 'https://files.catbox.moe/f3xmld.png'; }}
            className="h-7 md:h-8 w-auto object-contain group-hover:scale-105 transition drop-shadow-[0_2px_6px_rgba(0,0,0,0.6)] opacity-90"
          />
        </button>

        <div className="relative">
          <nav className="flex items-center gap-3 md:gap-5 px-4 md:px-6 py-2 rounded-full bg-black/50 backdrop-blur-md border border-white/30 shadow-[0_4px_20px_rgba(0,0,0,0.5)]">
            {[
              { id: 'historia', label: 'HISTORIA' },
              { id: 'eventos', label: `EVENTOS${esAdminEfectivo ? ' ⚙️' : ''}` },
              { id: 'livetiming', label: 'LIVETIMING' },
              { id: 'resultados', label: 'RESULTADOS' },
              { id: 'calendario', label: 'CALENDARIO' }
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => irAPestana(item.id)}
                className={`text-[11px] md:text-xs font-wrc tracking-wider transition cursor-pointer ${
                  pestanaActiva === item.id ? 'text-[#38bdf8]' : 'text-white hover:text-white/75'
                }`}
              >
                {item.label}
              </button>
            ))}

            <button
              onClick={() => {
                setMenuPrincipalAbierto(!menuPrincipalAbierto);
                setMenuUsuarioAbierto(false);
              }}
              className="pl-1 text-white hover:text-[#38bdf8] transition cursor-pointer focus:outline-none"
              aria-label="Más secciones"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
          </nav>

          {menuPrincipalAbierto && (
            <div className="absolute right-0 mt-2 w-52 rounded-xl bg-black/85 backdrop-blur-xl border border-white/30 shadow-2xl py-3 px-4 flex flex-col items-center gap-2.5 z-50">
              <button
                onClick={() => irAPestana('fama')}
                className={`text-xs font-wrc tracking-wider transition cursor-pointer ${pestanaActiva === 'fama' ? 'text-[#38bdf8]' : 'text-white hover:text-sky-300'}`}
              >
                SALON DE LA FAMA
              </button>
              <button
                onClick={() => irAPestana('campeonato')}
                className={`text-xs font-wrc tracking-wider transition cursor-pointer ${pestanaActiva === 'campeonato' ? 'text-[#38bdf8]' : 'text-white hover:text-sky-300'}`}
              >
                PUNTOS CAMPEONATOS 🏆
              </button>
              <button
                onClick={() => irAPestana('miembros')}
                className={`text-xs font-wrc tracking-wider transition cursor-pointer ${pestanaActiva === 'miembros' ? 'text-[#38bdf8]' : 'text-white hover:text-sky-300'}`}
              >
                MIEMBROS
              </button>
            </div>
          )}
        </div>

        <div className="relative">
          {usuario ? (
            <div className="flex items-center gap-2.5 pl-2 pr-4 py-1 rounded-full bg-black/50 backdrop-blur-md border border-white/30 shadow-[0_4px_20px_rgba(0,0,0,0.5)]">
              <button
                onClick={() => setMostrarPerfilModal(true)}
                className="flex items-center gap-2 group cursor-pointer focus:outline-none"
              >
                <div className="w-7 h-7 rounded-full bg-neutral-900 border border-[#38bdf8]/50 flex items-center justify-center overflow-hidden font-wrc text-[#38bdf8] text-[11px]">
                  {perfil?.avatar_url ? (
                    <img
                      src={perfil.avatar_url}
                      alt=""
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                        if (e.currentTarget.nextSibling) {
                          e.currentTarget.nextSibling.style.display = 'flex';
                        }
                      }}
                      className="w-full h-full object-cover"
                    />
                  ) : null}
                  <span
                    style={{ display: perfil?.avatar_url ? 'none' : 'flex' }}
                    className="w-full h-full items-center justify-center"
                  >
                    {inicialUsuario}
                  </span>
                </div>
                <span className="font-wrc text-[11px] md:text-xs tracking-wider text-white group-hover:text-[#38bdf8] transition">
                  {(perfil?.nombre_piloto || usuario.email.split('@')[0]).toUpperCase()}
                </span>
              </button>

              <button
                onClick={() => {
                  setMenuUsuarioAbierto(!menuUsuarioAbierto);
                  setMenuPrincipalAbierto(false);
                }}
                className="pl-1 text-white hover:text-[#38bdf8] transition cursor-pointer focus:outline-none"
                aria-label="Menú de usuario"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              </button>
            </div>
          ) : (
            <button
              onClick={() => setMostrarAuthModal(true)}
              className="bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-wrc text-xs px-4 py-2 rounded-full transition shadow-md shadow-[#38bdf8]/20 tracking-wider cursor-pointer font-black"
            >
              ACCEDER
            </button>
          )}

          {usuario && menuUsuarioAbierto && (
            <div className="absolute right-0 mt-2 w-48 rounded-xl bg-black/85 backdrop-blur-xl border border-white/30 shadow-2xl py-3 px-4 flex flex-col items-center gap-2.5 z-50">
              <button
                onClick={() => irAPestana('perfil')}
                className="text-xs font-wrc tracking-wider transition text-white hover:text-sky-300 cursor-pointer"
              >
                MI PERFIL
              </button>
              {esAdmin && (
                <button
                  onClick={() => {
                    setVistaAdminActiva(!vistaAdminActiva);
                    setMenuUsuarioAbierto(false);
                  }}
                  className="text-xs font-wrc tracking-wider transition text-[#38bdf8] hover:text-sky-200 cursor-pointer"
                >
                  {vistaAdminActiva ? 'VER COMO PILOTO' : 'CAMBIAR A VISTA ADMIN'}
                </button>
              )}
              <button
                onClick={() => {
                  setMostrarPerfilModal(true);
                  setMenuUsuarioAbierto(false);
                }}
                className="text-xs font-wrc tracking-wider transition text-white hover:text-sky-300 cursor-pointer"
              >
                CONFIGURACION
              </button>
              <button
                onClick={() => {
                  handleLogout();
                  setMenuUsuarioAbierto(false);
                }}
                className="text-xs font-wrc tracking-wider transition text-red-400 hover:text-red-300 cursor-pointer"
              >
                SALIR
              </button>
            </div>
          )}
        </div>

      </header>

      <main className="relative z-10 max-w-6xl mx-auto px-4 py-4 min-h-[82vh] flex-1 w-full flex flex-col justify-between">

        {pestanaActiva === 'inicio' && (
          <div className="flex-1 flex flex-col justify-center min-h-[calc(100vh-92px)] space-y-4">
            {esAdminEfectivo && (
              <div className="flex flex-wrap justify-end gap-2">
                {noticias.length > 0 && (
                  <button
                    type="button"
                    onClick={() => handleToggleVisibleNoticias(slidesActivos.length === 0)}
                    className={`font-wrc text-xs font-black px-4 py-2 rounded-xl transition shadow-lg cursor-pointer border ${
                      slidesActivos.length > 0
                        ? 'bg-neutral-900/90 hover:bg-neutral-800 text-amber-300 border-amber-400/40'
                        : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 border-emerald-400'
                    }`}
                  >
                    {slidesActivos.length > 0
                      ? '🙈 OCULTAR NOTICIAS AL PÚBLICO'
                      : `👁️ MOSTRAR NOTICIAS (${noticias.length})`}
                  </button>
                )}

                <button
                  type="button"
                  onClick={abrirNuevaNoticia}
                  className="bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-wrc text-xs font-black px-4 py-2 rounded-xl transition shadow-lg cursor-pointer"
                >
                  + PUBLICAR NOTICIA
                </button>
              </div>
            )}

            {slidesActivos.length > 0 && slideActualData && (
              <section className="relative w-full max-w-6xl mx-auto min-h-[380px] sm:h-[460px] md:h-[520px] flex items-center justify-center select-none overflow-hidden">
                <div
                  className="pointer-events-none absolute inset-0"
                  style={{
                    WebkitMaskImage:
                      'radial-gradient(ellipse 84% 80% at 50% 50%, #000 45%, rgba(0,0,0,0.62) 72%, transparent 98%)',
                    maskImage:
                      'radial-gradient(ellipse 84% 80% at 50% 50%, #000 45%, rgba(0,0,0,0.62) 72%, transparent 98%)'
                  }}
                >
                  <img
                    src={slideActualData.imagen_url || '/FondoTaller.png'}
                    alt={slideActualData.titulo}
                    className="w-full h-full object-cover object-top transition-all duration-700"
                  />
                  <div
                    className="absolute inset-0"
                    style={{
                      background:
                        'radial-gradient(circle at 50% 50%, rgba(5,5,5,0.54) 0%, rgba(5,5,5,0.74) 72%, rgba(5,5,5,0.90) 100%)'
                    }}
                  />
                </div>

                <div className="relative z-10 w-full flex flex-col items-center justify-center text-center px-11 sm:px-20 py-8 space-y-2.5">
                  {slideActualData.fecha_texto && (
                    <span className="font-wrc text-[10px] sm:text-xs tracking-[0.18em] text-[#38bdf8] bg-black/80 border border-[#38bdf8]/45 px-3 py-1 rounded-full backdrop-blur-sm shadow-lg">
                      {slideActualData.fecha_texto}
                    </span>
                  )}

                  <h2
                    className="font-wrc text-xl sm:text-4xl md:text-5xl font-black text-white max-w-4xl leading-tight sm:leading-[1.05] break-words px-3 py-1 rounded-xl bg-black/35"
                    style={{ textShadow: '0 2px 18px rgba(0,0,0,1), 0 0 30px rgba(0,0,0,0.9)' }}
                  >
                    {slideActualData.titulo}
                  </h2>

                  {textoResumenSlide && (
                    <p
                      className="text-neutral-100 text-xs sm:text-sm max-w-2xl line-clamp-2 sm:line-clamp-3 normal-case font-medium px-3 py-1 rounded-lg bg-black/40"
                      style={{ textShadow: '0 2px 14px rgba(0,0,0,1)' }}
                    >
                      {textoResumenSlide}
                    </p>
                  )}

                  <div className="pt-2 flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => setNoticiaLecturaModal(slideActualData)}
                      className="bg-black/85 hover:bg-[#38bdf8] text-white hover:text-slate-950 border border-white/75 hover:border-[#38bdf8] font-wrc text-xs sm:text-sm px-5 py-2 rounded-lg transition tracking-widest cursor-pointer backdrop-blur-sm shadow-lg"
                    >
                      LEER NOTICIA
                    </button>

                    {esAdminEfectivo && (
                      <>
                        <button
                          type="button"
                          onClick={() => abrirEditarNoticia(slideActualData)}
                          className="bg-neutral-900/90 hover:bg-neutral-800 text-[#38bdf8] border border-[#38bdf8]/40 font-wrc text-[11px] px-3 py-2 rounded-lg transition cursor-pointer"
                        >
                          EDITAR
                        </button>
                        <button
                          type="button"
                          onClick={() => handleEliminarNoticia(slideActualData.id)}
                          className="bg-red-950/85 hover:bg-red-900/95 text-red-300 border border-red-500/40 font-wrc text-[11px] px-3 py-2 rounded-lg transition cursor-pointer"
                        >
                          BORRAR
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {slidesActivos.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() => cambiarSlide(-1)}
                      aria-label="Noticia anterior"
                      className="absolute left-2 sm:left-3 top-1/2 -translate-y-1/2 z-20 w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-black/75 hover:bg-[#38bdf8] text-white hover:text-slate-950 border border-white/30 flex items-center justify-center transition cursor-pointer"
                    >
                      ←
                    </button>
                    <button
                      type="button"
                      onClick={() => cambiarSlide(1)}
                      aria-label="Siguiente noticia"
                      className="absolute right-2 sm:right-3 top-1/2 -translate-y-1/2 z-20 w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-black/75 hover:bg-[#38bdf8] text-white hover:text-slate-950 border border-white/30 flex items-center justify-center transition cursor-pointer"
                    >
                      →
                    </button>

                    <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2">
                      {slidesActivos.map((item, idx) => (
                        <button
                          key={item.id || idx}
                          type="button"
                          onClick={() => setSlideActual(idx)}
                          aria-label={`Ir a noticia ${idx + 1}`}
                          className={`h-1.5 rounded-full transition-all cursor-pointer ${
                            idx === slideActual
                              ? 'w-7 bg-[#38bdf8]'
                              : 'w-2.5 bg-white/50 hover:bg-white/80'
                          }`}
                        />
                      ))}
                    </div>
                  </>
                )}
              </section>
            )}
          </div>
        )}

        {pestanaActiva === 'resultados' && usuario && (
          eventoResultadoAbierto ? (
            <div className="space-y-4 w-full max-w-[1360px] mx-auto">
              <div className="flex flex-wrap items-center justify-between gap-3 bg-neutral-900/75 backdrop-blur-md border border-[#38bdf8]/35 rounded-2xl px-4 py-3">
                <div>
                  <span className="text-[10px] font-wrc text-[#38bdf8] tracking-widest block">
                    RESULTADOS OFICIALES DEL EVENTO
                  </span>
                  <h2 className="font-wrc text-xl md:text-2xl text-white">
                    {eventoResultadoAbierto.titulo}
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={() => setEventoResultadoAbierto(null)}
                  className="bg-neutral-950 hover:bg-[#38bdf8] text-[#38bdf8] hover:text-slate-950 border border-[#38bdf8]/50 font-wrc text-xs font-black px-4 py-2 rounded-xl transition cursor-pointer"
                >
                  ← VOLVER A RESULTADOS
                </button>
              </div>

              <ResultadosRallyServer
                esAdmin={esAdminEfectivo}
                eventoId={eventoResultadoAbierto.id}
                campeonatoId={eventoResultadoAbierto.campeonato_id}
                numeroFecha={eventoResultadoAbierto.numero_fecha}
                tituloEvento={eventoResultadoAbierto.titulo}
              />
            </div>
          ) : (
            <div className="space-y-4 w-full max-w-[1360px] mx-auto">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
                <div>
                  <h2 className="font-wrc text-xl md:text-2xl text-[#38bdf8] tracking-wide">
                    RESULTADOS DE EVENTOS FINALIZADOS
                  </h2>
                  <p className="text-neutral-300 text-[10px] md:text-xs font-wrc">
                    SELECCIONÁ UN EVENTO PARA VER CLASIFICACIÓN POR CATEGORÍA, GENERAL, ESTADÍSTICAS Y SANCIONES.
                  </p>
                </div>

                <select
                  value={filtroCampeonatoResultado}
                  onChange={(e) => setFiltroCampeonatoResultado(e.target.value)}
                  className="bg-neutral-950 border border-[#38bdf8]/40 text-[#38bdf8] text-[10px] font-wrc rounded-lg px-3 py-1.5 outline-none cursor-pointer"
                >
                  <option value="TODOS">CAMPEONATO: TODOS</option>
                  <option value="SIN_CAMPEONATO">EVENTOS SUELTOS</option>
                  {campeonatosDisponibles.map((camp) => (
                    <option key={camp.id} value={camp.id}>{camp.nombre}</option>
                  ))}
                </select>
              </div>

              {(() => {
                const listaResultados = eventosArchivados.filter((ev) => {
                  if (filtroCampeonatoResultado === 'TODOS') return true;
                  if (filtroCampeonatoResultado === 'SIN_CAMPEONATO') return !ev.campeonato_id;
                  return String(ev.campeonato_id) === String(filtroCampeonatoResultado);
                });

                if (listaResultados.length === 0) {
                  return (
                    <div className="bg-neutral-900/50 border border-white/10 rounded-xl p-6 text-center text-neutral-400 font-wrc text-xs">
                      NO HAY EVENTOS FINALIZADOS EN RESULTADOS TODAVÍA.
                    </div>
                  );
                }

                return (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {listaResultados.map((ev) => {
                      const cantidadInscriptos = inscripciones.filter(
                        (ins) => String(ins.evento_id) === String(ev.id)
                      ).length;
                      const nombreCamp = obtenerNombreCampeonato(ev.campeonato_id);
                      const infoHora = convertirHorarioDesdeArgentina(ev.fecha, ev.horario);
                      const paisEvento = extraerPaisEvento(ev);
                      const etiquetaInsignia = nombreCamp
                        ? `${nombreCamp}${ev.numero_fecha ? ` • F${ev.numero_fecha}` : ''}`
                        : 'EVENTO OFICIAL';

                      return (
                        <article
                          key={ev.id}
                          className="bg-neutral-950/90 backdrop-blur-md border border-white/15 rounded-xl overflow-hidden shadow-lg flex flex-col justify-between"
                        >
                          <div>
                            <div className="relative h-28 sm:h-32 w-full bg-neutral-900 overflow-hidden border-b border-white/10">
                              <img
                                src={obtenerImagenEvento(ev, imagenesEventosLocales)}
                                alt={ev.titulo}
                                className="w-full h-full object-cover"
                              />
                              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-black/30" />
                              <div className="absolute top-2 left-2 flex items-center gap-1.5 flex-wrap max-w-[92%]">
                                <span className="bg-black/80 border border-white/20 text-white font-wrc text-[9px] px-2 py-0.5 rounded truncate">
                                  {etiquetaInsignia}
                                </span>
                                {paisEvento && renderBanderaRally(paisEvento)}
                              </div>
                            </div>

                            <div className="px-3 py-2.5 space-y-1">
                              <div className="flex items-baseline justify-between gap-2">
                                <h3 className="font-wrc text-sm sm:text-base text-white leading-tight truncate">
                                  {ev.titulo}
                                </h3>
                                <span className="text-[10px] font-mono text-neutral-300 shrink-0">
                                  📅 {ev.fecha}
                                </span>
                              </div>

                              <div className="flex items-center justify-between gap-2 text-[10px]">
                                <span className="text-neutral-300 font-wrc truncate">
                                  CAT: {ev.categorias || 'GENERAL'}
                                </span>
                                <div className="text-right leading-none shrink-0 font-mono">
                                  <span className="text-[#38bdf8] font-bold">
                                    🕒 {infoHora.horaConvertida}
                                  </span>
                                  {!infoHora.esMismaHora && (
                                    <span className="block text-[8px] text-neutral-400 mt-0.5">
                                      ARG: {infoHora.horaArgentina}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>

                          <div className="px-3 pb-2.5 pt-1 flex flex-wrap items-center justify-between gap-1.5">
                            <button
                              type="button"
                              onClick={() => setEventoResultadoAbierto(ev)}
                              className="flex-1 bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-wrc text-[10px] font-black py-1 px-2.5 rounded-lg transition cursor-pointer uppercase"
                            >
                              VER RESULTADOS
                            </button>

                            <button
                              type="button"
                              onClick={() => setEventoListaModal(ev)}
                              className="bg-neutral-900 hover:bg-neutral-800 text-[#38bdf8] border border-[#38bdf8]/40 font-wrc text-[9px] font-black py-1 px-2 rounded-lg transition cursor-pointer uppercase"
                            >
                              VER ({cantidadInscriptos})
                            </button>

                            {esAdminEfectivo && (
                              <button
                                type="button"
                                onClick={() => handleToggleArchivarEvento(ev)}
                                className="bg-neutral-800 hover:bg-neutral-700 text-neutral-200 border border-white/15 font-wrc text-[9px] py-1 px-2 rounded-lg transition cursor-pointer"
                              >
                                RESTAURAR
                              </button>
                            )}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                );
              })()}
            </div>
          )
        )}

        {pestanaActiva === 'campeonato' && usuario && (
          <Campeonatos esAdmin={esAdminEfectivo} />
        )}

        {pestanaActiva === 'historia' && (
          <div className="space-y-4 w-full max-w-5xl mx-auto">
            <div className="flex justify-between items-center gap-3">
              <div>
                <h2 className="font-wrc text-xl md:text-2xl text-[#38bdf8] tracking-wide">HISTORIA DEL EQUIPO</h2>
                <p className="text-neutral-300 text-[10px] md:text-[11px] font-wrc">NUESTROS ORÍGENES, TRAYECTORIA Y EVOLUCIÓN EN EL SIMRACING.</p>
              </div>
              {esAdminEfectivo && !editandoConfig && (
                <button
                  onClick={() => setEditandoConfig(true)}
                  className="bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-wrc text-[10px] px-3 py-1.5 rounded-lg transition cursor-pointer font-black shrink-0"
                >
                  ✏️ EDITAR HISTORIA, REDES Y PIE
                </button>
              )}
            </div>

            <div className="bg-neutral-900/65 backdrop-blur-md border border-white/10 rounded-xl p-4 sm:p-6 shadow-xl">
              {!editandoConfig ? (
                <div className="text-neutral-200 text-[11px] md:text-xs leading-relaxed font-sans font-medium whitespace-pre-line space-y-2.5">
                  {config.historia_texto || 'HISTORIA NO DEFINIDA. PUEDES AGREGARLA DESDE EL PANEL DE ADMINISTRACIÓN.'}
                </div>
              ) : (
                <form onSubmit={handleGuardarConfig} className="space-y-3">
                  <div className="space-y-2 border-b border-white/10 pb-3">
                    <p className="text-[10px] text-[#38bdf8] font-wrc">TEXTO DE TEMPORADA / ANIVERSARIO (PIE DE PÁGINA):</p>
                    <div>
                      <label className="block text-[9px] text-neutral-300 mb-1">ETIQUETA / RESUMEN</label>
                      <input
                        type="text"
                        value={config.inicio_badge || ''}
                        onChange={(e) => setConfig({ ...config, inicio_badge: e.target.value })}
                        placeholder={DEFAULT_INICIO_BADGE}
                        className="w-full bg-neutral-950 border border-white/15 rounded-lg px-2.5 py-1.5 text-[11px] text-white outline-none focus:border-[#38bdf8]"
                      />
                    </div>
                  </div>

                  <div className="space-y-2 border-b border-white/10 pb-3">
                    <p className="text-[10px] text-[#38bdf8] font-wrc">LINKS DE REDES SOCIALES:</p>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                      <div>
                        <label className="block text-[9px] text-neutral-300 mb-1">INSTAGRAM</label>
                        <input
                          type="text"
                          value={config.instagram || ''}
                          onChange={(e) => setConfig({ ...config, instagram: e.target.value })}
                          placeholder="https://instagram.com/tu_cuenta"
                          className="w-full bg-neutral-950 border border-white/15 rounded-lg px-2.5 py-1.5 text-[11px] text-white lowercase outline-none focus:border-[#38bdf8]"
                        />
                      </div>
                      <div>
                        <label className="block text-[9px] text-neutral-300 mb-1">TIKTOK</label>
                        <input
                          type="text"
                          value={config.tiktok || ''}
                          onChange={(e) => setConfig({ ...config, tiktok: e.target.value })}
                          placeholder="https://tiktok.com/@tu_cuenta"
                          className="w-full bg-neutral-950 border border-white/15 rounded-lg px-2.5 py-1.5 text-[11px] text-white lowercase outline-none focus:border-[#38bdf8]"
                        />
                      </div>
                      <div>
                        <label className="block text-[9px] text-neutral-300 mb-1">DISCORD</label>
                        <input
                          type="text"
                          value={config.discord || ''}
                          onChange={(e) => setConfig({ ...config, discord: e.target.value })}
                          placeholder="https://discord.gg/tu_invitacion"
                          className="w-full bg-neutral-950 border border-white/15 rounded-lg px-2.5 py-1.5 text-[11px] text-white lowercase outline-none focus:border-[#38bdf8]"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <p className="text-[10px] text-[#38bdf8] font-wrc">TEXTO DE LA HISTORIA:</p>
                    <textarea
                      rows={12}
                      value={config.historia_texto}
                      onChange={(e) => setConfig({ ...config, historia_texto: e.target.value.toUpperCase() })}
                      className="w-full bg-neutral-950 border border-[#38bdf8]/50 rounded-xl p-3 text-[11px] md:text-xs text-white focus:border-[#38bdf8] outline-none font-sans uppercase leading-relaxed"
                    />
                  </div>

                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setEditandoConfig(false)}
                      className="bg-neutral-800 text-neutral-300 font-wrc text-[10px] px-3 py-1.5 rounded-lg cursor-pointer"
                    >
                      CANCELAR
                    </button>
                    <button
                      type="submit"
                      className="bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-wrc text-[10px] font-black px-4 py-1.5 rounded-lg transition shadow cursor-pointer"
                    >
                      💾 GUARDAR CAMBIOS
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}

        {pestanaActiva === 'calendario' && usuario && (
          <div className="space-y-4 w-full max-w-[1360px] mx-auto">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
              <div>
                <h2 className="font-wrc text-xl md:text-2xl text-[#38bdf8] tracking-wide">
                  {subVistaCalendario === 'oficial' ? 'CALENDARIO OFICIAL' : 'CALENDARIO DE CARRERAS Y FECHAS'}
                </h2>
                <p className="text-neutral-300 text-[10px] md:text-xs font-wrc">
                  {subVistaCalendario === 'oficial'
                    ? 'CARGÁS EN HORA ARGENTINA Y CADA PILOTO VE LA HORA AUTOMÁTICA DE SU UBICACIÓN.'
                    : 'NAVEGA POR LOS MESES DEL 2027 EN ADELANTE PARA CUMPLEAÑOS Y FECHAS IMPORTANTES.'}
                </p>
              </div>

              <div className="flex items-center gap-1 bg-neutral-900/85 p-1 rounded-xl border border-white/15">
                <button
                  type="button"
                  onClick={() => setSubVistaCalendario('oficial')}
                  className={`px-3 py-1 rounded-lg font-wrc text-[10px] tracking-wider transition cursor-pointer ${
                    subVistaCalendario === 'oficial'
                      ? 'bg-[#38bdf8] text-slate-950 font-black'
                      : 'text-neutral-300 hover:text-white'
                  }`}
                >
                  🏁 CALENDARIO OFICIAL ({carrerasOficiales.length})
                </button>
                <button
                  type="button"
                  onClick={() => setSubVistaCalendario('mensual')}
                  className={`px-3 py-1 rounded-lg font-wrc text-[10px] tracking-wider transition cursor-pointer ${
                    subVistaCalendario === 'mensual'
                      ? 'bg-[#38bdf8] text-slate-950 font-black'
                      : 'text-neutral-300 hover:text-white'
                  }`}
                >
                  📅 VISTA MENSUAL
                </button>
              </div>
            </div>

            {subVistaCalendario === 'oficial' && (
              <div className="space-y-4">
                {esAdminEfectivo && (
                  <form
                    onSubmit={handleCrearCarreraOficial}
                    className="bg-neutral-900/80 backdrop-blur-md border border-[#38bdf8]/35 rounded-xl p-3.5 shadow-xl space-y-2.5 max-w-5xl"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-wrc text-xs text-[#38bdf8] tracking-wider">
                        ⚙️ AGREGAR CARRERA AL CALENDARIO OFICIAL (ADMIN)
                      </h3>
                      <span className="text-[10px] font-wrc text-sky-200 bg-[#38bdf8]/15 border border-[#38bdf8]/30 px-2.5 py-0.5 rounded-full">
                        BASE OFICIAL: HORA ARGENTINA (UTC-3)
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-2">
                      <input
                        type="text"
                        placeholder="TÍTULO (EJ: PRINCESA DE ASTURIAS)"
                        value={nuevaCarreraOficial.titulo}
                        onChange={(e) =>
                          setNuevaCarreraOficial({ ...nuevaCarreraOficial, titulo: e.target.value.toUpperCase() })
                        }
                        className="bg-neutral-950 border border-white/15 rounded-lg px-2.5 py-1.5 text-[11px] text-white outline-none focus:border-[#38bdf8]"
                        required
                      />
                      <input
                        type="text"
                        placeholder="CAMPEONATO / RALLY"
                        value={nuevaCarreraOficial.subtitulo}
                        onChange={(e) =>
                          setNuevaCarreraOficial({ ...nuevaCarreraOficial, subtitulo: e.target.value.toUpperCase() })
                        }
                        className="bg-neutral-950 border border-white/15 rounded-lg px-2.5 py-1.5 text-[11px] text-white outline-none focus:border-[#38bdf8]"
                      />
                      <select
                        value={nuevaCarreraOficial.pais}
                        onChange={(e) =>
                          setNuevaCarreraOficial({ ...nuevaCarreraOficial, pais: e.target.value })
                        }
                        aria-label="Bandera del campeonato o rally"
                        className="bg-neutral-950 border border-[#38bdf8]/40 rounded-lg px-2.5 py-1.5 text-[11px] text-[#38bdf8] font-wrc outline-none focus:border-[#38bdf8] cursor-pointer"
                      >
                        {PAISES_RALLY_OPCIONES.map((op) => (
                          <option key={op.codigo} value={op.nombre} className="bg-neutral-950 text-white">
                            🏳️ {op.nombre}
                          </option>
                        ))}
                      </select>
                      <input
                        type="date"
                        value={nuevaCarreraOficial.fecha}
                        onChange={(e) =>
                          setNuevaCarreraOficial({ ...nuevaCarreraOficial, fecha: e.target.value })
                        }
                        className="bg-neutral-950 border border-white/15 rounded-lg px-2.5 py-1.5 text-[11px] text-white outline-none focus:border-[#38bdf8]"
                        required
                      />
                      <input
                        type="text"
                        placeholder="HORA ARG (EJ: 11:30)"
                        value={nuevaCarreraOficial.horario}
                        onChange={(e) =>
                          setNuevaCarreraOficial({ ...nuevaCarreraOficial, horario: e.target.value.toUpperCase() })
                        }
                        className="bg-neutral-950 border border-white/15 rounded-lg px-2.5 py-1.5 text-[11px] text-white outline-none focus:border-[#38bdf8]"
                      />
                    </div>

                    <input
                      type="text"
                      placeholder="DESCRIPCIÓN / TRAMO / DETALLES"
                      value={nuevaCarreraOficial.descripcion}
                      onChange={(e) =>
                        setNuevaCarreraOficial({ ...nuevaCarreraOficial, descripcion: e.target.value.toUpperCase() })
                      }
                      className="w-full bg-neutral-950 border border-white/15 rounded-lg px-2.5 py-1.5 text-[11px] text-white outline-none focus:border-[#38bdf8]"
                    />

                    <div>
                      <label className="block text-[9px] text-neutral-300 font-wrc mb-1">
                        MINIATURA DE LA CARRERA
                      </label>
                      <SubirImagen
                        currentUrl={nuevaCarreraOficial.imagen_url}
                        inicial="R"
                        onUpload={(img) =>
                          setNuevaCarreraOficial({ ...nuevaCarreraOficial, imagen_url: normalizarUrlImagen(img) })
                        }
                      />
                    </div>

                    <div className="flex justify-end">
                      <button
                        type="submit"
                        className="bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-wrc text-[10px] font-black px-3.5 py-1.5 rounded-lg transition cursor-pointer"
                      >
                        + PUBLICAR EN CALENDARIO OFICIAL
                      </button>
                    </div>
                  </form>
                )}

                {carrerasOficiales.length === 0 ? (
                  <div className="bg-neutral-900/60 border border-white/10 rounded-xl p-6 text-center font-wrc text-xs text-neutral-400">
                    NO HAY CARRERAS CARGADAS EN EL CALENDARIO OFICIAL TODAVÍA.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {carrerasOficiales.map((carrera) => {
                      const listaCarrera = participacionesOficiales.filter(
                        (p) => String(p.carrera_id) === String(carrera.id)
                      );
                      const yaParticipa = listaCarrera.some(
                        (p) =>
                          String(p.piloto_nombre || '').trim().toUpperCase() ===
                          nombrePilotoActualNormalizado
                      );
                      const infoHora = convertirHorarioDesdeArgentina(
                        carrera.fecha,
                        carrera.horario
                      );
                      const { pais, descripcionLimpia } = extraerPaisYDescripcionCarrera(carrera);

                      return (
                        <article
                          key={carrera.id}
                          className="bg-neutral-950/90 backdrop-blur-md border border-white/15 rounded-xl overflow-hidden shadow-lg flex flex-col justify-between"
                        >
                          <div>
                            <div className="relative h-28 sm:h-32 w-full bg-neutral-900 overflow-hidden border-b border-white/10">
                              <img
                                src={normalizarUrlImagen(carrera.imagen_url) || '/FondoTaller.png'}
                                alt={carrera.titulo}
                                className="w-full h-full object-cover"
                              />
                              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-black/30" />
                              <div className="absolute top-2 left-2 flex items-center gap-1.5 flex-wrap max-w-[92%]">
                                <span className="bg-black/80 border border-white/20 text-white font-wrc text-[9px] px-2 py-0.5 rounded truncate">
                                  {carrera.subtitulo || 'RALLY OFICIAL'}
                                </span>
                                {pais && renderBanderaRally(pais)}
                              </div>
                            </div>

                            <div className="px-3 py-2.5 space-y-1">
                              <div className="flex items-baseline justify-between gap-2">
                                <h3 className="font-wrc text-sm sm:text-base text-white leading-tight truncate">
                                  {carrera.titulo}
                                </h3>
                                <span className="text-[10px] font-mono text-neutral-300 shrink-0">
                                  📅 {carrera.fecha}
                                </span>
                              </div>

                              <div className="flex items-center justify-between gap-2 text-[10px]">
                                <span className="text-neutral-300 font-wrc truncate">
                                  {descripcionLimpia || 'FECHA OFICIAL'}
                                </span>
                                <div className="text-right leading-none shrink-0 font-mono">
                                  <span className="text-[#38bdf8] font-bold">
                                    🕒 {infoHora.horaConvertida}
                                  </span>
                                  {!infoHora.esMismaHora && (
                                    <span className="block text-[8px] text-neutral-400 mt-0.5">
                                      ARG: {infoHora.horaArgentina}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>

                          <div className="px-3 pb-2.5 pt-1 flex flex-wrap items-center justify-between gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleToggleParticipoOficial(carrera)}
                              className={`flex-1 font-wrc text-[10px] font-black py-1 px-2.5 rounded-lg transition cursor-pointer ${
                                yaParticipa
                                  ? 'bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-400/50'
                                  : 'bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950'
                              }`}
                            >
                              {yaParticipa ? '✓ PARTICIPANDO' : 'PARTICIPO'}
                            </button>

                            {esAdminEfectivo && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => abrirEditarCarreraOficial(carrera)}
                                  className="bg-[#38bdf8]/15 hover:bg-[#38bdf8]/30 text-[#38bdf8] border border-[#38bdf8]/40 font-wrc text-[9px] font-black py-1 px-2 rounded-lg transition cursor-pointer"
                                >
                                  EDITAR
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setCarreraParticipantesModal(carrera)}
                                  className="bg-neutral-900 hover:bg-neutral-800 text-[#38bdf8] border border-[#38bdf8]/40 font-wrc text-[9px] font-black py-1 px-2 rounded-lg transition cursor-pointer"
                                >
                                  VER ({listaCarrera.length})
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleEliminarCarreraOficial(carrera.id)}
                                  className="bg-red-600/20 hover:bg-red-600/35 text-red-300 border border-red-500/40 font-wrc text-[9px] py-1 px-2 rounded-lg transition cursor-pointer"
                                >
                                  ✕
                                </button>
                              </>
                            )}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {subVistaCalendario === 'mensual' && (
              <div className="space-y-4 max-w-3xl mx-auto">
                <div className="flex justify-end">
                  <div className="flex items-center gap-1.5 bg-neutral-900/80 border border-[#38bdf8]/40 px-2.5 py-1 rounded-lg shadow-lg">
                    <button
                      onClick={() => cambiarMes(-1)}
                      className="text-[#38bdf8] hover:text-white font-wrc text-[10px] px-2 py-0.5 bg-neutral-950 rounded border border-neutral-800 transition cursor-pointer"
                    >
                      ◀ ANTERIOR
                    </button>
                    <span className="font-wrc text-xs text-white tracking-wider px-1.5 min-w-[95px] text-center">
                      {nombresMeses[fechaActualCalendario.getMonth()]} {fechaActualCalendario.getFullYear()}
                    </span>
                    <button
                      onClick={() => cambiarMes(1)}
                      className="text-[#38bdf8] hover:text-white font-wrc text-[10px] px-2 py-0.5 bg-neutral-950 rounded border border-neutral-800 transition cursor-pointer"
                    >
                      SIGUIENTE ▶
                    </button>
                  </div>
                </div>

                {esAdminEfectivo && (
                  <form onSubmit={handleCrearCalendario} className="bg-neutral-900/75 backdrop-blur-md border border-[#38bdf8]/30 rounded-xl p-3.5 shadow-xl space-y-2">
                    <h3 className="font-wrc text-xs text-[#38bdf8] tracking-wider">⚙️ AGREGAR CUMPLEAÑOS O FECHA IMPORTANTE (ADMIN)</h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                      <input
                        type="text"
                        placeholder="TÍTULO (EJ: CUMPLEAÑOS PILOTO)"
                        value={nuevoCalendario.titulo}
                        onChange={(e) => setNuevoCalendario({ ...nuevoCalendario, titulo: e.target.value.toUpperCase() })}
                        className="bg-neutral-950 border border-white/15 rounded-lg px-2.5 py-1.5 text-[11px] text-white outline-none focus:border-[#38bdf8]"
                        required
                      />
                      <input
                        type="date"
                        value={nuevoCalendario.fecha}
                        onChange={(e) => setNuevoCalendario({ ...nuevoCalendario, fecha: e.target.value })}
                        className="bg-neutral-950 border border-white/15 rounded-lg px-2.5 py-1.5 text-[11px] text-white outline-none focus:border-[#38bdf8]"
                        required
                      />
                      <input
                        type="text"
                        placeholder="DESCRIPCIÓN / DETALLE"
                        value={nuevoCalendario.descripcion}
                        onChange={(e) => setNuevoCalendario({ ...nuevoCalendario, descripcion: e.target.value.toUpperCase() })}
                        className="bg-neutral-950 border border-white/15 rounded-lg px-2.5 py-1.5 text-[11px] text-white outline-none focus:border-[#38bdf8]"
                      />
                    </div>
                    <div className="flex justify-end">
                      <button
                        type="submit"
                        className="bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-wrc text-[10px] font-black px-3.5 py-1.5 rounded-lg transition cursor-pointer"
                      >
                        + GUARDAR FECHA
                      </button>
                    </div>
                  </form>
                )}

                <div className="bg-neutral-900/65 backdrop-blur-md border border-white/10 rounded-xl p-3.5 md:p-4 shadow-2xl space-y-2">
                  <div className="grid grid-cols-7 gap-1 text-center font-wrc text-[#38bdf8] text-[10px] border-b border-white/10 pb-1.5">
                    <span>LUN</span><span>MAR</span><span>MIÉ</span><span>JUE</span><span>VIE</span><span>SÁB</span><span>DOM</span>
                  </div>

                  <div className="grid grid-cols-7 gap-1.5">
                    {obtenerDiasDelMes().map((item, idx) => {
                      if (!item) {
                        return <div key={`empty-${idx}`} className="h-11 md:h-14 rounded-lg bg-black/20 border border-transparent"></div>;
                      }

                      const tieneCarrera = item.eventos.length > 0;

                      return (
                        <div
                          key={item.fecha}
                          onClick={() => {
                            if (tieneCarrera) {
                              setDiaSeleccionadoModal(item.eventos[0]);
                              cargarAsistentesCalendario(item.eventos[0].id);
                            }
                          }}
                          className={`h-11 md:h-14 rounded-lg p-1.5 flex flex-col justify-between transition border relative overflow-hidden ${
                            tieneCarrera
                              ? 'bg-[#38bdf8]/15 border-[#38bdf8]/60 shadow-[0_0_10px_rgba(56,189,248,0.22)] cursor-pointer hover:bg-[#38bdf8]/25'
                              : 'bg-neutral-950/40 border-white/5 hover:border-white/20'
                          }`}
                        >
                          <span className={`font-wrc text-[11px] md:text-xs leading-none ${tieneCarrera ? 'text-[#38bdf8] font-black' : 'text-neutral-400'}`}>
                            {item.dia}
                          </span>

                          {tieneCarrera && (
                            <div className="flex items-center gap-0.5 text-[8px] font-wrc text-sky-200 uppercase bg-[#38bdf8]/20 px-1 py-0.5 rounded border border-[#38bdf8]/35 truncate leading-none">
                              <span>🎉</span>
                              <span className="truncate">{item.eventos[0].titulo}</span>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {esAdminEfectivo && calendario.length > 0 && (
                  <div className="bg-neutral-900/60 border border-white/10 rounded-xl p-3 space-y-1.5">
                    <h3 className="font-wrc text-[11px] text-[#38bdf8]">FECHAS CARGADAS EN CALENDARIO MENSUAL</h3>
                    <div className="divide-y divide-white/10">
                      {calendario.map((c) => (
                        <div key={c.id} className="py-1.5 flex justify-between items-center gap-2 text-[11px]">
                          <div className="truncate">
                            <span className="text-[#38bdf8] font-mono mr-2">{c.fecha}</span>
                            <span className="font-bold text-white">{c.titulo}</span>
                            {c.descripcion && <span className="text-neutral-400 ml-2 text-[10px]">— {c.descripcion}</span>}
                          </div>
                          <button
                            onClick={() => handleEliminarCalendario(c.id)}
                            className="text-red-400 hover:text-red-300 bg-red-500/10 border border-red-500/30 px-2 py-0.5 rounded text-[10px] cursor-pointer shrink-0"
                          >
                            ELIMINAR
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {pestanaActiva === 'livetiming' && usuario && (
          <LiveTiming />
        )}

        {pestanaActiva === 'eventos' && usuario && (
          <div className="space-y-4 w-full max-w-[1360px] mx-auto">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
              <div>
                <h2 className="font-wrc text-xl md:text-2xl text-[#38bdf8] tracking-wide">INSCRIPCIONES Y CAMPEONATOS</h2>
                <p className="text-neutral-300 text-[10px] md:text-xs font-wrc">FECHAS ACTIVAS CON MINIATURA, HORA AUTOMÁTICA Y ARCHIVO ORDENADO POR CAMPEONATO.</p>
              </div>

              <div className="flex items-center gap-1.5 bg-neutral-900/80 p-1 rounded-xl border border-white/15">
                <button
                  type="button"
                  onClick={() => setSubVistaEventos('activos')}
                  className={`px-3 py-1.5 rounded-lg font-wrc text-[10px] tracking-wider transition cursor-pointer ${
                    subVistaEventos === 'activos'
                      ? 'bg-[#38bdf8] text-slate-950 font-black'
                      : 'text-neutral-300 hover:text-white'
                  }`}
                >
                  EVENTOS ACTIVOS ({eventosActivos.length})
                </button>
                <button
                  type="button"
                  onClick={() => setSubVistaEventos('historial')}
                  className={`px-3 py-1.5 rounded-lg font-wrc text-[10px] tracking-wider transition cursor-pointer ${
                    subVistaEventos === 'historial'
                      ? 'bg-[#38bdf8] text-slate-950 font-black'
                      : 'text-neutral-300 hover:text-white'
                  }`}
                >
                  ARCHIVO / HISTORIAL ({eventosArchivados.length})
                </button>
              </div>
            </div>

            {esAdminEfectivo && (
              <form onSubmit={handleCrearEvento} className="bg-neutral-900/80 backdrop-blur-md border border-[#38bdf8]/35 rounded-xl p-3.5 shadow-xl space-y-2.5 max-w-5xl">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-wrc text-xs text-[#38bdf8] tracking-wider">⚙️ CREAR NUEVO EVENTO (ADMIN)</h3>
                  <span className="text-[10px] font-wrc text-sky-200 bg-[#38bdf8]/15 border border-[#38bdf8]/30 px-2.5 py-0.5 rounded-full">
                    BASE OFICIAL: HORA ARGENTINA (UTC-3)
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-2">
                  <input
                    type="text"
                    placeholder="TÍTULO DEL EVENTO"
                    value={nuevoEvento.titulo}
                    onChange={(e) => setNuevoEvento({ ...nuevoEvento, titulo: e.target.value.toUpperCase() })}
                    className="bg-neutral-950 border border-white/15 rounded-lg px-2.5 py-1.5 text-[11px] text-white outline-none focus:border-[#38bdf8]"
                    required
                  />
                  <select
                    value={nuevoEvento.pais}
                    onChange={(e) => setNuevoEvento({ ...nuevoEvento, pais: e.target.value })}
                    aria-label="Bandera o país del evento"
                    className="bg-neutral-950 border border-[#38bdf8]/40 rounded-lg px-2.5 py-1.5 text-[11px] text-[#38bdf8] font-wrc outline-none focus:border-[#38bdf8] cursor-pointer"
                  >
                    {PAISES_RALLY_OPCIONES.map((op) => (
                      <option key={op.codigo} value={op.nombre} className="bg-neutral-950 text-white">
                        🏳️ {op.nombre}
                      </option>
                    ))}
                  </select>
                  <input
                    type="date"
                    value={nuevoEvento.fecha}
                    onChange={(e) => setNuevoEvento({ ...nuevoEvento, fecha: e.target.value })}
                    className="bg-neutral-950 border border-white/15 rounded-lg px-2.5 py-1.5 text-[11px] text-white outline-none focus:border-[#38bdf8]"
                    required
                  />
                  <input
                    type="text"
                    placeholder="HORARIO (EJ: 21:00 HS)"
                    value={nuevoEvento.horario}
                    onChange={(e) => setNuevoEvento({ ...nuevoEvento, horario: e.target.value.toUpperCase() })}
                    className="bg-neutral-950 border border-white/15 rounded-lg px-2.5 py-1.5 text-[11px] text-white outline-none focus:border-[#38bdf8]"
                  />
                  <select
                    value={nuevoEvento.campeonato_id}
                    onChange={(e) => setNuevoEvento({ ...nuevoEvento, campeonato_id: e.target.value, numero_fecha: 1 })}
                    className="bg-neutral-950 border border-white/15 rounded-lg px-2.5 py-1.5 text-[11px] text-white outline-none focus:border-[#38bdf8]"
                  >
                    <option value="">SIN CAMPEONATO VINCULADO</option>
                    {campeonatosDisponibles.map((camp) => (
                      <option key={camp.id} value={camp.id}>{camp.nombre}</option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                  <input
                    type="text"
                    placeholder="CATEGORÍAS (EJ: RC2, AYGO CUP)"
                    value={nuevoEvento.categorias}
                    onChange={(e) => setNuevoEvento({ ...nuevoEvento, categorias: e.target.value.toUpperCase() })}
                    className="bg-neutral-950 border border-white/15 rounded-lg px-2.5 py-1.5 text-[11px] text-white outline-none focus:border-[#38bdf8]"
                  />
                  <input
                    type="text"
                    placeholder="MODELOS DE AUTOS"
                    value={nuevoEvento.modelos_autos}
                    onChange={(e) => setNuevoEvento({ ...nuevoEvento, modelos_autos: e.target.value.toUpperCase() })}
                    className="bg-neutral-950 border border-white/15 rounded-lg px-2.5 py-1.5 text-[11px] text-white outline-none focus:border-[#38bdf8]"
                  />
                  {nuevoEvento.campeonato_id && (
                    <input
                      type="number"
                      min="1"
                      max="30"
                      placeholder="N° FECHA (EJ: 1)"
                      value={nuevoEvento.numero_fecha}
                      onChange={(e) => setNuevoEvento({ ...nuevoEvento, numero_fecha: e.target.value })}
                      className="bg-neutral-950 border border-[#38bdf8]/40 rounded-lg px-2.5 py-1.5 text-[11px] text-white outline-none focus:border-[#38bdf8]"
                    />
                  )}
                </div>

                <div>
                  <label className="block text-[9px] text-neutral-300 font-wrc mb-1">
                    MINIATURA DEL EVENTO
                  </label>
                  <SubirImagen
                    currentUrl={nuevoEvento.imagen_url}
                    inicial="E"
                    onUpload={(img) => {
                      const url = normalizarUrlImagen(img);
                      setNuevoEvento((prev) => ({ ...prev, imagen_url: url }));
                    }}
                  />
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-wrc text-[10px] font-black px-4 py-1.5 rounded-lg transition cursor-pointer"
                  >
                    + PUBLICAR EVENTO
                  </button>
                </div>
              </form>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 bg-neutral-900/50 border border-white/10 rounded-xl px-3.5 py-2 max-w-5xl">
              <span className="text-[10px] font-wrc text-neutral-300">
                {subVistaEventos === 'activos' ? 'FECHAS DISPONIBLES PARA INSCRIBIRSE' : 'FECHAS ARCHIVADAS PARA CONSULTAR HISTORIAL'}
              </span>
              <select
                value={filtroCampeonatoEvento}
                onChange={(e) => setFiltroCampeonatoEvento(e.target.value)}
                className="bg-neutral-950 border border-[#38bdf8]/40 text-[#38bdf8] text-[10px] font-wrc rounded-lg px-2.5 py-1 outline-none cursor-pointer"
              >
                <option value="TODOS">CAMPEONATO: TODOS</option>
                <option value="SIN_CAMPEONATO">EVENTOS SUELTOS</option>
                {campeonatosDisponibles.map((camp) => (
                  <option key={camp.id} value={camp.id}>{camp.nombre}</option>
                ))}
              </select>
            </div>

            {eventosFiltrados.length === 0 ? (
              <div className="bg-neutral-900/50 border border-white/10 rounded-xl p-6 text-center text-neutral-400 font-wrc text-xs">
                {subVistaEventos === 'activos'
                  ? 'NO HAY EVENTOS ACTIVOS EN ESTE FILTRO.'
                  : 'NO HAY EVENTOS ARCHIVADOS EN ESTE FILTRO.'}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {eventosFiltrados.map((ev) => {
                  const cantidadInscriptos = inscripciones.filter(
                    (ins) => String(ins.evento_id) === String(ev.id)
                  ).length;
                  const nombreCamp = obtenerNombreCampeonato(ev.campeonato_id);
                  const estaArchivado = Number(ev.archivado) === 1;
                  const infoHora = convertirHorarioDesdeArgentina(ev.fecha, ev.horario);
                  const paisEvento = extraerPaisEvento(ev);
                  const etiquetaInsignia = nombreCamp
                    ? `${nombreCamp}${ev.numero_fecha ? ` • F${ev.numero_fecha}` : ''}`
                    : 'EVENTO OFICIAL';

                  return (
                    <article
                      key={ev.id}
                      className="bg-neutral-950/90 backdrop-blur-md border border-white/15 rounded-xl overflow-hidden shadow-lg flex flex-col justify-between"
                    >
                      <div>
                        <div className="relative h-28 sm:h-32 w-full bg-neutral-900 overflow-hidden border-b border-white/10">
                          <img
                            src={obtenerImagenEvento(ev, imagenesEventosLocales)}
                            alt={ev.titulo}
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-black/30" />
                          <div className="absolute top-2 left-2 flex items-center gap-1.5 flex-wrap max-w-[92%]">
                            <span className="bg-black/80 border border-white/20 text-white font-wrc text-[9px] px-2 py-0.5 rounded truncate">
                              {etiquetaInsignia}
                            </span>
                            {paisEvento && renderBanderaRally(paisEvento)}
                          </div>
                        </div>

                        <div className="px-3 py-2.5 space-y-1">
                          <div className="flex items-baseline justify-between gap-2">
                            <h3 className="font-wrc text-sm sm:text-base text-white leading-tight truncate">
                              {ev.titulo}
                            </h3>
                            <span className="text-[10px] font-mono text-neutral-300 shrink-0">
                              📅 {ev.fecha}
                            </span>
                          </div>

                          <div className="flex items-center justify-between gap-2 text-[10px]">
                            <span className="text-neutral-300 font-wrc truncate">
                              CAT: {ev.categorias || 'GENERAL'}
                            </span>
                            <div className="text-right leading-none shrink-0 font-mono">
                              <span className="text-[#38bdf8] font-bold">
                                🕒 {infoHora.horaConvertida}
                              </span>
                              {!infoHora.esMismaHora && (
                                <span className="block text-[8px] text-neutral-400 mt-0.5">
                                  ARG: {infoHora.horaArgentina}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="px-3 pb-2.5 pt-1 flex flex-wrap items-center justify-between gap-1.5">
                        {!estaArchivado && (
                          <button
                            type="button"
                            onClick={() => abrirModalEvento(ev)}
                            className="flex-1 bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-wrc text-[10px] font-black py-1 px-2.5 rounded-lg transition cursor-pointer uppercase"
                          >
                            INSCRIBIRSE
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => setEventoListaModal(ev)}
                          className="bg-neutral-900 hover:bg-neutral-800 text-[#38bdf8] border border-[#38bdf8]/40 font-wrc text-[9px] font-black py-1 px-2 rounded-lg transition cursor-pointer uppercase"
                        >
                          VER ({cantidadInscriptos})
                        </button>

                        <button
                          type="button"
                          onClick={() => setEventoHistorialModal(ev)}
                          className="bg-neutral-900 hover:bg-neutral-800 text-sky-200 border border-white/20 font-wrc text-[9px] font-black py-1 px-2 rounded-lg transition cursor-pointer uppercase"
                        >
                          TIEMPOS
                        </button>

                        {esAdminEfectivo && (
                          <>
                            <button
                              type="button"
                              onClick={() => abrirEditarEvento(ev)}
                              className="bg-[#38bdf8]/15 hover:bg-[#38bdf8]/30 text-[#38bdf8] border border-[#38bdf8]/40 font-wrc text-[9px] font-black py-1 px-2 rounded-lg transition cursor-pointer"
                            >
                              EDITAR
                            </button>
                            {!estaArchivado && (
                              <button
                                type="button"
                                onClick={() => handleFinalizarEvento(ev)}
                                className="bg-emerald-500/20 hover:bg-emerald-500/35 text-emerald-300 border border-emerald-400/40 font-wrc text-[9px] font-black py-1 px-2 rounded-lg transition cursor-pointer"
                              >
                                🏁 FINALIZAR EVENTO
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleToggleArchivarEvento(ev)}
                              className="bg-neutral-800 hover:bg-neutral-700 text-neutral-200 border border-white/15 font-wrc text-[9px] py-1 px-2 rounded-lg transition cursor-pointer"
                            >
                              {estaArchivado ? 'RESTAURAR' : 'ARCHIVAR'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleEliminarEvento(ev.id)}
                              className="bg-red-600/20 hover:bg-red-600/35 text-red-300 border border-red-500/40 font-wrc text-[9px] py-1 px-2 rounded-lg transition cursor-pointer"
                            >
                              ✕
                            </button>
                          </>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {pestanaActiva === 'fama' && (
          <div className="space-y-5 max-w-4xl mx-auto">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
              <div>
                <h2 className="font-wrc text-xl md:text-2xl text-[#38bdf8] tracking-wide">
                  SALÓN DE LA FAMA - PODIO DE CAMPEONES
                </h2>
                <p className="text-neutral-200 text-[10px] md:text-xs font-wrc mt-0.5 uppercase">
                  LOS PILOTOS CON MÁS TÍTULOS OFICIALES EN LA HISTORIA DE ESPÍNDOLA COMPETICIÓN.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    descargarImagenSalonFama({
                      hallFama,
                      totalTitulos: totalCampeonatosEquipo,
                      obtenerFoto: obtenerFotoFama,
                      formato: '16:9'
                    })
                  }
                  disabled={hallFama.length === 0}
                  className="bg-neutral-900/90 hover:bg-neutral-800 text-[#38bdf8] border border-[#38bdf8]/50 font-wrc text-[10px] md:text-xs px-3 py-2 rounded-xl transition cursor-pointer disabled:opacity-40"
                >
                  📥 DESCARGAR 16:9
                </button>

                <button
                  type="button"
                  onClick={() =>
                    descargarImagenSalonFama({
                      hallFama,
                      totalTitulos: totalCampeonatosEquipo,
                      obtenerFoto: obtenerFotoFama,
                      formato: '9:16'
                    })
                  }
                  disabled={hallFama.length === 0}
                  className="bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-wrc font-black text-[10px] md:text-xs px-3 py-2 rounded-xl transition cursor-pointer disabled:opacity-40"
                >
                  📱 DESCARGAR 9:16
                </button>

                <div className="bg-black/65 backdrop-blur-md border border-[#38bdf8]/40 px-3 py-1.5 rounded-xl flex items-center gap-2.5 shadow-xl">
                  <div className="w-7 h-7 rounded-lg bg-[#38bdf8]/15 border border-[#38bdf8]/30 flex items-center justify-center text-sm">
                    🏆
                  </div>
                  <div>
                    <span className="block text-[9px] font-wrc text-neutral-400 uppercase tracking-widest">
                      CAMPEONATOS EN TOTAL
                    </span>
                    <span className="font-wrc text-base md:text-lg text-[#38bdf8] leading-none">
                      {totalCampeonatosEquipo} TÍTULOS
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {esAdminEfectivo && (
              <form onSubmit={handleGuardarPilotoFama} className="bg-neutral-900/75 backdrop-blur-md border border-[#38bdf8]/30 rounded-xl p-3.5 shadow-xl space-y-2.5">
                <h3 className="font-wrc text-xs text-[#38bdf8] tracking-wider">
                  ⚙️ {editandoId !== null ? 'EDITAR PILOTO DEL SALÓN DE LA FAMA' : 'AGREGAR PILOTO AL SALÓN DE LA FAMA'} (ADMIN)
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                  <input
                    type="text"
                    placeholder="NOMBRE"
                    value={nuevoPilotoFama.nombre}
                    onChange={(e) => setNuevoPilotoFama({ ...nuevoPilotoFama, nombre: e.target.value.toUpperCase() })}
                    className="bg-neutral-950 border border-white/15 rounded-lg px-2.5 py-1.5 text-[11px] text-white outline-none focus:border-[#38bdf8]"
                    required
                  />
                  <input
                    type="text"
                    placeholder="NACIONALIDAD"
                    value={nuevoPilotoFama.nacionalidad}
                    onChange={(e) => setNuevoPilotoFama({ ...nuevoPilotoFama, nacionalidad: e.target.value.toUpperCase() })}
                    className="bg-neutral-950 border border-white/15 rounded-lg px-2.5 py-1.5 text-[11px] text-white outline-none focus:border-[#38bdf8]"
                  />
                  <input
                    type="number"
                    placeholder="TÍTULOS"
                    value={nuevoPilotoFama.campeonatos}
                    onChange={(e) => setNuevoPilotoFama({ ...nuevoPilotoFama, campeonatos: e.target.value })}
                    className="bg-neutral-950 border border-white/15 rounded-lg px-2.5 py-1.5 text-[11px] text-white outline-none focus:border-[#38bdf8]"
                    required
                  />
                </div>
                <SubirImagen
                  currentUrl={nuevoPilotoFama.foto}
                  inicial={(nuevoPilotoFama.nombre || 'E').charAt(0).toUpperCase()}
                  onUpload={(base64) => setNuevoPilotoFama({ ...nuevoPilotoFama, foto: normalizarUrlImagen(base64) })}
                />
                <div className="flex justify-end gap-2">
                  {editandoId !== null && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditandoId(null);
                        setNuevoPilotoFama({ nombre: '', nacionalidad: 'ARGENTINA', campeonatos: '', foto: '' });
                      }}
                      className="bg-neutral-800 text-neutral-300 font-wrc text-[10px] px-3 py-1 rounded-lg cursor-pointer"
                    >
                      CANCELAR
                    </button>
                  )}
                  <button
                    type="submit"
                    className="bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-wrc text-[10px] font-black px-3.5 py-1.5 rounded-lg transition cursor-pointer"
                  >
                    {editandoId !== null ? 'GUARDAR CAMBIOS' : '+ AGREGAR AL SALÓN'}
                  </button>
                </div>
              </form>
            )}

            {hallFama.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 items-center pt-4 pb-1">
                {hallFama[1] && (
                  <div className="order-2 md:order-1 relative bg-black/70 backdrop-blur-md border border-neutral-400/50 rounded-xl p-3.5 text-center shadow-xl flex flex-col items-center justify-between">
                    <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 bg-neutral-200 text-slate-950 font-wrc text-[9px] px-2.5 py-0.5 rounded-full shadow tracking-wider flex items-center gap-1 whitespace-nowrap">
                      <span>🥈</span> 2º PUESTO
                    </div>
                    <div className="w-14 h-14 rounded-full overflow-hidden border-2 border-neutral-300 mt-2.5 mb-1.5 shadow bg-neutral-900">
                      <img src={obtenerFotoFama(hallFama[1])} alt={hallFama[1].nombre} className="w-full h-full object-cover" />
                    </div>
                    <div className="space-y-0.5">
                      <h3 className="font-wrc text-base md:text-lg text-white tracking-wide leading-tight">{hallFama[1].nombre}</h3>
                      <p className="text-neutral-300 text-[10px] font-wrc uppercase">{obtenerBanderaPais(hallFama[1].nacionalidad)}</p>
                    </div>
                    <div className="mt-2 bg-white/5 border border-white/15 rounded-lg px-3 py-1 font-wrc text-[11px] tracking-wider text-neutral-200">
                      TÍTULOS: <span className="text-white text-xs ml-1">{hallFama[1].campeonatos}</span> 🏆
                    </div>
                    {esAdminEfectivo && (
                      <div className="mt-2 flex gap-1.5">
                        <button
                          onClick={() => handleEditarPilotoFama(hallFama[1])}
                          className="text-[9px] bg-[#38bdf8]/20 text-sky-300 border border-[#38bdf8]/40 px-2 py-0.5 rounded cursor-pointer"
                        >
                          EDITAR
                        </button>
                        <button
                          onClick={() => handleEliminarPilotoFama(hallFama[1].id)}
                          className="text-[9px] bg-red-500/20 text-red-300 border border-red-500/40 px-2 py-0.5 rounded cursor-pointer"
                        >
                          BORRAR
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {hallFama[0] && (
                  <div className="order-1 md:order-2 relative bg-gradient-to-b from-[#38bdf8]/20 via-black/80 to-black/85 backdrop-blur-md border-2 border-[#38bdf8] rounded-xl p-4 text-center shadow-[0_0_25px_rgba(56,189,248,0.22)] flex flex-col items-center justify-between md:-translate-y-2">
                    <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 bg-[#38bdf8] text-slate-950 font-wrc text-[10px] px-3 py-0.5 rounded-full shadow tracking-wider flex items-center gap-1 whitespace-nowrap">
                      <span>🥇</span> 1º PUESTO
                    </div>
                    <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-[#38bdf8] mt-2.5 mb-1.5 shadow-[0_0_12px_rgba(56,189,248,0.35)] bg-neutral-900">
                      <img src={obtenerFotoFama(hallFama[0])} alt={hallFama[0].nombre} className="w-full h-full object-cover" />
                    </div>
                    <div className="space-y-0.5">
                      <h3 className="font-wrc text-lg md:text-xl text-[#38bdf8] tracking-wide leading-tight">{hallFama[0].nombre}</h3>
                      <p className="text-neutral-200 text-[10px] font-wrc uppercase">{obtenerBanderaPais(hallFama[0].nacionalidad)}</p>
                    </div>
                    <div className="mt-2 bg-[#38bdf8]/15 border border-[#38bdf8]/50 rounded-lg px-3.5 py-1 font-wrc text-xs tracking-wider text-sky-200">
                      TÍTULOS ABSOLUTOS: <span className="text-[#38bdf8] text-sm ml-1">{hallFama[0].campeonatos}</span> 🏆
                    </div>
                    {esAdminEfectivo && (
                      <div className="mt-2 flex gap-1.5">
                        <button
                          onClick={() => handleEditarPilotoFama(hallFama[0])}
                          className="text-[9px] bg-[#38bdf8]/20 text-sky-300 border border-[#38bdf8]/40 px-2 py-0.5 rounded cursor-pointer"
                        >
                          EDITAR
                        </button>
                        <button
                          onClick={() => handleEliminarPilotoFama(hallFama[0].id)}
                          className="text-[9px] bg-red-500/20 text-red-300 border border-red-500/40 px-2 py-0.5 rounded cursor-pointer"
                        >
                          BORRAR
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {hallFama[2] && (
                  <div className="order-3 relative bg-black/70 backdrop-blur-md border border-sky-700/60 rounded-xl p-3.5 text-center shadow-xl flex flex-col items-center justify-between">
                    <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 bg-sky-700 text-white font-wrc text-[9px] px-2.5 py-0.5 rounded-full shadow tracking-wider flex items-center gap-1 whitespace-nowrap">
                      <span>🥉</span> 3º PUESTO
                    </div>
                    <div className="w-14 h-14 rounded-full overflow-hidden border-2 border-sky-500 mt-2.5 mb-1.5 shadow bg-neutral-900">
                      <img src={obtenerFotoFama(hallFama[2])} alt={hallFama[2].nombre} className="w-full h-full object-cover" />
                    </div>
                    <div className="space-y-0.5">
                      <h3 className="font-wrc text-base md:text-lg text-white tracking-wide leading-tight">{hallFama[2].nombre}</h3>
                      <p className="text-neutral-300 text-[10px] font-wrc uppercase">{obtenerBanderaPais(hallFama[2].nacionalidad)}</p>
                    </div>
                    <div className="mt-2 bg-white/5 border border-sky-700/40 rounded-lg px-3 py-1 font-wrc text-[11px] tracking-wider text-neutral-200">
                      TÍTULOS: <span className="text-sky-300 text-xs ml-1">{hallFama[2].campeonatos}</span> 🏆
                    </div>
                    {esAdminEfectivo && (
                      <div className="mt-2 flex gap-1.5">
                        <button
                          onClick={() => handleEditarPilotoFama(hallFama[2])}
                          className="text-[9px] bg-[#38bdf8]/20 text-sky-300 border border-[#38bdf8]/40 px-2 py-0.5 rounded cursor-pointer"
                        >
                          EDITAR
                        </button>
                        <button
                          onClick={() => handleEliminarPilotoFama(hallFama[2].id)}
                          className="text-[9px] bg-red-500/20 text-red-300 border border-red-500/40 px-2 py-0.5 rounded cursor-pointer"
                        >
                          BORRAR
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {restoPilotos.length > 0 && (
              <div className="bg-black/70 backdrop-blur-md border border-white/10 rounded-xl overflow-hidden shadow-xl">
                <div className="px-4 py-2 bg-white/5 border-b border-white/10 flex justify-between items-center">
                  <h3 className="font-wrc text-xs text-[#38bdf8] tracking-wider">RANKING COMPLETO DEL SALÓN DE LA FAMA</h3>
                  <span className="text-[10px] text-neutral-400 font-mono">{hallFama.length} PILOTOS</span>
                </div>
                <div className="divide-y divide-white/10">
                  {restoPilotos.map((piloto, idx) => (
                    <div key={piloto.id || idx} className="px-4 py-2 flex flex-wrap justify-between items-center gap-2 hover:bg-white/5 transition">
                      <div className="flex items-center gap-2.5">
                        <span className="font-wrc text-[#38bdf8] text-xs w-6 text-center">#{idx + 4}</span>
                        <img
                          src={obtenerFotoFama(piloto)}
                          alt={piloto.nombre}
                          className="w-7 h-7 rounded-full object-cover border border-white/20 bg-neutral-900"
                        />
                        <div className="leading-tight">
                          <p className="font-wrc text-xs md:text-sm text-white">{piloto.nombre}</p>
                          <span className="text-[9px] text-neutral-400">{obtenerBanderaPais(piloto.nacionalidad)}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <span className="font-mono text-[11px] text-sky-300 font-bold">
                          {piloto.campeonatos} TÍTULOS 🏆
                        </span>
                        {esAdminEfectivo && (
                          <div className="flex gap-1">
                            <button
                              onClick={() => handleEditarPilotoFama(piloto)}
                              className="text-[9px] bg-[#38bdf8]/20 text-sky-300 border border-[#38bdf8]/40 px-2 py-0.5 rounded cursor-pointer"
                            >
                              EDITAR
                            </button>
                            <button
                              onClick={() => handleEliminarPilotoFama(piloto.id)}
                              className="text-[9px] bg-red-500/20 text-red-300 border border-red-500/40 px-2 py-0.5 rounded cursor-pointer"
                            >
                              BORRAR
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {pestanaActiva === 'miembros' && (
          <div className="space-y-6 max-w-4xl mx-auto">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-wrc text-xl md:text-2xl text-[#38bdf8] tracking-wide">PILOTOS Y MIEMBROS</h2>
                <p className="text-neutral-300 text-[10px] md:text-[11px] font-wrc">PILOTOS OFICIALES DE ESPÍNDOLA COMPETICIÓN Y PILOTOS INVITADOS ORDENADOS POR NACIONALIDAD.</p>
              </div>
              {esAdminEfectivo && (
                <span className="text-[10px] font-wrc px-3 py-1 rounded-full bg-[#38bdf8]/15 border border-[#38bdf8]/40 text-[#38bdf8]">
                  ⚙️ VISTA ADMIN ACTIVA • {miembros.length} REGISTRADOS
                </span>
              )}
            </div>

            {miembros.length === 0 ? (
              <p className="text-neutral-400 text-center py-6 font-wrc text-xs">NO HAY MIEMBROS REGISTRADOS TODAVÍA.</p>
            ) : (
              <>
                <div className="space-y-3">
                  <div className="flex items-center justify-between border-b border-[#38bdf8]/30 pb-1.5">
                    <h3 className="font-wrc text-base md:text-lg text-[#38bdf8] tracking-wide">
                      🏁 PILOTOS OFICIALES — ESPÍNDOLA COMPETICIÓN
                    </h3>
                    <span className="text-[10px] font-mono text-sky-300">{pilotosOficiales.length} PILOTOS</span>
                  </div>

                  {pilotosOficiales.length === 0 ? (
                    <p className="text-neutral-400 text-center py-3 font-wrc text-xs bg-neutral-900/40 rounded-xl border border-white/5">
                      NO HAY PILOTOS OFICIALES ASIGNADOS TODAVÍA.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {pilotosOficiales.map((m) => renderTarjetaMiembro(m, true))}
                    </div>
                  )}
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between border-b border-white/15 pb-1.5">
                    <h3 className="font-wrc text-base md:text-lg text-white tracking-wide">
                      👥 PILOTOS INVITADOS
                    </h3>
                    <span className="text-[10px] font-mono text-neutral-400">{pilotosInvitados.length} PILOTOS</span>
                  </div>

                  {pilotosInvitados.length === 0 ? (
                    <p className="text-neutral-400 text-center py-3 font-wrc text-xs bg-neutral-900/40 rounded-xl border border-white/5">
                      NO HAY PILOTOS INVITADOS REGISTRADOS TODAVÍA.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {pilotosInvitados.map((m) => renderTarjetaMiembro(m, false))}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        )}

        {pestanaActiva === 'perfil' && usuario && (
          <div className="max-w-md mx-auto bg-neutral-900/60 backdrop-blur-md border border-white/10 rounded-2xl p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-wrc text-xl text-[#38bdf8]">MI PERFIL DE PILOTO</h2>
              {esAdmin && (
                <span className="text-[10px] font-wrc px-2.5 py-0.5 rounded-full border border-[#38bdf8]/40 bg-[#38bdf8]/15 text-[#38bdf8]">
                  {vistaAdminActiva ? 'MODO ADMIN' : 'MODO PILOTO'}
                </span>
              )}
            </div>

            <div className="flex items-center gap-3 border-b border-white/10 pb-3">
              <div className="w-14 h-14 rounded-full bg-neutral-800 border-2 border-[#38bdf8] overflow-hidden flex items-center justify-center font-wrc text-[#38bdf8] text-lg flex-shrink-0">
                {perfil?.avatar_url ? (
                  <img
                    src={perfil.avatar_url}
                    alt=""
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                      if (e.currentTarget.nextSibling) {
                        e.currentTarget.nextSibling.style.display = 'flex';
                      }
                    }}
                    className="w-full h-full object-cover"
                  />
                ) : null}
                <span
                  style={{ display: perfil?.avatar_url ? 'none' : 'flex' }}
                  className="w-full h-full items-center justify-center"
                >
                  {inicialUsuario}
                </span>
              </div>
              <div className="overflow-hidden">
                <h3 className="font-wrc text-lg text-white truncate">{(perfil?.nombre_piloto || usuario.email.split('@')[0]).toUpperCase()}</h3>
                <p className="text-neutral-400 text-[10px] font-wrc uppercase truncate">{usuario.email}</p>
              </div>
            </div>

            <div className="space-y-2 pt-1">
              <button
                onClick={() => setMostrarPerfilModal(true)}
                className="w-full bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-wrc text-xs font-black uppercase py-2 rounded-xl transition shadow cursor-pointer"
              >
                EDITAR DATOS PERSONALES
              </button>

              {esAdmin && (
                <button
                  onClick={() => setVistaAdminActiva(!vistaAdminActiva)}
                  className={`w-full font-wrc text-xs font-black uppercase py-2 rounded-xl transition shadow cursor-pointer border ${
                    vistaAdminActiva
                      ? 'bg-neutral-900 hover:bg-neutral-800 text-[#38bdf8] border-[#38bdf8]/50'
                      : 'bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 border-[#38bdf8]'
                  }`}
                >
                  {vistaAdminActiva ? '👁️ CAMBIAR A VISTA PILOTO' : '⚙️ CAMBIAR A VISTA ADMIN'}
                </button>
              )}
            </div>
          </div>
        )}

      </main>

      <footer className="relative z-40 w-full bg-gradient-to-b from-transparent via-black/75 to-[#060606] mt-28 md:mt-36 pt-24 pb-6 normal-case">
        <div className="max-w-6xl mx-auto px-6 space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
            <div className="md:col-span-6 space-y-3">
              <img
                src="/logo.svg"
                alt="Logo Espíndola Competición"
                onError={(e) => { e.target.src = 'https://files.catbox.moe/f3xmld.png'; }}
                className="h-8 w-auto object-contain opacity-95"
              />
              <p className="text-xs font-wrc tracking-widest text-[#38bdf8] uppercase">
                {config.inicio_badge || DEFAULT_INICIO_BADGE}
              </p>
              <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed max-w-md font-normal">
                {DEFAULT_FOOTER_TEXTO}
              </p>

              <div className="pt-1">
                {renderIconosRedes()}
              </div>
            </div>

            <div className="md:col-span-6 space-y-5">
              <div className="space-y-2.5">
                <h4 className="font-wrc text-xs tracking-widest text-[#38bdf8]">ENLACES Y SECCIONES</h4>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-2 text-xs font-medium">
                  {[
                    { id: 'inicio', label: 'Inicio' },
                    { id: 'historia', label: 'Historia' },
                    { id: 'eventos', label: 'Eventos' },
                    { id: 'livetiming', label: 'LiveTiming' },
                    { id: 'resultados', label: 'Resultados' },
                    { id: 'calendario', label: 'Calendario' },
                    { id: 'campeonato', label: 'Puntos Campeonatos' },
                    { id: 'fama', label: 'Salón de la Fama' },
                    { id: 'miembros', label: 'Miembros' }
                  ].map((link) => (
                    <button
                      key={link.id}
                      type="button"
                      onClick={() => irAPestana(link.id)}
                      className="text-left text-neutral-300 hover:text-[#38bdf8] transition cursor-pointer"
                    >
                      {link.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2 pt-3 border-t border-white/10">
                <h4 className="font-wrc text-xs tracking-widest text-[#38bdf8]">SPONSORS</h4>
                <img
                  src="/sponsor.svg"
                  alt="Sponsors Espíndola Competición"
                  className="h-12 sm:h-16 md:h-20 w-auto max-w-full object-contain opacity-95 hover:opacity-100 transition"
                />
              </div>
            </div>
          </div>

          <div className="border-t border-white/10 pt-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-neutral-400">
            <span>© 2026–2027 Espíndola Competición. Todos los derechos reservados.</span>
            <span>Temporada Oficial 2027 • 10 Años de Espíndola Competición</span>
          </div>
        </div>
      </footer>

      {carreraEditandoModal && esAdminEfectivo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4">
          <div className="bg-neutral-900 border border-[#38bdf8]/40 rounded-2xl p-6 max-w-lg w-full shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto normal-case">
            <div className="flex justify-between items-center border-b border-white/10 pb-3">
              <div>
                <span className="text-[10px] text-[#38bdf8] font-bold uppercase">EDITAR CARRERA OFICIAL (ADMIN)</span>
                <h3 className="font-wrc text-xl text-white uppercase">
                  {carreraEditandoModal.titulo || 'CARRERA'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setCarreraEditandoModal(null)}
                className="text-neutral-400 hover:text-white text-sm px-2 py-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleGuardarEdicionCarreraOficial} className="space-y-3">
              <div>
                <label className="block text-[10px] text-neutral-300 font-bold uppercase mb-1">Título *</label>
                <input
                  type="text"
                  value={formEditarCarrera.titulo}
                  onChange={(e) => setFormEditarCarrera({ ...formEditarCarrera, titulo: e.target.value.toUpperCase() })}
                  required
                  className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] text-neutral-300 font-bold uppercase mb-1">Campeonato / Rally</label>
                  <input
                    type="text"
                    value={formEditarCarrera.subtitulo}
                    onChange={(e) => setFormEditarCarrera({ ...formEditarCarrera, subtitulo: e.target.value.toUpperCase() })}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-neutral-300 font-bold uppercase mb-1">Bandera / País</label>
                  <select
                    value={formEditarCarrera.pais}
                    onChange={(e) => setFormEditarCarrera({ ...formEditarCarrera, pais: e.target.value })}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8] cursor-pointer"
                  >
                    {PAISES_RALLY_OPCIONES.map((op) => (
                      <option key={op.codigo} value={op.nombre} className="bg-neutral-950 text-white">
                        {op.nombre}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] text-neutral-300 font-bold uppercase mb-1">Fecha *</label>
                  <input
                    type="date"
                    value={formEditarCarrera.fecha}
                    onChange={(e) => setFormEditarCarrera({ ...formEditarCarrera, fecha: e.target.value })}
                    required
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-neutral-300 font-bold uppercase mb-1">Hora Argentina (UTC-3)</label>
                  <input
                    type="text"
                    placeholder="EJ: 11:30"
                    value={formEditarCarrera.horario}
                    onChange={(e) => setFormEditarCarrera({ ...formEditarCarrera, horario: e.target.value.toUpperCase() })}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] text-neutral-300 font-bold uppercase mb-1">Descripción / Tramo / Detalles</label>
                <input
                  type="text"
                  value={formEditarCarrera.descripcion}
                  onChange={(e) => setFormEditarCarrera({ ...formEditarCarrera, descripcion: e.target.value.toUpperCase() })}
                  className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                />
              </div>

              <div>
                <label className="block text-[10px] text-neutral-300 font-bold uppercase mb-1">Miniatura de la Carrera</label>
                <SubirImagen
                  currentUrl={formEditarCarrera.imagen_url}
                  inicial="R"
                  onUpload={(img) => setFormEditarCarrera({ ...formEditarCarrera, imagen_url: normalizarUrlImagen(img) })}
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setCarreraEditandoModal(null)}
                  className="bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-xs px-4 py-2 rounded-xl cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={guardandoEdicionCarrera}
                  className="bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-black text-xs px-5 py-2 rounded-xl cursor-pointer"
                >
                  {guardandoEdicionCarrera ? 'Guardando...' : 'Guardar Cambios'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {eventoEditandoModal && esAdminEfectivo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4">
          <div className="bg-neutral-900 border border-[#38bdf8]/40 rounded-2xl p-6 max-w-lg w-full shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto normal-case">
            <div className="flex justify-between items-center border-b border-white/10 pb-3">
              <div>
                <span className="text-[10px] text-[#38bdf8] font-bold uppercase">EDITAR EVENTO (ADMIN)</span>
                <h3 className="font-wrc text-xl text-white uppercase">
                  {eventoEditandoModal.titulo || 'EVENTO'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEventoEditandoModal(null)}
                className="text-neutral-400 hover:text-white text-sm px-2 py-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleGuardarEdicionEvento} className="space-y-3">
              <div>
                <label className="block text-[10px] text-neutral-300 font-bold uppercase mb-1">Título del Evento *</label>
                <input
                  type="text"
                  value={formEditarEvento.titulo}
                  onChange={(e) => setFormEditarEvento({ ...formEditarEvento, titulo: e.target.value.toUpperCase() })}
                  required
                  className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] text-neutral-300 font-bold uppercase mb-1">Bandera / País</label>
                  <select
                    value={formEditarEvento.pais}
                    onChange={(e) => setFormEditarEvento({ ...formEditarEvento, pais: e.target.value })}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8] cursor-pointer"
                  >
                    {PAISES_RALLY_OPCIONES.map((op) => (
                      <option key={op.codigo} value={op.nombre} className="bg-neutral-950 text-white">
                        {op.nombre}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] text-neutral-300 font-bold uppercase mb-1">Fecha *</label>
                  <input
                    type="date"
                    value={formEditarEvento.fecha}
                    onChange={(e) => setFormEditarEvento({ ...formEditarEvento, fecha: e.target.value })}
                    required
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] text-neutral-300 font-bold uppercase mb-1">Horario (Hora Argentina)</label>
                  <input
                    type="text"
                    placeholder="EJ: 21:00 HS"
                    value={formEditarEvento.horario}
                    onChange={(e) => setFormEditarEvento({ ...formEditarEvento, horario: e.target.value.toUpperCase() })}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-neutral-300 font-bold uppercase mb-1">Categorías</label>
                  <input
                    type="text"
                    placeholder="EJ: RC2, AYGO CUP"
                    value={formEditarEvento.categorias}
                    onChange={(e) => setFormEditarEvento({ ...formEditarEvento, categorias: e.target.value.toUpperCase() })}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] text-neutral-300 font-bold uppercase mb-1">Modelos de Autos</label>
                <input
                  type="text"
                  placeholder="EJ: PEUGEOT 208 RALLY4, SKODA"
                  value={formEditarEvento.modelos_autos}
                  onChange={(e) => setFormEditarEvento({ ...formEditarEvento, modelos_autos: e.target.value.toUpperCase() })}
                  className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] text-neutral-300 font-bold uppercase mb-1">Campeonato Vinculado</label>
                  <select
                    value={formEditarEvento.campeonato_id}
                    onChange={(e) => setFormEditarEvento({ ...formEditarEvento, campeonato_id: e.target.value, numero_fecha: 1 })}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8] cursor-pointer"
                  >
                    <option value="">SIN CAMPEONATO VINCULADO</option>
                    {campeonatosDisponibles.map((camp) => (
                      <option key={camp.id} value={camp.id}>{camp.nombre}</option>
                    ))}
                  </select>
                </div>

                {formEditarEvento.campeonato_id && (
                  <div>
                    <label className="block text-[10px] text-neutral-300 font-bold uppercase mb-1">N° Fecha</label>
                    <input
                      type="number"
                      min="1"
                      max="30"
                      value={formEditarEvento.numero_fecha}
                      onChange={(e) => setFormEditarEvento({ ...formEditarEvento, numero_fecha: e.target.value })}
                      className="w-full bg-neutral-950 border border-[#38bdf8]/40 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="block text-[10px] text-neutral-300 font-bold uppercase mb-1">Miniatura del Evento</label>
                <SubirImagen
                  currentUrl={formEditarEvento.imagen_url}
                  inicial="E"
                  onUpload={(img) => {
                    const url = normalizarUrlImagen(img);
                    setFormEditarEvento((prev) => ({ ...prev, imagen_url: url }));
                  }}
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setEventoEditandoModal(null)}
                  className="bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-xs px-4 py-2 rounded-xl cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={guardandoEdicionEvento}
                  className="bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-black text-xs px-5 py-2 rounded-xl cursor-pointer"
                >
                  {guardandoEdicionEvento ? 'Guardando...' : 'Guardar Cambios'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {carreraParticipantesModal && esAdminEfectivo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4">
          <div className="bg-neutral-900 border border-[#38bdf8]/40 rounded-2xl p-6 max-w-lg w-full shadow-2xl space-y-4">
            <div className="flex justify-between items-center border-b border-white/10 pb-3">
              <div>
                <span className="text-[10px] text-[#38bdf8] font-bold">
                  PARTICIPANTES CONFIRMADOS ({participantesCarreraModal.length})
                </span>
                <h3 className="font-wrc text-xl text-white">
                  {carreraParticipantesModal.titulo}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setCarreraParticipantesModal(null)}
                className="text-neutral-400 hover:text-white text-sm px-2 py-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            {participantesCarreraModal.length === 0 ? (
              <p className="text-xs text-neutral-400 font-wrc py-4 text-center">
                NADIE MARCÓ PARTICIPACIÓN EN ESTA CARRERA TODAVÍA.
              </p>
            ) : (
              <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {participantesCarreraModal.map((part, idx) => (
                  <div
                    key={part.id}
                    className="bg-neutral-950 border border-white/10 rounded-xl px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-[#38bdf8] font-wrc text-xs">#{idx + 1}</span>
                      <span className="font-wrc text-sm text-white">{part.piloto_nombre}</span>
                    </div>
                    <div className="text-[10px] text-sky-300 font-mono flex flex-wrap gap-2">
                      {part.equipo && <span>{part.equipo}</span>}
                      {part.pais_origen && <span className="text-white">• {part.pais_origen}</span>}
                      {part.steam_id && <span className="text-neutral-400">• ID: {part.steam_id}</span>}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="flex justify-end pt-3 border-t border-white/10">
              <button
                type="button"
                onClick={() => setCarreraParticipantesModal(null)}
                className="bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-black text-xs px-4 py-1.5 rounded-xl cursor-pointer"
              >
                CERRAR
              </button>
            </div>
          </div>
        </div>
      )}

      {noticiaLecturaModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-3 sm:p-6">
          <div className="bg-neutral-900 border border-[#38bdf8]/40 rounded-2xl max-w-5xl w-[96vw] shadow-2xl overflow-hidden max-h-[92vh] overflow-y-auto normal-case">
            {noticiaLecturaModal.imagen_url && (
              <div className="w-full h-60 sm:h-80 md:h-96 bg-black/95 flex items-center justify-center overflow-hidden border-b border-white/10 px-2">
                <img
                  src={noticiaLecturaModal.imagen_url}
                  alt={noticiaLecturaModal.titulo}
                  className="w-full h-full object-contain"
                />
              </div>
            )}
            <div className="p-5 sm:p-8 space-y-3.5">
              <div className="flex justify-between items-start gap-4">
                <div>
                  <span className="text-[11px] font-wrc text-[#38bdf8] uppercase tracking-widest">
                    {noticiaLecturaModal.fecha_texto || 'NOVEDAD OFICIAL'}
                  </span>
                  <h3 className="font-wrc text-2xl sm:text-4xl text-white leading-tight mt-0.5">
                    {noticiaLecturaModal.titulo}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setNoticiaLecturaModal(null)}
                  className="text-neutral-400 hover:text-white text-sm px-2.5 py-1 rounded-lg hover:bg-white/5 cursor-pointer shrink-0"
                >
                  ✕
                </button>
              </div>

              {noticiaLecturaModal.resumen && (
                <p className="text-sm sm:text-base font-semibold text-sky-200">
                  {noticiaLecturaModal.resumen}
                </p>
              )}

              <p className="text-sm sm:text-base text-neutral-200 leading-relaxed whitespace-pre-line">
                {noticiaLecturaModal.contenido || noticiaLecturaModal.resumen}
              </p>

              <div className="flex justify-end pt-4 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setNoticiaLecturaModal(null)}
                  className="bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-black text-xs px-5 py-2 rounded-xl cursor-pointer"
                >
                  CERRAR
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {mostrarFormNoticia && esAdminEfectivo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4">
          <div className="bg-neutral-900 border border-[#38bdf8]/40 rounded-2xl p-6 max-w-lg w-full shadow-2xl space-y-3.5 max-h-[92vh] overflow-y-auto normal-case">
            <div className="flex justify-between items-center border-b border-white/10 pb-2.5">
              <h3 className="font-wrc text-xl text-[#38bdf8]">
                {editandoNoticiaId ? 'EDITAR NOTICIA' : 'NUEVA NOTICIA DEL CARRUSEL'}
              </h3>
              <button
                type="button"
                onClick={() => setMostrarFormNoticia(false)}
                className="text-neutral-400 hover:text-white text-sm px-2 py-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleGuardarNoticia} className="space-y-3">
              <div>
                <label className="block text-[10px] text-neutral-300 font-bold uppercase mb-1">
                  Título Principal *
                </label>
                <input
                  type="text"
                  placeholder="EJ: PILOTO CAMPEÓN DEL TORNEO"
                  value={formNoticia.titulo}
                  onChange={(e) => setFormNoticia({ ...formNoticia, titulo: e.target.value })}
                  required
                  className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] text-neutral-300 font-bold uppercase mb-1">
                    Fecha / Etiqueta Superior
                  </label>
                  <input
                    type="text"
                    placeholder="EJ: 2 DE DICIEMBRE DE 2026"
                    value={formNoticia.fecha_texto}
                    onChange={(e) => setFormNoticia({ ...formNoticia, fecha_texto: e.target.value })}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                  />
                </div>

                <div>
                  <label className="block text-[10px] text-neutral-300 font-bold uppercase mb-1">
                    Orden (1 primero)
                  </label>
                  <input
                    type="number"
                    value={formNoticia.orden}
                    onChange={(e) => setFormNoticia({ ...formNoticia, orden: e.target.value })}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] text-neutral-300 font-bold uppercase mb-1">
                  Resumen Corto
                </label>
                <input
                  type="text"
                  placeholder="Bajada breve que aparece debajo del título"
                  value={formNoticia.resumen}
                  onChange={(e) => setFormNoticia({ ...formNoticia, resumen: e.target.value })}
                  className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                />
              </div>

              <div>
                <label className="block text-[10px] text-neutral-300 font-bold uppercase mb-1">
                  Nota Completa (Al tocar "LEER NOTICIA")
                </label>
                <textarea
                  rows={4}
                  placeholder="Escribí acá todos los detalles de la consagración, nueva indumentaria o anuncio..."
                  value={formNoticia.contenido}
                  onChange={(e) => setFormNoticia({ ...formNoticia, contenido: e.target.value })}
                  className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                />
              </div>

              <div>
                <label className="block text-[10px] text-neutral-300 font-bold uppercase mb-1">
                  Imagen de Fondo
                </label>
                <SubirImagen
                  currentUrl={formNoticia.imagen_url}
                  inicial="N"
                  onUpload={(img) => setFormNoticia({ ...formNoticia, imagen_url: normalizarUrlImagen(img) })}
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setMostrarFormNoticia(false)}
                  className="bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-xs px-4 py-2 rounded-xl cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={guardandoNoticia}
                  className="bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-black text-xs px-5 py-2 rounded-xl cursor-pointer"
                >
                  {guardandoNoticia ? 'Guardando...' : 'Publicar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {miembroSeleccionadoAdmin && esAdminEfectivo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4">
          <div className="bg-neutral-900 border border-[#38bdf8]/40 rounded-2xl p-6 max-w-lg w-full shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto normal-case">
            <div className="flex justify-between items-center border-b border-white/10 pb-3">
              <div>
                <span className="text-[10px] text-[#38bdf8] font-bold uppercase">FICHA Y EDICIÓN DE MIEMBRO (ADMIN)</span>
                <h3 className="font-wrc text-xl text-white uppercase">
                  {miembroSeleccionadoAdmin.nombre_piloto || 'PILOTO'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setMiembroSeleccionadoAdmin(null)}
                className="text-neutral-400 hover:text-white text-sm px-2 py-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleGuardarMiembroAdmin} className="space-y-3">
              <div>
                <label className="block text-[10px] text-neutral-300 font-bold uppercase mb-1">Nombre y Apellido</label>
                <input
                  type="text"
                  value={formMiembroAdmin.nombre_piloto}
                  onChange={(e) => setFormMiembroAdmin({ ...formMiembroAdmin, nombre_piloto: e.target.value })}
                  required
                  className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] text-neutral-300 font-bold uppercase mb-1">Equipo</label>
                  <input
                    type="text"
                    value={formMiembroAdmin.equipo}
                    onChange={(e) => setFormMiembroAdmin({ ...formMiembroAdmin, equipo: e.target.value })}
                    placeholder="ESPÍNDOLA COMPETICIÓN"
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-[#38bdf8] font-bold uppercase mb-1">Condición de Piloto</label>
                  <select
                    value={String(formMiembroAdmin.es_oficial)}
                    onChange={(e) => {
                      const oficialVal = Number(e.target.value) === 1 ? 1 : 0;
                      setFormMiembroAdmin((prev) => ({
                        ...prev,
                        es_oficial: oficialVal,
                        equipo:
                          oficialVal === 1 && (!prev.equipo || prev.equipo.toUpperCase() === 'INVITADO')
                            ? 'ESPÍNDOLA COMPETICIÓN'
                            : oficialVal === 0 && prev.equipo.toUpperCase() === 'ESPÍNDOLA COMPETICIÓN'
                              ? 'INVITADO'
                              : prev.equipo
                      }));
                    }}
                    className="w-full bg-neutral-950 border border-[#38bdf8]/40 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8] cursor-pointer"
                  >
                    <option value="1">PILOTO OFICIAL (ESPÍNDOLA COMPETICIÓN)</option>
                    <option value="0">PILOTO INVITADO</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] text-neutral-300 font-bold uppercase mb-1">Correo (Gmail)</label>
                  <input
                    type="email"
                    value={formMiembroAdmin.email}
                    onChange={(e) => setFormMiembroAdmin({ ...formMiembroAdmin, email: e.target.value })}
                    placeholder="piloto@email.com"
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-neutral-300 font-bold uppercase mb-1">Teléfono / WhatsApp</label>
                  <input
                    type="text"
                    value={formMiembroAdmin.telefono}
                    onChange={(e) => setFormMiembroAdmin({ ...formMiembroAdmin, telefono: e.target.value })}
                    placeholder="+54 9 376..."
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] text-neutral-300 font-bold uppercase mb-1">Steam ID 64</label>
                  <input
                    type="text"
                    value={formMiembroAdmin.steam_id}
                    onChange={(e) => setFormMiembroAdmin({ ...formMiembroAdmin, steam_id: e.target.value })}
                    placeholder="7656119..."
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white font-mono outline-none focus:border-[#38bdf8]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-neutral-300 font-bold uppercase mb-1">Cumpleaños</label>
                  <input
                    type="date"
                    value={formMiembroAdmin.cumpleanos}
                    onChange={(e) => setFormMiembroAdmin({ ...formMiembroAdmin, cumpleanos: e.target.value })}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] text-neutral-300 font-bold uppercase mb-1">Nacionalidad / País</label>
                  <input
                    type="text"
                    value={formMiembroAdmin.nacionalidad}
                    onChange={(e) => setFormMiembroAdmin({ ...formMiembroAdmin, nacionalidad: e.target.value })}
                    placeholder="ARGENTINA"
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-neutral-300 font-bold uppercase mb-1">Provincia</label>
                  <input
                    type="text"
                    value={formMiembroAdmin.provincia}
                    onChange={(e) => setFormMiembroAdmin({ ...formMiembroAdmin, provincia: e.target.value })}
                    placeholder="MISIONES"
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] text-neutral-300 font-bold uppercase mb-1">Foto de Perfil</label>
                <SubirImagen
                  currentUrl={formMiembroAdmin.avatar_url}
                  inicial={(formMiembroAdmin.nombre_piloto || 'E').charAt(0).toUpperCase()}
                  onUpload={(img) => setFormMiembroAdmin({ ...formMiembroAdmin, avatar_url: normalizarUrlImagen(img) })}
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setMiembroSeleccionadoAdmin(null)}
                  className="bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-xs px-4 py-2 rounded-xl cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={guardandoMiembroAdmin}
                  className="bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-black text-xs px-5 py-2 rounded-xl cursor-pointer"
                >
                  {guardandoMiembroAdmin ? 'Guardando...' : 'Guardar Cambios'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {eventoModalActivo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
          <div className="bg-neutral-900 border border-[#38bdf8]/40 rounded-2xl p-6 max-w-md w-full shadow-2xl space-y-4 normal-case">
            <div className="flex justify-between items-center border-b border-white/10 pb-3">
              <div>
                <span className="text-[10px] text-[#38bdf8] font-bold uppercase">FORMULARIO DE INSCRIPCIÓN</span>
                <h3 className="font-wrc text-xl text-white uppercase">{eventoModalActivo.titulo}</h3>
              </div>
              <button
                onClick={() => setEventoModalActivo(null)}
                className="text-neutral-400 hover:text-white text-sm px-2 py-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleEnviarInscripcion} className="space-y-3">
              <div>
                <label className="block text-[10px] text-neutral-300 font-bold uppercase mb-1">Nombre del Piloto *</label>
                <input
                  type="text"
                  value={formInscripcion.nombre_piloto}
                  onChange={(e) => setFormInscripcion({ ...formInscripcion, nombre_piloto: e.target.value })}
                  required
                  className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                />
              </div>

              <div>
                <label className="block text-[10px] text-neutral-300 font-bold uppercase mb-1">Categoría Seleccionada *</label>
                {eventoModalActivo.categorias ? (
                  <select
                    value={formInscripcion.categoria_seleccionada}
                    onChange={(e) => setFormInscripcion({ ...formInscripcion, categoria_seleccionada: e.target.value })}
                    required
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                  >
                    {eventoModalActivo.categorias.split(',').map((c, idx) => {
                      const val = c.trim().toUpperCase();
                      return <option key={idx} value={val}>{val}</option>;
                    })}
                  </select>
                ) : (
                  <input
                    type="text"
                    value={formInscripcion.categoria_seleccionada}
                    onChange={(e) => setFormInscripcion({ ...formInscripcion, categoria_seleccionada: e.target.value })}
                    placeholder="EJ: RC2"
                    required
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                  />
                )}
              </div>

              <div>
                <label className="block text-[10px] text-neutral-300 font-bold uppercase mb-1">Auto Seleccionado *</label>
                {eventoModalActivo.modelos_autos ? (
                  <select
                    value={formInscripcion.auto_seleccionado}
                    onChange={(e) => setFormInscripcion({ ...formInscripcion, auto_seleccionado: e.target.value })}
                    required
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                  >
                    {eventoModalActivo.modelos_autos.split(',').map((a, idx) => {
                      const val = a.trim().toUpperCase();
                      return <option key={idx} value={val}>{val}</option>;
                    })}
                  </select>
                ) : (
                  <input
                    type="text"
                    value={formInscripcion.auto_seleccionado}
                    onChange={(e) => setFormInscripcion({ ...formInscripcion, auto_seleccionado: e.target.value })}
                    placeholder="EJ: SKODA FABIA R5"
                    required
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                  />
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] text-neutral-300 font-bold uppercase mb-1">País de Origen *</label>
                  <input
                    type="text"
                    value={formInscripcion.pais_origen}
                    onChange={(e) => setFormInscripcion({ ...formInscripcion, pais_origen: e.target.value })}
                    required
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#38bdf8]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-neutral-300 font-bold uppercase mb-1">Steam ID 64</label>
                  <input
                    type="text"
                    value={formInscripcion.steam_id}
                    onChange={(e) => setFormInscripcion({ ...formInscripcion, steam_id: e.target.value })}
                    placeholder="7656119..."
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white font-mono outline-none focus:border-[#38bdf8]"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setEventoModalActivo(null)}
                  className="bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-xs px-4 py-2 rounded-xl cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={enviandoInscripcion}
                  className="bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-black text-xs px-5 py-2 rounded-xl transition cursor-pointer disabled:opacity-50"
                >
                  {enviandoInscripcion ? 'Inscribiendo...' : 'Confirmar Inscripción'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {eventoListaModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
          <div className="bg-neutral-900 border border-[#38bdf8]/40 rounded-2xl p-6 max-w-lg w-full shadow-2xl space-y-4">
            <div className="flex justify-between items-center border-b border-white/10 pb-3">
              <div>
                <span className="text-[10px] text-[#38bdf8] font-bold">PILOTOS INSCRIPTOS ({inscriptosModalEvento.length})</span>
                <h3 className="font-wrc text-xl text-white">{eventoListaModal.titulo}</h3>
              </div>
              <button
                onClick={() => setEventoListaModal(null)}
                className="text-neutral-400 hover:text-white text-sm px-2 py-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            {inscriptosModalEvento.length === 0 ? (
              <p className="text-xs text-neutral-400 font-wrc py-4 text-center">NO HAY PILOTOS INSCRIPTOS EN ESTE EVENTO TODAVÍA.</p>
            ) : (
              <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {inscriptosModalEvento.map((ins, idx) => (
                  <div
                    key={ins.id}
                    className="bg-neutral-950 border border-white/10 rounded-xl px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-[#38bdf8] font-wrc text-xs">#{idx + 1}</span>
                      <span className="font-wrc text-sm text-white">{ins.nombre_piloto}</span>
                    </div>
                    <div className="text-[10px] text-sky-300 font-mono flex flex-wrap gap-2">
                      {ins.categoria_seleccionada && <span>CAT: {ins.categoria_seleccionada}</span>}
                      {ins.auto_seleccionado && <span className="text-neutral-300">• {ins.auto_seleccionado}</span>}
                      {ins.pais_origen && <span className="text-white">• {ins.pais_origen}</span>}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="flex justify-end pt-3 border-t border-white/10">
              <button
                onClick={() => setEventoListaModal(null)}
                className="bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-black text-xs px-4 py-1.5 rounded-xl cursor-pointer"
              >
                CERRAR
              </button>
            </div>
          </div>
        </div>
      )}

      {eventoHistorialModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4">
          <div className="bg-neutral-900 border border-[#38bdf8]/40 rounded-2xl p-6 max-w-5xl w-full shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b border-white/10 pb-3">
              <div>
                <span className="text-[10px] text-[#38bdf8] font-bold">HISTORIAL Y TIEMPOS DEL EVENTO</span>
                <h3 className="font-wrc text-xl text-white">{eventoHistorialModal.titulo}</h3>
              </div>
              <button
                onClick={() => setEventoHistorialModal(null)}
                className="text-neutral-400 hover:text-white text-sm px-2 py-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <ResultadosRallyServer
              esAdmin={esAdminEfectivo}
              eventoId={eventoHistorialModal.id}
              campeonatoId={eventoHistorialModal.campeonato_id}
              numeroFecha={eventoHistorialModal.numero_fecha}
              tituloEvento={eventoHistorialModal.titulo}
            />
          </div>
        </div>
      )}

      {diaSeleccionadoModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
          <div className="bg-neutral-900 border border-[#38bdf8]/40 rounded-2xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex justify-between items-center border-b border-white/10 pb-3">
              <div>
                <span className="text-[10px] text-[#38bdf8] font-bold">DETALLE DEL DÍA • {diaSeleccionadoModal.fecha}</span>
                <h3 className="font-wrc text-xl text-white">{diaSeleccionadoModal.titulo}</h3>
              </div>
              <button
                onClick={() => setDiaSeleccionadoModal(null)}
                className="text-neutral-400 hover:text-white text-sm px-2 py-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            {diaSeleccionadoModal.descripcion && (
              <p className="text-xs text-neutral-300 font-wrc">{diaSeleccionadoModal.descripcion}</p>
            )}

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-wrc text-[#38bdf8]">
                  PILOTOS CONFIRMADOS ({asistentesEvento.length})
                </span>
                <button
                  type="button"
                  disabled={enviandoParticipacionCalendario}
                  onClick={handleToggleParticipoCalendario}
                  className={`font-wrc text-[10px] font-black px-3 py-1 rounded-lg transition cursor-pointer ${
                    usuarioYaParticipaEnDia
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/50'
                      : 'bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950'
                  }`}
                >
                  {enviandoParticipacionCalendario
                    ? 'GUARDANDO...'
                    : usuarioYaParticipaEnDia
                      ? '✓ PARTICIPO'
                      : 'PARTICIPO'}
                </button>
              </div>

              {asistentesEvento.length === 0 ? (
                <p className="text-[11px] text-neutral-400 font-wrc py-2">
                  NADIE CONFIRMÓ PARTICIPACIÓN PARA ESTA FECHA TODAVÍA.
                </p>
              ) : (
                <div className="space-y-1 max-h-40 overflow-y-auto">
                  {asistentesEvento.map((as, idx) => (
                    <div
                      key={as.id}
                      className="bg-neutral-950 border border-white/10 rounded-lg px-3 py-1.5 flex items-center gap-2 text-xs"
                    >
                      <span className="text-[#38bdf8] font-wrc text-[10px]">#{idx + 1}</span>
                      <span className="font-wrc text-white">{as.piloto_nombre}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex justify-end pt-3 border-t border-white/10">
              <button
                onClick={() => setDiaSeleccionadoModal(null)}
                className="bg-[#38bdf8] hover:bg-[#7dd3fc] text-slate-950 font-black text-xs px-4 py-1.5 rounded-xl cursor-pointer"
              >
                CERRAR
              </button>
            </div>
          </div>
        </div>
      )}

      {mostrarAuthModal && (
        <AuthModal
          aviso={avisoSesion}
          onClose={() => {
            setMostrarAuthModal(false);
            setPestanaPendiente(null);
            setAvisoSesion('');
          }}
          onSuccess={(userObj) => {
            setMostrarAuthModal(false);
            setAvisoSesion('');
            handleSesionConfirmada(userObj);
          }}
        />
      )}

      {mostrarPerfilModal && usuario && (
        <PerfilModal
          usuario={usuario}
          perfil={perfil}
          onClose={() => setMostrarPerfilModal(false)}
          onUpdate={(nuevoPerfil) => {
            setPerfil(nuevoPerfil);
            cargarMiembros();
          }}
          onLogout={handleLogout}
          onOpenCambiarPassword={() => {
            setMostrarPerfilModal(false);
            setMostrarCambiarPasswordModal(true);
          }}
        />
      )}

      {mostrarCambiarPasswordModal && usuario && (
        <CambiarPasswordModal
          usuario={usuario}
          onClose={() => setMostrarCambiarPasswordModal(false)}
        />
      )}

    </div>
  );
}