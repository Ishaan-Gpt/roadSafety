FROM node:22-alpine
WORKDIR /app
COPY package.json clock.html app.html index.html phone.html pipeline.html manifest.webmanifest sw.js ./
COPY engine engine
COPY site site
COPY data data
COPY scripts/serve.mjs scripts/serve.mjs
COPY server server
ENV PORT=8080 AMBER_STORE=/data
RUN mkdir /data && chown node /data
USER node
VOLUME /data
EXPOSE 8080
CMD ["node", "server/index.mjs"]
