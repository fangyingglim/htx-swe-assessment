# Stage 1: turn the TypeScript into JavaScript
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY tsconfig.json ./
COPY src ./src
RUN npm run build

# Stage 2: run the tests
FROM build AS test
COPY tests ./tests
RUN npm test || (echo "BUILD FAILED: backend unit tests failed" && exit 1)

# Stage 3: the final image, with only what is needed to run
FROM node:22-alpine
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
# Copied from the test stage, so there is no image if the tests fail
COPY --from=test /app/dist ./dist
COPY drizzle ./drizzle

# Don't run as root
USER node

# Create the tables, add the seed data, then start the API.
# The first two do nothing if they have already been done
CMD ["sh", "-c", "node dist/db/migrate.js && node dist/db/seed.js && node dist/index.js"]
