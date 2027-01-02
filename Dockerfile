# Keep the Node version in step with .nvmrc. Both images must use the same Debian release, as
# better-sqlite3 and Prisma's schema engine are native binaries.
ARG NODE_VERSION=26.15.1

FROM node:${NODE_VERSION}-trixie AS base
WORKDIR /app
ENV HUSKY=0 COREPACK_ENABLE_DOWNLOAD_PROMPT=0
# Node 25 and later don't include Corepack, which provides Yarn.
RUN npm install -g corepack@0.37.0
COPY package.json yarn.lock .yarnrc.yml ./

FROM base AS build
RUN yarn install --immutable
COPY . .
RUN yarn build

# The build output has everything the server needs, but not the Prisma CLI, which updates the
# database on startup. Install only that, at the versions in yarn.lock.
FROM base AS prisma-cli
RUN node -e " \
  const { packageManager, dependencies } = require('./package.json'); \
  const { prisma } = dependencies; \
  const manifest = { private: true, packageManager, dependencies: { prisma } }; \
  fs.writeFileSync('package.json', JSON.stringify(manifest))" \
  && yarn install --no-immutable

FROM node:${NODE_VERSION}-trixie-slim
WORKDIR /app
# openssl is for Prisma's schema engine. tzdata is for SQLite's 'localtime', which ignores Node's
# own timezone data.
RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl tzdata \
  && rm -rf /var/lib/apt/lists/* \
  && install -d -o node -g node /data

COPY --from=prisma-cli /app/node_modules ./node_modules
COPY --from=build /app/.output ./.output
COPY prisma.config.ts ./
COPY prisma/schema.prisma ./prisma/
COPY --chmod=755 deploy/entrypoint.sh ./

ENV NODE_ENV=production \
  PORT=3000 \
  DATABASE_URL=file:/data/chronicle.db \
  CHECKPOINT_DISABLE=1 \
  PRISMA_HIDE_UPDATE_MESSAGE=1

USER node
VOLUME /data
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s \
  CMD ["node", "-e", "fetch('http://127.0.0.1:' + process.env.PORT + '/health').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
CMD ["./entrypoint.sh"]
