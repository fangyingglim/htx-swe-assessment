# Stage 1: run the tests, then turn the React code into plain HTML, CSS and JavaScript
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm test || (echo "BUILD FAILED: frontend unit tests failed" && exit 1)
RUN npm run build

# Stage 2: the final image, just nginx and the built files
FROM nginx:stable-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
