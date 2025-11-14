# 后端运行手册

本手册覆盖 `backend/`（Mastra + Cloudflare Workers）项目的构建、调试与部署流程。

## 环境要求

- Node.js 18+
- npm 10+
- Cloudflare Wrangler CLI (`npm install -g wrangler`)
- 可访问 OpenAI API 的密钥

## 安装依赖

```bash
cd backend
npm install
```

## 本地调试

1. 配置 `OPENAI_API_KEY`：
   ```bash
   wrangler secret put OPENAI_API_KEY
   ```
2. 启动本地 Worker：
   ```bash
   npm run dev           # 等价于 `wrangler dev`
   ```

Wrangler 默认监听 `http://localhost:8787`，前端 Dev Server 会把 `/api/*` 请求代理到该端口。

### 调试建议

- `npm run typecheck`：运行 `tsc --noEmit`，提前发现类型错误。
- `wrangler dev --remote`：在 Cloudflare 边缘环境运行，复现场景差异。
- Tail logs：`wrangler tail --format=pretty` 观察实时日志。
- 系统日志中若出现 `OPENAI_API_KEY 未配置`，说明 Worker 运行环境未注入密钥。

## 构建与部署

Cloudflare Worker 由 Wrangler 负责构建与上传：

```bash
npm run deploy   # 等价于 `wrangler deploy`
```

部署前需确认：

- `wrangler.toml` 中的 `name` 与目标 Worker 名称一致。
- 已在 Cloudflare KV/环境变量中添加：
  - Secret：`OPENAI_API_KEY`
  - 可选变量：`APP_NAME`

## 健康检查

- `GET /health`：返回 `{ status: "ok" }` 用于监控。

## 故障排查

- **422 参数错误**：确认前端传递的 `prompt` 字符串长度在 4-160 个字符之间。
- **502 生成结果格式异常**：模型未返回合法 JSON，可在日志中查看 `Agent 输出格式不合法` 详情。
- **500 生成失败**：通常是 OpenAI API 错误或限流，可在 `wrangler tail` 中查看堆栈。
