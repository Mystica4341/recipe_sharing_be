import { Recipe } from '../../../domain/entities/recipe/Recipe.js';
import {
  type AiChatHistoryTurn,
  type AiChatLanguage,
  type AiChefSource,
} from '../../in/ai/IAiChefService.js';

export const AI_CHEF_PROVIDER_PORT = Symbol('AI_CHEF_PROVIDER_PORT');

export interface AiChefGenerationInput {
  recipe: Recipe;
  systemInstruction: string;
  question: string;
  history: AiChatHistoryTurn[];
  lang: AiChatLanguage;
  maxOutputTokens: number;
}

export interface AiChefGenerationResult {
  reply: string;
  model: string;
  source: AiChefSource;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
}

export interface IAiChefProvider {
  generateReply(input: AiChefGenerationInput): Promise<AiChefGenerationResult>;
}
