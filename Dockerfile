FROM node:26.13.1-bookworm-slim
WORKDIR /app
ENV HUSKY=0
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates \
    && rm -rf /var/lib/apt/lists/*
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci
COPY . .
RUN npm run build
EXPOSE 3000
CMD ["npm", "start"]
