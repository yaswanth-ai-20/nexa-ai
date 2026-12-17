export type OrbState = 'idle' | 'listening' | 'thinking' | 'responding';

export type AppView = 'home' | 'chat' | 'tools';

export type LanguageCode =
  | 'en'
  | 'te'
  | 'hi'
  | 'ta'
  | 'kn'
  | 'ml'
  | 'es'
  | 'fr'
  | 'de'
  | 'ja'
  | 'ar';

export type ToolId =
  | 'general'
  | 'coding'
  | 'study'
  | 'writing'
  | 'creative'
  | 'voice';

export interface LanguageConfig {
  code: LanguageCode;
  name: string;
  nativeName: string;
  dir: 'ltr' | 'rtl';
  regionLabel: string;
  speechLang: string;
}

export interface LocalizedStrings {
  navHome: string;
  navChat: string;
  navTools: string;
  navNewChat: string;
  heroEyebrow: string;
  heroTitleStart: string;
  heroTitleAccent: string;
  heroSubtitle: string;
  inputPlaceholder: string;
  voiceListeningPlaceholder: string;
  sendLabel: string;
  micLabel: string;
  micStopLabel: string;
  suggestedTitle: string;
  toolsPreviewTitle: string;
  toolsPageTitle: string;
  toolsPageSubtitle: string;
  launchTool: string;
  activeToolLabel: string;
  sidebarTitle: string;
  newChat: string;
  searchHistory: string;
  todayLabel: string;
  earlierLabel: string;
  noConversations: string;
  copyResponse: string;
  copied: string;
  regenerate: string;
  stopGeneration: string;
  previewBadge: string;
  states: Record<OrbState, string>;
  stateDescriptions: Record<OrbState, string>;
  prompts: Array<{
    title: string;
    prompt: string;
    toolId: ToolId;
  }>;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  toolId?: ToolId;
  isPreviewSample?: boolean;
}

export interface Conversation {
  id: string;
  title: string;
  toolId: ToolId;
  language: LanguageCode;
  updatedAt: string;
  group: 'today' | 'earlier';
  messages: ChatMessage[];
}

export interface AITool {
  id: ToolId;
  name: string;
  category: string;
  description: string;
  capabilities: string[];
  starterPrompt: string;
  accentFrom: string;
  accentTo: string;
}
