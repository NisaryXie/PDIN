# Pathfinder V1 Decision Navigator

Pathfinder V1 是一个可试用的浏览器原型，用于验证核心流程：

- 用户通过文字或浏览器语音识别回答引导问题
- 管理员配置问题权重、相关性与数据源可信度
- 系统按 Pathfinder 报告结构生成 0-10 层报告
- 每个客户拥有独立档案、知识库摘要与报告版本记录

## 工程结构

```text
index.html
src/
  app.js
  styles.css
docs/
  ARCHITECTURE.md
```

## 运行方式

直接用浏览器打开：

```text
index.html
```

当前版本不需要安装依赖，也不需要启动后端服务。数据暂存在浏览器 `localStorage`。

也可以执行语法检查：

```bash
npm run check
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
