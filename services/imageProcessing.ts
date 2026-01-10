
// Service for processing image data (dHash, resizing, bucketing) purely client-side

// --- BUCKETING LOGIC ---
export const getBucket = (width: number, height: number): string => {
    // Standard SDXL Buckets approximation
    const totalPixels = width * height;
    const aspect = width / height;

    // Simplified bucket logic for display
    if (Math.abs(aspect - 1) < 0.05) return `Square (${width}x${height})`;
    if (Math.abs(aspect - 1.33) < 0.1) return `Landscape 4:3`;
    if (Math.abs(aspect - 1.77) < 0.1) return `Landscape 16:9`;
    if (Math.abs(aspect - 0.75) < 0.1) return `Portrait 3:4`;
    if (Math.abs(aspect - 0.56) < 0.1) return `Portrait 9:16`;

    return `Custom ${width}x${height}`;
};

// --- DEDUPLICATION LOGIC (dHash) ---
const resizeCanvas = document.createElement('canvas');
resizeCanvas.width = 9;
resizeCanvas.height = 8;
const ctx = resizeCanvas.getContext('2d');

export const computeDHash = async (file: File | string): Promise<{ hash: string, width: number, height: number }> => {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => {
            if (!ctx) {
                reject("Canvas context error");
                return;
            }

            // 1. Resize to 9x8 for dHash
            ctx.drawImage(img, 0, 0, 9, 8);
            
            // 2. Convert to grayscale
            const imageData = ctx.getImageData(0, 0, 9, 8);
            const data = imageData.data;
            const gray: number[] = [];

            for (let i = 0; i < data.length; i += 4) {
                // Luminance formula
                const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
                gray.push(lum);
            }

            // 3. Compute hash (Compare pixel[i] with pixel[i+1])
            let hash = "";
            // 8 rows
            for (let y = 0; y < 8; y++) {
                // 8 comparisons per row (width was 9)
                for (let x = 0; x < 8; x++) {
                    const left = gray[y * 9 + x];
                    const right = gray[y * 9 + x + 1];
                    hash += (left > right ? "1" : "0");
                }
            }

            // Convert binary string to hex for display
            const hexHash = parseInt(hash, 2).toString(16);
            
            resolve({ 
                hash: hexHash,
                width: img.width,
                height: img.height 
            });
        };
        img.onerror = reject;
        
        if (typeof file === 'string') {
            img.src = file;
        } else {
            img.src = URL.createObjectURL(file);
        }
    });
};

// Hamming Distance for binary strings/hex comparison
export const hammingDistance = (hash1: string, hash2: string): number => {
    // Convert hex to binary strings if needed, or assume inputs are already binary strings if utilizing raw dHash
    // Here we assume 64-bit hex strings. Let's convert them to BigInt for bitwise ops if possible, 
    // but JS numbers are 53-bit. 
    // Safest approach: Convert hex to binary string, pad to 64 chars, compare chars.
    
    const hexToBin = (h: string) => parseInt(h, 16).toString(2).padStart(64, '0');
    
    const bin1 = hexToBin(hash1);
    const bin2 = hexToBin(hash2);
    
    let dist = 0;
    for (let i = 0; i < bin1.length; i++) {
        if (bin1[i] !== bin2[i]) dist++;
    }
    return dist;
};
