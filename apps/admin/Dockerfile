FROM node:24-alpine

# better-sqlite3 needs Python + build tools to compile its native module
RUN apk add --no-cache python3 make g++

WORKDIR /app

COPY pnpm-workspace.yaml package.json pnpm-lock.yaml ./
COPY packages/shared/package.json packages/shared/
COPY packages/db/package.json packages/db/
COPY apps/admin/package.json apps/admin/
COPY apps/admin/client/package.json apps/admin/client/

RUN corepack enable && pnpm install --frozen-lockfile

COPY tsconfig.base.json ./
COPY packages/shared packages/shared
COPY packages/db packages/db
COPY apps/admin apps/admin

RUN pnpm --filter @slackbot/admin build && pnpm --filter @slackbot/admin-client build

# Remove build tools to reduce image size
RUN apk del python3 make g++

ENV NODE_ENV=production
CMD ["pnpm", "--filter", "@slackbot/admin", "start"]
