# Stage 1: Build Kanakku static SPA
FROM node:22-slim AS builder

WORKDIR /app

# Skip server-side CUDA binary download in onnxruntime-node (browser build uses onnxruntime-web WASM/WebGPU)
ENV npm_config_onnxruntime_node_install_cuda=skip

COPY package.json package-lock.json* ./
RUN npm ci --onnxruntime-node-install-cuda=skip

COPY . .
RUN npm run build

# Stage 2: Serve production assets via Nginx on port 3000 with SPA fallback
FROM nginx:1.27-alpine

RUN rm -rf /usr/share/nginx/html/* /etc/nginx/conf.d/default.conf
COPY nginx.conf /etc/nginx/conf.d/kanakku.conf
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 3000

CMD ["nginx", "-g", "daemon off;"]
