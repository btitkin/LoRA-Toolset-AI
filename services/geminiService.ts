
import { GoogleGenAI, HarmCategory, HarmBlockThreshold } from "@google/genai";
import { CaptionStyle, AspectRatio, CaptionLength, CaptionTone, PromptFocus, PromptPrecision, ScoredImage } from '../types';
import { PROMPTS, FACE_LORA_PROMPT_MODIFIER, LENGTH_INSTRUCTIONS, TONE_INSTRUCTIONS } from '../constants';

// Dynamic client generator
const getGenAI = () => {
  const apiKey = localStorage.getItem('GEMINI_API_KEY') || process.env.API_KEY;

  if (!apiKey) {
    throw new Error("API Key is missing. Please click the key icon in the top right to add it.");
  }

  return new GoogleGenAI({ apiKey });
};

// Helper for delay
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

// Wrapper for retry logic
async function withRetry<T>(operation: () => Promise<T>, maxRetries = 3, baseDelay = 2000): Promise<T> {
  let lastError: any;

  for (let i = 0; i < maxRetries; i++) {
    try {
      return await operation();
    } catch (error: any) {
      lastError = error;

      // Check for Rate Limit (429) or Quota errors
      const isRateLimit =
        error?.status === 429 ||
        error?.code === 429 ||
        error?.message?.includes('429') ||
        error?.message?.toLowerCase().includes('quota') ||
        error?.message?.toLowerCase().includes('resource_exhausted');

      if (isRateLimit && i < maxRetries - 1) {
        const waitTime = baseDelay * Math.pow(2, i); // 2s, 4s, 8s
        console.warn(`Rate limit hit. Retrying in ${waitTime}ms... (Attempt ${i + 1}/${maxRetries})`);
        await delay(waitTime);
        continue;
      }

      throw error;
    }
  }
  throw lastError;
}

// Helper to convert file to Base64
const fileToGenerativePart = async (file: File | Blob): Promise<{ inlineData: { data: string; mimeType: string } }> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = reader.result as string;
      const base64Data = base64String.split(',')[1];
      resolve({
        inlineData: {
          data: base64Data,
          mimeType: file.type,
        },
      });
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

// CRITICAL: Disable safety filters for LoRA dataset creation
const SAFETY_SETTINGS = [
  { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_NONE },
  { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_NONE },
  { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_NONE },
  { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_NONE },
];

export const generateGeminiCaption = async (
  file: File,
  style: CaptionStyle,
  prefix: string = '',
  suffix: string = '',
  isFaceModel: boolean = false,
  length: CaptionLength = 'medium',
  tone: CaptionTone = 'objective',
  useMock: boolean = false
): Promise<string> => {
  if (useMock) {
    await delay(1000);
    return "Mock caption for testing purposes. This is generated without an API key.";
  }

  // === LOCAL LLM PATH ===


  // === GEMINI CLOUD PATH ===
  return withRetry(async () => {
    try {
      const ai = getGenAI();
      const imagePart = await fileToGenerativePart(file);

      let promptText = isFaceModel
        ? `Analyze the facial features of the person in this image.`
        : PROMPTS[style];

      if (!isFaceModel) {
        if (style !== CaptionStyle.SDXL_TAGS && style !== CaptionStyle.BOORU_TAGS) {
          promptText += `\n\nConstraints:\n1. ${LENGTH_INSTRUCTIONS[length]}\n2. ${TONE_INSTRUCTIONS[tone]}`;
        }
      } else {
        promptText += FACE_LORA_PROMPT_MODIFIER;
      }

      promptText += `\n\nOutput ONLY the caption text. No markdown.`;

      const response = await ai.models.generateContent({
        model: 'gemini-2.0-flash-exp',
        contents: {
          parts: [
            imagePart,
            { text: promptText }
          ]
        },
        config: {
          temperature: isFaceModel ? 0.1 : 0.6,
          safetySettings: SAFETY_SETTINGS, // APPLY SAFETY SETTINGS
        }
      });

      let caption = response.text || "";

      // Cleanup logic
      const headerRegex = /(\*\*Caption:\*\*|Caption:|Description:|Here is the description:)/i;
      if (headerRegex.test(caption)) {
        const parts = caption.split(headerRegex);
        if (parts.length >= 3) {
          caption = parts.slice(2).join('');
        }
      }

      caption = caption.replace(/^(Here is a description|Sure, here is|This caption|Here is the caption|I have generated)[^:]*[:\n]/i, '');
      caption = caption.trim().replace(/^["']([\s\S]*)["']$/, '$1');
      caption = caption.trim();

      if (isFaceModel || style === CaptionStyle.SDXL_TAGS || style === CaptionStyle.BOORU_TAGS) {
        if (caption.endsWith('.')) {
          caption = caption.slice(0, -1);
        }
      }

      const resultParts = [];
      const cleanPrefix = prefix.trim().replace(/,$/, '');
      if (cleanPrefix) resultParts.push(cleanPrefix);

      if (cleanPrefix && caption && (isFaceModel || style === CaptionStyle.SDXL_TAGS || style === CaptionStyle.BOORU_TAGS)) {
        if (!caption.startsWith(',')) {
          resultParts[0] = resultParts[0] + ',';
        }
      }

      if (caption) resultParts.push(caption);

      if (suffix) {
        if ((isFaceModel || style === CaptionStyle.SDXL_TAGS || style === CaptionStyle.BOORU_TAGS) && resultParts.length > 0) {
          const lastPart = resultParts[resultParts.length - 1];
          if (!lastPart.trim().endsWith(',')) {
            resultParts[resultParts.length - 1] = lastPart.trim() + ',';
          }
        }
        resultParts.push(suffix);
      }

      return resultParts.join(' ');

    } catch (error) {
      console.error("Error generating caption:", error);
      throw error;
    }
  });
};

// Specialized function for Image2Prompt mode
export const generateDetailedAnalysis = async (
  file: File,
  focus: PromptFocus,
  precision: PromptPrecision,
  modelStyle: CaptionStyle
): Promise<string> => {
  return withRetry(async () => {
    const ai = getGenAI();
    const imagePart = await fileToGenerativePart(file);

    let systemInstruction = `You are an advanced AI vision expert specializing in computer vision and LoRA training data analysis.`;

    // FOCUS LOGIC
    let focusInstruction = "";

    if (focus === 'face') {
      // STRICT FACE MODE
      focusInstruction = `
            CRITICAL TASK: PURE FACIAL BIOMETRICS.
            Analyze ONLY the physical attributes of the face.
            
            STRICT NEGATIVE CONSTRAINTS (DO NOT INCLUDE):
            - NO description of clothing (tops, shirts, jewelry).
            - NO description of background (indoors, outdoors, blurry, colors).
            - NO description of lighting (soft, cinematic, natural).
            - NO description of the camera angle or photo style (portrait, close-up).
            - NO subjective adjectives (beautiful, engaging, stunning).
            
            ASPECTS TO ANALYZE (Include details for these):
            Skin texture, pore visibility, freckles, moles, scars, complexion type,
            Exact iris color, canthus shape, sclera details, eyelash density, eyebrow arch,
            Jawline definition, cheekbone height, nose bridge width, nose tip shape,
            Lip fullness, cupid's bow shape, teeth visibility,
            Hairline, root direction, texture (only where it meets the face).
            `;
    } else if (focus === 'full_body') {
      focusInstruction = `CRITICAL FOCUS: FULL BODY & ANATOMY. Describe pose, limb positioning, body type, muscle definition, and clothing fit.`;
    } else {
      focusInstruction = `CRITICAL FOCUS: ENTIRE SCENE. Balance subject, background, lighting, and composition.`;
    }

    // PRECISION LOGIC
    let precisionInstruction = "";
    switch (precision) {
      case 'surgical':
        precisionInstruction = `
                OUTPUT FORMAT: RAW COMMA-SEPARATED KEYWORDS.
                - DO NOT use categories like "Skin:" or "Eyes:". 
                - DO NOT use bullet points.
                - DO NOT use full sentences.
                - RETURN A SINGLE BLOCK OF TEXT.
                - Prioritize: specific skin texture details (pores, moles, scars), exact anatomical shapes.
                Example output: "pale complexion, scattered ephelides on nasal bridge, visible pores on cheeks, straight nasal dorsum, thin vermilion border, sharp mandibular angle, dark brown iris, epicanthic fold"
                `;
        break;
      case 'high':
        precisionInstruction = `PRECISION: HIGH QUALITY. Rich description focusing on textures and details. Use descriptive adjectives.`;
        break;
      case 'medium':
        precisionInstruction = `PRECISION: BALANCED. Standard high-quality prompt for general generation.`;
        break;
      case 'loose':
        precisionInstruction = `PRECISION: CREATIVE. Focus on vibe, mood, and artistic style.`;
        break;
    }

    let baseStylePrompt = PROMPTS[modelStyle] || "Describe this image.";
    if (focus === 'face') {
      baseStylePrompt = ""; // DISABLE GENERAL PROMPT to prevent background leakage
    }

    const finalPrompt = `
        ${focusInstruction}
        
        ${baseStylePrompt}

        INSTRUCTIONS:
        ${precisionInstruction}
        
        Output ONLY the text analysis. No introduction.
        `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.0-flash-exp',
      contents: {
        parts: [imagePart, { text: finalPrompt }]
      },
      config: {
        temperature: precision === 'surgical' ? 0.0 : 0.4,
        safetySettings: SAFETY_SETTINGS
      }
    });

    return response.text || "Failed to generate description.";
  });
};

export const generateDatasetVariant = async (
  refFile: File,
  scenario: string,
  aspectRatio: AspectRatio = '1:1',
  isFullBody: boolean = false
): Promise<string> => {
  return withRetry(async () => {
    try {
      const ai = getGenAI();
      const imagePart = await fileToGenerativePart(refFile);

      let finalScenario = scenario;
      if (isFullBody) {
        finalScenario = finalScenario.replace(/Close-up|Headshot|Portrait|Waist-up|Selfie/gi, "Cinematic wide shot").trim();
      }

      const focusPrompt = isFullBody
        ? "Full body shot, showing entire outfit and stance, visible from head to toe, wide framing, centered subject."
        : "Close-up portrait focusing on face and head, detailed facial features.";

      const prompt = `Generate a photorealistic image of the person in the provided image. 
        Maintain their facial identity, age, and key features as strictly as possible.
        The new image should have this specific style/setting: ${finalScenario}.
        Framing Requirement: ${focusPrompt}
        High quality, 8k resolution, photorealistic, DSLR.`;

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
          parts: [imagePart, { text: prompt }]
        },
        config: {
          temperature: 0.7,
          imageConfig: { aspectRatio: aspectRatio },
          safetySettings: SAFETY_SETTINGS
        }
      });

      if (response.candidates?.[0]?.content?.parts) {
        for (const part of response.candidates[0].content.parts) {
          if (part.inlineData) {
            return `data:${part.inlineData.mimeType || 'image/png'};base64,${part.inlineData.data}`;
          }
        }
      }
      throw new Error("No image generated in response");
    } catch (error) {
      console.error("Error generating dataset variant", error);
      throw error;
    }
  });
}

// Helper: Analyze Face Features
const analyzeFaceIdentity = async (sourceFile: File | Blob): Promise<string> => {
  const ai = getGenAI();
  const sourcePart = await fileToGenerativePart(sourceFile);

  const prompt = `
    Analyze the physical appearance of the person in this image.
    Describe: Ethnicity, Approx Age, Face Shape, Eye color/shape, Hair style/color, Skin tone, Distinctive features.
    Be objective and descriptive.
    `;

  const response = await ai.models.generateContent({
    model: 'gemini-2.0-flash-exp',
    contents: { parts: [sourcePart, { text: prompt }] },
    config: { temperature: 0.1, safetySettings: SAFETY_SETTINGS }
  });

  return response.text || "A person";
};

// Helper to extract image from response
const extractImageFromResponse = (response: any): string => {
  if (response.candidates?.[0]?.content?.parts) {
    for (const part of response.candidates[0].content.parts) {
      if (part.inlineData) {
        const base64Data = part.inlineData.data;
        const mimeType = part.inlineData.mimeType || 'image/png';
        return `data:${mimeType};base64,${base64Data}`;
      }
    }
  }
  throw new Error("No image generated.");
}

// NEW: Crop-Based Face Swap Logic (Adetailer style)
// This function takes a CROP of the target face, not the full image.
export const generateFaceSwapFromCrops = async (
  sourceFile: File,
  targetCropBlob: Blob,
  onStatusUpdate?: (status: string) => void
): Promise<string> => {
  return withRetry(async () => {
    const ai = getGenAI();
    const sourcePart = await fileToGenerativePart(sourceFile);
    const targetCropPart = await fileToGenerativePart(targetCropBlob);

    // Step 1: Analyze Identity
    if (onStatusUpdate) onStatusUpdate("Analyzing Identity...");
    const identityDescription = await analyzeFaceIdentity(sourceFile);

    // Step 2: Generation (Targeting only the crop)
    if (onStatusUpdate) onStatusUpdate("Synthesizing Face...");

    const prompt = `
        TASK: FACE REPLACEMENT (INPAINTING).
        
        INPUTS:
        - Image 1: IDENTITY REFERENCE (The face to use).
        - Image 2: TARGET HEADSHOT CROP (The destination).
        
        IDENTITY DESCRIPTION:
        ${identityDescription}

        INSTRUCTIONS:
        Replace the facial features in Image 2 with the identity from Image 1.
        
        CONSTRAINTS (CRITICAL):
        - PRESERVE Image 2's hair style, hair color, and hairline EXACTLY.
        - PRESERVE Image 2's background, ears, and neck EXACTLY.
        - ONLY change the eyes, nose, mouth, and skin texture.
        - Match the lighting and skin tone of Image 2.
        - Output must be a square headshot ready for stitching back.
        `;

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
          parts: [
            sourcePart,
            targetCropPart,
            { text: prompt }
          ]
        },
        config: {
          temperature: 0.4,
          imageConfig: { aspectRatio: '1:1' }, // Crops are usually square
          safetySettings: SAFETY_SETTINGS
        }
      });

      return extractImageFromResponse(response);

    } catch (error: any) {
      console.error("Swap Error", error);
      throw error;
    }
  });
};

// Calculate Intersection over Union
const calculateIoU = (box1: number[], box2: number[]) => {
  const [y1a, x1a, y2a, x2a] = box1;
  const [y1b, x1b, y2b, x2b] = box2;

  const xi1 = Math.max(x1a, x1b);
  const yi1 = Math.max(y1a, y1b);
  const xi2 = Math.min(x2a, x2b);
  const yi2 = Math.min(y2a, y2b);

  const interArea = Math.max(0, xi2 - xi1) * Math.max(0, yi2 - yi1);
  const box1Area = (x2a - x1a) * (y2a - y1a);
  const box2Area = (x2b - x1b) * (y2b - y1b);
  const unionArea = box1Area + box2Area - interArea;

  return interArea / unionArea;
};

// Returns array of [ymin, xmin, ymax, xmax] normalized 0-1000
export const detectFaceBoundingBoxes = async (file: File, useMock: boolean = false): Promise<Array<[number, number, number, number]> | null> => {
  if (useMock) {
    await delay(800);
    return [
      [100, 100, 400, 400],
      [200, 500, 500, 800]
    ];
  }

  return withRetry(async () => {
    try {
      const ai = getGenAI();
      const imagePart = await fileToGenerativePart(file);

      const prompt = `
        Detect ALL human faces in this image.
        Return the bounding box for the face (forehead to chin, ear to ear).
        Format: JSON {"boxes_2d": [ [ymin, xmin, ymax, xmax], ... ]} 
        (0-1000 scale)
        `;

      const response = await ai.models.generateContent({
        model: 'gemini-2.0-flash-exp',
        contents: {
          parts: [imagePart, { text: prompt }]
        },
        config: {
          responseMimeType: 'application/json',
          safetySettings: SAFETY_SETTINGS
        }
      });

      const text = response.text;
      if (!text) return null;

      const data = JSON.parse(text);
      let boxes = (data && data.boxes_2d && Array.isArray(data.boxes_2d)) ? data.boxes_2d : [];

      if (boxes.length === 0) return null;

      const uniqueBoxes: number[][] = [];
      for (const box of boxes) {
        let isDuplicate = false;
        for (const existing of uniqueBoxes) {
          if (calculateIoU(box, existing) > 0.5) {
            isDuplicate = true;
            break;
          }
        }
        if (!isDuplicate) {
          uniqueBoxes.push(box);
        }
      }

      return uniqueBoxes as Array<[number, number, number, number]>;
    } catch (error) {
      console.error("Error detecting faces:", error);
      throw error;
    }
  });
};

export const rateImageQuality = async (file: File): Promise<Omit<ScoredImage, 'id' | 'file' | 'previewUrl' | 'status'>> => {
  return withRetry(async () => {
    const ai = getGenAI();
    const imagePart = await fileToGenerativePart(file);

    const prompt = `
        Act as a professional dataset curator for AI Training (Stable Diffusion / LoRA).
        Analyze this image and rate its quality for TRAINING PURPOSES.
        
        Evalute on:
        1. Sharpness (Is it blurry?)
        2. Noise/Artifacts (Is there compression or grain?)
        3. Lighting (Is the subject clearly visible?)
        
        Return JSON ONLY:
        {
            "score": number (1-10 integer),
            "reason": "Short explanation of the score",
            "technical": {
                "sharpness": "Low" | "Medium" | "High",
                "noise": "Low" | "Medium" | "High",
                "lighting": "Bad" | "Good" | "Excellent"
            }
        }
        
        Rule: If image is very blurry or has heavy artifacts, max score is 5.
        `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.0-flash-exp',
      contents: { parts: [imagePart, { text: prompt }] },
      config: {
        responseMimeType: 'application/json',
        temperature: 0.1,
        safetySettings: SAFETY_SETTINGS
      }
    });

    const text = response.text;
    if (!text) throw new Error("No response");
    return JSON.parse(text);
  });
};
