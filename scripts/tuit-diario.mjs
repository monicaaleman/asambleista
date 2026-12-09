// Tuit diario del contador de 180 días del dictamen de la ONU.
// Lo ejecuta GitHub Actions; no hay que instalar nada (usa solo Node.js).
//
//   node scripts/tuit-diario.mjs publicar   → publica el tuit de hoy
//   node scripts/tuit-diario.mjs conectar   → conecta la cuenta de X (una sola vez)
//
// La fecha de inicio se lee de index.html (`var INICIO = ...`): si se cambia
// ahí, el tuit cambia también.
//
// Secrets del repositorio (nunca en este archivo): X_CLIENT_ID, X_CLIENT_SECRET.
// Variable opcional del repositorio: X_INCLUIR_ENLACE = "no" para publicar sin
// el enlace (X cobra bastante menos por tuits sin enlace).
// Con PRUEBA=si solo muestra el tuit y no publica nada.
//
// Cómo se guarda el acceso: X entrega un "refresh token" que cambia cada vez
// que se usa. Se guarda cifrado (con X_CLIENT_SECRET) en la caché de GitHub
// Actions, en la carpeta .x-token/, y el workflow lo guarda de nuevo tras cada uso.

import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { createHash, createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

const URL_CONTADOR = 'https://monicaaleman.github.io/asambleista/#plazo-onu';
const REDIRECT = 'https://monicaaleman.github.io/asambleista/conectar-x.html';
const PLAZO_DIAS = 180;
const DIA = 86400000;
const ARCHIVO_TOKEN = '.x-token/token.enc';

// ── Texto del tuit (mismo texto que el botón de compartir de index.html) ──

function leerInicio() {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const m = html.match(/var INICIO = new Date\('([^']+)'\)/);
  if (!m) throw new Error('No encontré "var INICIO" en index.html');
  return new Date(m[1]);
}

export function mensaje(ahora, inicio) {
  const resta = inicio.getTime() + PLAZO_DIAS * DIA - ahora;
  const dias = Math.floor(resta / DIA); // igual que el número grande del contador
  if (resta <= 0) {
    const v = Math.floor(-resta / DIA);
    return 'Ecuador ya incumplió el plazo de 180 días que le dio el Comité de Derechos Humanos de la ONU para restituir los derechos políticos de Rafael Correa, devolverle su pensión vitalicia, revisar el caso Sobornos y repararlo integralmente' + (v > 0 ? ' (venció hace ' + v + (v === 1 ? ' día' : ' días') + ')' : '') + '.';
  }
  return (dias === 0 ? 'Falta menos de un día' : (dias === 1 ? 'Falta 1 día' : 'Faltan ' + dias + ' días')) + ' para que Ecuador cumpla el dictamen del Comité de Derechos Humanos de la ONU: restituir los derechos políticos de Rafael Correa, devolverle su pensión vitalicia, revisar el caso Sobornos y repararlo integralmente.';
}

// X cuenta cualquier enlace como 23 caracteres; el máximo es 280.
export function largo(texto) {
  return [...texto.replace(/https?:\/\/\S+/g, 'x'.repeat(23))].length;
}

export function tuit(ahora, inicio, conEnlace) {
  const t = mensaje(ahora, inicio);
  if (!conEnlace) return t;
  const completo = t + ' Mira el contador aquí: ' + URL_CONTADOR;
  // Si no entra en 280 caracteres, se quita "Mira el contador aquí:"
  return largo(completo) <= 280 ? completo : t + ' ' + URL_CONTADOR;
}

// ── Claves y token guardado ──

function claves() {
  const id = process.env.X_CLIENT_ID, secreto = process.env.X_CLIENT_SECRET;
  const faltan = [!id && 'X_CLIENT_ID', !secreto && 'X_CLIENT_SECRET'].filter(Boolean);
  if (faltan.length) throw new Error('Faltan secrets del repositorio: ' + faltan.join(', ') + '. Revisa la guía del PR.');
  return { id, secreto };
}

function llave(secreto) {
  return createHash('sha256').update('tuit-diario|' + secreto).digest();
}

function guardarToken(refresh, secreto) {
  const iv = randomBytes(12);
  const c = createCipheriv('aes-256-gcm', llave(secreto), iv);
  const datos = Buffer.concat([c.update(refresh, 'utf8'), c.final()]);
  mkdirSync('.x-token', { recursive: true });
  writeFileSync(ARCHIVO_TOKEN, Buffer.concat([iv, c.getAuthTag(), datos]).toString('base64'));
}

function leerToken(secreto) {
  if (!existsSync(ARCHIVO_TOKEN)) {
    throw new Error('La cuenta de X todavía no está conectada (o se perdió la conexión). Corre una vez el workflow "Conectar cuenta de X".');
  }
  const b = Buffer.from(readFileSync(ARCHIVO_TOKEN, 'utf8'), 'base64');
  const d = createDecipheriv('aes-256-gcm', llave(secreto), b.subarray(0, 12));
  d.setAuthTag(b.subarray(12, 28));
  try {
    return Buffer.concat([d.update(b.subarray(28)), d.final()]).toString('utf8');
  } catch {
    throw new Error('No se pudo leer el acceso guardado (¿cambió X_CLIENT_SECRET?). Corre otra vez "Conectar cuenta de X".');
  }
}

async function pedirToken(parametros, k) {
  const r = await fetch('https://api.x.com/2/oauth2/token', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Authorization: 'Basic ' + Buffer.from(k.id + ':' + k.secreto).toString('base64'),
    },
    body: new URLSearchParams(parametros),
  });
  const cuerpo = await r.text();
  if (!r.ok) throw new Error('X no dio el acceso (' + r.status + '): ' + cuerpo + '\nSi dice invalid_request o invalid_grant, corre otra vez "Conectar cuenta de X".');
  const j = JSON.parse(cuerpo);
  if (!j.refresh_token) throw new Error('X no devolvió refresh_token; ¿falta el permiso offline.access?');
  return j;
}

// ── Publicar ──

async function publicar() {
  const inicio = leerInicio();
  const ahora = Date.now();
  if (ahora < inicio.getTime()) { console.log('El plazo todavía no empieza; hoy no se publica.'); return; }

  const conEnlace = (process.env.X_INCLUIR_ENLACE || 'si').toLowerCase() !== 'no';
  const texto = tuit(ahora, inicio, conEnlace);
  console.log('Tuit de hoy (' + largo(texto) + ' caracteres):\n' + texto + '\n');
  if ((process.env.PRUEBA || '').toLowerCase() === 'si') { console.log('(Modo prueba: no se publicó nada.)'); return; }

  const k = claves();
  const t = await pedirToken({ grant_type: 'refresh_token', refresh_token: leerToken(k.secreto), client_id: k.id }, k);
  guardarToken(t.refresh_token, k.secreto); // el anterior ya no sirve: guardar el nuevo enseguida

  const r = await fetch('https://api.x.com/2/tweets', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + t.access_token, 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: texto }),
  });
  const cuerpo = await r.text();
  if (!r.ok) throw new Error('X no publicó el tuit (' + r.status + '): ' + cuerpo);
  console.log('Publicado: https://x.com/i/status/' + JSON.parse(cuerpo).data?.id);
}

// ── Conectar la cuenta (una sola vez) ──
// Muestra un enlace; al aprobarlo en X, la página conectar-x.html manda el
// código de un solo uso por ntfy.sh a este proceso, que lo canjea en segundos
// (X solo da 30 segundos). El código no sirve sin X_CLIENT_SECRET ni el
// verificador PKCE, que nunca salen de aquí.

const b64url = b => b.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

async function conectar() {
  const k = claves();
  const verificador = b64url(randomBytes(48));
  const estado = 'tuit-' + randomBytes(16).toString('hex');
  const url = 'https://x.com/i/oauth2/authorize?' + new URLSearchParams({
    response_type: 'code',
    client_id: k.id,
    redirect_uri: REDIRECT,
    scope: 'tweet.read tweet.write users.read offline.access',
    state: estado,
    code_challenge: b64url(createHash('sha256').update(verificador).digest()),
    code_challenge_method: 'S256',
  });
  console.log('\n=====================================================');
  console.log(' Abre este enlace con la sesión de la cuenta de X que');
  console.log(' va a publicar y toca "Authorize app" / "Autorizar":');
  console.log('\n ' + url + '\n');
  console.log(' Tienes 10 minutos. Esta página se queda esperando.');
  console.log('=====================================================\n');

  const fin = Date.now() + 10 * 60000;
  while (Date.now() < fin) {
    await new Promise(r => setTimeout(r, 2000));
    let lineas;
    try {
      const r = await fetch('https://ntfy.sh/' + estado + '/json?poll=1&since=15m');
      lineas = (await r.text()).trim().split('\n').filter(Boolean);
    } catch { continue; }
    for (const l of lineas) {
      const m = JSON.parse(l);
      if (m.event !== 'message' || !m.message) continue;
      const t = await pedirToken({
        grant_type: 'authorization_code', code: m.message.trim(), redirect_uri: REDIRECT,
        code_verifier: verificador, client_id: k.id,
      }, k);
      guardarToken(t.refresh_token, k.secreto);
      const yo = await fetch('https://api.x.com/2/users/me', { headers: { Authorization: 'Bearer ' + t.access_token } })
        .then(r => r.json()).catch(() => ({}));
      console.log('¡Listo! Cuenta conectada' + (yo.data?.username ? ': @' + yo.data.username : '') + '. Ya puedes cerrar esto.');
      return;
    }
  }
  throw new Error('Pasaron 10 minutos sin autorización. Vuelve a correr el workflow.');
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const modo = process.argv[2] || 'publicar';
  (modo === 'conectar' ? conectar() : publicar())
    .catch(e => { console.error('\nERROR: ' + e.message); process.exit(1); });
}
