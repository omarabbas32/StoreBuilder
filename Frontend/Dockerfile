FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
ARG VITE_API_URL=/api
ARG VITE_APP_DOMAIN
ENV VITE_API_URL=$VITE_API_URL VITE_APP_DOMAIN=$VITE_APP_DOMAIN
# Separate Dokploy applications use an absolute API URL and need no Docker DNS proxy.
RUN case "$VITE_API_URL" in http://*|https://*) cp nginx.standalone.conf nginx.conf ;; esac \
    && npm run build

FROM nginx:stable-alpine
COPY --from=build /app/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
