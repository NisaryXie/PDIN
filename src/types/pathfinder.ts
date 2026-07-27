export type ViewKey = "intake" | "admin" | "questions" | "report" | "memory";

export type UserRole = "client" | "admin";

export type AuthUser = {
  id: string;
  name: string;
  email: string;
  password: string;
  role: UserRole;
  clientId?: string;
  createdAt: string;
};

export type AuthSession = {
  userId: string;
  startedAt: string;
};

export type Question = {
  id: string;
  layer: number;
  category: string;
  weight: number;
  relevance: number;
  text: string;
  hint: string;
};

export type DataSource = {
  id: string;
  name: string;
  type: string;
  confidence: number;
  status: string;
  references?: KnowledgeReference[];
};

export type KnowledgeReference = {
  id: string;
  sourceId: string;
  name: string;
  mimeType: string;
  size: number;
  uploadedAt: string;
  textPreview?: string;
  dataUrl?: string;
};

export type ReportVersion = {
  version: string;
  createdAt: string;
  completion: number;
  status?: "generated" | "failed" | "manual";
  model?: string;
  html: string;
};

export type GeneratedReportSection = {
  layer: number;
  title: string;
  content: string;
  score: number;
  decisionImpact: string;
};

export type GeneratedReport = {
  executiveSummary: string;
  currentSuccessProbability: number;
  potentialSuccessProbability: number;
  biggestStrength: string;
  biggestConstraint: string;
  primaryRecommendation: string;
  sections: GeneratedReportSection[];
  finalRecommendation: string;
};

export type ClientProfile = {
  id: string;
  userId?: string;
  code: string;
  name: string;
  createdAt: string;
  answers: Record<string, string>;
  reports: ReportVersion[];
};

export type PathfinderState = {
  activeClientId: string;
  activeSession?: AuthSession;
  users: AuthUser[];
  clients: ClientProfile[];
  questions: Question[];
  sources: DataSource[];
};

export type BrowserSpeechRecognitionAlternative = {
  transcript: string;
  confidence: number;
};

export type BrowserSpeechRecognitionResult = {
  readonly length: number;
  item(index: number): BrowserSpeechRecognitionAlternative;
  [index: number]: BrowserSpeechRecognitionAlternative;
  isFinal: boolean;
};

export type BrowserSpeechRecognitionEvent = {
  resultIndex: number;
  results: {
    readonly length: number;
    item(index: number): BrowserSpeechRecognitionResult;
    [index: number]: BrowserSpeechRecognitionResult;
  };
};

export type BrowserSpeechRecognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: BrowserSpeechRecognitionEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

export type BrowserSpeechRecognitionConstructor = new () => BrowserSpeechRecognition;

declare global {
  interface Window {
    webkitSpeechRecognition?: BrowserSpeechRecognitionConstructor;
    SpeechRecognition?: BrowserSpeechRecognitionConstructor;
  }
}
