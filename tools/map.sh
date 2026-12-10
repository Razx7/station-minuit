#!/usr/bin/env bash
# Carte des fonctions d'un fichier JS : numéro de ligne + déclaration.
# Usage : tools/map.sh src/ui.js [motif]   (motif optionnel pour filtrer)
set -euo pipefail
f="${1:?Usage : tools/map.sh fichier.js [motif]}"
[ -f "$f" ] || { echo "Fichier introuvable : $f" >&2; exit 1; }
echo "# $f — $(wc -c <"$f") octets, $(wc -l <"$f") lignes"
grep -nE '^\s*((async\s+)?function\s+[A-Za-z_$][A-Za-z0-9_$]*|[A-Za-z_$][A-Za-z0-9_$.]*\s*[:=]\s*(async\s+)?function\b|(const|let|var)\s+[A-Za-z_$][A-Za-z0-9_$]*\s*=\s*(async\s+)?(\([^)]*\)|[A-Za-z_$][A-Za-z0-9_$]*)\s*=>|SM\.[A-Za-z_$]+\s*=)' "$f" \
  | sed -E 's/\s*\{\s*$//' | { if [ -n "${2:-}" ]; then grep -i -- "$2"; else cat; fi; } || true
