FROM node:22-bookworm-slim AS builder

WORKDIR /app
COPY package.json bun.lock* package-lock.json* ./
RUN npm install

COPY . .
RUN npm run build

FROM node:22-bookworm-slim

RUN apt-get update \
  && apt-get install -y --no-install-recommends ghostscript ca-certificates \
  && rm -rf /var/lib/apt/lists/* \
  && groupadd -r docutools && useradd -r -g docutools -m docutools

WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000

COPY --from=builder --chown=docutools:docutools /app/node_modules ./node_modules
COPY --from=builder --chown=docutools:docutools /app/frontend/dist ./frontend/dist
COPY --from=builder --chown=docutools:docutools /app/frontend/public ./frontend/public
COPY --from=builder --chown=docutools:docutools /app/server.ts ./server.ts
COPY --from=builder --chown=docutools:docutools /app/pdfToolsExtra.ts ./pdfToolsExtra.ts
COPY --from=builder --chown=docutools:docutools /app/server ./server
COPY --from=builder --chown=docutools:docutools /app/package.json ./package.json

USER docutools
EXPOSE 3000

CMD ["node", "server.ts"]
