FROM node:22-bookworm-slim
WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates \
    && rm -rf /var/lib/apt/lists/*

# Prisma is needed during install and for the migration service.
COPY package*.json prisma.config.js ./
COPY prisma ./prisma
RUN npm ci
COPY src ./src
COPY server.js ./
RUN mkdir -p uploads && chown -R node:node /app

ENV NODE_ENV=production PORT=3000
USER node
EXPOSE 3000
CMD ["node", "server.js"]
