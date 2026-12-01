#!/bin/sh
# Construit le site de CathIA pour Cloudflare : les fichiers publiés tels quels (index.html est déjà assemblé par build.js).
# Commande de build de Cloudflare (Workers Builds) : sh scripts/construire-worker.sh
set -e
rm -rf build && mkdir build
cp -a index.html sw.js fsggb.png CathIA.jpg library build/
echo "$(find build -type f | wc -l) fichiers"
