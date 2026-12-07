# Playwright + pnpm: браузери вже в образі, тому `make e2e` і `make screens` нічого не завантажують.
ARG PLAYWRIGHT_VERSION=1.65.2
FROM mcr.microsoft.com/playwright:v${PLAYWRIGHT_VERSION}-noble

ARG PNPM_VERSION=10.34.9
RUN npm install -g pnpm@${PNPM_VERSION}

ENV HOME=/tmp/home \
    NEXT_TELEMETRY_DISABLED=1
RUN mkdir -p /tmp/home && chmod 1777 /tmp/home

WORKDIR /repo
