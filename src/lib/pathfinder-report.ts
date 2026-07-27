import { layerTitles } from "@/lib/pathfinder-data";
import type { ClientProfile, PathfinderState, Question } from "@/types/pathfinder";

export function currentClient(state: PathfinderState): ClientProfile {
  const activeUser = state.users.find((user) => user.id === state.activeSession?.userId);
  if (activeUser?.role === "client" && activeUser.clientId) {
    return state.clients.find((client) => client.id === activeUser.clientId) ?? state.clients[0];
  }

  return state.clients.find((client) => client.id === state.activeClientId) ?? state.clients[0];
}

export function answeredQuestions(state: PathfinderState): number {
  const client = currentClient(state);
  return state.questions.filter((question) => client.answers[question.id]?.trim()).length;
}

export function completionPercent(state: PathfinderState): number {
  return Math.round((answeredQuestions(state) / state.questions.length) * 100);
}

export function summarizeAnswer(text: string | undefined, fallback: string): string {
  if (!text?.trim()) return fallback;
  const clean = text.trim().replace(/\s+/g, " ");
  return clean.length > 92 ? `${clean.slice(0, 92)}...` : clean;
}

export function scoreFor(question: Question, client: ClientProfile): number {
  const answer = client.answers[question.id] || "";
  const depth = Math.min(1, answer.trim().length / 260);
  return Math.round(42 + question.weight * 3.2 + question.relevance * 0.18 + depth * 18);
}

export function averageWeight(state: PathfinderState): number {
  return state.questions.reduce((sum, question) => sum + Number(question.weight), 0) / state.questions.length;
}

export function topAnsweredCategory(state: PathfinderState): string {
  const client = currentClient(state);
  const answered = state.questions
    .filter((question) => client.answers[question.id]?.trim())
    .sort((a, b) => scoreFor(b, client) - scoreFor(a, client));

  return answered[0]?.category || "战略判断、复杂问题整合与模式识别";
}

export function lowestScoredCategory(state: PathfinderState): string {
  const client = currentClient(state);
  const answered = state.questions
    .filter((question) => client.answers[question.id]?.trim())
    .sort((a, b) => scoreFor(a, client) - scoreFor(b, client));

  return answered[0]?.category || "产品化、授权杠杆与执行系统";
}

export function reportMetrics(state: PathfinderState) {
  const probability = Math.min(88, Math.round(50 + completionPercent(state) * 0.32 + averageWeight(state) * 1.1));

  return {
    probability,
    potential: Math.min(95, probability + 15),
    strongest: topAnsweredCategory(state),
    weakest: lowestScoredCategory(state)
  };
}

export function reportSections(state: PathfinderState) {
  const client = currentClient(state);

  return state.questions.map((question) => ({
    question,
    title: layerTitles[question.layer],
    score: scoreFor(question, client),
    answer: summarizeAnswer(
      client.answers[question.id],
      "该层信息尚未充分输入。V1 会先保留空位，等待下一轮访谈补充。"
    )
  }));
}
