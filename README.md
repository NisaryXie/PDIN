# Pathfinder V1 Decision Navigator

Pathfinder V1 是一个可试用的浏览器原型，用于验证核心流程：

- 用户通过文字或浏览器语音识别回答引导问题
- 管理员配置问题权重、相关性、数据源可信度，并按数据源上传知识库文件
- 系统按 Pathfinder 报告结构生成 0-10 层报告
- 每个客户拥有独立档案、个性化输入与报告版本记录

## 工程结构

```text
src/
  app/
    app/page.tsx
    admin/page.tsx
    questions/page.tsx
    reports/[id]/page.tsx
    knowledge/page.tsx
    globals.css
  components/
    PathfinderWorkspace.tsx
  lib/
    pathfinder-data.ts
    pathfinder-report.ts
  types/
    pathfinder.ts
docs/
  ARCHITECTURE.md
```

## 运行方式

安装依赖：

```bash
npm install
```

启动开发环境：

```bash
npm run dev
```

默认访问：

```text
http://localhost:3000/login
```

当前阶段已经升级为 Next.js + TypeScript 工程。数据暂存在浏览器 `localStorage`，阶段 2 会接入数据库和后端 API。

报告生成已经接入 OpenAI-compatible Chat Completions API。请在本地 `.env.local` 配置：

```bash
OPENAI_COMPAT_BASE_URL="https://www.dmxapi.cn/v1"
OPENAI_COMPAT_API_KEY="your-api-key"
OPENAI_COMPAT_MODEL="gpt-5.5"
OPENAI_COMPAT_TIMEOUT_MS="180000"
```

报告生成协议位于 [src/lib/report-prompt.ts](src/lib/report-prompt.ts)，要求模型返回 0-10 层完整 JSON 报告。服务端会校验并补齐缺失层级，避免演示时模型格式波动导致报告页不可用。

## 本地测试账号

```text
用户端：client@pathfinder.local / client123
管理员：admin@pathfinder.local / admin123
```

用户端与管理员端已经按角色分离：

- 用户：`/app`、`/reports/current`
- 管理员：`/admin`、`/questions`、`/knowledge`、`/reports/current`
- 登录：`/login`
- 注册：`/register`

问题库和知识库仅在管理端维护。管理员可在 `/questions` 管理引导问题、分类、层级、权重和相关性；可在 `/knowledge` 按 Human Intelligence、Bazi 八字、Qimen 奇门、行业数据、财务数据、金融指标、人事数据等数据源上传文件，并维护可信度。用户端只保留引导输入与报告查看，避免客户自行改动问题库或数据源引用。

## 客户演示

今晚演示建议按 [docs/DEMO_PLAN.md](docs/DEMO_PLAN.md) 执行。核心原则是现场创建真实客户账号，并让客户输入真实决策问题，不预置模拟答案。

也可以执行语法检查：

```bash
npm run typecheck
```

## V1 已覆盖的报告结构

1. Executive Summary
2. Layer 0: Reality Verification Engine
3. Layer 1: Identity Blueprint
4. Layer 2: Current Reality & Sustainability
5. Layer 3: Destination Analysis
6. Layer 4: Human Decision Capital
7. Layer 5: Strategy Fit Engine
8. Layer 6: Decision Drivers & Calibration Index
9. Layer 7: Capability Network
10. Layer 8: Leverage Analysis
11. Layer 9: Navigation Roadmap
12. Layer 10: Pathfinder Ecosystem Vision
13. Final Recommendation

## 下一步建议

下一轮实现建议把当前浏览器原型升级成真实全栈版本：

- `users / clients / answers / questions / sources / reports` 数据库表
- 用户登录与管理员角色权限
- 后端 API 保存客户档案与报告版本
- AI 生成服务接入
- HTML 报告导出 PDF 的服务端流程
