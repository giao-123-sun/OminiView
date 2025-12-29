import { GoogleGenAI, Type, Schema } from "@google/genai";
import { Scenario, TranslationResult, RoleType, SourceSegment, ArtifactStatus, RoleResponse } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// Helper to generate UUIDs
const generateId = () => Math.random().toString(36).substr(2, 9);

// Schema Definition for Structured Output
const artifactSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING, description: "Title of the artifact" },
    content: { type: Type.STRING, description: "Main content (Markdown or Code)" },
    type: { type: Type.STRING, enum: ['text', 'code', 'metrics', 'image'] },
    codeLanguage: { type: Type.STRING, description: "Language for code artifacts" },
    metricsData: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          value: { type: Type.NUMBER }
        }
      }
    },
    imagePrompt: { type: Type.STRING, description: "Prompt for image generation" },
    // V2: Ask AI for dependencies if possible, though we might simulate for stability
    dependencyKeywords: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Keywords to link this artifact to others" }
  },
  required: ["title", "content", "type"]
};

const roleResponseSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    summary: { type: Type.STRING, description: "Role summary" },
    artifacts: { 
      type: Type.ARRAY, 
      items: artifactSchema,
    }
  },
  required: ["summary", "artifacts"]
};

const productDevSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    executive: roleResponseSchema,
    pm: roleResponseSchema,
    developer: roleResponseSchema,
    designer: roleResponseSchema,
  },
  required: ["executive", "pm", "developer", "designer"]
};

const academicSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    researcher: roleResponseSchema,
    peer: roleResponseSchema,
    executive: roleResponseSchema 
  },
  required: ["researcher", "peer", "executive"]
};

// Helper to split input text into segments for Traceability
export const parseSourceSegments = (text: string): SourceSegment[] => {
  // Split by periods, question marks, or newlines, but keep the delimiter
  const segments = text.split(/([.?!:\n]+)/).filter(Boolean);
  const result: SourceSegment[] = [];
  
  let currentId = 0;
  let buffer = "";
  
  for (const seg of segments) {
    if (seg.match(/[.?!:\n]+/)) {
      buffer += seg;
      result.push({
        id: `src-${currentId++}`,
        text: buffer.trim()
      });
      buffer = "";
    } else {
      buffer += seg;
    }
  }
  if (buffer.trim()) {
    result.push({ id: `src-${currentId++}`, text: buffer.trim() });
  }
  
  return result.filter(s => s.text.length > 2); // Filter out empty noise
};

export const translateInput = async (
  input: string, 
  scenario: Scenario
): Promise<{ data: TranslationResult, segments: SourceSegment[] }> => {
  const isProduct = scenario === Scenario.PRODUCT_DEV;
  
  const segments = parseSourceSegments(input);
  const segmentIds = segments.map(s => s.id);

  const systemInstruction = isProduct 
    ? `You are an expert Collaboration Translator for a Product Development Team (V2 Workbench). 
       Analyze the user's input and translate it into 4 distinct perspectives.
       IMPORTANT: Return detailed artifacts. For 'designer', create 'image' types with prompts.
       For 'developer', provide code snippets.`
    : `You are an expert Research Translator.
       Analyze the user's input and translate it into Researcher, Peer, and Industry artifacts.
       For Researcher, provide Python code for experiments.`;

  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: input,
    config: {
      systemInstruction,
      responseMimeType: "application/json",
      responseSchema: isProduct ? productDevSchema : academicSchema,
    }
  });

  const text = response.text;
  if (!text) throw new Error("No response from Gemini");
  
  const parsed = JSON.parse(text);

  // V2 Post-processing: Enrich with Metadata, Status, IDs, and Dependencies
  const enrichRole = (roleData: any, roleType: RoleType): RoleResponse => {
    return {
      role: roleType,
      summary: roleData?.summary || "No summary available",
      hasDependencyWarning: false,
      artifacts: (roleData?.artifacts || []).map((art: any, index: number) => {
        // Simple logic to distribute source references for the demo
        // In a real app, this would be semantic matching
        const start = index % segmentIds.length;
        const assignedSourceIds = segmentIds.slice(start, start + 2); // Assign 1-2 source segments per artifact

        return {
          ...art,
          id: `art-${roleType}-${index}-${generateId()}`,
          status: 'DRAFT' as ArtifactStatus,
          metadata: {
            version: 1,
            lastUpdated: Date.now(),
            author: 'AI'
          },
          dependencies: [], // Can be populated later by user interaction
          sourceRefIds: assignedSourceIds.length > 0 ? assignedSourceIds : [segmentIds[0] || 'src-0']
        };
      })
    };
  };

  let processedResult: TranslationResult;

  if (isProduct) {
    processedResult = {
      executive: enrichRole(parsed.executive, RoleType.EXECUTIVE),
      pm: enrichRole(parsed.pm, RoleType.PRODUCT_MANAGER),
      developer: enrichRole(parsed.developer, RoleType.DEVELOPER),
      designer: enrichRole(parsed.designer, RoleType.DESIGNER),
    };
  } else {
    processedResult = {
      researcher: enrichRole(parsed.researcher, RoleType.RESEARCHER),
      peer: enrichRole(parsed.peer, RoleType.PEER_REVIEWER),
      executive: enrichRole(parsed.executive, RoleType.EXECUTIVE),
    };
  }

  return { data: processedResult, segments };
};

export const generateImageArtifact = async (prompt: string): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image', 
      contents: prompt,
    });

    const parts = response.candidates?.[0]?.content?.parts;
    if (parts) {
       for (const part of parts) {
         if (part.inlineData && part.inlineData.data) {
           return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
         }
       }
    }
    return ''; 
  } catch (e) {
    console.error("Image generation failed", e);
    return 'https://picsum.photos/400/300?grayscale';
  }
};