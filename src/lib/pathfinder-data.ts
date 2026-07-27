import type { DataSource, PathfinderState, Question } from "@/types/pathfinder";

export const storageKey = "pathfinder_v1_state";

export const defaultQuestions: Question[] = [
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

export const defaultSources: DataSource[] = [
  { id: "human", name: "Human Intelligence", type: "经验/直觉/访谈", confidence: 90, status: "启用" },
  { id: "bazi", name: "Bazi 八字", type: "命理蓝图", confidence: 65, status: "人工录入" },
  { id: "qimen", name: "Qimen 奇门", type: "时空决策参考", confidence: 60, status: "人工录入" },
  { id: "industry", name: "行业数据", type: "市场/竞品/趋势", confidence: 80, status: "待接入" },
  { id: "finance", name: "财务数据", type: "现金流/资产/负债", confidence: 85, status: "人工录入" },
  { id: "macro", name: "金融指标", type: "利率/汇率/市场指标", confidence: 75, status: "待接入" },
  { id: "people", name: "人事数据", type: "团队/合伙/授权", confidence: 72, status: "人工录入" }
];

export const layerTitles = [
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

export function createInitialState(): PathfinderState {
  const adminUser = {
    id: crypto.randomUUID(),
    name: "Pathfinder Admin",
    email: "admin@pathfinder.local",
    password: "admin123",
    role: "admin" as const,
    createdAt: new Date().toISOString()
  };
  const clientUser = {
    id: crypto.randomUUID(),
    name: "Prototype Client",
    email: "client@pathfinder.local",
    password: "client123",
    role: "client" as const,
    createdAt: new Date().toISOString()
  };
  const firstClient = {
    id: crypto.randomUUID(),
    userId: clientUser.id,
    code: "P001",
    name: "Prototype Client",
    createdAt: new Date().toISOString(),
    answers: {},
    reports: []
  };

  return {
    activeClientId: firstClient.id,
    users: [{ ...clientUser, clientId: firstClient.id }, adminUser],
    clients: [firstClient],
    questions: defaultQuestions,
    sources: defaultSources
  };
}

export function normalizeState(state: PathfinderState): PathfinderState {
  if (state.users?.length) return state;

  const next = createInitialState();
  return {
    ...next,
    activeClientId: state.activeClientId || next.activeClientId,
    clients: state.clients?.length ? state.clients : next.clients,
    questions: state.questions?.length ? state.questions : next.questions,
    sources: state.sources?.length ? state.sources : next.sources
  };
}
