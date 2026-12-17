FROM node:24-alpine

RUN corepack enable && corepack prepare pnpm@latest --activate

WORKDIR /app

COPY package.json pnpm-lock.yaml* pnpm-workspace.yaml* ./
RUN pnpm_config_strict_dep_builds=false pnpm install --frozen-lockfile

COPY tsconfig.json ./
COPY src ./src

ENTRYPOINT ["pnpm", "exec", "tsx", "src/index.ts"]
CMD []
