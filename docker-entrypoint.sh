#!/bin/sh
set -e

# Volume Dokploy : le montage remplace le dossier de l’image.
# Recréer l’arborescence à chaque démarrage (idempotent).
mkdir -p \
  /app/storage/uploads/vehicles \
  /app/storage/uploads/logos \
  /app/storage/uploads/banners \
  /app/storage/uploads/licenses \
  /app/storage/uploads/inspections \
  /app/tmp

# Migrations appliquées avant de lancer l’API : sans elles, les nouvelles
# colonnes manquent et l’API répond 500. Déjà à jour = rien à faire.
# Mettre RUN_MIGRATIONS=false pour les lancer à la main.
if [ "${RUN_MIGRATIONS:-true}" != "false" ] && [ "$1" = "node" ] && [ "$2" = "bin/server.js" ]; then
  echo "[entrypoint] node ace migration:run --force"
  node ace migration:run --force
fi

exec "$@"
