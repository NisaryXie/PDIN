import { NextResponse } from "next/server";
import {
  buildFallbackReport,
  buildReportUserPrompt,
  personalStrategicReportSystemPrompt
} from "@/lib/report-prompt";
import type { GeneratedReport, GeneratedReportSection, PathfinderState } from "@/types/pathfinder";

const defaultBaseUrl = "https://www.dmxapi.cn/v1";
const defaultModel = "gpt-5.5";
const defaultTimeoutMs = 180000;

type ChatCompletionResponse = {
  choices?: Array<{
    message?: {
      content?: string;
    };
  }>;
};

function clampScore(value: unknown, fallback: number) {
  const numberValue = typeof value === "number" && Number.isFinite(value) ? Math.round(value) : fallback;
  return Math.max(0, Math.min(100, numberValue));
}

function asString(value: unknown, fallback: string) {
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

function extractJson(content: string) {
  const fenced = content.match(/```json\s*([\s\S]*?)```/i);
  const raw = fenced?.[1] ?? content;
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) {
    throw new Error("Model response did not contain JSON.");
  }
  return JSON.parse(raw.slice(start, end + 1)) as Partial<GeneratedReport>;
}

function normalizeReport(value: Partial<GeneratedReport>, fallback: GeneratedReport): GeneratedReport {
  const fallbackByLayer = new Map(fallback.sections.map((section) => [section.layer, section]));
  const inputSections = Array.isArray(value.sections) ? value.sections : [];
  const inputByLayer = new Map<number, Partial<GeneratedReportSection>>();

  for (const section of inputSections) {
    if (typeof section?.layer === "number") {
      inputByLayer.set(section.layer, section);
    }
  }

  const sections = Array.from({ length: 11 }, (_, layer) => {
    const source = inputByLayer.get(layer);
    const safeFallback =
      fallbackByLayer.get(layer) ??
      ({
        layer,
        title: `Layer ${layer}`,
        content: "该层信息尚未充分输入，需要在下一轮访谈中补充。",
        score: 35,
        decisionImpact: "信息不足，暂不宜作为关键结论。"
      } satisfies GeneratedReportSection);

    return {
      layer,
      title: asString(source?.title, safeFallback.title),
      content: asString(source?.content, safeFallback.content),
      score: clampScore(source?.score, safeFallback.score),
      decisionImpact: asString(source?.decisionImpact, safeFallback.decisionImpact)
    };
  });

  const currentSuccessProbability = clampScore(
    value.currentSuccessProbability,
    fallback.currentSuccessProbability
  );
  const potentialSuccessProbability = Math.max(
    currentSuccessProbability,
    clampScore(value.potentialSuccessProbability, fallback.potentialSuccessProbability)
  );

  return {
    executiveSummary: asString(value.executiveSummary, fallback.executiveSummary),
    currentSuccessProbability,
    potentialSuccessProbability,
    biggestStrength: asString(value.biggestStrength, fallback.biggestStrength),
    biggestConstraint: asString(value.biggestConstraint, fallback.biggestConstraint),
    primaryRecommendation: asString(value.primaryRecommendation, fallback.primaryRecommendation),
    sections,
    finalRecommendation: asString(value.finalRecommendation, fallback.finalRecommendation)
  };
}

async function callModel({
  baseUrl,
  apiKey,
  model,
  state,
  useJsonMode = true
}: {
  baseUrl: string;
  apiKey: string;
  model: string;
  state: PathfinderState;
  useJsonMode?: boolean;
}) {
  const controller = new AbortController();
  const timeoutMs = Number(process.env.OPENAI_COMPAT_TIMEOUT_MS || defaultTimeoutMs);
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  const body: Record<string, unknown> = {
    model,
    messages: [
      {
        role: "system",
        content: personalStrategicReportSystemPrompt
      },
      {
        role: "user",
        content: JSON.stringify(buildReportUserPrompt(state))
      }
    ],
    temperature: 0.35
  };

  if (useJsonMode) {
    body.response_format = { type: "json_object" };
  }

  try {
    const response = await fetch(`${baseUrl.replace(/\/$/, "")}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(body),
      signal: controller.signal
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Model API failed: ${response.status} ${errorText.slice(0, 240)}`);
    }

    const completion = (await response.json()) as ChatCompletionResponse;
    const content = completion.choices?.[0]?.message?.content;
    if (!content) throw new Error("Model API returned an empty response.");
    return content;
  } finally {
    clearTimeout(timeout);
  }
}

export async function POST(request: Request) {
  const payload = (await request.json()) as PathfinderState | { state: PathfinderState; dryRun?: boolean };
  const state = "state" in payload ? payload.state : payload;
  const dryRun = "state" in payload && payload.dryRun;
  const fallback = buildFallbackReport(state);
  const baseUrl = process.env.OPENAI_COMPAT_BASE_URL || defaultBaseUrl;
  const apiKey = process.env.OPENAI_COMPAT_API_KEY;
  const model = process.env.OPENAI_COMPAT_MODEL || defaultModel;

  if (dryRun || !apiKey) {
    return NextResponse.json(
      {
        report: fallback,
        model,
        warning: dryRun
          ? "Dry run enabled. Used deterministic fallback report without calling external model API."
          : "OPENAI_COMPAT_API_KEY is not configured. Used deterministic fallback report."
      },
      { status: 200 }
    );
  }

  try {
    let content: string;
    try {
      content = await callModel({ baseUrl, apiKey, model, state, useJsonMode: true });
    } catch (error) {
      const message = error instanceof Error ? error.message : "";
      if (!/response_format|json_object|400|422/i.test(message)) {
        throw error;
      }
      content = await callModel({ baseUrl, apiKey, model, state, useJsonMode: false });
    }
    return NextResponse.json({
      report: normalizeReport(extractJson(content), fallback),
      model
    });
  } catch (error) {
    return NextResponse.json(
      {
        report: fallback,
        model,
        warning: error instanceof Error ? error.message : "Unable to generate model report."
      },
      { status: 200 }
    );
  }
}
