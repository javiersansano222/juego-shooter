// Adaptador de ranking para Supabase (preparado, sin conexión obligatoria).
// La sesión 6 funciona con ranking local; cuando exista proyecto Supabase se
// configura window.__VATIO_SUPABASE__ y este módulo usa la misma interfaz.
//
// Requisitos en Supabase:
//   1. Ejecutar supabase/ranking.sql (tabla + RLS).
//   2. Activar Auth > Anonymous Sign-Ins.
//   3. Pasar un access_token de una sesión anónima/autenticada y su user_id.
import { normalizarEntradaRanking } from '../logic/ranking.js';

let config = null;

export function configurarSupabase(nueva = null) {
  if (!nueva || !nueva.url || !nueva.anonKey) {
    config = null;
    return null;
  }
  config = {
    url: String(nueva.url).replace(/\/+$/, ''),
    anonKey: String(nueva.anonKey),
    accessToken: nueva.accessToken ? String(nueva.accessToken) : null,
    userId: nueva.userId ? String(nueva.userId) : null,
  };
  return { ...config };
}

export function configurarSupabaseDesdeVentana() {
  if (typeof window === 'undefined') return null;
  // Si no hay configuración en window, conserva la que se haya pasado por
  // `juego.configurarSupabase(...)` en tiempo de ejecución.
  if (!window.__VATIO_SUPABASE__) return config ? { ...config } : null;
  return configurarSupabase(window.__VATIO_SUPABASE__);
}

export function haySupabase() {
  return !!(config?.url && config?.anonKey);
}

export function puedeEscribirSupabase() {
  return haySupabase() && !!config.accessToken && !!config.userId;
}

function cabeceras(extra = {}) {
  return {
    apikey: config.anonKey,
    Authorization: `Bearer ${config.accessToken || config.anonKey}`,
    'Content-Type': 'application/json',
    ...extra,
  };
}

export async function leerRankingSupabase(limite = 10) {
  if (!haySupabase()) return [];
  const consulta = new URL(`${config.url}/rest/v1/ranking`);
  consulta.searchParams.set('select', 'nombre,puntos,muertes,limite,duracion,creado_en');
  consulta.searchParams.set('order', 'puntos.desc,muertes.asc,duracion.asc,creado_en.asc');
  consulta.searchParams.set('limit', String(Math.max(1, Math.min(50, limite))));
  const respuesta = await fetch(consulta, { headers: cabeceras() });
  if (!respuesta.ok) throw new Error(`Ranking Supabase: ${respuesta.status}`);
  return respuesta.json();
}

export async function anotarRankingSupabase(entrada) {
  if (!puedeEscribirSupabase()) return { ok: false, motivo: 'Supabase sin sesión' };
  const e = normalizarEntradaRanking(entrada);
  const respuesta = await fetch(`${config.url}/rest/v1/ranking`, {
    method: 'POST',
    headers: cabeceras({ Prefer: 'return=minimal' }),
    body: JSON.stringify({
      user_id: config.userId,
      nombre: e.nombre,
      puntos: e.puntos,
      muertes: e.muertes,
      limite: e.limite,
      duracion: e.duracion,
    }),
  });
  if (!respuesta.ok) throw new Error(`Ranking Supabase: ${respuesta.status}`);
  return { ok: true };
}
