import { CaptionStyle, CaptionLength, CaptionTone } from '../types';
import { PROMPTS, FACE_LORA_PROMPT_MODIFIER, LENGTH_INSTRUCTIONS, TONE_INSTRUCTIONS } from '../constants';

// Helper to convert file to Base64
const fileToBase64 = async (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => {
            // Return the full data URL "data:image/jpeg;base64,..."
            resolve(reader.result as string);
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
};

export const generateLocalCaption = async (
    file: File,
    style: CaptionStyle,
    prefix: string = '',
    suffix: string = '',
    isFaceModel: boolean = false,
    length: CaptionLength = 'medium',
    tone: CaptionTone = 'objective',
    localUrl: string = 'http://localhost:1234/v1',
    localModel: string = 'llava-v1.5-7b'
): Promise<string> => {
    const base64Image = await fileToBase64(file);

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

    promptText += `\n\nIMPORTANT: Output ONLY the final caption text. Do not output internal reasoning or monologue.\nIf you typically output thoughts, please suppress them.\n\nStart your final response strictly with: "CAPTION:"`;

    const payload = {
        messages: [
            {
                role: "user",
                content: [
                    { type: "text", text: promptText },
                    { type: "image_url", image_url: { url: base64Image } }
                ]
            }
        ],
        model: localModel,
        temperature: 0.7,
        max_tokens: 500
    };

    // Normalize URL: Ensure it ends with /v1
    let normalizedUrl = localUrl.replace(/\/$/, '');
    if (!normalizedUrl.endsWith('/v1')) {
        normalizedUrl += '/v1';
    }
    const endpoint = `${normalizedUrl}/chat/completions`;

    try {
        const response = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            const err = await response.json().catch(() => ({}));

            if (response.status === 400) {
                throw new Error(`Model Error (400): The model likely doesn't support images. Please use a VISION model (e.g., Llava, BakLLaVA, Qwen-VL) instead of text-only models.`);
            }

            throw new Error(`Local LLM Error (${response.status}): ${err.error?.message || response.statusText}`);
        }

        const data = await response.json();
        let caption = data.choices?.[0]?.message?.content || "";

        // --- Aggressive Reasoning Filter ---
        // 1. Remove anything in <think> tags (standard)
        caption = caption
            .replace(/<think>[\s\S]*?<\/think>/gi, '')
            .replace(/\[THINK\][\s\S]*?\[\/THINK\]/gi, '');

        // 2. Look for "CAPTION:" or similar markers
        const explicitMarkerRegex = /(CAPTION:|Final version:|Final Description:|Here is the description:)/i;
        if (explicitMarkerRegex.test(caption)) {
            const parts = caption.split(explicitMarkerRegex);
            // The content is after the last marker
            let potentialCaption = parts[parts.length - 1].trim();

            // 3. Handle quoted captions (e.g. "CAPTION: This is the caption")
            // If it starts with a quote, we take everything until the next quote
            if (potentialCaption.startsWith('"')) {
                const quoteMatch = potentialCaption.match(/^"([^"]+)"/);
                if (quoteMatch) {
                    caption = quoteMatch[1];
                } else {
                    caption = potentialCaption.replace(/^"/, ''); // Just remove starting quote if no closing one found
                }
            } else {
                caption = potentialCaption;
            }
        }

        caption = caption.trim();
        caption = caption.trim().replace(/^["']([\s\S]*)["']$/, '$1').trim();

        if (isFaceModel || style === CaptionStyle.SDXL_TAGS || style === CaptionStyle.BOORU_TAGS) {
            if (caption.endsWith('.')) caption = caption.slice(0, -1);
        }

        // Re-assemble with prefix/suffix
        const resultParts = [];
        const cleanPrefix = prefix.trim().replace(/,$/, '');
        if (cleanPrefix) resultParts.push(cleanPrefix);

        if (cleanPrefix && caption && (isFaceModel || style === CaptionStyle.SDXL_TAGS || style === CaptionStyle.BOORU_TAGS)) {
            if (!caption.startsWith(',')) resultParts[0] = resultParts[0] + ',';
        }

        if (caption) resultParts.push(caption);

        if (suffix) {
            if ((isFaceModel || style === CaptionStyle.SDXL_TAGS || style === CaptionStyle.BOORU_TAGS) && resultParts.length > 0) {
                const lastPart = resultParts[resultParts.length - 1];
                if (!lastPart.trim().endsWith(',')) resultParts[resultParts.length - 1] = lastPart.trim() + ',';
            }
            resultParts.push(suffix);
        }

        return resultParts.join(' ');
    } catch (error) {
        console.error("Local Generation Error:", error);
        throw error;
    }
};
