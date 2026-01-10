
import React, { useState, useCallback, useEffect } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { Download, Trash2, Zap, AlertCircle, CheckCircle2, Users, Loader2, ScanFace, FileText, Activity, Layers } from 'lucide-react';
import { CroppedImage, CropResolution, AppMode } from '../types';
import { DropZone } from './DropZone';
import JSZip from 'jszip';
import * as faceapi from 'face-api.js';

interface FaceCropperViewProps {
    initialFiles?: File[];
    onFilesConsumed?: () => void;
    onNavigate?: (files: File[], mode: AppMode) => void;
}

export const FaceCropperView: React.FC<FaceCropperViewProps> = ({ 
    initialFiles, 
    onFilesConsumed, 
    onNavigate 
}) => {
  const [images, setImages] = useState<CroppedImage[]>([]);
  const [resolution, setResolution] = useState<CropResolution>(512);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isModelLoading, setIsModelLoading] = useState(true);

  useEffect(() => {
    const initModel = async () => {
      try {
        // Load SSD MobileNet V1 models from official repo
        // This model is much more accurate than TinyFaceDetector or MediaPipe ShortRange
        const MODEL_URL = 'https://justadudewhohacks.github.io/face-api.js/models';
        
        console.log("Loading FaceAPI models...");
        await faceapi.nets.ssdMobilenetv1.loadFromUri(MODEL_URL);
        
        setIsModelLoading(false);
        console.log("FaceAPI models loaded.");
      } catch (error) {
        console.error("Failed to load FaceAPI models:", error);
        // Note: Sometimes strict CSP or CORS might block this. 
        // In a production env, you should serve models locally.
        setIsModelLoading(false);
      }
    };
    initModel();
  }, []);

  // Handle incoming files
  useEffect(() => {
    if (initialFiles && initialFiles.length > 0) {
        handleFilesAdded(initialFiles);
        if (onFilesConsumed) onFilesConsumed();
    }
  }, [initialFiles]);

  const handleFilesAdded = useCallback((files: File[]) => {
    const newImages: CroppedImage[] = files.map(file => ({
      id: uuidv4(),
      originalFile: file,
      previewUrl: URL.createObjectURL(file),
      croppedUrl: null,
      status: 'idle'
    }));
    setImages(prev => [...prev, ...newImages]);
  }, []);

  const handleRemove = (id: string) => {
    setImages(prev => prev.filter(img => img.id !== id));
  };

  const handleClearAll = () => {
    setImages([]);
  };

  const getCropOverlap = (c1: {x:number, y:number, s:number}, c2: {x:number, y:number, s:number}) => {
      const x1 = Math.max(c1.x, c2.x);
      const y1 = Math.max(c1.y, c2.y);
      const x2 = Math.min(c1.x + c1.s, c2.x + c2.s);
      const y2 = Math.min(c1.y + c1.s, c2.y + c2.s);

      if (x2 < x1 || y2 < y1) return 0;
      const intersect = (x2 - x1) * (y2 - y1);
      const union = (c1.s * c1.s) + (c2.s * c2.s) - intersect;
      return intersect / union;
  };

  const processCrop = async (item: CroppedImage): Promise<CroppedImage[]> => {
      try {
        const imgObj = new Image();
        imgObj.src = item.previewUrl;
        
        await new Promise((resolve, reject) => {
            imgObj.onload = resolve;
            imgObj.onerror = reject;
        });

        // Run Detection using SSD MobileNet V1
        // minConfidence 0.3 captures difficult faces (profiles, shadows)
        const detections = await faceapi.detectAllFaces(imgObj, new faceapi.SsdMobilenetv1Options({ minConfidence: 0.3 }));
        
        if (!detections || detections.length === 0) {
             console.warn("No faces found for", item.originalFile.name);
             return [{ ...item, status: 'error' }]; 
        }

        const plannedCrops: { x: number, y: number, s: number }[] = [];

        for (const detection of detections) {
            // face-api returns 'box' with x, y, width, height directly
            const { x: originX, y: originY, width, height } = detection.box;
            
            const faceCenterX = originX + width / 2;
            const faceCenterY = originY + height / 2;
            const baseSize = Math.max(width, height);

            // --- TIGHTER CROP STRATEGY ---
            const multiplier = 1.35; 
            let cropSize = baseSize * multiplier;

            // 2. Clamp
            const minImgDim = Math.min(imgObj.width, imgObj.height);
            if (cropSize > minImgDim) cropSize = minImgDim;

            // 3. Centering
            const verticalOffset = 0; 
            let cropCenterY = faceCenterY - verticalOffset;

            let cropX = faceCenterX - (cropSize / 2);
            let cropY = cropCenterY - (cropSize / 2);

            // 4. Boundary Checks
            if (cropX < 0) cropX = 0;
            if (cropY < 0) cropY = 0;
            if (cropX + cropSize > imgObj.width) cropX = imgObj.width - cropSize;
            if (cropY + cropSize > imgObj.height) cropY = imgObj.height - cropSize;

            plannedCrops.push({ x: cropX, y: cropY, s: cropSize });
        }

        // --- DEDUPLICATION ---
        const uniqueCrops: typeof plannedCrops = [];
        for (const crop of plannedCrops) {
            let isClone = false;
            for (const unique of uniqueCrops) {
                if (getCropOverlap(crop, unique) > 0.85) {
                    isClone = true;
                    break;
                }
            }
            if (!isClone) uniqueCrops.push(crop);
        }

        const results: CroppedImage[] = [];

        for (let i = 0; i < uniqueCrops.length; i++) {
            const { x, y, s } = uniqueCrops[i];
            const blob = await performCanvasCrop(imgObj, x, y, s);
            
            if (blob) {
                const newId = i === 0 ? item.id : uuidv4();
                results.push({
                    id: newId,
                    originalFile: item.originalFile,
                    previewUrl: item.previewUrl,
                    croppedUrl: URL.createObjectURL(blob),
                    status: 'success'
                });
            }
        }

        return results.length > 0 ? results : [{ ...item, status: 'error' }];

      } catch (e) {
        console.error("Local Crop Error:", e);
        return [{ ...item, status: 'error' }];
      }
  };

  const performCanvasCrop = async (imgObj: HTMLImageElement, x: number, y: number, size: number): Promise<Blob | null> => {
      const canvas = document.createElement('canvas');
      canvas.width = resolution;
      canvas.height = resolution;
      const ctx = canvas.getContext('2d');

      if (ctx) {
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        
        // Draw image to canvas
        ctx.drawImage(imgObj, x, y, size, size, 0, 0, resolution, resolution);
        
        return new Promise<Blob | null>(r => canvas.toBlob(r, 'image/jpeg', 0.95));
      }
      return null;
  };

  const handleProcessAll = async () => {
      setIsProcessing(true);
      
      const queue = images.filter(i => i.status !== 'success');
      // FaceAPI SSD MobileNet is heavier than MediaPipe, so we keep concurrency low
      const CONCURRENCY = 1; 

      setImages(prev => prev.map(img => 
          queue.find(q => q.id === img.id) ? { ...img, status: 'loading' } : img
      ));

      for (let i = 0; i < queue.length; i += CONCURRENCY) {
          const chunk = queue.slice(i, i + CONCURRENCY);
          const chunkResults = await Promise.all(chunk.map(processCrop));
          
          setImages(prev => {
              const nextState = [...prev];
              chunk.forEach((originalItem, idx) => {
                  const processedItems = chunkResults[idx];
                  const currentIndex = nextState.findIndex(p => p.id === originalItem.id);
                  if (currentIndex !== -1) {
                      nextState.splice(currentIndex, 1, ...processedItems);
                  }
              });
              return nextState;
          });
          
          await new Promise(r => setTimeout(r, 50));
      }

      setIsProcessing(false);
  };

  const downloadZip = async () => {
    const zip = new JSZip();
    const folder = zip.folder(`faces_${resolution}px`);
    let count = 0;

    for (const img of images) {
        if (img.status === 'success' && img.croppedUrl) {
            const blob = await fetch(img.croppedUrl).then(r => r.blob());
            const cleanName = img.originalFile.name.replace(/\.[^/.]+$/, "");
            const uniqueSuffix = img.id.substring(0, 4); 
            folder?.file(`${cleanName}_${uniqueSuffix}.jpg`, blob);
            count++;
        }
    }

    if (count === 0) return;
    const content = await zip.generateAsync({ type: "blob" });
    const url = URL.createObjectURL(content);
    const a = document.createElement('a');
    a.href = url;
    a.download = `face_crops_${resolution}.zip`;
    a.click();
  };

  const handleTransfer = async (target: AppMode) => {
      if (!onNavigate) return;
      
      const croppedFiles: File[] = [];
      
      for (const img of images) {
          if (img.status === 'success' && img.croppedUrl) {
              try {
                  const blob = await fetch(img.croppedUrl).then(r => r.blob());
                  const name = `crop_${img.originalFile.name.replace(/\.[^/.]+$/, "")}_${img.id.slice(0,4)}.jpg`;
                  croppedFiles.push(new File([blob], name, { type: 'image/jpeg' }));
              } catch (e) {
                  console.error("Failed to convert blob for transfer", e);
              }
          }
      }

      if (croppedFiles.length > 0) {
          onNavigate(croppedFiles, target);
      }
  };

  return (
    <div className="animate-fade-in space-y-8 pb-10">
       <div className="text-center max-w-2xl mx-auto mb-8">
            <h2 className="text-3xl font-bold text-white mb-3">Face Cropper</h2>
            <p className="text-slate-400">
                Powered by <a href="https://justadudewhohacks.github.io/face-api.js/docs/index.html#models" target="_blank" rel="noopener noreferrer" className="font-medium text-indigo-400 hover:text-indigo-300 hover:underline transition-colors">face-api.js</a> (SSD MobileNet V1).<br/>
                <span className="text-indigo-400 text-xs uppercase tracking-wide font-bold">Best for:</span> Profiles, Angles, and Dataset Creation.
            </p>
        </div>

        {/* Controls */}
        <div className="glass border border-white/10 rounded-2xl p-6 shadow-2xl relative z-10">
             <div className="flex flex-col md:flex-row items-center justify-between gap-6">
                 
                 <div className="flex items-center gap-4">
                     <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Output Size</label>
                     <div className="flex bg-slate-900/50 p-1 rounded-xl border border-slate-700">
                        {[512, 768, 1024].map((res) => (
                            <button
                                key={res}
                                onClick={() => setResolution(res as CropResolution)}
                                disabled={isProcessing}
                                className={`px-4 py-2 text-xs font-bold rounded-lg transition-all ${
                                    resolution === res 
                                    ? 'bg-indigo-600 text-white shadow-lg' 
                                    : 'text-slate-400 hover:text-white hover:bg-slate-800'
                                }`}
                            >
                                {res}px
                            </button>
                        ))}
                     </div>
                 </div>

                 {/* Model Status Indicator */}
                 <div className="flex items-center gap-3 bg-slate-900/30 px-4 py-2 rounded-xl border border-white/5">
                    {isModelLoading ? (
                        <>
                            <Loader2 className="w-4 h-4 text-indigo-400 animate-spin" />
                            <span className="text-xs text-indigo-300 font-medium">Downloading Weights...</span>
                        </>
                    ) : (
                        <>
                            <ScanFace className="w-4 h-4 text-green-400" />
                            <span className="text-xs text-green-400 font-medium">SSD MobileNet Ready</span>
                        </>
                    )}
                 </div>

                 <div className="flex gap-3 w-full md:w-auto">
                     <button
                        onClick={handleClearAll}
                        disabled={isProcessing || images.length === 0}
                        className="px-4 py-2.5 rounded-xl border border-slate-700 text-slate-400 hover:text-red-400 hover:bg-slate-800 transition-colors text-sm font-bold flex items-center gap-2"
                     >
                        <Trash2 className="w-4 h-4" /> Clear
                     </button>
                     <button
                        onClick={handleProcessAll}
                        disabled={isProcessing || images.length === 0 || isModelLoading}
                        className={`
                            flex-1 md:flex-none px-6 py-2.5 rounded-xl text-sm font-bold text-white shadow-lg flex items-center gap-2 justify-center transition-all
                            ${isProcessing || isModelLoading
                                ? 'bg-slate-700 cursor-wait' 
                                : 'bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 hover:shadow-indigo-500/25'
                            }
                        `}
                     >
                        {isProcessing ? <Zap className="w-4 h-4 animate-bounce" /> : <Users className="w-4 h-4" />}
                        {isProcessing ? 'Processing...' : 'Crop All Faces'}
                     </button>
                 </div>
             </div>
        </div>

        {/* Upload */}
        <DropZone onFilesAdded={handleFilesAdded} />

        {/* Results Grid */}
        {images.length > 0 && (
             <div className="space-y-4">
                <div className="flex flex-col md:flex-row justify-between items-center gap-4 px-2">
                    <h3 className="text-lg font-semibold text-white">Queue ({images.length})</h3>
                    
                    <div className="flex flex-wrap items-center gap-3">
                        {images.some(i => i.status === 'success') && (
                            <>
                                <div className="flex items-center gap-2 bg-slate-900/80 p-1.5 rounded-xl border border-slate-700">
                                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2">Send to:</span>
                                    <button 
                                        onClick={() => handleTransfer('caption')}
                                        className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-indigo-500/20 hover:text-indigo-300 text-slate-300 rounded-lg text-xs font-medium transition-colors border border-transparent hover:border-indigo-500/30"
                                    >
                                        <FileText className="w-3.5 h-3.5" /> Captioner
                                    </button>
                                    <button 
                                        onClick={() => handleTransfer('scorer')}
                                        className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-teal-500/20 hover:text-teal-300 text-slate-300 rounded-lg text-xs font-medium transition-colors border border-transparent hover:border-teal-500/30"
                                    >
                                        <Activity className="w-3.5 h-3.5" /> Scorer
                                    </button>
                                    <button 
                                        onClick={() => handleTransfer('dedup')}
                                        className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-amber-500/20 hover:text-amber-300 text-slate-300 rounded-lg text-xs font-medium transition-colors border border-transparent hover:border-amber-500/30"
                                    >
                                        <Layers className="w-3.5 h-3.5" /> Cleaner
                                    </button>
                                </div>
                                <div className="h-6 w-px bg-white/10 hidden md:block"></div>
                            </>
                        )}

                        <button 
                            onClick={downloadZip}
                            disabled={isProcessing || !images.some(i => i.status === 'success')}
                            className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 rounded-xl text-sm font-bold transition-colors disabled:opacity-50 shadow-lg shadow-indigo-500/20 text-white"
                        >
                            <Download className="w-4 h-4" />
                            Download ZIP
                        </button>
                    </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                    {images.map(img => (
                        <div key={img.id} className="relative bg-slate-900 border border-slate-800 rounded-xl overflow-hidden group">
                             {/* Comparison View: Split Screen */}
                             <div className="aspect-square relative">
                                 {img.status === 'success' && img.croppedUrl ? (
                                     <img src={img.croppedUrl} className="w-full h-full object-cover animate-fade-in" />
                                 ) : (
                                     <img src={img.previewUrl} className="w-full h-full object-cover opacity-50 grayscale" />
                                 )}
                                 
                                 {/* Status Indicators */}
                                 {img.status === 'loading' && (
                                     <div className="absolute inset-0 flex items-center justify-center bg-black/50 backdrop-blur-sm">
                                         <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
                                     </div>
                                 )}
                                 {img.status === 'error' && (
                                     <div className="absolute inset-0 flex items-center justify-center bg-red-900/20 backdrop-blur-sm">
                                         <div className="text-center px-2">
                                            <AlertCircle className="w-6 h-6 text-red-500 mx-auto mb-1" />
                                            <span className="text--[10px] text-red-300">No Face</span>
                                         </div>
                                     </div>
                                 )}
                                 {img.status === 'success' && (
                                     <div className="absolute top-2 right-2 p-1 bg-green-500 rounded-full shadow-lg z-10">
                                         <CheckCircle2 className="w-3 h-3 text-white" />
                                     </div>
                                 )}
                             </div>
                             
                             <div className="p-3 flex justify-between items-center bg-slate-950/50">
                                <span className="text-[10px] text-slate-500 truncate max-w-[100px]">{img.originalFile.name}</span>
                                <button onClick={() => handleRemove(img.id)} className="text-slate-600 hover:text-red-400">
                                    <Trash2 className="w-3.5 h-3.5" />
                                </button>
                             </div>
                        </div>
                    ))}
                </div>
             </div>
        )}
    </div>
  );
};
