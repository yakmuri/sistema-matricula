#!/bin/sh
set -e

# Localiza o arquivo de entrada (dist/main.js ou dist/src/main.js, conforme o rootDir).
MAIN=dist/main.js
[ -f "$MAIN" ] || MAIN=dist/src/main.js
BASE=$(dirname "$MAIN")

echo "Aplicando migrations..."
./node_modules/.bin/typeorm migration:run -d "$BASE/database/data-source.js"

# O seed é idempotente: não faz nada se já houver dados.
if [ "${RUN_SEED:-true}" = "true" ]; then
  echo "Carregando dados iniciais..."
  node "$BASE/database/seed.js"
fi

echo "Iniciando a API..."
exec node "$MAIN"