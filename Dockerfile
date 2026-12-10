# build
FROM node:20-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build -- --configuration production

# runtime: nginx serve os arquivos e repassa /api para a API
FROM nginx:1.27-alpine
ENV API_URL=http://api:8080
COPY docker/nginx.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist/work-track-angular/browser /usr/share/nginx/html
EXPOSE 80
