FROM node:24-alpine
WORKDIR /app
COPY relay.mjs .
USER node
ENV PORT=8787 HOST=0.0.0.0 CHAT_DB=:memory:
EXPOSE 8787
CMD ["node", "relay.mjs"]
