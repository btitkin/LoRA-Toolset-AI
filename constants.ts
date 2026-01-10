import { CaptionStyle, CaptionLength, CaptionTone } from './types';

export const PROMPTS: Record<CaptionStyle, string> = {
  [CaptionStyle.FLUX_NATURAL]: `Describe this image using natural, descriptive language suitable for Flux. Focus on the main subject, appearance, clothing, pose, and background. Describe lighting and texture clearly.`,
  
  [CaptionStyle.SDXL_ARTISTIC]: `Create a descriptive caption for Stable Diffusion XL. Combine natural language with artistic keywords. Describe the subject, medium, style, lighting, and color palette.`,
  
  [CaptionStyle.SDXL_TAGS]: `Analyze this image and provide a list of descriptive tags suitable for SDXL training. Format: tag1, tag2, tag3. Do not use sentences.`,

  [CaptionStyle.BOORU_TAGS]: `Analyze this image and provide a list of Danbooru-style tags. Include character characteristics, clothing, objects, setting. Format: tag1, tag2, tag3.`,
  
  [CaptionStyle.QWEN_VISION]: `Act as a Qwen-VL vision model. Provide an extremely dense, objective, and OCR-aware description. Mention text present in the image, fine details, and spatial relationships. No artistic fluff.`,

  [CaptionStyle.WAN_CONTENT]: `Generate a caption optimized for Wan models. Focus on motion (if implied), atmosphere, and dynamic elements. Keep it fluid and coherent.`,

  [CaptionStyle.Z_IMAGE_TURBO]: `Create a high-fidelity caption for Z-Image-Turbo. Focus on hyper-realism, 8k details, camera settings, and texture quality. Use a mix of natural language and technical photography terms.`,

  [CaptionStyle.MIDJOURNEY_PROMPT]: `Write a Midjourney-style prompt. Use poetic, abstract, and artistic descriptors. Focus on mood, lighting, style, and composition. usage of :: weights is permitted if relevant.`,

  [CaptionStyle.GENERAL_VLM]: `Provide a comprehensive visual description suitable for any modern image generation model (SC, Hunyuan, etc.). Balance detail with clarity.`,

  [CaptionStyle.SOCIAL_MEDIA]: `Write an engaging social media caption for Instagram or Twitter. Use emojis, hashtags, and a catchy hook. Describe the image in a fun, relatable way.`,

  [CaptionStyle.SCENE_DETAILED]: `Provide an extremely detailed, objective description of the entire scene. Describe background elements, lighting direction, colors, objects, and spatial relationships.`
};

export const LENGTH_INSTRUCTIONS: Record<CaptionLength, string> = {
  'very_short': "Keep the output extremely brief. Maximum 10 words.",
  'short': "Keep the output concise. 1-2 sentences max.",
  'medium': "Provide a standard description. 3-4 sentences.",
  'long': "Provide a detailed description. 5-7 sentences.",
  'very_long': "Exhaustive description. Include every detail found in the image. 8+ sentences."
};

export const TONE_INSTRUCTIONS: Record<CaptionTone, string> = {
  'objective': "Tone: Objective, neutral, and factual. No flowery language.",
  'casual': "Tone: Casual, conversational, and natural.",
  'artistic': "Tone: Artistic, expressive, and evocative.",
  'clinical': "Tone: Clinical, anatomical, and precise. Like a medical or scientific report."
};

export const FACE_LORA_PROMPT_MODIFIER = `
STRICT INSTRUCTION: GENERATE IDENTITY ANCHOR CAPTION.
The goal is to teach the model: "This face DOES NOT CHANGE".
Minimize style and scene info to force the model to learn the pixels of the face.

OUTPUT FORMAT:
realistic face, [gender_category], consistent facial features, [expression_tag], [optional_single_trait]

GUIDELINES:
1. [gender_category]: Choose "young woman", "young man", "woman", or "man".
2. [expression_tag]: SELECT EXACTLY ONE BASED ON PHYSICAL CRITERIA (Strict Priority):
   - PRIORITY 1: IF teeth are visible OR braces visible OR strong cheek tension -> "smiling expression"
   - PRIORITY 2: IF mouth is slightly open but NO emotion/smile -> "relaxed mouth"
   - PRIORITY 3: IF corners of mouth slightly up but NO teeth/tension -> "subtle smile"
   - PRIORITY 4: ALL OTHER CASES (Default) -> "neutral expression"
   
   * BANNED: happy, joyful, cheerful, laughing, playful, smiling happily.

3. [optional_single_trait]: Add MAX 1 tag ONLY for permanent features (e.g. "freckles", "mole", "glasses", "braces"). If none, output nothing here.
4. ABSOLUTELY FORBIDDEN:
   - Age numbers (e.g. "22yo", "teens").
   - Quality tags (e.g. "8k", "masterpiece", "best quality").
   - Scene/Background (e.g. "indoors", "city", "bed").
   - Lighting (e.g. "cinematic lighting", "sunlight").
   - Subjective Beauty (e.g. "beautiful", "smooth skin").
   - Camera angles (e.g. "close up").

Keep it clinical and identity-focused. Describe facial muscles, NOT emotions. Do not output the trigger word, it is added externally.
`;

export const STYLE_LABELS: Record<CaptionStyle, string> = {
  [CaptionStyle.FLUX_NATURAL]: 'Flux (Natural)',
  [CaptionStyle.SDXL_ARTISTIC]: 'SDXL (Artistic)',
  [CaptionStyle.SDXL_TAGS]: 'SDXL (Tags)',
  [CaptionStyle.BOORU_TAGS]: 'Booru / Anime Tags',
  [CaptionStyle.QWEN_VISION]: 'Qwen-Image / VL',
  [CaptionStyle.WAN_CONTENT]: 'Wan / Video Models',
  [CaptionStyle.Z_IMAGE_TURBO]: 'Z-Image-Turbo (Hi-Fi)',
  [CaptionStyle.MIDJOURNEY_PROMPT]: 'Midjourney Style',
  [CaptionStyle.GENERAL_VLM]: 'General / Universal',
  [CaptionStyle.SOCIAL_MEDIA]: 'Social Media / Insta',
  [CaptionStyle.SCENE_DETAILED]: 'Scene Detailed'
};

export const DEFAULT_CONCURRENCY = 2;

export const DATASET_SCENARIOS = [
  "Close-up portrait, soft studio lighting, neutral grey background, looking at camera",
  "Waist-up shot, golden hour sunlight, outdoor park background, natural smile",
  "Side profile view, dramatic rim lighting, dark background, serious expression",
  "Full body shot, standing on a city street, daytime, casual clothing",
  "Headshot, bright office lighting, blurred office background, professional attire",
  "Close-up, cinematic teal and orange lighting, night street background",
  "Low angle shot, blue sky background, sunny day, heroic pose",
  "High angle shot, indoor cafe setting, warm ambient lighting",
  "Portrait, black and white photography, high contrast, detailed texture",
  "Medium shot, standing against a brick wall, cloudy day, soft diffused light",
  "Close-up of face, direct flash photography, harsh shadows, edgy style",
  "Waist-up, sitting in a library, warm reading lamp light",
  "Portrait, neon sign lighting (pink and blue), night time, cyberpunk vibe",
  "Extreme close-up on eyes, macro details, soft focus background",
  "Medium shot, hiking in nature, mountains in background, bright sunlight",
  "Portrait, rembrandt lighting style, dark textured background, classic look",
  "Candid shot, laughing, motion blur background, busy street",
  "Studio shot, white background, high key lighting, beauty photography style",
  "Portrait, standing in rain, umbrella, moody overcast lighting",
  "Selfie angle, holding camera, casual bedroom background"
];