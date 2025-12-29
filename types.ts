export enum RoleType {
  EXECUTIVE = 'EXECUTIVE',
  PRODUCT_MANAGER = 'PRODUCT_MANAGER',
  DEVELOPER = 'DEVELOPER',
  DESIGNER = 'DESIGNER',
  RESEARCHER = 'RESEARCHER',
  PEER_REVIEWER = 'PEER_REVIEWER'
}

export enum Scenario {
  PRODUCT_DEV = 'PRODUCT_DEV',
  ACADEMIC_RESEARCH = 'ACADEMIC_RESEARCH'
}

export type ArtifactStatus = 'DRAFT' | 'REVIEWING' | 'APPROVED';

export interface ArtifactMetadata {
  version: number;
  lastUpdated: number;
  author: 'AI' | 'User';
}

export interface Artifact {
  id: string;
  title: string;
  content: string; // Markdown supported
  type: 'text' | 'code' | 'image' | 'metrics';
  status: ArtifactStatus;
  metadata: ArtifactMetadata;
  dependencies: string[]; // IDs of other artifacts this depends on
  sourceRefIds: string[]; // IDs of source segments this relates to
  
  // Specific fields
  codeLanguage?: string;
  metricsData?: { name: string; value: number }[];
  imageUrl?: string;
  imagePrompt?: string;
}

export interface RoleResponse {
  role: RoleType;
  summary: string;
  artifacts: Artifact[];
  hasDependencyWarning?: boolean; // For butterfly effect
}

export interface TranslationResult {
  executive?: RoleResponse;
  pm?: RoleResponse;
  developer?: RoleResponse;
  designer?: RoleResponse;
  researcher?: RoleResponse;
  peer?: RoleResponse;
}

export interface SourceSegment {
  id: string;
  text: string;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  timestamp: Date;
}