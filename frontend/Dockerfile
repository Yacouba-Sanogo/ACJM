# ---- Build ----
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

# ---- Serveur web ----
FROM nginx:1.31-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist/acjm-web/browser /usr/share/nginx/html
# URL de l'API injectée au démarrage (vide = même domaine, via le proxy /api ci-dessous)
ENV API_URL=""
CMD ["sh", "-c", "printf 'window.ACJM_CONFIG = { apiUrl: \"%s\" };\\n' \"$API_URL\" > /usr/share/nginx/html/config.js && exec nginx -g 'daemon off;'"]
EXPOSE 80
