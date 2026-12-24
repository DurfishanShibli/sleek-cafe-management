// Writes one QR code per station in supabase/seed.sql, plus a page to print them all.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import QRCode from 'qrcode';

const root = new URL('..', import.meta.url);
const out = new URL('qr-codes/', root);
const seed = readFileSync(new URL('supabase/seed.sql', root), 'utf8');
const codes = [...seed.matchAll(/\('([^']+)'\)/g)].map((match) => match[1]);
if (!codes.length) throw new Error('No station codes found in supabase/seed.sql');

mkdirSync(out, { recursive: true });
const cards = [];
for (const code of codes) {
  const svg = await QRCode.toString(code, { type: 'svg', errorCorrectionLevel: 'Q', margin: 4 });
  writeFileSync(new URL(`${code}.svg`, out), svg);
  cards.push(`<section>${svg}<h1>${code}</h1><p>Scan in the app to start playing</p></section>`);
}

writeFileSync(
  new URL('print.html', out),
  `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<title>Station QR codes</title>
<style>
  body { margin: 0; font-family: system-ui, sans-serif; color: #000; background: #fff; }
  main { display: grid; grid-template-columns: 1fr 1fr; }
  section { padding: 10mm; text-align: center; border: 1px dashed #999; break-inside: avoid; }
  svg { width: 100%; max-width: 70mm; }
  h1 { margin: 0; font-size: 28pt; }
  p { margin: 2mm 0 0; font-size: 12pt; }
</style>
<main>
${cards.join('\n')}
</main>
</html>
`,
);
console.log(`Wrote ${codes.join(', ')} and print.html to qr-codes/`);
