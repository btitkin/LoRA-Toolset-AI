
export enum CaptionStyle {
  FLUX_NATURAL = 'FLUX_NATURAL',
  SDXL_ARTISTIC = 'SDXL_ARTISTIC',
  SDXL_TAGS = 'SDXL_TAGS',
  BOORU_TAGS = 'BOORU_TAGS',
  QWEN_VISION = 'QWEN_VISION', // For Qwen-Image/VL
  WAN_CONTENT = 'WAN_CONTENT', // For Wan models
  Z_IMAGE_TURBO = 'Z_IMAGE_TURBO', // High fidelity / Z-Image
  MIDJOURNEY_PROMPT = 'MIDJOURNEY_PROMPT',
  GENERAL_VLM = 'GENERAL_VLM', // Universal
  SOCIAL_MEDIA = 'SOCIAL_MEDIA', // New
  SCENE_DETAILED = 'SCENE_DETAILED' // New
}

export type CaptionLength = 'very_short' | 'short' | 'medium' | 'long' | 'very_long';

export type CaptionTone = 'objective' | 'casual' | 'artistic' | 'clinical';

export interface DatasetImage {
  id: string;
  file: File;
  previewUrl: string;
  caption: string;
  status: 'idle' | 'loading' | 'success' | 'error';
  errorMessage?: string;
  selected: boolean;
}

export interface GenerationConfig {
  style: CaptionStyle;
  length: CaptionLength;
  tone: CaptionTone;
  prefix: string;
  suffix: string;
  isFaceModel: boolean;
  concurrency: number;

  useMock: boolean; // New flag for simulation mode
  apiProvider: 'gemini' | 'local';
  localBaseUrl: string; // e.g., "http://localhost:1234/v1"
  localModelName: string; // e.g., "llava-v1.6-vicuna-7b"
}

export type AppMode = 'caption' | 'generate' | 'crop' | 'image2prompt' | 'faceswap' | 'scorer' | 'dedup' | 'removebg';

export type AspectRatio = '1:1' | '16:9' | '9:16' | '3:4' | '4:3';

export type CropResolution = 512 | 768 | 1024;

// New Types for Image2Prompt
export type PromptFocus = 'face' | 'full_body' | 'full_picture';
export type PromptPrecision = 'surgical' | 'high' | 'medium' | 'loose';

export interface CroppedImage {
  id: string;
  originalFile: File;
  previewUrl: string; // Original preview
  croppedUrl: string | null; // Result blob url
  status: 'idle' | 'loading' | 'success' | 'error';
}

export interface GeneratedImage {
  id: string;
  url: string; // Base64 data url
  prompt: string;
  status: 'loading' | 'success' | 'error';
}

// Quality Scorer Types
export interface ScoredImage {
  id: string;
  file: File;
  previewUrl: string;
  score: number; // 1-10
  reason: string;
  technical: {
    sharpness: 'Low' | 'Medium' | 'High';
    noise: 'Low' | 'Medium' | 'High';
    lighting: 'Bad' | 'Good' | 'Excellent';
  };
  status: 'idle' | 'loading' | 'success' | 'error';
}

// Deduplicator Types
export interface DedupImage {
  id: string;
  file: File;
  previewUrl: string;
  hash: string;
  isDuplicate: boolean;
  similarityGroup?: number; // ID of the group this image belongs to
  resolution: { w: number, h: number };
  bucket: string; // e.g. "1024x1024"
}
