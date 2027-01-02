#!/bin/sh
set -e

# There are no migrations until 1.0. Never add --accept-data-loss here: stopping is what protects
# the data when a schema change would delete some of it.
if ! node_modules/.bin/prisma db push; then
  echo 'Could not update the database, so Chronicle has not started.' >&2
  echo 'If the schema change would lose data, see "Resetting the database" in README.md.' >&2
  exit 1
fi

exec node .output/server/index.mjs
