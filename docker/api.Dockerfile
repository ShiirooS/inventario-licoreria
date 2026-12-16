# syntax=docker/dockerfile:1
FROM node:22-alpine AS deps
RUN apk add --no-cache openssl
WORKDIR /app
COPY package.json package-lock.json ./
COPY prisma ./prisma
RUN npm ci --legacy-peer-deps && npx prisma generate

FROM deps AS build
COPY tsconfig.base.json nx.json ./
COPY apps/api ./apps/api
COPY libs ./libs
RUN npx tsc -p apps/api/tsconfig.json && npx tsc-alias -p apps/api/tsconfig.json

# Runtime keeps node_modules (prisma CLI and tsx) so `migrate` and `seed` run from this same image.
FROM node:22-alpine AS runtime
RUN apk add --no-cache openssl
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/prisma ./prisma
COPY --from=build --chown=node:node /app/package.json ./package.json
COPY --from=build --chown=node:node /app/dist ./dist
USER node
EXPOSE 3333
CMD ["node", "dist/api/apps/api/src/main.js"]
