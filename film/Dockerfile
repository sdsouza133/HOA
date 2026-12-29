# Films a gift: it opens the gift's own film page, draws every frame, lays the voices and the music underneath, and hands back an ordinary video. It keeps nothing.
FROM node:22-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends chromium ffmpeg fonts-noto-core ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app
RUN npm init -y >/dev/null && npm install --omit=dev --no-audit --no-fund puppeteer-core@24
COPY server.js ./
ENV NODE_ENV=production CHROME=/usr/bin/chromium
USER node
CMD ["node","server.js"]
