FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
ARG VITE_API_URL=/api
ARG VITE_APP_DOMAIN
ENV VITE_API_URL=$VITE_API_URL VITE_APP_DOMAIN=$VITE_APP_DOMAIN
RUN npm run build

FROM nginx:stable-alpine AS static-server
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80

# Compose explicitly selects this stage, where backend shares its Docker network.
FROM static-server AS compose
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Default for separate Dokploy applications; no dependency on Docker DNS names.
FROM static-server AS standalone
COPY nginx.standalone.conf /etc/nginx/conf.d/default.conf
