#!/bin/sh
# Vérifie que sharp (compression d'images) se charge dans l'image Docker.
# Si sa partie native pour Alpine (libvips musl) a été sautée par npm,
# on l'installe explicitement ; si ça ne suffit pas, la construction échoue
# au lieu de livrer une API qui renvoie des erreurs 500.
set -eu

check() {
  node -e "require('sharp')" >/dev/null 2>&1
}

if check; then
  echo "[sharp] OK"
  exit 0
fi

VERSION=$(node -p "require('./node_modules/sharp/package.json').version")
echo "[sharp] chargement impossible : installation explicite de sharp@${VERSION} pour linux/musl/x64"
npm install --no-save --omit=dev --no-audit --no-fund \
  --os=linux --libc=musl --cpu=x64 "sharp@${VERSION}"

if check; then
  echo "[sharp] OK après installation explicite"
  exit 0
fi

echo "[sharp] ÉCHEC : sharp ne se charge toujours pas" >&2
node -e "require('sharp')" || true
exit 1
