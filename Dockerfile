# backend/Dockerfile
FROM node:20-alpine

# 安装系统依赖 (Sharp 和 SQLite 需要的构建工具)
RUN apk update && apk add --no-cache build-base gcc autoconf automake zlib-dev libpng-dev nasm bash vips-dev

WORKDIR /opt/app

# 先只拷贝依赖定义，利用 Docker 缓存层
COPY package.json package-lock.json* ./

# 安装依赖 (纯净安装)
RUN npm ci --omit=dev

# 拷贝源码 (此时 .dockerignore 会排除 node_modules)
COPY . .

# 设置环境变量用于构建
ENV NODE_ENV=production

# 构建 Admin 面板
RUN npm run build

# 暴露端口
EXPOSE 1337

# 启动
CMD ["npm", "run", "start"]