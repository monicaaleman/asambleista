// Arma la tarjeta para compartir (1200×630) del contador de la ONU.
// GitHub Actions la convierte en og-plazo-onu.png cada día a las 00:05 de
// Ecuador (.github/workflows/tarjeta-onu.yml), y X, WhatsApp y Facebook la
// muestran cuando alguien comparte el enlace del contador.
//
//   node scripts/tarjeta-onu.mjs [archivo.html] [fecha ISO opcional, para probar]
//
// La fecha de inicio se lee de index.html (`var INICIO = ...`).

import { readFileSync, writeFileSync } from 'node:fs';

const PLAZO_DIAS = 180;
const DIA = 86400000;

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const m = html.match(/var INICIO = new Date\('([^']+)'\)/);
if (!m) throw new Error('No encontré "var INICIO" en index.html');
const inicio = new Date(m[1]).getTime();

const salida = process.argv[2] || 'tarjeta.html';
const ahora = process.argv[3] ? Date.parse(process.argv[3]) : Date.now();
const fin = inicio + PLAZO_DIAS * DIA;
const resta = fin - ahora;
const vencido = resta <= 0;
const dias = vencido ? Math.floor(-resta / DIA) : Math.floor(resta / DIA);
const dia = Math.min(Math.max(Math.floor((ahora - inicio) / DIA) + 1, 1), PLAZO_DIAS);
const pct = Math.min(Math.max((ahora - inicio) / (PLAZO_DIAS * DIA), 0), 1) * 100;

const etiqueta = vencido ? 'Plazo vencido · Comité de Derechos Humanos de la ONU' : 'Cuenta regresiva · Comité de Derechos Humanos de la ONU';
const grande = vencido ? (dias === 0 ? 'HOY' : String(dias)) : (dias === 0 ? '&lt;1' : String(dias));
const unidad = vencido
  ? (dias === 0 ? 'venció el plazo' : (dias === 1 ? 'día de retraso' : 'días de retraso'))
  : (dias === 1 ? 'día' : 'días');
const frase = vencido
  ? 'Ecuador <em>incumplió</em> el dictamen de&nbsp;la&nbsp;ONU'
  : 'para que Ecuador <em>cumpla</em> el dictamen de&nbsp;la&nbsp;ONU';
const pie = vencido ? 'El plazo venció el 6 de junio de 2027' : 'Día ' + dia + ' de 180 · vence el 6 de junio de 2027';

writeFileSync(salida, `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,900;1,700&family=Barlow:wght@400;600&family=Barlow+Condensed:wght@700;800&display=block" rel="stylesheet">
<style>
  * { margin: 0; box-sizing: border-box; }
  html, body { width: 1200px; height: 630px; overflow: hidden; }
  body { background: #0D3B8C; color: #fff; font-family: Barlow, sans-serif; position: relative; }
  .franja { height: 14px; background: #1B9BD1; }
  .in { padding: 46px 70px 0; display: grid; grid-template-columns: 430px 1fr; gap: 50px; align-items: center; height: 470px; }
  .eti { grid-column: 1 / -1; font-family: 'Barlow Condensed', sans-serif; font-weight: 700; letter-spacing: .14em;
         text-transform: uppercase; color: #8fd3f4; font-size: 25px; display: flex; align-items: center; gap: 14px; align-self: start; }
  .eti::before { content: ''; width: 14px; height: 14px; border-radius: 50%; background: ${vencido ? '#ff5a5a' : '#1B9BD1'}; }
  .num { font-family: 'Barlow Condensed', sans-serif; font-weight: 800; font-size: ${grande.length > 3 ? 200 : 260}px; line-height: .8; text-align: center; }
  .uni { font-family: 'Barlow Condensed', sans-serif; font-weight: 700; font-size: 44px; text-transform: uppercase; letter-spacing: .08em; text-align: center; color: #8fd3f4; margin-top: 18px; }
  h1 { font-family: 'Playfair Display', serif; font-weight: 900; font-size: 60px; line-height: 1.08; }
  h1 em { font-style: italic; font-weight: 700; color: #1B9BD1; }
  .pide { margin-top: 22px; font-size: 25px; line-height: 1.4; color: #dbe7f7; }
  .abajo { position: absolute; left: 70px; right: 70px; bottom: 40px; }
  .barra { height: 12px; background: rgba(255,255,255,.18); border-radius: 6px; overflow: hidden; }
  .barra div { height: 100%; width: ${pct.toFixed(1)}%; background: #1B9BD1; }
  .pie { display: flex; justify-content: space-between; align-items: center; margin-top: 14px; font-size: 23px; font-weight: 600; color: #dbe7f7; }
  .pie img { height: 46px; }
</style></head>
<body>
  <div class="franja"></div>
  <div class="in">
    <div class="eti">${etiqueta}</div>
    <div><div class="num">${grande}</div><div class="uni">${unidad}</div></div>
    <div>
      <h1>${frase}</h1>
      <p class="pide">Restituir los derechos políticos de Rafael Correa, devolverle su pensión vitalicia, revisar el caso Sobornos y repararlo integralmente.</p>
    </div>
  </div>
  <div class="abajo">
    <div class="barra"><div></div></div>
    <div class="pie"><span>${pie}</span><img src="logo-blanco.png" alt=""></div>
  </div>
</body></html>
`);
console.log('Tarjeta: ' + (vencido ? 'vencido hace ' + dias : 'faltan ' + dias) + ' días → ' + salida);
