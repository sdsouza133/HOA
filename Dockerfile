FROM node:22-alpine
RUN apk add --no-cache ffmpeg
WORKDIR /app
COPY package.json server.js ./
COPY public ./public
COPY src ./src
ENV NODE_ENV=production DATA_DIR=/data
CMD ["node","server.js"]
