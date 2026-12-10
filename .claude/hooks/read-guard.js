#!/usr/bin/env node
'use strict';
/*
 * Hook PreToolUse : refuse la lecture intégrale d'un fichier de plus de 12 Ko
 * (vendor/ compris). Couvre l'outil Read sans offset/limit et `cat fichier` en Bash.
 * Une lecture par plage (offset + limit, sed -n, grep, tools/map.sh) reste autorisée.
 */
const fs = require('fs');
const path = require('path');
const LIMITE = 12 * 1024;

function refuser(fichier, taille) {
  process.stdout.write(JSON.stringify({
    hookSpecificOutput: {
      hookEventName: 'PreToolUse',
      permissionDecision: 'deny',
      permissionDecisionReason:
        `${fichier} fait ${Math.round(taille / 1024)} Ko (> 12 Ko) : lecture intégrale refusée. ` +
        'Localisez d\'abord (tools/map.sh, grep -n), puis lisez la plage utile (offset/limit ou sed -n).'
    }
  }));
  process.exit(0);
}

function taille(f, base) {
  try {
    const p = path.resolve(base || process.cwd(), f);
    const s = fs.statSync(p);
    return s.isFile() ? s.size : 0;
  } catch (e) { return 0; }
}

let brut = '';
process.stdin.on('data', d => { brut += d; });
process.stdin.on('end', () => {
  let ev;
  try { ev = JSON.parse(brut); } catch (e) { process.exit(0); }
  const outil = ev.tool_name, entree = ev.tool_input || {}, base = ev.cwd;

  if (outil === 'Read' && entree.file_path && entree.offset == null && entree.limit == null) {
    if (/\.(png|jpe?g|gif|webp|pdf)$/i.test(entree.file_path)) process.exit(0); // images : lecture visuelle
    const t = taille(entree.file_path, base);
    if (t > LIMITE) refuser(entree.file_path, t);
  }

  if (outil === 'Bash' && typeof entree.command === 'string') {
    // `cat a b`, `less f`, `more f` lancés seuls ou en tête de pipeline
    const m = entree.command.match(/^\s*(?:cat|less|more)\s+([^|;&<>]+)/);
    if (m) {
      m[1].trim().split(/\s+/).filter(a => !a.startsWith('-')).forEach(f => {
        const t = taille(f.replace(/^["']|["']$/g, ''), base);
        if (t > LIMITE) refuser(f, t);
      });
    }
  }
  process.exit(0);
});
