import { NextResponse } from "next/server";
import { layerTitles } from "@/lib/pathfinder-data";
import { completionPercent, currentClient, reportMetrics, reportSections } from "@/lib/pathfinder-report";
import type { GeneratedReport, PathfinderState } from "@/types/pathfinder";

const defaultBaseUrl = "https://www.dmxapi.cn/v1";
const defaultModel = "gpt-5.5";

type ChatCompletionResponse = {
  choices?: Array<{
    message?: {
      content?: string;
    };
  }>;
};

function buildFallbackReport(state: PathfinderState): GeneratedReport {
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

function extractJson(content: string): GeneratedReport {
  const fenced = content.match(/```json\s*([\s\S]*?)```/i);
  const raw = fenced?.[1] ?? content;
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) {
    throw new Error("Model response did not contain JSON.");
  }
  return JSON.parse(raw.slice(start, end + 1)) as GeneratedReport;
}

export async function POST(request: Request) {
  const payload = (await request.json()) as PathfinderState | { state: PathfinderState; dryRun?: boolean };
  const state = "state" in payload ? payload.state : payload;
  const dryRun = "state" in payload && payload.dryRun;
  const client = currentClient(state);
  const metrics = reportMetrics(state);
  const baseUrl = process.env.OPENAI_COMPAT_BASE_URL || defaultBaseUrl;
  const apiKey = process.env.OPENAI_COMPAT_API_KEY;
  const model = process.env.OPENAI_COMPAT_MODEL || defaultModel;

  if (dryRun || !apiKey) {
    return NextResponse.json(
      {
        report: buildFallbackReport(state),
        model,
        warning: dryRun
          ? "Dry run enabled. Used deterministic fallback report without calling external model API."
          : "OPENAI_COMPAT_API_KEY is not configured. Used deterministic fallback report."
      },
      { status: 200 }
    );
  }

  const prompt = {
    client: {
      code: client.code,
      name: client.name,
      completion: completionPercent(state)
    },
    metrics,
    questions: state.questions,
    answers: client.answers,
    dataSources: state.sources,
    requiredLayerTitles: layerTitles,
    outputContract: {
      executiveSummary: "string",
      currentSuccessProbability: "number",
      potentialSuccessProbability: "number",
      biggestStrength: "string",
      biggestConstraint: "string",
      primaryRecommendation: "string",
      sections: [
        {
          layer: "number",
          title: "string",
          content: "string",
          score: "number",
          decisionImpact: "string"
        }
      ],
      finalRecommendation: "string"
    }
  };

  const response = await fetch(`${baseUrl.replace(/\/$/, "")}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model,
      messages: [
        {
          role: "system",
          content:
            "You are Pathfinder Decision Intelligence Navigator. Generate a serious Chinese strategic decision report. Return JSON only. Do not add markdown."
        },
        {
          role: "user",
          content: JSON.stringify(prompt)
        }
      ],
      temperature: 0.4
    })
  });

  if (!response.ok) {
    const errorText = await response.text();
    return NextResponse.json(
      {
        report: buildFallbackReport(state),
        model,
        warning: `Model API failed: ${response.status} ${errorText.slice(0, 240)}`
      },
      { status: 200 }
    );
  }

  const completion = (await response.json()) as ChatCompletionResponse;
  const content = completion.choices?.[0]?.message?.content;
  if (!content) {
    return NextResponse.json(
      {
        report: buildFallbackReport(state),
        model,
        warning: "Model API returned an empty response. Used deterministic fallback report."
      },
      { status: 200 }
    );
  }

  try {
    return NextResponse.json({ report: extractJson(content), model });
  } catch (error) {
    return NextResponse.json(
      {
        report: buildFallbackReport(state),
        model,
        warning: error instanceof Error ? error.message : "Unable to parse model response."
      },
      { status: 200 }
    );
  }
}
