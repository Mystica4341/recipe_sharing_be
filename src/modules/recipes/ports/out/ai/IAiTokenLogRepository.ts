export const AI_TOKEN_LOG_REPOSITORY_PORT = Symbol('AI_TOKEN_LOG_REPOSITORY_PORT');

export interface CreateAiTokenLogInput {
  userId: string | null;
  recipeId: string | null;
  model: string;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
}

export interface IAiTokenLogRepository {
  create(input: CreateAiTokenLogInput): Promise<void>;
}
