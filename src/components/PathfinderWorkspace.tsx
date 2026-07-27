"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createInitialState, normalizeState, storageKey } from "@/lib/pathfinder-data";
import {
  completionPercent,
  currentClient,
  reportMetrics,
  reportSections,
  summarizeAnswer
} from "@/lib/pathfinder-report";
import type {
  AuthUser,
  BrowserSpeechRecognition,
  GeneratedReport,
  KnowledgeReference,
  PathfinderState,
  Question,
  UserRole,
  ViewKey
} from "@/types/pathfinder";

type Props = {
  view: ViewKey;
};

const userRoutes: Array<{ key: ViewKey; href: string; label: string; title: string; mark: string }> = [
  { key: "intake", href: "/app", label: "我的输入", title: "用户引导输入", mark: "⌁" },
  { key: "report", href: "/reports/current", label: "我的报告", title: "报告预览", mark: "◧" }
];

const adminRoutes: Array<{ key: ViewKey; href: string; label: string; title: string; mark: string }> = [
  { key: "admin", href: "/admin", label: "管理后台", title: "管理员配置", mark: "▦" },
  { key: "questions", href: "/questions", label: "问题库管理", title: "问题库与权重映射", mark: "?" },
  { key: "memory", href: "/knowledge", label: "知识库管理", title: "知识库上传与管理", mark: "◎" },
  { key: "report", href: "/reports/current", label: "客户报告", title: "客户报告预览", mark: "◧" },
];

function titleFor(view: ViewKey, role: UserRole) {
  const routes = role === "admin" ? adminRoutes : userRoutes;
  return routes.find((route) => route.key === view)?.title ?? "Pathfinder V1";
}

export function PathfinderWorkspace({ view }: Props) {
  const router = useRouter();
  const [state, setState] = useState<PathfinderState | null>(null);
  const [activeQuestionIndex, setActiveQuestionIndex] = useState(0);
  const [answerDraft, setAnswerDraft] = useState("");
  const [newClientName, setNewClientName] = useState("");
  const [newClientEmail, setNewClientEmail] = useState("");
  const [newClientPassword, setNewClientPassword] = useState("client123");
  const [recognition, setRecognition] = useState<BrowserSpeechRecognition | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);
  const [generationMessage, setGenerationMessage] = useState("");

  useEffect(() => {
    const saved = window.localStorage.getItem(storageKey);
    const loaded = saved ? normalizeState(JSON.parse(saved) as PathfinderState) : createInitialState();
    setState(loaded);
  }, []);

  useEffect(() => {
    if (!state) return;
    window.localStorage.setItem(storageKey, JSON.stringify(state));
  }, [state]);

  const activeUser = state?.users.find((user) => user.id === state.activeSession?.userId);
  const activeClient = state ? currentClient(state) : null;
  const activeQuestion = state?.questions[activeQuestionIndex];
  const completion = state ? completionPercent(state) : 0;

  useEffect(() => {
    if (!state) return;
    if (!activeUser) router.replace("/login");
  }, [activeUser, router, state]);

  useEffect(() => {
    if (!activeUser) return;
    if (activeUser.role === "client" && view === "admin") router.replace("/app");
    if (activeUser.role === "client" && view === "questions") router.replace("/app");
    if (activeUser.role === "client" && view === "memory") router.replace("/app");
    if (activeUser.role === "admin" && view === "intake") router.replace("/admin");
  }, [activeUser, router, view]);

  useEffect(() => {
    if (!state || !activeQuestion) return;
    const client = currentClient(state);
    setAnswerDraft(client.answers[activeQuestion.id] || "");
  }, [activeQuestion, activeQuestionIndex, state]);

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return;

    const speech = new SpeechRecognition();
    speech.lang = "zh-CN";
    speech.continuous = true;
    speech.interimResults = true;
    speech.onresult = (event) => {
      let transcript = "";
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        transcript += event.results[index][0].transcript;
      }
      setAnswerDraft(transcript);
    };
    speech.onend = () => setIsRecording(false);
    setRecognition(speech);
  }, []);

  function updateState(updater: (draft: PathfinderState) => PathfinderState) {
    setState((previous) => (previous ? updater(previous) : previous));
  }

  function saveAnswerAndContinue() {
    if (!state || !activeQuestion || activeUser?.role !== "client") return;
    const isLastQuestion = activeQuestionIndex === state.questions.length - 1;
    updateState((draft) => {
      const next = structuredClone(draft);
      const target = currentClient(next);
      target.answers[activeQuestion.id] = answerDraft;
      return next;
    });
    if (isLastQuestion) {
      router.push("/reports/current");
      return;
    }
    setActiveQuestionIndex((index) => Math.min(index + 1, state.questions.length - 1));
  }

  async function generateReportVersion() {
    if (!state) return;
    setIsGeneratingReport(true);
    setGenerationMessage("正在调用大模型生成 Pathfinder 报告...");
    const requestedAt = new Date().toISOString();

    try {
      const response = await fetch("/api/reports/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(state)
      });
      if (!response.ok) {
        throw new Error(`Report API failed with status ${response.status}`);
      }
      const payload = (await response.json()) as {
        report: GeneratedReport;
        model: string;
        warning?: string;
      };

      updateState((draft) => {
        const next = structuredClone(draft);
        const target = currentClient(next);
        const completion = completionPercent(next);
        target.reports.unshift({
          version: `V1.${target.reports.length + 1}`,
          createdAt: requestedAt,
          completion,
          status: payload.warning ? "failed" : "generated",
          model: payload.model,
          html: JSON.stringify(payload.report)
        });
        return next;
      });
      setGenerationMessage(payload.warning ? `已生成兜底报告：${payload.warning}` : `已使用 ${payload.model} 生成报告。`);
    } catch (error) {
      updateState((draft) => {
        const next = structuredClone(draft);
        const target = currentClient(next);
        const completion = completionPercent(next);
        target.reports.unshift({
          version: `V1.${target.reports.length + 1}`,
          createdAt: requestedAt,
          completion,
          status: "failed",
          model: "local-fallback",
          html: JSON.stringify({
            executiveSummary: "报告 API 调用失败，系统已保留当前结构化草稿。请检查 API 配置后重新生成。",
            currentSuccessProbability: reportMetrics(next).probability,
            potentialSuccessProbability: reportMetrics(next).potential,
            biggestStrength: reportMetrics(next).strongest,
            biggestConstraint: reportMetrics(next).weakest,
            primaryRecommendation: "请检查模型供应商配置、网络连接和 API Key，然后重新生成。",
            sections: reportSections(next).map(({ question, title, answer, score }) => ({
              layer: question.layer,
              title,
              content: answer,
              score,
              decisionImpact: `权重 ${question.weight}/10，相关性 ${question.relevance}%。`
            })),
            finalRecommendation: "当前版本是失败兜底稿，不建议作为正式客户交付。"
          } satisfies GeneratedReport)
        });
        return next;
      });
      setGenerationMessage(error instanceof Error ? error.message : "报告生成失败。");
    } finally {
      setIsGeneratingReport(false);
    }
  }

  function saveManualReportVersion() {
    if (!state) return;
    updateState((draft) => {
      const next = structuredClone(draft);
      const target = currentClient(next);
      const completion = completionPercent(next);
      target.reports.unshift({
        version: `V1.${target.reports.length + 1}`,
        createdAt: new Date().toISOString(),
        completion,
        status: "manual",
        model: "manual-snapshot",
        html: `Generated Pathfinder report for ${target.code} at ${completion}% completion.`
      });
      return next;
    });
  }

  function clientCompletion(clientId: string) {
    if (!state) return 0;
    const client = state.clients.find((item) => item.id === clientId);
    if (!client) return 0;
    const answered = state.questions.filter((question) => client.answers[question.id]?.trim()).length;
    return Math.round((answered / state.questions.length) * 100);
  }

  function createClient() {
    if (!state || activeUser?.role !== "admin") return;
    if (!newClientName.trim() || !newClientEmail.trim() || newClientPassword.length < 6) return;
    if (state.users.some((user) => user.email.toLowerCase() === newClientEmail.toLowerCase().trim())) return;

    const code = `P${String(state.clients.length + 1).padStart(3, "0")}`;
    const userId = crypto.randomUUID();
    const clientId = crypto.randomUUID();
    const user: AuthUser = {
      id: userId,
      name: newClientName.trim(),
      email: newClientEmail.toLowerCase().trim(),
      password: newClientPassword,
      role: "client",
      clientId,
      createdAt: new Date().toISOString()
    };
    const client = {
      id: clientId,
      userId,
      code,
      name: newClientName.trim(),
      createdAt: new Date().toISOString(),
      answers: {},
      reports: []
    };
    setState({
      ...state,
      activeClientId: client.id,
      users: [...state.users, user],
      clients: [...state.clients, client]
    });
    setNewClientName("");
    setNewClientEmail("");
    setNewClientPassword("client123");
    setActiveQuestionIndex(0);
  }

  function createQuestion(question: Omit<Question, "id">) {
    if (activeUser?.role !== "admin") return;
    updateState((draft) => ({
      ...draft,
      questions: sortQuestions([...draft.questions, { ...question, id: crypto.randomUUID() }])
    }));
  }

  function updateQuestion(questionId: string, patch: Partial<Omit<Question, "id">>) {
    if (activeUser?.role !== "admin") return;
    updateState((draft) => ({
      ...draft,
      questions: sortQuestions(
        draft.questions.map((question) => (question.id === questionId ? { ...question, ...patch } : question))
      )
    }));
  }

  function deleteQuestion(questionId: string) {
    if (activeUser?.role !== "admin" || state?.questions.length === 1) return;
    updateState((draft) => {
      const next = structuredClone(draft);
      next.questions = next.questions.filter((question) => question.id !== questionId);
      next.clients = next.clients.map((client) => {
        const answers = { ...client.answers };
        delete answers[questionId];
        return { ...client, answers };
      });
      return next;
    });
    setActiveQuestionIndex((index) => Math.max(0, Math.min(index, (state?.questions.length ?? 1) - 2)));
  }

  async function uploadKnowledgeReferences(sourceId: string, files: FileList | null) {
    if (!files?.length || activeUser?.role !== "admin") return;
    const references = await Promise.all(Array.from(files).map((file) => fileToKnowledgeReference(sourceId, file)));
    updateState((draft) => ({
      ...draft,
      sources: draft.sources.map((source) =>
        source.id === sourceId
          ? {
              ...source,
              status: "已上传",
              references: [...(source.references ?? []), ...references]
            }
          : source
      )
    }));
  }

  function removeKnowledgeReference(sourceId: string, referenceId: string) {
    if (activeUser?.role !== "admin") return;
    updateState((draft) => ({
      ...draft,
      sources: draft.sources.map((source) =>
        source.id === sourceId
          ? {
              ...source,
              references: (source.references ?? []).filter((reference) => reference.id !== referenceId)
            }
          : source
      )
    }));
  }

  function logout() {
    if (!state) return;
    setState({ ...state, activeSession: undefined });
    router.replace("/login");
  }

  function toggleVoice() {
    if (!recognition) return;
    if (isRecording) {
      recognition.stop();
      setIsRecording(false);
      return;
    }
    recognition.start();
    setIsRecording(true);
  }

  if (!state || !activeUser || !activeClient || !activeQuestion) {
    return <main className="workspace">Loading Pathfinder workspace...</main>;
  }

  const routes = activeUser.role === "admin" ? adminRoutes : userRoutes;
  const stageLabel =
    activeUser.role === "admin"
      ? `${activeClient.code} · ${activeClient.name}`
      : `Layer ${activeQuestion.layer} · ${activeQuestion.category}`;

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">P</div>
          <div>
            <p className="eyebrow">Pathfinder V1</p>
            <h1>{activeUser.role === "admin" ? "Admin Console" : "Client App"}</h1>
          </div>
        </div>

        <nav className="nav" aria-label="主导航">
          {routes.map((route) => (
            <Link key={route.key} className={`nav-item ${view === route.key ? "active" : ""}`} href={route.href}>
              <span>{route.mark}</span>
              <span>{route.label}</span>
            </Link>
          ))}
        </nav>

        <div className="client-switcher">
          <label htmlFor="clientSelect">{activeUser.role === "admin" ? "管理客户档案" : "当前用户"}</label>
          {activeUser.role === "admin" ? (
            <>
              <select
                id="clientSelect"
                value={state.activeClientId}
                onChange={(event) => {
                  setState({ ...state, activeClientId: event.target.value });
                  setActiveQuestionIndex(0);
                }}
              >
                {state.clients.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.code} · {item.name}
                  </option>
                ))}
              </select>
            </>
          ) : (
            <div className="profile-plate">
              <strong>{activeUser.name}</strong>
              <span>{activeUser.email}</span>
            </div>
          )}
          <button className="ghost-button" onClick={logout}>
            退出登录
          </button>
        </div>
      </aside>

      <main className="workspace">
        <section className="topbar">
          <div>
            <p className="eyebrow">{stageLabel}</p>
            <h2>{titleFor(view, activeUser.role)}</h2>
          </div>
          <div className="status-strip">
            <span>{activeUser.role === "admin" ? "Admin" : "Client"}</span>
            <span>{completion}% 完成</span>
            <span>Report V1.0</span>
          </div>
        </section>

        {view === "intake" && activeUser.role === "client" && (
          <IntakeView
            answerDraft={answerDraft}
            isRecording={isRecording}
            question={activeQuestion}
            questions={state.questions}
            activeQuestionIndex={activeQuestionIndex}
            recognitionAvailable={Boolean(recognition)}
            onAnswerChange={setAnswerDraft}
            onQuestionSelect={setActiveQuestionIndex}
            onPrevious={() => setActiveQuestionIndex((index) => Math.max(index - 1, 0))}
            onSave={saveAnswerAndContinue}
            onVoice={toggleVoice}
          />
        )}

        {view === "admin" && activeUser.role === "admin" && (
          <AdminView
            state={state}
            activeClientId={state.activeClientId}
            clientCompletion={clientCompletion}
            newClientName={newClientName}
            newClientEmail={newClientEmail}
            newClientPassword={newClientPassword}
            onCreateClient={createClient}
            onNewClientEmailChange={setNewClientEmail}
            onNewClientNameChange={setNewClientName}
            onNewClientPasswordChange={setNewClientPassword}
            onSelectClient={(clientId) => setState({ ...state, activeClientId: clientId })}
          />
        )}

        {view === "questions" && activeUser.role === "admin" && (
          <QuestionBankView
            questions={state.questions}
            onCreateQuestion={createQuestion}
            onDeleteQuestion={deleteQuestion}
            onUpdateQuestion={updateQuestion}
          />
        )}

        {view === "report" && (
          <ReportView
            state={state}
            canSaveVersion={activeUser.role === "admin"}
            generationMessage={generationMessage}
            isGenerating={isGeneratingReport}
            onGenerateReport={generateReportVersion}
            onPrint={() => window.print()}
            onSaveVersion={saveManualReportVersion}
          />
        )}

        {view === "memory" &&
          (activeUser.role === "admin" ? (
            <KnowledgeView
              state={state}
              onSourceChange={(sourceId, confidence) => {
                updateState((draft) => ({
                  ...draft,
                  sources: draft.sources.map((source) =>
                    source.id === sourceId ? { ...source, confidence } : source
                  )
                }));
              }}
              onSourceUpload={uploadKnowledgeReferences}
              onSourceReferenceRemove={removeKnowledgeReference}
            />
          ) : (
            <MemoryView state={state} role={activeUser.role} />
          ))}
      </main>
    </div>
  );
}

function IntakeView({
  answerDraft,
  isRecording,
  question,
  questions,
  activeQuestionIndex,
  recognitionAvailable,
  onAnswerChange,
  onQuestionSelect,
  onPrevious,
  onSave,
  onVoice
}: {
  answerDraft: string;
  isRecording: boolean;
  question: Question;
  questions: Question[];
  activeQuestionIndex: number;
  recognitionAvailable: boolean;
  onAnswerChange: (value: string) => void;
  onQuestionSelect: (index: number) => void;
  onPrevious: () => void;
  onSave: () => void;
  onVoice: () => void;
}) {
  return (
    <div className="single-work-grid">
      <section className="panel intake-panel">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">Guided Intake</p>
            <h3>文字 / 语音引导</h3>
          </div>
          <button
            className={`icon-button ${isRecording ? "recording" : ""}`}
            disabled={!recognitionAvailable}
            title={recognitionAvailable ? "语音输入" : "当前浏览器不支持语音识别"}
            onClick={onVoice}
          >
            ◉
          </button>
        </div>

        <div className="question-card">
          <span className="pill">
            Layer {question.layer} · {question.category}
          </span>
          <h4>{question.text}</h4>
          <p>{question.hint}</p>
        </div>

        <div className="question-rail" aria-label="问题导航">
          {questions.map((item, index) => (
            <button
              className={`rail-step ${index === activeQuestionIndex ? "active" : ""}`}
              key={item.id}
              onClick={() => onQuestionSelect(index)}
              title={item.category}
            >
              {item.layer}
            </button>
          ))}
        </div>

        <textarea
          rows={7}
          placeholder="在这里输入用户回答，或点击右上角语音按钮开始转写..."
          value={answerDraft}
          onChange={(event) => onAnswerChange(event.target.value)}
        />

        <div className="action-row">
          <button className="ghost-button" onClick={onPrevious}>
            上一题
          </button>
          <button className="primary-button" onClick={onSave}>
            保存并继续
          </button>
        </div>
      </section>
    </div>
  );
}

function AdminView({
  state,
  activeClientId,
  clientCompletion,
  newClientName,
  newClientEmail,
  newClientPassword,
  onCreateClient,
  onNewClientEmailChange,
  onNewClientNameChange,
  onNewClientPasswordChange,
  onSelectClient
}: {
  state: PathfinderState;
  activeClientId: string;
  clientCompletion: (clientId: string) => number;
  newClientName: string;
  newClientEmail: string;
  newClientPassword: string;
  onCreateClient: () => void;
  onNewClientEmailChange: (value: string) => void;
  onNewClientNameChange: (value: string) => void;
  onNewClientPasswordChange: (value: string) => void;
  onSelectClient: (clientId: string) => void;
}) {
  return (
    <>
      <section className="panel demo-board">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">Tonight Demo Control</p>
            <h3>演示控制台</h3>
          </div>
        </div>
        <div className="metric-grid">
          <div className="metric-tile">
            <span>客户档案</span>
            <strong>{state.clients.length}</strong>
          </div>
          <div className="metric-tile">
            <span>问题层级</span>
            <strong>{state.questions.length}</strong>
          </div>
          <div className="metric-tile">
            <span>数据源</span>
            <strong>{state.sources.length}</strong>
          </div>
          <div className="metric-tile">
            <span>当前完成度</span>
            <strong>{clientCompletion(activeClientId)}%</strong>
          </div>
        </div>
        <div className="demo-flow">
          <span>1 注册真实客户</span>
          <span>2 用户填写真实问题</span>
          <span>3 管理员检查权重</span>
          <span>4 生成报告并保存版本</span>
        </div>
      </section>

      <div className="single-work-grid">
        <section className="panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">Client Registry</p>
              <h3>客户档案与账号</h3>
            </div>
          </div>
          <div className="client-create-form">
            <input
              placeholder="客户姓名"
              value={newClientName}
              onChange={(event) => onNewClientNameChange(event.target.value)}
            />
            <input
              placeholder="客户邮箱"
              value={newClientEmail}
              onChange={(event) => onNewClientEmailChange(event.target.value)}
            />
            <input
              placeholder="初始密码"
              value={newClientPassword}
              onChange={(event) => onNewClientPasswordChange(event.target.value)}
            />
            <button className="primary-button" onClick={onCreateClient}>
              创建真实客户账号
            </button>
          </div>
          <div className="admin-list">
            {state.clients.map((client) => (
              <button
                className={`client-row ${client.id === activeClientId ? "active" : ""}`}
                key={client.id}
                onClick={() => onSelectClient(client.id)}
              >
                <strong>
                  {client.code} · {client.name}
                </strong>
                <span>完成度 {clientCompletion(client.id)}% · 报告版本 {client.reports.length}</span>
              </button>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}

function QuestionBankView({
  questions,
  onCreateQuestion,
  onUpdateQuestion,
  onDeleteQuestion
}: {
  questions: Question[];
  onCreateQuestion: (question: Omit<Question, "id">) => void;
  onUpdateQuestion: (questionId: string, patch: Partial<Omit<Question, "id">>) => void;
  onDeleteQuestion: (questionId: string) => void;
}) {
  const [draft, setDraft] = useState<Omit<Question, "id">>({
    layer: nextQuestionLayer(questions),
    category: "Custom",
    weight: 5,
    relevance: 80,
    text: "",
    hint: ""
  });

  function updateDraft(field: keyof Omit<Question, "id">, value: string | number) {
    setDraft((previous) => ({ ...previous, [field]: value }));
  }

  function addQuestion() {
    if (!draft.category.trim() || !draft.text.trim()) return;
    onCreateQuestion({
      layer: clampNumber(draft.layer, 0, 99),
      category: draft.category.trim(),
      weight: clampNumber(draft.weight, 1, 10),
      relevance: clampNumber(draft.relevance, 1, 100),
      text: draft.text.trim(),
      hint: draft.hint.trim()
    });
    setDraft({
      layer: nextQuestionLayer(questions) + 1,
      category: "Custom",
      weight: 5,
      relevance: 80,
      text: "",
      hint: ""
    });
  }

  return (
    <div className="question-bank-layout">
      <section className="panel question-create-panel">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">Question Governance</p>
            <h3>新增问题</h3>
          </div>
        </div>
        <div className="question-create-form">
          <label>
            层级
            <input
              type="number"
              min={0}
              max={99}
              value={draft.layer}
              onChange={(event) => updateDraft("layer", Number(event.target.value))}
            />
          </label>
          <label>
            分类
            <input value={draft.category} onChange={(event) => updateDraft("category", event.target.value)} />
          </label>
          <label>
            权重
            <input
              type="number"
              min={1}
              max={10}
              value={draft.weight}
              onChange={(event) => updateDraft("weight", Number(event.target.value))}
            />
          </label>
          <label>
            相关性
            <input
              type="number"
              min={1}
              max={100}
              value={draft.relevance}
              onChange={(event) => updateDraft("relevance", Number(event.target.value))}
            />
          </label>
          <label className="wide-field">
            问题
            <textarea
              rows={3}
              value={draft.text}
              placeholder="输入新的引导问题"
              onChange={(event) => updateDraft("text", event.target.value)}
            />
          </label>
          <label className="wide-field">
            提示
            <textarea
              rows={2}
              value={draft.hint}
              placeholder="输入给用户的回答提示"
              onChange={(event) => updateDraft("hint", event.target.value)}
            />
          </label>
          <button className="primary-button" onClick={addQuestion}>
            新增问题
          </button>
        </div>
      </section>

      <section className="panel">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">Question Mapping</p>
            <h3>问题库与权重映射</h3>
          </div>
          <span className="pill">{questions.length} 个问题</span>
        </div>
        <div className="question-admin-list">
          {questions.map((question) => (
            <div className="question-admin-card" key={question.id}>
              <div className="question-admin-meta">
                <label>
                  Layer
                  <input
                    type="number"
                    min={0}
                    max={99}
                    value={question.layer}
                    onChange={(event) => onUpdateQuestion(question.id, { layer: Number(event.target.value) })}
                  />
                </label>
                <label>
                  分类
                  <input
                    value={question.category}
                    onChange={(event) => onUpdateQuestion(question.id, { category: event.target.value })}
                  />
                </label>
                <label>
                  权重
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={question.weight}
                    onChange={(event) => onUpdateQuestion(question.id, { weight: Number(event.target.value) })}
                  />
                </label>
                <label>
                  相关性
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={question.relevance}
                    onChange={(event) => onUpdateQuestion(question.id, { relevance: Number(event.target.value) })}
                  />
                </label>
              </div>
              <label>
                问题内容
                <textarea
                  rows={3}
                  value={question.text}
                  onChange={(event) => onUpdateQuestion(question.id, { text: event.target.value })}
                />
              </label>
              <label>
                回答提示
                <textarea
                  rows={2}
                  value={question.hint}
                  onChange={(event) => onUpdateQuestion(question.id, { hint: event.target.value })}
                />
              </label>
              <div className="action-row">
                <button
                  className="text-button"
                  disabled={questions.length === 1}
                  onClick={() => {
                    if (window.confirm("确认删除这个问题？已有客户对该问题的回答也会被移除。")) {
                      onDeleteQuestion(question.id);
                    }
                  }}
                >
                  删除问题
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function KnowledgeView({
  state,
  onSourceChange,
  onSourceUpload,
  onSourceReferenceRemove
}: {
  state: PathfinderState;
  onSourceChange: (sourceId: string, confidence: number) => void;
  onSourceUpload: (sourceId: string, files: FileList | null) => void;
  onSourceReferenceRemove: (sourceId: string, referenceId: string) => void;
}) {
  const uploadedCount = state.sources.reduce((sum, source) => sum + (source.references?.length ?? 0), 0);

  return (
    <div className="knowledge-layout">
      <section className="panel knowledge-summary">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">Input Sources</p>
            <h3>数据源知识库</h3>
          </div>
        </div>
        <div className="metric-grid">
          <div className="metric-tile">
            <span>数据源分类</span>
            <strong>{state.sources.length}</strong>
          </div>
          <div className="metric-tile">
            <span>已上传文件</span>
            <strong>{uploadedCount}</strong>
          </div>
          <div className="metric-tile">
            <span>平均可信度</span>
            <strong>
              {Math.round(state.sources.reduce((sum, source) => sum + source.confidence, 0) / state.sources.length)}%
            </strong>
          </div>
        </div>
      </section>

      <section className="panel">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">Data Governance</p>
            <h3>知识库上传与管理</h3>
          </div>
        </div>
        <div className="source-admin-grid">
          {state.sources.map((source) => (
            <div className="source-admin-card" key={source.id}>
              <div className="source-admin-head">
                <div>
                  <strong>{source.name}</strong>
                  <p>
                    {source.type} · {source.status} · 已上传 {source.references?.length ?? 0} 个文件
                  </p>
                </div>
                <label className="mini-field">
                  可信度
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={source.confidence}
                    onChange={(event) => onSourceChange(source.id, Number(event.target.value))}
                  />
                </label>
              </div>
              <div className="upload-box">
                <input
                  type="file"
                  multiple
                  accept=".txt,.md,.csv,.json,.pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg,.webp"
                  onChange={(event) => {
                    onSourceUpload(source.id, event.target.files);
                    event.target.value = "";
                  }}
                />
                {(source.references ?? []).length > 0 && (
                  <div className="reference-list">
                    {(source.references ?? []).map((reference) => (
                      <div className="reference-item" key={reference.id}>
                        <span>
                          {reference.name} · {formatFileSize(reference.size)}
                        </span>
                        <button className="text-button" onClick={() => onSourceReferenceRemove(source.id, reference.id)}>
                          删除
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function fileToKnowledgeReference(sourceId: string, file: File): Promise<KnowledgeReference> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    const isTextLike =
      file.type.startsWith("text/") || /\.(txt|md|csv|json)$/i.test(file.name);
    const baseReference = {
      id: crypto.randomUUID(),
      sourceId,
      name: file.name,
      mimeType: file.type || "application/octet-stream",
      size: file.size,
      uploadedAt: new Date().toISOString()
    };

    reader.onload = () => {
      const result = String(reader.result ?? "");
      resolve({
        ...baseReference,
        dataUrl: isTextLike ? undefined : result,
        textPreview: isTextLike ? result.slice(0, 1200) : undefined
      });
    };
    reader.onerror = () => resolve(baseReference);
    if (isTextLike) {
      reader.readAsText(file);
      return;
    }
    reader.readAsDataURL(file);
  });
}

function sortQuestions(questions: Question[]) {
  return [...questions].sort((left, right) => left.layer - right.layer || left.category.localeCompare(right.category));
}

function nextQuestionLayer(questions: Question[]) {
  return questions.reduce((max, question) => Math.max(max, question.layer), -1) + 1;
}

function clampNumber(value: number, min: number, max: number) {
  if (Number.isNaN(value)) return min;
  return Math.min(max, Math.max(min, value));
}

function formatFileSize(size: number) {
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${Math.round(size / 1024)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

function ReportView({
  state,
  canSaveVersion,
  generationMessage,
  isGenerating,
  onGenerateReport,
  onPrint,
  onSaveVersion
}: {
  state: PathfinderState;
  canSaveVersion: boolean;
  generationMessage: string;
  isGenerating: boolean;
  onGenerateReport: () => void;
  onPrint: () => void;
  onSaveVersion: () => void;
}) {
  const client = currentClient(state);
  const latestReport = client.reports[0];
  const generatedReport = parseGeneratedReport(latestReport?.html);
  const metrics = generatedReport
    ? {
        probability: generatedReport.currentSuccessProbability,
        potential: generatedReport.potentialSuccessProbability,
        strongest: generatedReport.biggestStrength,
        weakest: generatedReport.biggestConstraint
      }
    : reportMetrics(state);
  const sections = generatedReport
    ? generatedReport.sections.map((section) => ({
        key: `${section.layer}-${section.title}`,
        layer: section.layer,
        title: section.title,
        score: section.score,
        answer: section.content,
        category: section.title,
        decisionImpact: section.decisionImpact
      }))
    : reportSections(state).map(({ question, title, score, answer }) => ({
        key: question.id,
        layer: question.layer,
        title,
        score,
        answer,
        category: question.category,
        decisionImpact: `权重 ${question.weight}/10，相关性 ${question.relevance}%。该层将影响总体成功概率、关键杠杆排序与路线图优先级。`
      }));

  return (
    <>
      <div className="report-actions">
        <button className="primary-button" disabled={isGenerating} onClick={onGenerateReport}>
          {isGenerating ? "生成中..." : "生成 Pathfinder 报告"}
        </button>
        {canSaveVersion && (
          <button className="ghost-button" onClick={onSaveVersion}>
            保存版本
          </button>
        )}
        <button className="ghost-button" onClick={onPrint}>
          导出 / 打印 PDF
        </button>
      </div>
      {generationMessage && <div className="generation-message">{generationMessage}</div>}
      <article className="report-paper">
        <header className="report-cover">
          <p className="eyebrow">Pathfinder Decision Intelligence Navigator</p>
          <h2>个人战略导航报告</h2>
          <div className="report-meta">
            <div>客户代码</div>
            <div>{client.code}</div>
            <div>评估日期</div>
            <div>{new Date().toLocaleDateString("zh-CN")}</div>
            <div>报告版本</div>
            <div>{latestReport?.version ?? "Draft - not generated"}</div>
            <div>保密等级</div>
            <div>Confidential - For Client Use Only</div>
          </div>
        </header>

        {latestReport ? (
          <section className="generation-banner">
            <strong>报告已生成</strong>
            <span>
              {latestReport.version} · {new Date(latestReport.createdAt).toLocaleString("zh-CN")} · 完成度{" "}
              {latestReport.completion}% · {latestReport.model ?? "model unknown"}
            </span>
          </section>
        ) : (
          <section className="generation-banner pending">
            <strong>报告尚未生成</strong>
            <span>点击上方“生成 Pathfinder 报告”后，本次报告会保存为一个可迭代版本。</span>
          </section>
        )}

        <section className="report-section">
          <h3>执行摘要 Executive Summary</h3>
          {generatedReport?.executiveSummary && <p>{generatedReport.executiveSummary}</p>}
          <div className="summary-grid">
            <div>当前成功概率</div>
            <div>{metrics.probability}%</div>
            <div>潜在成功概率</div>
            <div>{metrics.potential}%（完成关键杠杆后）</div>
            <div>最大优势</div>
            <div>{metrics.strongest}</div>
            <div>最大限制</div>
            <div>{metrics.weakest}</div>
            <div>最重要建议</div>
            <div>{generatedReport?.primaryRecommendation ?? "未来 90 天聚焦 V1 可交付版本、真实客户验证和关键杠杆改善，不扩张到完整生态系统。"}</div>
          </div>
        </section>

        {sections.map(({ key, layer, title, score, answer, category, decisionImpact }) => (
          <section className="report-section" key={key}>
            <h3>
              第{layer}层：{title}
            </h3>
            <p>{answer}</p>
            <div className="section-table">
              <div className="head">维度 Dimension</div>
              <div className="head">当前评分 Score</div>
              <div className="head">决策影响 Decision Impact</div>
              <div>{category}</div>
              <div>{score}/100</div>
              <div>{decisionImpact}</div>
            </div>
          </section>
        ))}

        <section className="report-section">
          <h3>最终建议 Final Recommendation</h3>
          <p>
            {generatedReport?.finalRecommendation ??
              "当前最应该做的不是继续扩大理论，而是把已有 Pathfinder 框架压缩成可交付版本，并用真实客户反馈持续校准。V1 只需要做到：客户愿意说真话，系统能整理信息，报告能指出关键路径，客户愿意为结果付费。"}
          </p>
        </section>
      </article>
    </>
  );
}

function parseGeneratedReport(value: string | undefined): GeneratedReport | null {
  if (!value) return null;
  try {
    const parsed = JSON.parse(value) as GeneratedReport;
    if (!parsed.sections?.length) return null;
    return parsed;
  } catch {
    return null;
  }
}

function MemoryView({ state, role }: { state: PathfinderState; role: UserRole }) {
  const client = currentClient(state);
  const memories = useMemo(
    () =>
      state.questions
        .filter((question) => client.answers[question.id]?.trim())
        .map((question) => ({
          title: `Layer ${question.layer} · ${question.category}`,
          body: summarizeAnswer(client.answers[question.id], "")
        })),
    [client, state.questions]
  );

  return (
    <div className="work-grid">
      <section className="panel">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">{role === "admin" ? "Client Knowledge Base" : "Personal Knowledge Base"}</p>
            <h3>{role === "admin" ? "客户知识库" : "个人知识库"}</h3>
          </div>
        </div>
        <div className="memory-list">
          {memories.length > 0 ? (
            memories.map((item) => (
              <div className="memory-item" key={item.title}>
                <strong>{item.title}</strong>
                <p>{item.body}</p>
              </div>
            ))
          ) : (
            <div className="memory-item">
              <strong>暂无知识条目</strong>
              <p>完成用户输入后，这里会形成该客户的长期记忆。</p>
            </div>
          )}
        </div>
      </section>

      <section className="panel compact-panel">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">Report Versions</p>
            <h3>历史版本</h3>
          </div>
        </div>
        <div className="version-list">
          {client.reports.length > 0 ? (
            client.reports.map((report) => (
              <div className="version-item" key={`${report.version}-${report.createdAt}`}>
                <strong>{report.version}</strong>
                <p>
                  {new Date(report.createdAt).toLocaleString("zh-CN")} · 完成度 {report.completion}%
                </p>
              </div>
            ))
          ) : (
            <div className="version-item">
              <strong>暂无历史版本</strong>
              <p>{role === "admin" ? "生成报告后点击保存版本。" : "管理员发布报告后会显示在这里。"}</p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
