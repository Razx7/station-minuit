#!/usr/bin/env bash
# Met à jour le paramètre anti-cache ?v= de toutes les ressources d'index.html.
# Usage : tools/bump-version.sh [version]   (défaut : version actuelle + 1)
set -euo pipefail
cd "$(dirname "$0")/.."
actuelle=$(grep -oE '\?v=[0-9]+' index.html | head -1 | cut -c4-)
nouvelle="${1:-$(( ${actuelle:-0} + 1 ))}"
[[ "$nouvelle" =~ ^[0-9A-Za-z._-]+$ ]] || { echo "Version invalide : $nouvelle" >&2; exit 1; }
sed -i.bak -E "s/\?v=[0-9A-Za-z._-]+/?v=$nouvelle/g" index.html && rm -f index.html.bak
echo "index.html : ?v=${actuelle:-?} → ?v=$nouvelle"
