
import * as faceapi from 'face-api.js';

const MODEL_URL = 'https://justadudewhohacks.github.io/face-api.js/models';
let modelsLoaded = false;

export interface SwapOptions {
    maskScale: number;
    offsetY: number;
    blur: number;
}

export const loadFaceSwapModels = async () => {
    if (modelsLoaded) return;
    try {
        await Promise.all([
            faceapi.nets.ssdMobilenetv1.loadFromUri(MODEL_URL),
            faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL)
        ]);
        modelsLoaded = true;
    } catch (error) {
        console.error("Error loading face models:", error);
        throw new Error("Failed to load face detection models.");
    }
};

const loadImage = (file: File | Blob | string): Promise<HTMLImageElement> => {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = "Anonymous";
        img.onload = () => resolve(img);
        img.onerror = (e) => reject(new Error("Failed to load image"));
        if (typeof file === 'string') {
            img.src = file;
        } else {
            img.src = URL.createObjectURL(file);
        }
    });
};

// === HELPER LOGIC ===

interface FaceGeometry {
    landmarks: faceapi.FaceLandmarks68;
    leftEye: { x: number; y: number };
    rightEye: { x: number; y: number };
    nose: faceapi.Point;
    noseBridge: faceapi.Point;
    chin: faceapi.Point;
    faceCenter: { x: number; y: number };
    eyeDist: number;
    faceHeight: number;
    angle: number;
    maskPoints: { x: number; y: number }[];
}

const getCenter = (points: faceapi.Point[]) => {
    const sum = points.reduce((acc, p) => ({ x: acc.x + p.x, y: acc.y + p.y }), { x: 0, y: 0 });
    return { x: sum.x / points.length, y: sum.y / points.length };
};

const getFaceGeometry = async (img: HTMLImageElement): Promise<FaceGeometry | null> => {
    // Detect single face with landmarks
    const detection = await faceapi.detectSingleFace(img, new faceapi.SsdMobilenetv1Options({ minConfidence: 0.5 })).withFaceLandmarks();
    if (!detection) return null;

    const landmarks = detection.landmarks;
    const pts = landmarks.positions;

    // Key Points
    const leftEye = getCenter(pts.slice(36, 42));
    const rightEye = getCenter(pts.slice(42, 48));
    const nose = pts[30];           // Nose tip
    const noseBridge = pts[27];     // Top of nose (between eyes)
    const chin = pts[8];            // Chin

    // Face Center = Between eyes, slightly down (15% of nose-chin distance)
    const faceCenter = {
        x: (leftEye.x + rightEye.x) / 2,
        y: (leftEye.y + rightEye.y) / 2 + (chin.y - noseBridge.y) * 0.15
    };

    // Dimensions
    const eyeDist = Math.hypot(rightEye.x - leftEye.x, rightEye.y - leftEye.y);
    const faceHeight = chin.y - noseBridge.y;

    // Rotation Angle
    const angle = Math.atan2(rightEye.y - leftEye.y, rightEye.x - leftEye.x);

    // Mask Points Construction (Jawline + Top Closure excluding hair)
    // Based on the provided logic
    const maskPoints = [
        // Jawline (0-16)
        ...pts.slice(0, 17).map(p => ({x: p.x, y: p.y})),
        // Closing the top - points near temples but excluding hair
        {x: pts[26].x, y: pts[26].y - eyeDist * 0.1},  // Right temple area
        {x: pts[25].x, y: pts[24].y - eyeDist * 0.15},
        {x: pts[24].x, y: pts[24].y - eyeDist * 0.2},
        {x: noseBridge.x, y: noseBridge.y - eyeDist * 0.35}, // Forehead center
        {x: pts[19].x, y: pts[19].y - eyeDist * 0.2},
        {x: pts[18].x, y: pts[18].y - eyeDist * 0.15},
        {x: pts[17].x, y: pts[17].y - eyeDist * 0.1},  // Left temple area
    ];

    return {
        landmarks,
        leftEye,
        rightEye,
        nose,
        noseBridge,
        chin,
        faceCenter,
        eyeDist,
        faceHeight,
        angle,
        maskPoints
    };
};

const createMask = (
    canvas: HTMLCanvasElement, 
    maskPoints: {x: number, y: number}[], 
    scale: number = 1, 
    blur: number = 20
) => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = canvas.width;
    const h = canvas.height;

    // Clear
    ctx.clearRect(0, 0, w, h);

    // Find center of mask points
    const center = maskPoints.reduce((acc, p) => ({x: acc.x + p.x, y: acc.y + p.y}), {x: 0, y: 0});
    center.x /= maskPoints.length;
    center.y /= maskPoints.length;

    // Draw scaled path
    ctx.fillStyle = 'white';
    ctx.beginPath();

    const scaledPoints = maskPoints.map(p => ({
        x: center.x + (p.x - center.x) * scale,
        y: center.y + (p.y - center.y) * scale
    }));

    if (scaledPoints.length > 0) {
        ctx.moveTo(scaledPoints[0].x, scaledPoints[0].y);
        for (let i = 1; i < scaledPoints.length; i++) {
            ctx.lineTo(scaledPoints[i].x, scaledPoints[i].y);
        }
    }
    ctx.closePath();
    ctx.fill();

    // Blur for soft edges
    if (blur > 0) {
        // Use a temporary canvas to apply filter properly
        const tempCanvas = document.createElement('canvas');
        tempCanvas.width = w;
        tempCanvas.height = h;
        const tempCtx = tempCanvas.getContext('2d');
        if (tempCtx) {
            tempCtx.filter = `blur(${blur}px)`;
            tempCtx.drawImage(canvas, 0, 0);
            
            ctx.clearRect(0, 0, w, h);
            ctx.drawImage(tempCanvas, 0, 0);
        }
    }
};

const matchColors = (faceCanvas: HTMLCanvasElement, targetImg: HTMLImageElement, tgtGeometry: FaceGeometry) => {
    const faceCtx = faceCanvas.getContext('2d');
    if (!faceCtx) return;
    const faceData = faceCtx.getImageData(0, 0, faceCanvas.width, faceCanvas.height);

    // Helper: Sample average color from circular area
    const sampleFace = (data: Uint8ClampedArray, width: number, height: number, cx: number, cy: number) => {
        let r = 0, g = 0, b = 0, count = 0;
        const radius = 25;
        for (let dy = -radius; dy < radius; dy++) {
            for (let dx = -radius; dx < radius; dx++) {
                const x = Math.floor(cx + dx);
                const y = Math.floor(cy + dy);
                if (x < 0 || y < 0 || x >= width || y >= height) continue;
                
                const i = (y * width + x) * 4;
                // Basic check for transparency
                if (data[i+3] < 128) continue;

                r += data[i];
                g += data[i + 1];
                b += data[i + 2];
                count++;
            }
        }
        return count > 0 ? {r: r/count, g: g/count, b: b/count} : {r: 128, g: 128, b: 128};
    };

    // Sample Target Image (from nose area)
    const tmpCanvas = document.createElement('canvas');
    tmpCanvas.width = targetImg.width;
    tmpCanvas.height = targetImg.height;
    const tmpCtx = tmpCanvas.getContext('2d');
    if (!tmpCtx) return;
    tmpCtx.drawImage(targetImg, 0, 0);
    const tgtData = tmpCtx.getImageData(0, 0, tmpCanvas.width, tmpCanvas.height);

    const srcAvg = sampleFace(faceData.data, faceCanvas.width, faceCanvas.height, faceCanvas.width/2, faceCanvas.height/2);
    const tgtAvg = sampleFace(tgtData.data, tmpCanvas.width, tmpCanvas.height, tgtGeometry.nose.x, tgtGeometry.nose.y);

    // Calculate Ratios
    const rRatio = tgtAvg.r / (srcAvg.r + 1);
    const gRatio = tgtAvg.g / (srcAvg.g + 1);
    const bRatio = tgtAvg.b / (srcAvg.b + 1);

    const blend = 0.5; // Blend strength

    for (let i = 0; i < faceData.data.length; i += 4) {
        // Apply color correction
        faceData.data[i] = Math.min(255, faceData.data[i] * (1 + (rRatio - 1) * blend));
        faceData.data[i+1] = Math.min(255, faceData.data[i+1] * (1 + (gRatio - 1) * blend));
        faceData.data[i+2] = Math.min(255, faceData.data[i+2] * (1 + (bRatio - 1) * blend));
    }

    faceCtx.putImageData(faceData, 0, 0);
};

// === MAIN EXPORT ===

export const smartFaceSwap = async (
    sourceFile: File,
    targetFile: File,
    options: SwapOptions,
    onStatusUpdate?: (msg: string) => void
): Promise<string> => {
    
    // 1. Load Models
    if (!modelsLoaded) {
        if (onStatusUpdate) onStatusUpdate("Loading AI Models...");
        await loadFaceSwapModels();
    }

    // 2. Load Images
    const srcImg = await loadImage(sourceFile);
    const tgtImg = await loadImage(targetFile);

    if (onStatusUpdate) onStatusUpdate("Detecting Faces...");

    // 3. Get Face Data
    const srcFace = await getFaceGeometry(srcImg);
    const tgtFace = await getFaceGeometry(tgtImg);

    if (!srcFace || !tgtFace) {
        throw new Error("Face detection failed. Ensure faces are clearly visible.");
    }

    if (onStatusUpdate) onStatusUpdate("Processing Swap...");

    // 4. Calculations
    const scale = tgtFace.eyeDist / srcFace.eyeDist;
    const angleDiff = tgtFace.angle - srcFace.angle;

    // 5. Create Result Canvas
    const resultCanvas = document.createElement('canvas');
    resultCanvas.width = tgtImg.width;
    resultCanvas.height = tgtImg.height;
    const resultCtx = resultCanvas.getContext('2d');
    if (!resultCtx) throw new Error("Canvas Error");

    // Draw Target
    resultCtx.drawImage(tgtImg, 0, 0);

    // 6. Prepare Source Face Canvas
    // Size = Target EyeDist * 4 (enough room for rotation)
    const faceSize = tgtFace.eyeDist * 4;
    const faceCanvas = document.createElement('canvas');
    faceCanvas.width = faceSize;
    faceCanvas.height = faceSize * 1.3;
    const faceCtx = faceCanvas.getContext('2d');
    if (!faceCtx) throw new Error("Canvas Error");

    // Draw Source: Center -> Rotate -> Scale -> Translate back
    faceCtx.save();
    faceCtx.translate(faceCanvas.width / 2, faceCanvas.height / 2);
    faceCtx.rotate(angleDiff);
    faceCtx.scale(scale, scale);
    faceCtx.translate(-srcFace.faceCenter.x, -srcFace.faceCenter.y);
    faceCtx.drawImage(srcImg, 0, 0);
    faceCtx.restore();

    // 7. Color Matching
    matchColors(faceCanvas, tgtImg, tgtFace);

    // 8. Create Mask
    const maskCanvas = document.createElement('canvas');
    maskCanvas.width = faceCanvas.width;
    maskCanvas.height = faceCanvas.height;

    // Transform Mask Points to match the faceCanvas coordinate system
    const transformedMaskPoints = srcFace.maskPoints.map(p => {
        let x = p.x - srcFace.faceCenter.x;
        let y = p.y - srcFace.faceCenter.y;
        
        // Rotate
        const cos = Math.cos(angleDiff);
        const sin = Math.sin(angleDiff);
        const rx = x * cos - y * sin;
        const ry = x * sin + y * cos;

        // Scale
        x = rx * scale;
        y = ry * scale;

        // Translate to faceCanvas center
        return {
            x: x + faceCanvas.width / 2,
            y: y + faceCanvas.height / 2
        };
    });

    createMask(maskCanvas, transformedMaskPoints, options.maskScale, options.blur);

    // Apply Mask to Source Face
    faceCtx.globalCompositeOperation = 'destination-in';
    faceCtx.drawImage(maskCanvas, 0, 0);
    faceCtx.globalCompositeOperation = 'source-over';

    // 9. Paste Result
    const pasteX = tgtFace.faceCenter.x - faceCanvas.width / 2;
    const pasteY = tgtFace.faceCenter.y - faceCanvas.height / 2 + options.offsetY;

    resultCtx.drawImage(faceCanvas, pasteX, pasteY);

    return resultCanvas.toDataURL('image/png');
};
