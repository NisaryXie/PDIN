const STORAGE_KEY = "pathfinder_v1_state";

const defaultQuestions = [
  {
    id: "q0",
    layer: 0,
    category: "Reality Verification",
    weight: 10,
    relevance: 95,
    text: "你现在最需要被验证的核心判断是什么？",
    hint: "请描述你最想知道是否真实可行的判断，例如创业方向、收入目标、职业选择、投资判断。"
  },
  {
    id: "q1",
    layer: 1,
    category: "Identity Blueprint",
    weight: 9,
    relevance: 92,
    text: "你天然最擅长用什么方式理解世界和做决定？",
    hint: "可以写你的优势、性格底盘、八字/奇门观察、长期重复出现的行为模式。"
  },
  {
    id: "q2",
    layer: 2,
    category: "Current Reality",
    weight: 10,
    relevance: 96,
    text: "你当前真实的资源、约束和不可牺牲项是什么？",
    hint: "包括财务安全、家庭责任、身体能量、时间窗口、法律或身份限制。"
  },
  {
    id: "q3",
    layer: 3,
    category: "Destination Analysis",
    weight: 9,
    relevance: 90,
    text: "未来 24 个月你真正想抵达的终点是什么？",
    hint: "请拆成收入、产品、家庭、健康、资产、身份转变等目标。"
  },
  {
    id: "q4",
    layer: 4,
    category: "Human Decision Capital",
    weight: 8,
    relevance: 88,
    text: "你过去的经验资本中，哪些能力最能迁移到当前目标？",
    hint: "例如行业经验、管理复杂度、财务判断、跨文化经验、客户洞察、模式识别。"
  },
  {
    id: "q5",
    layer: 5,
    category: "Strategy Fit",
    weight: 10,
    relevance: 94,
    text: "目前有哪些可选路径？每条路径的现金流、长期资产和能量成本如何？",
    hint: "例如创业、找工作、合伙、投资、平台合作、自有系统。"
  },
  {
    id: "q6",
    layer: 6,
    category: "Decision Drivers",
    weight: 8,
    relevance: 91,
    text: "哪些内在驱动力正在影响你的决定？哪些会放大，哪些会拖慢？",
    hint: "例如战略判断、学习校准、产品化、授权、执行系统、完美主义。"
  },
  {
    id: "q7",
    layer: 7,
    category: "Capability Network",
    weight: 9,
    relevance: 93,
    text: "为了达成目标，你现在的能力网络有哪些差距？",
    hint: "请列出现有能力、目标能力和最大缺口。"
  },
  {
    id: "q8",
    layer: 8,
    category: "Leverage Analysis",
    weight: 10,
    relevance: 97,
    text: "如果只能改变 3 件事，哪 3 个杠杆最能提高成功概率？",
    hint: "关注能显著改变结果的动作，而不是平均优化所有事情。"
  },
  {
    id: "q9",
    layer: 9,
    category: "Navigation Roadmap",
    weight: 8,
    relevance: 89,
    text: "未来 7 天、30 天、90 天分别要交付什么？",
    hint: "请用交付物和成功标准表达，不只写愿望。"
  },
  {
    id: "q10",
    layer: 10,
    category: "Ecosystem Vision",
    weight: 6,
    relevance: 78,
    text: "V1 与长期生态系统之间，必须分开的边界是什么？",
    hint: "写清楚现在只做什么，未来再做什么，避免 V1 过度膨胀。"
  }
];

const defaultSources = [
  { id: "human", name: "Human Intelligence", type: "经验/直觉/访谈", confidence: 90, status: "启用" },
  { id: "bazi", name: "Bazi 八字", type: "命理蓝图", confidence: 65, status: "人工录入" },
  { id: "qimen", name: "Qimen 奇门", type: "时空决策参考", confidence: 60, status: "人工录入" },
  { id: "industry", name: "行业数据", type: "市场/竞品/趋势", confidence: 80, status: "待接入" },
  { id: "finance", name: "财务数据", type: "现金流/资产/负债", confidence: 85, status: "人工录入" },
  { id: "macro", name: "金融指标", type: "利率/汇率/市场指标", confidence: 75, status: "待接入" },
  { id: "people", name: "人事数据", type: "团队/合伙/授权", confidence: 72, status: "人工录入" }
];

const layerTitles = [
  "Reality Verification Engine",
  "Identity Blueprint",
  "Current Reality & Sustainability",
  "Destination Analysis",
  "Human Decision Capital",
  "Strategy Fit Engine",
  "Decision Drivers & Calibration Index",
  "Capability Network",
  "Leverage Analysis",
  "Navigation Roadmap",
  "Pathfinder Ecosystem Vision"
];

let state = loadState();
let activeClientId = state.activeClientId;
let activeQuestionIndex = 0;
let recognition = null;

function loadState() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) return JSON.parse(saved);

  const firstClient = {
    id: crypto.randomUUID(),
    code: "P001",
    name: "Prototype Client",
    createdAt: new Date().toISOString(),
    answers: {},
    memories: [],
    reports: []
  };

  return {
    activeClientId: firstClient.id,
    clients: [firstClient],
    questions: defaultQuestions,
    sources: defaultSources
  };
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function currentClient() {
  return state.clients.find((client) => client.id === activeClientId);
}

function answeredQuestions() {
  const client = currentClient();
  return state.questions.filter((question) => client.answers[question.id]?.trim()).length;
}

function completionPercent() {
  return Math.round((answeredQuestions() / state.questions.length) * 100);
}

function renderClientSelect() {
  const select = document.querySelector("#clientSelect");
  select.innerHTML = state.clients
    .map((client) => `<option value="${client.id}">${client.code} · ${client.name}</option>`)
    .join("");
  select.value = activeClientId;
}

function renderQuestion() {
  const question = state.questions[activeQuestionIndex];
  const client = currentClient();
  document.querySelector("#questionCategory").textContent = `Layer ${question.layer} · ${question.category}`;
  document.querySelector("#questionText").textContent = question.text;
  document.querySelector("#questionHint").textContent = question.hint;
  document.querySelector("#answerInput").value = client.answers[question.id] || "";
  document.querySelector("#currentStageLabel").textContent = `Layer ${question.layer} · ${question.category}`;
  document.querySelector("#completionBadge").textContent = `${completionPercent()}% 完成`;
}

function renderSources() {
  const list = document.querySelector("#sourceList");
  list.innerHTML = state.sources
    .map(
      (source) => `
        <div class="source-item">
          <strong>${source.name}</strong>
          <p>${source.type} · 可信度 ${source.confidence}% · ${source.status}</p>
        </div>
      `
    )
    .join("");
}

function renderAdmin() {
  const questionList = document.querySelector("#questionAdminList");
  questionList.innerHTML = state.questions
    .map(
      (question) => `
        <div class="admin-item">
          <div>
            <strong>Layer ${question.layer} · ${question.category}</strong>
            <p>${question.text}</p>
          </div>
          <div>
            <label class="mini-field">权重 <input type="number" min="1" max="10" value="${question.weight}" data-question-weight="${question.id}" /></label>
            <label class="mini-field">相关性 <input type="number" min="1" max="100" value="${question.relevance}" data-question-relevance="${question.id}" /></label>
          </div>
        </div>
      `
    )
    .join("");

  const sourceList = document.querySelector("#sourceAdminList");
  sourceList.innerHTML = state.sources
    .map(
      (source) => `
        <div class="admin-item">
          <div>
            <strong>${source.name}</strong>
            <p>${source.type} · ${source.status}</p>
          </div>
          <label class="mini-field">可信度 <input type="number" min="1" max="100" value="${source.confidence}" data-source-confidence="${source.id}" /></label>
        </div>
      `
    )
    .join("");
}

function summarizeAnswer(text, fallback) {
  if (!text || !text.trim()) return fallback;
  const clean = text.trim().replace(/\s+/g, " ");
  return clean.length > 92 ? `${clean.slice(0, 92)}...` : clean;
}

function scoreFor(question) {
  const client = currentClient();
  const answer = client.answers[question.id] || "";
  const depth = Math.min(1, answer.trim().length / 260);
  return Math.round(42 + question.weight * 3.2 + question.relevance * 0.18 + depth * 18);
}

function reportHtml() {
  const client = currentClient();
  const probability = Math.min(88, Math.round(50 + completionPercent() * 0.32 + averageWeight() * 1.1));
  const potential = Math.min(95, probability + 15);
  const strongest = topAnsweredCategory() || "战略判断、复杂问题整合与模式识别";
  const weakest = lowestScoredCategory() || "产品化、授权杠杆与执行系统";

  const sections = state.questions
    .map((question) => {
      const score = scoreFor(question);
      const answer = summarizeAnswer(
        client.answers[question.id],
        "该层信息尚未充分输入。V1 会先保留空位，等待下一轮访谈补充。"
      );
      return `
        <section class="report-section">
          <h3>第${question.layer}层：${layerTitles[question.layer]}</h3>
          <p>${answer}</p>
          <div class="section-table">
            <div class="head">维度 Dimension</div>
            <div class="head">当前评分 Score</div>
            <div class="head">决策影响 Decision Impact</div>
            <div>${question.category}</div>
            <div>${score}/100</div>
            <div>权重 ${question.weight}/10，相关性 ${question.relevance}%。该层将影响总体成功概率、关键杠杆排序与路线图优先级。</div>
          </div>
        </section>
      `;
    })
    .join("");

  return `
    <header class="report-cover">
      <p class="eyebrow">Pathfinder Decision Intelligence Navigator</p>
      <h2>个人战略导航报告</h2>
      <div class="report-meta">
        <div>客户代码</div><div>${client.code}</div>
        <div>评估日期</div><div>${new Date().toLocaleDateString("zh-CN")}</div>
        <div>报告版本</div><div>Prototype V1.0</div>
        <div>保密等级</div><div>Confidential - For Client Use Only</div>
      </div>
    </header>

    <section class="report-section">
      <h3>执行摘要 Executive Summary</h3>
      <div class="summary-grid">
        <div>当前成功概率</div><div>${probability}%</div>
        <div>潜在成功概率</div><div>${potential}%（完成关键杠杆后）</div>
        <div>最大优势</div><div>${strongest}</div>
        <div>最大限制</div><div>${weakest}</div>
        <div>最重要建议</div><div>未来 90 天聚焦 V1 可交付版本、真实客户验证和关键杠杆改善，不扩张到完整生态系统。</div>
      </div>
    </section>

    ${sections}

    <section class="report-section">
      <h3>最终建议 Final Recommendation</h3>
      <p>当前最应该做的不是继续扩大理论，而是把已有 Pathfinder 框架压缩成可交付版本，并用真实客户反馈持续校准。V1 只需要做到：客户愿意说真话，系统能整理信息，报告能指出关键路径，客户愿意为结果付费。</p>
    </section>
  `;
}

function averageWeight() {
  return state.questions.reduce((sum, question) => sum + Number(question.weight), 0) / state.questions.length;
}

function topAnsweredCategory() {
  const answered = state.questions
    .filter((question) => currentClient().answers[question.id]?.trim())
    .sort((a, b) => scoreFor(b) - scoreFor(a));
  return answered[0]?.category;
}

function lowestScoredCategory() {
  const answered = state.questions
    .filter((question) => currentClient().answers[question.id]?.trim())
    .sort((a, b) => scoreFor(a) - scoreFor(b));
  return answered[0]?.category;
}

function renderReport() {
  document.querySelector("#reportOutput").innerHTML = reportHtml();
}

function renderMemory() {
  const client = currentClient();
  const memories = state.questions
    .filter((question) => client.answers[question.id]?.trim())
    .map((question) => ({
      title: `Layer ${question.layer} · ${question.category}`,
      body: summarizeAnswer(client.answers[question.id], "")
    }));

  document.querySelector("#memoryList").innerHTML =
    memories.length > 0
      ? memories
          .map(
            (item) => `
              <div class="memory-item">
                <strong>${item.title}</strong>
                <p>${item.body}</p>
              </div>
            `
          )
          .join("")
      : `<div class="memory-item"><strong>暂无知识条目</strong><p>完成用户输入后，这里会形成该客户的个人长期记忆。</p></div>`;

  document.querySelector("#versionList").innerHTML =
    client.reports.length > 0
      ? client.reports
          .map(
            (report) => `
              <div class="version-item">
                <strong>${report.version}</strong>
                <p>${new Date(report.createdAt).toLocaleString("zh-CN")} · 完成度 ${report.completion}%</p>
              </div>
            `
          )
          .join("")
      : `<div class="version-item"><strong>暂无历史版本</strong><p>生成报告后点击保存版本。</p></div>`;
}

function renderAll() {
  renderClientSelect();
  renderQuestion();
  renderSources();
  renderAdmin();
  renderReport();
  renderMemory();
}

function switchView(view) {
  document.querySelectorAll(".view").forEach((node) => node.classList.remove("active"));
  document.querySelector(`#${view}View`).classList.add("active");
  document.querySelectorAll(".nav-item").forEach((node) => node.classList.toggle("active", node.dataset.view === view));

  const titles = {
    intake: "用户引导输入",
    admin: "管理员配置",
    report: "报告预览",
    memory: "个人知识库"
  };
  document.querySelector("#pageTitle").textContent = titles[view];
}

function setupVoiceInput() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  const button = document.querySelector("#voiceBtn");
  if (!SpeechRecognition) {
    button.title = "当前浏览器不支持语音识别";
    return;
  }

  recognition = new SpeechRecognition();
  recognition.lang = "zh-CN";
  recognition.continuous = true;
  recognition.interimResults = true;

  recognition.onresult = (event) => {
    let transcript = "";
    for (let index = event.resultIndex; index < event.results.length; index += 1) {
      transcript += event.results[index][0].transcript;
    }
    document.querySelector("#answerInput").value = transcript;
  };

  recognition.onend = () => button.classList.remove("recording");
}

document.querySelectorAll(".nav-item").forEach((button) => {
  button.addEventListener("click", () => switchView(button.dataset.view));
});

document.querySelector("#saveAnswerBtn").addEventListener("click", () => {
  const question = state.questions[activeQuestionIndex];
  const client = currentClient();
  client.answers[question.id] = document.querySelector("#answerInput").value;
  saveState();
  if (activeQuestionIndex < state.questions.length - 1) activeQuestionIndex += 1;
  renderAll();
});

document.querySelector("#prevQuestionBtn").addEventListener("click", () => {
  if (activeQuestionIndex > 0) activeQuestionIndex -= 1;
  renderQuestion();
});

document.querySelector("#clientSelect").addEventListener("change", (event) => {
  activeClientId = event.target.value;
  state.activeClientId = activeClientId;
  activeQuestionIndex = 0;
  saveState();
  renderAll();
});

document.querySelector("#newClientBtn").addEventListener("click", () => {
  const code = `P${String(state.clients.length + 1).padStart(3, "0")}`;
  const client = {
    id: crypto.randomUUID(),
    code,
    name: `Client ${state.clients.length + 1}`,
    createdAt: new Date().toISOString(),
    answers: {},
    memories: [],
    reports: []
  };
  state.clients.push(client);
  activeClientId = client.id;
  state.activeClientId = client.id;
  activeQuestionIndex = 0;
  saveState();
  renderAll();
});

document.querySelector("#questionAdminList").addEventListener("input", (event) => {
  const weightId = event.target.dataset.questionWeight;
  const relevanceId = event.target.dataset.questionRelevance;
  if (weightId) state.questions.find((question) => question.id === weightId).weight = Number(event.target.value);
  if (relevanceId) state.questions.find((question) => question.id === relevanceId).relevance = Number(event.target.value);
  saveState();
  renderReport();
});

document.querySelector("#sourceAdminList").addEventListener("input", (event) => {
  const sourceId = event.target.dataset.sourceConfidence;
  if (sourceId) state.sources.find((source) => source.id === sourceId).confidence = Number(event.target.value);
  saveState();
  renderSources();
});

document.querySelector("#generateReportBtn").addEventListener("click", renderReport);
document.querySelector("#printReportBtn").addEventListener("click", () => window.print());
document.querySelector("#saveVersionBtn").addEventListener("click", () => {
  const client = currentClient();
  client.reports.unshift({
    version: `V1.${client.reports.length}`,
    createdAt: new Date().toISOString(),
    completion: completionPercent(),
    html: reportHtml()
  });
  saveState();
  renderMemory();
});

document.querySelector("#voiceBtn").addEventListener("click", () => {
  if (!recognition) return;
  const button = document.querySelector("#voiceBtn");
  if (button.classList.contains("recording")) {
    recognition.stop();
    button.classList.remove("recording");
  } else {
    recognition.start();
    button.classList.add("recording");
  }
});

setupVoiceInput();
renderAll();
