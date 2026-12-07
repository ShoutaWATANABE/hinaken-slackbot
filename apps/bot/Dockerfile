FROM node:24-alpine

# better-sqlite3 needs Python + build tools to compile its native module
RUN apk add --no-cache python3 make g++

WORKDIR /app

COPY pnpm-workspace.yaml package.json pnpm-lock.yaml ./
COPY packages/shared/package.json packages/shared/
COPY packages/db/package.json packages/db/
COPY apps/bot/package.json apps/bot/

RUN corepack enable && pnpm install --frozen-lockfile

COPY tsconfig.base.json ./
COPY packages/shared packages/shared
COPY packages/db packages/db
COPY apps/bot apps/bot

RUN pnpm --filter @slackbot/bot build

# Remove build tools to reduce image size
RUN apk del python3 make g++

ENV NODE_ENV=production
CMD ["pnpm", "--filter", "@slackbot/bot", "start"]
