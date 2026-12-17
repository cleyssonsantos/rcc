// Backup da infraestrutura de terceiros da Central de Aplicação.
//
//   npm run backup                 -> salva em ../../cfo-backup/<data>/  (fora do repositório)
//   npm run backup -- --out <dir>  -> salva em outra pasta (nunca dentro do repositório)
//
// O que é salvo:
//   worker/     todas as abas que o Worker do Brendon serve (aulas, manual, procedimentos,
//               autorizados, histórico, ranking, slides, avisos), em TSV, exatamente como chegam
//   firestore/  as coleções inteiras da Consulta de Aulas (Firebase do Goufix), em NDJSON no
//               formato da API REST do Firestore (dá para reimportar num projeto novo sem conversão)
//   manifest.json  contagens, tamanhos e SHA-256 de cada arquivo
//
// ATENÇÃO: o resultado tem os roteiros (sigilosos), a lista de autorizados e nicks/comentários.
// NUNCA coloque esse backup no repositório público.
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CLASSES, FIREBASE, GID, WORKER_URL } from '../src/config.ts';

const projectDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const repoDir = resolve(projectDir, '..');
const stamp = new Date().toISOString().slice(0, 16).replace('T', '_').replace(':', 'h');
const outArg = process.argv.indexOf('--out');
const outDir = resolve(outArg > -1 ? process.argv[outArg + 1] : join(repoDir, '..', 'cfo-backup'), stamp);

const rel = relative(repoDir, outDir);
if (!rel.startsWith('..') && !rel.startsWith(sep)) {
  console.error(`Recusado: ${outDir} fica dentro do repositório (público). Use uma pasta fora dele.`);
  process.exit(1);
}

const manifest = { createdAt: new Date().toISOString(), worker: { url: WORKER_URL, tabs: [] }, firestore: { project: FIREBASE.projectId, collections: [] } };
const sha256 = (data) => createHash('sha256').update(data).digest('hex');
const save = (path, data) => {
  const full = join(outDir, path);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, data);
  return { file: path, bytes: Buffer.byteLength(data), sha256: sha256(data) };
};

async function fetchRetry(url, init, tries = 4) {
  for (let i = 1; ; i++) {
    try {
      const r = await fetch(url, init);
      if (r.ok) return r;
      if (i >= tries || r.status < 500) throw new Error(`HTTP ${r.status} em ${url.split('?')[0]}`);
    } catch (e) {
      if (i >= tries) throw e;
    }
    await new Promise((r) => setTimeout(r, 1500 * i));
  }
}

// ---------- Worker (planilhas) ----------
const tabs = [
  ...Object.entries(GID).map(([name, gid]) => ({ name, gid })),
  ...CLASSES.map((c) => ({ name: `aula-${c.id}`, gid: c.gid, title: c.name })),
];
console.log(`Worker: ${tabs.length} abas`);
for (const tab of tabs) {
  const text = await (await fetchRetry(`${WORKER_URL}?gid=${tab.gid}&format=tsv`, { cache: 'no-store' })).text();
  const rows = text.split('\n').filter((l) => l.trim() !== '').length;
  const info = save(`worker/${tab.name}__gid${tab.gid}.tsv`, text);
  manifest.worker.tabs.push({ ...tab, rows, ...info });
  console.log(`  ${tab.name.padEnd(18)} gid ${tab.gid.padEnd(11)} ${String(rows).padStart(5)} linhas`);
}

// ---------- Firestore (Consulta de Aulas) ----------
const base = `https://firestore.googleapis.com/v1/projects/${FIREBASE.projectId}/databases/(default)/documents`;
for (const collection of ['classAttendances', 'evaluations']) {
  const lines = [];
  let pageToken = '';
  do {
    const url = `${base}/${collection}?pageSize=300&key=${FIREBASE.apiKey}${pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : ''}`;
    const page = await (await fetchRetry(url)).json();
    for (const doc of page.documents ?? []) lines.push(JSON.stringify(doc));
    pageToken = page.nextPageToken ?? '';
    process.stdout.write(`\rFirestore ${collection}: ${lines.length} documentos`);
  } while (pageToken);
  process.stdout.write('\n');
  const info = save(`firestore/${collection}.ndjson`, lines.join('\n') + '\n');
  manifest.firestore.collections.push({ collection, documents: lines.length, ...info });
}

save('manifest.json', JSON.stringify(manifest, null, 2) + '\n');
save(
  'LEIA-ME.txt',
  `Backup da Central de Aplicação do CFO — ${manifest.createdAt}

CONTEÚDO SIGILOSO (roteiros, autorizados, nicks e comentários). Não publique.

worker/     Abas das planilhas, como o Worker do Brendon entrega (TSV, coluna A = tag...).
            Para restaurar: colar cada TSV numa aba de uma planilha do CFO e apontar a
            central para um leitor próprio (Worker ou Apps Script) com os mesmos gid.
firestore/  Coleções da Consulta de Aulas (Firebase do Goufix), um documento por linha,
            no formato da API REST do Firestore ("name", "fields", "createTime"...).
            Para restaurar: criar um projeto Firebase e enviar cada documento com a API REST
            (os "fields" já estão no formato certo). Depois trocar FIREBASE em src/config.ts.
manifest.json  Contagens e SHA-256 de cada arquivo (para conferir integridade).
`,
);

const total = manifest.worker.tabs.reduce((s, t) => s + t.bytes, 0) + manifest.firestore.collections.reduce((s, c) => s + c.bytes, 0);
console.log(`\nBackup salvo em ${outDir} (${(total / 1024 / 1024).toFixed(1)} MB)`);
