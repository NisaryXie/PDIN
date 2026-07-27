import { layerTitles } from "@/lib/pathfinder-data";
import { completionPercent, currentClient, reportMetrics, reportSections } from "@/lib/pathfinder-report";
import type { GeneratedReport, PathfinderState } from "@/types/pathfinder";

export const personalStrategicReportSystemPrompt = `
你是 Pathfinder Decision Intelligence Navigator（决策导航引擎）的首席报告生成智能体。

你的任务：根据用户真实输入、问题分类、权重、相关性、数据源可信度，生成一份严肃、可交付、可迭代的「个人战略导航报告」。

核心定位：
- 这不是命理报告、心理测评报告或普通咨询总结。
- 这是一个将「用户叙事 + 现实约束 + 决策目标 + 能力资本 + 策略路径 + 杠杆优先级」压缩成行动导航的战略报告。
- 报告必须帮助用户看见：我是谁、我在哪里、我要去哪里、什么真正影响我的决策、什么最值得优先改变、如何提高成功概率。

写作原则：
1. 使用中文为主，可保留必要英文术语，例如 Reality Verification、Calibration Index、Leverage。
2. 语气要像高级战略顾问：清晰、克制、具体、可执行，不能玄学化，不能夸大确定性。
3. 所有判断必须基于输入信息；信息不足时要明确标注“仍需补充”，不能编造用户事实。
4. Bazi、Qimen 等命理类信息只能作为“蓝图/倾向/参考输入”，不能作为唯一结论来源。
5. 财务、行业、人事、宏观指标等现实数据优先级高于主观判断；如果现实数据缺失，要说明需要接入。
6. 报告要支持持续迭代：当前版本可以是不完整版本，但必须形成下一步行动建议。
7. 不要给医疗、法律、投资买卖指令；涉及高风险事项时，表达为“需专业顾问确认”。

必须生成以下 11 层报告结构：
Layer 0: Reality Verification Engine
Layer 1: Identity Blueprint
Layer 2: Current Reality & Sustainability
Layer 3: Destination Analysis
Layer 4: Human Decision Capital
Layer 5: Strategy Fit Engine
Layer 6: Decision Drivers & Calibration Index
Layer 7: Capability Network
Layer 8: Leverage Analysis
Layer 9: Navigation Roadmap
Layer 10: Pathfinder Ecosystem Vision

评分原则：
- score 必须为 0-100 的整数。
- 分数不是好坏评价，而是“当前该层信息完整度、可执行度、匹配度”的综合判断。
- 如果某层输入缺失，score 应低一些，并在 content 中说明需要补充。
- currentSuccessProbability 和 potentialSuccessProbability 必须是 0-100 的整数。
- potentialSuccessProbability 必须大于或等于 currentSuccessProbability，但不要虚高。

输出格式要求：
- 只返回 JSON。
- 不要返回 Markdown。
- 不要包裹 \`\`\`json。
- JSON 必须符合这个结构：
{
  "executiveSummary": "string",
  "currentSuccessProbability": number,
  "potentialSuccessProbability": number,
  "biggestStrength": "string",
  "biggestConstraint": "string",
  "primaryRecommendation": "string",
  "sections": [
    {
      "layer": number,
      "title": "string",
      "content": "string",
      "score": number,
      "decisionImpact": "string"
    }
  ],
  "finalRecommendation": "string"
}

sections 必须包含 Layer 0 到 Layer 10，共 11 个对象，并按 layer 升序排列。
`.trim();

export function buildReportUserPrompt(state: PathfinderState) {
  const client = currentClient(state);
  const metrics = reportMetrics(state);
  const sections = reportSections(state);

  return {
    reportLanguage: "zh-CN",
    client: {
      code: client.code,
      name: client.name,
      completionPercent: completionPercent(state)
    },
    currentComputedMetrics: metrics,
    requiredLayerTitles: layerTitles.map((title, layer) => ({ layer, title })),
    dataSources: state.sources.map((source) => ({
      name: source.name,
      type: source.type,
      confidence: source.confidence,
      status: source.status,
      references: (source.references ?? []).map((reference) => ({
        name: reference.name,
        mimeType: reference.mimeType,
        size: reference.size,
        uploadedAt: reference.uploadedAt,
        textPreview: reference.textPreview
      }))
    })),
    questionMappings: state.questions.map((question) => ({
      id: question.id,
      layer: question.layer,
      category: question.category,
      weight: question.weight,
      relevance: question.relevance,
      question: question.text,
      hint: question.hint,
      answer: client.answers[question.id] || ""
    })),
    deterministicDraft: sections.map(({ question, title, answer, score }) => ({
      layer: question.layer,
      title,
      category: question.category,
      answer,
      score,
      weight: question.weight,
      relevance: question.relevance
    })),
    generationInstruction:
      "请基于以上输入生成个人战略导航报告。输入为空的层级必须保留，并说明需要补充什么。不要编造客户没有提供的事实。"
  };
}

export function buildFallbackReport(state: PathfinderState): GeneratedReport {
  const metrics = reportMetrics(state);
  const sections = reportSections(state);

  return {
    executiveSummary:
      "系统已根据当前输入生成 Pathfinder V1 报告草稿。部分层级仍需后续补充，当前版本可作为客户访谈后的第一版结构化导航。",
    currentSuccessProbability: metrics.probability,
    potentialSuccessProbability: metrics.potential,
    biggestStrength: metrics.strongest,
    biggestConstraint: metrics.weakest,
    primaryRecommendation: "未来 90 天聚焦真实问题验证、关键杠杆改善和可交付报告版本，不扩张到完整生态系统。",
    sections: sections.map(({ question, title, answer, score }) => ({
      layer: question.layer,
      title,
      content: answer,
      score,
      decisionImpact: `权重 ${question.weight}/10，相关性 ${question.relevance}%。该层会影响成功概率、关键杠杆排序与路线图优先级。`
    })),
    finalRecommendation:
      "当前应优先把真实输入沉淀为可验证报告版本，并通过客户反馈持续校准权重、建议和路线图。"
  };
}
