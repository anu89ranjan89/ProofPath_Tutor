import { GoogleGenAI } from "@google/genai";
import { ProviderMode, RuntimeOverride } from "../shared/types.js";

export interface ResolvedProvider {
  mode: ProviderMode;
  apiKey?: string;
}

export function resolveProvider(override?: RuntimeOverride): ResolvedProvider {
  if (override?.provider === "demo") {
    return { mode: "demo" };
  }

  if (override?.provider && override?.apiKey?.trim()) {
    return { mode: override.provider, apiKey: override.apiKey.trim() };
  }

  if (process.env.GEMINI_API_KEY?.trim()) {
    return { mode: "gemini", apiKey: process.env.GEMINI_API_KEY.trim() };
  }
  if (process.env.OPENAI_API_KEY?.trim()) {
    return { mode: "openai", apiKey: process.env.OPENAI_API_KEY.trim() };
  }
  if (process.env.GROQ_API_KEY?.trim()) {
    return { mode: "groq", apiKey: process.env.GROQ_API_KEY.trim() };
  }

  return { mode: "demo" };
}

export async function generateStructuredJSON<T>(params: {
  provider: ResolvedProvider;
  systemInstruction: string;
  userPrompt: string;
  jsonSchema: Record<string, unknown>;
}): Promise<T> {
  const { provider, systemInstruction, userPrompt, jsonSchema } = params;

  if (provider.mode === "gemini" && provider.apiKey) {
    const ai = new GoogleGenAI({ apiKey: provider.apiKey });
    const interaction = await ai.interactions.create({
      model: "gemini-4-hydrogen",
      input: userPrompt,
      system_instruction: systemInstruction,
      store: false,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: jsonSchema,
      },
    });
    const text = interaction.output_text;
    if (!text) {
      throw new Error("Empty response from Gemini Interactions API.");
    }
    return JSON.parse(text) as T;
  }

  if (provider.mode === "openai" && provider.apiKey) {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${provider.apiKey}`,
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content: `${systemInstruction}\nReturn strictly valid JSON matching this schema: ${JSON.stringify(jsonSchema)}`,
          },
          { role: "user", content: userPrompt },
        ],
      }),
    });
    if (!res.ok) {
      throw new Error(`OpenAI API error: ${res.status}`);
    }
    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const content = data.choices?.[0]?.message?.content;
    if (!content) throw new Error("Empty OpenAI response.");
    return JSON.parse(content) as T;
  }

  if (provider.mode === "groq" && provider.apiKey) {
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${provider.apiKey}`,
      },
      body: JSON.stringify({
        model: "llama-3.3-70b-versatile",
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content: `${systemInstruction}\nReturn strictly valid JSON matching this schema: ${JSON.stringify(jsonSchema)}`,
          },
          { role: "user", content: userPrompt },
        ],
      }),
    });
    if (!res.ok) {
      throw new Error(`Groq API error: ${res.status}`);
    }
    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const content = data.choices?.[0]?.message?.content;
    if (!content) throw new Error("Empty Groq response.");
    return JSON.parse(content) as T;
  }

  throw new Error("No live provider configured.");
}
