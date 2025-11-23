
import { Type } from "@google/genai";

// --- Web Speech API Types ---
declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

// --- Chat Types ---

export interface GroundingChunk {
  web?: {
    uri: string;
    title: string;
  };
}

export interface Message {
  id: string;
  role: 'user' | 'model';
  text: string;
  isTyping?: boolean;
  groundingChunks?: GroundingChunk[];
}

// --- Account Plan Types ---

export interface Financials {
  revenue: string;
  growth: string;
  profitMargin: string;
}

export interface Executive {
  name: string;
  title: string;
  notes: string;
}

export interface StrategyItem {
  initiative: string;
  description: string;
}

export interface AccountPlan {
  companyName: string;
  executiveSummary: string;
  financials: Financials;
  keyDecisionMakers: Executive[];
  strategicInitiatives: StrategyItem[];
  competitors: string[];
  recommendedApproach: string;
}

// --- Schema for Gemini JSON Output ---

export const AccountPlanSchema = {
  type: Type.OBJECT,
  properties: {
    companyName: { type: Type.STRING },
    executiveSummary: { type: Type.STRING },
    financials: {
      type: Type.OBJECT,
      properties: {
        revenue: { type: Type.STRING },
        growth: { type: Type.STRING },
        profitMargin: { type: Type.STRING },
      },
      required: ["revenue", "growth", "profitMargin"]
    },
    keyDecisionMakers: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          title: { type: Type.STRING },
          notes: { type: Type.STRING },
        },
        required: ["name", "title", "notes"]
      },
    },
    strategicInitiatives: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          initiative: { type: Type.STRING },
          description: { type: Type.STRING },
        },
        required: ["initiative", "description"]
      },
    },
    competitors: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    recommendedApproach: { type: Type.STRING },
  },
  required: ["companyName", "executiveSummary", "financials", "keyDecisionMakers", "strategicInitiatives", "competitors", "recommendedApproach"],
};
