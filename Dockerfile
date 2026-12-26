FROM node:22-alpine
WORKDIR /app
COPY package.json dashboard.html camera.html clock.html app.html index.html phone.html pipeline.html manifest.webmanifest sw.js ./
COPY engine engine
COPY agents agents
COPY site site
COPY data data
COPY scripts/serve.mjs scripts/serve.mjs
COPY server server
ENV PORT=8080 AMBER_STORE=/data
RUN mkdir /data && chown node /data
USER node
VOLUME /data
EXPOSE 8080
# the lighter WebAssembly compiler halves the memory of the photo agent, so it fits a small server
CMD ["node", "--liftoff-only", "server/index.mjs"]
