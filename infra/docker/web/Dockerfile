ARG NODE_VERSION=24
FROM node:${NODE_VERSION}-bookworm-slim
ARG PNPM_VERSION=10
RUN apt-get update \
 && apt-get install -y --no-install-recommends git ca-certificates python3 \
 && rm -rf /var/lib/apt/lists/*
RUN npm install -g pnpm@${PNPM_VERSION}
# Контейнер працює від UID/GID хоста (див. docker-compose.yml), тому HOME має бути доступний будь-якому користувачу.
ENV HOME=/tmp/home NEXT_TELEMETRY_DISABLED=1
RUN mkdir -p /tmp/home && chmod 1777 /tmp/home
WORKDIR /repo
EXPOSE 3000
