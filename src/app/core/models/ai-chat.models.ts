/**
 * AI Chat Models
 *
 * Data models for the RabbitIC AI backend API.
 * These are separate from the existing WeavoGo models.
 */

// ─── Auth ────────────────────────────────────────────────────────

export interface AiLoginRequest {
  username: string;
  secret: string;
}

export interface AiLoginResponse {
  username: string;
  token: string;
  created: boolean;
}

export interface AiUser {
  username: string;
  token: string;
}

// ─── Chat / Conversations ────────────────────────────────────────

export interface AiChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export interface AiConversation {
  id: number;
  title: string;
  createdAt: string;
  messages?: AiChatMessage[];
}

export interface AiChatRequest {
  conversationId?: number;
  model: string;
  message: string;
}

// ─── Streaming parse result ──────────────────────────────────────

export interface AiStreamChunk {
  message?: {
    content?: string;
  };
}
