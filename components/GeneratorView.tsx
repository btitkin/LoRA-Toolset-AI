import React, { useState, useRef } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { Upload, Zap, Download, Image as ImageIcon, Sparkles, AlertCircle, X, Maximize2, User, UserSquare, Ratio } from 'lucide-react';
import { GeneratedImage, AspectRatio } from '../types';
import { generateDatasetVariant } from '../services/geminiService';
import { DATASET_SCENARIOS } from '../constants';
import JSZip from 'jszip';

interface GeneratorViewProps {
  onBack?: () => void;
}

export const GeneratorView: React.FC<GeneratorViewProps> = () => {
  const [refImage, setRefImage] = useState<File | null>(null);
  const [refPreview, setRefPreview] = useState<string | null>(null);
  const [count, setCount] = useState<number>(5);
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>('1:1');
  const [isFullBody, setIsFullBody] = useState<boolean>(false);
  const [generatedImages, setGeneratedImages] = useState<GeneratedImage[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [selectedImage, setSelectedImage] = useState<GeneratedImage | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setRefImage(file);
      setRefPreview(URL.createObjectURL(file));
      setGeneratedImages([]); // Clear previous results
    }
  };

  const handleGenerate = async () => {
    if (!refImage) return;

    setIsGenerating(true);
    
    // Initialize placeholders
    const newPlaceholders: GeneratedImage[] = Array(count).fill(null).map((_, i) => ({
        id: uuidv4(),
        url: '',
        prompt: DATASET_SCENARIOS[i % DATASET_SCENARIOS.length], // Cycle through scenarios
        status: 'loading'
    }));
    
    setGeneratedImages(newPlaceholders);

    // Process in parallel with concurrency limit (e.g., 2)
    const CONCURRENCY = 2;
    const queue = [...newPlaceholders];
    
    const processItem = async (item: GeneratedImage) => {
        try {
            // Select a random scenario if count > predefined list, or cycle
            const scenario = item.prompt; 
            const base64Url = await generateDatasetVariant(refImage, scenario, aspectRatio, isFullBody);
            
            setGeneratedImages(prev => prev.map(img => 
                img.id === item.id ? { ...img, url: base64Url, status: 'success' } : img
            ));
        } catch (e) {
            setGeneratedImages(prev => prev.map(img => 
                img.id === item.id ? { ...img, status: 'error' } : img
            ));
        }
    };
    
    // Reset and use chunks
    for (let i = 0; i < queue.length; i += CONCURRENCY) {
        const chunk = queue.slice(i, i + CONCURRENCY);
        await Promise.all(chunk.map(item => processItem(item)));
    }

    setIsGenerating(false);
  };

  const downloadImage = (img: GeneratedImage, index: number) => {
    const link = document.createElement('a');
    link.href = img.url;
    link.download = `dataset_variant_${index + 1}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const downloadAll = async () => {
    const zip = new JSZip();
    const folder = zip.folder("generated_dataset");
    
    let hasContent = false;
    generatedImages.forEach((img, idx) => {
        if (img.status === 'success' && img.url) {
            const data = img.url.split(',')[1];
            folder?.file(`variant_${idx + 1}.png`, data, { base64: true });
            hasContent = true;
        }
    });

    if (hasContent) {
        const content = await zip.generateAsync({ type: "blob" });
        const url = URL.createObjectURL(content);
        const link = document.createElement('a');
        link.href = url;
        link.download = "lora_dataset.zip";
        link.click();
    }
  };

  return (
    <div className="animate-fade-in space-y-8 pb-10">
        
        {/* Intro */}
        <div className="text-center max-w-2xl mx-auto mb-8">
            <h2 className="text-3xl font-bold text-white mb-3">LoRA Dataset Generator</h2>
            <p className="text-slate-400">
                Upload a single reference photo. AI will generate diversity variants to build a robust dataset for training LoRAs.
            </p>
        </div>

        {/* Configuration Panel */}
        <div className="glass border border-white/10 rounded-2xl p-6 md:p-8 max-w-5xl mx-auto shadow-2xl relative z-10">
            <div className="flex flex-col md:flex-row gap-8 items-start">
                
                {/* Upload Section */}
                <div className="w-full md:w-1/3 flex flex-col gap-4">
                    <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Reference Photo</label>
                    <div 
                        onClick={() => fileInputRef.current?.click()}
                        className={`
                            relative aspect-square rounded-xl border-2 border-dashed flex flex-col items-center justify-center cursor-pointer overflow-hidden transition-all group
                            ${refPreview ? 'border-indigo-500/50 bg-black' : 'border-slate-700 bg-slate-900/50 hover:border-indigo-400 hover:bg-slate-800'}
                        `}
                    >
                        {refPreview ? (
                            <>
                                <img src={refPreview} alt="Reference" className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity" />
                                <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <span className="text-xs text-white bg-black/50 px-3 py-1.5 rounded-full border border-white/10">Change Photo</span>
                                </div>
                            </>
                        ) : (
                            <div className="text-center p-4">
                                <Upload className="w-8 h-8 text-slate-500 mx-auto mb-2" />
                                <span className="text-sm text-slate-400">Upload Photo</span>
                            </div>
                        )}
                        <input 
                            ref={fileInputRef} 
                            type="file" 
                            accept="image/*" 
                            className="hidden" 
                            onChange={handleFileChange} 
                        />
                    </div>
                </div>

                {/* Settings Section */}
                <div className="flex-1 w-full space-y-8">
                    
                    {/* Count Slider */}
                    <div>
                        <div className="flex justify-between items-center mb-2">
                             <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Batch Size</label>
                             <span className="text-xs text-indigo-400 font-mono bg-indigo-500/10 px-2 py-0.5 rounded">{count} Variants</span>
                        </div>
                        <div className="flex items-center gap-4">
                            <span className="text-xs text-slate-600 font-mono">1</span>
                            <input 
                                type="range" 
                                min="1" 
                                max="20" 
                                value={count} 
                                onChange={(e) => setCount(parseInt(e.target.value))}
                                className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                                disabled={isGenerating}
                            />
                            <span className="text-xs text-slate-600 font-mono">20</span>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                        
                        {/* Aspect Ratio */}
                        <div>
                             <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-2">
                                <Ratio className="w-3.5 h-3.5" />
                                Aspect Ratio
                             </label>
                             <div className="grid grid-cols-3 gap-2">
                                {(['1:1', '9:16', '16:9', '3:4', '4:3'] as AspectRatio[]).map(ratio => (
                                    <button
                                        key={ratio}
                                        onClick={() => setAspectRatio(ratio)}
                                        disabled={isGenerating}
                                        className={`px-2 py-2 text-xs font-medium rounded-lg border transition-all ${
                                            aspectRatio === ratio 
                                            ? 'bg-indigo-500/20 border-indigo-500 text-indigo-300 shadow-[0_0_10px_rgba(99,102,241,0.2)]' 
                                            : 'bg-slate-800/50 border-slate-700 text-slate-400 hover:bg-slate-700 hover:text-slate-200'
                                        }`}
                                    >
                                        {ratio}
                                    </button>
                                ))}
                             </div>
                        </div>

                        {/* Framing Mode */}
                         <div>
                             <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-2">
                                <User className="w-3.5 h-3.5" />
                                Subject Focus
                             </label>
                             <div className="flex bg-slate-800/50 p-1 rounded-lg border border-slate-700">
                                <button
                                    onClick={() => setIsFullBody(false)}
                                    disabled={isGenerating}
                                    className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-md text-xs font-medium transition-all ${
                                        !isFullBody 
                                        ? 'bg-indigo-500 text-white shadow' 
                                        : 'text-slate-400 hover:text-slate-200'
                                    }`}
                                >
                                    <User className="w-3.5 h-3.5" />
                                    Face
                                </button>
                                <button
                                    onClick={() => setIsFullBody(true)}
                                    disabled={isGenerating}
                                    className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-md text-xs font-medium transition-all ${
                                        isFullBody 
                                        ? 'bg-indigo-500 text-white shadow' 
                                        : 'text-slate-400 hover:text-slate-200'
                                    }`}
                                >
                                    <UserSquare className="w-3.5 h-3.5" />
                                    Full Body
                                </button>
                             </div>
                        </div>
                    </div>

                    <div className="pt-2">
                        <button
                            onClick={handleGenerate}
                            disabled={!refImage || isGenerating}
                            className={`
                                w-full py-4 rounded-xl font-bold text-lg flex items-center justify-center gap-2 transition-all border
                                ${!refImage 
                                    ? 'bg-slate-800 border-slate-700 text-slate-500 cursor-not-allowed' 
                                    : isGenerating 
                                        ? 'bg-slate-800 border-slate-700 text-slate-300 cursor-wait'
                                        : 'bg-gradient-to-r from-indigo-600 to-violet-600 border-transparent hover:from-indigo-500 hover:to-violet-500 shadow-lg hover:shadow-indigo-500/25 active:scale-[0.98]'
                                }
                            `}
                        >
                            {isGenerating ? (
                                <>
                                    <Zap className="w-5 h-5 animate-pulse" />
                                    Generating Variants...
                                </>
                            ) : (
                                <>
                                    <ImageIcon className="w-5 h-5" />
                                    Generate Dataset
                                </>
                            )}
                        </button>
                    </div>
                </div>
            </div>
        </div>

        {/* Results Grid */}
        {generatedImages.length > 0 && (
            <div className="space-y-4 pt-8 border-t border-white/5 relative z-10">
                <div className="flex justify-between items-center px-2">
                    <h3 className="text-lg font-semibold text-white">Generated Variants</h3>
                    <button 
                        onClick={downloadAll}
                        disabled={isGenerating || generatedImages.every(i => i.status !== 'success')}
                        className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 rounded-lg text-sm font-medium transition-colors disabled:opacity-50 border border-slate-700"
                    >
                        <Download className="w-4 h-4" />
                        Download All
                    </button>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
                    {generatedImages.map((img, idx) => (
                        <div 
                            key={img.id} 
                            className={`
                                group relative bg-slate-900 rounded-xl overflow-hidden border border-slate-800 cursor-pointer transition-transform hover:scale-[1.02] shadow-lg
                                ${aspectRatio === '16:9' ? 'aspect-video' : aspectRatio === '9:16' ? 'aspect-[9/16]' : aspectRatio === '3:4' ? 'aspect-[3/4]' : aspectRatio === '4:3' ? 'aspect-[4/3]' : 'aspect-square'}
                            `}
                            onClick={() => img.status === 'success' && setSelectedImage(img)}
                        >
                            {img.status === 'success' ? (
                                <>
                                    <img src={img.url} alt={`Variant ${idx}`} className="w-full h-full object-cover" />
                                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3 backdrop-blur-[2px]">
                                        <div className="p-2 bg-white/20 rounded-full text-white backdrop-blur-md">
                                            <Maximize2 className="w-5 h-5" />
                                        </div>
                                    </div>
                                    <button 
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            downloadImage(img, idx);
                                        }}
                                        className="absolute top-2 right-2 p-2 bg-black/60 hover:bg-indigo-500 rounded-lg text-white backdrop-blur-md transition-colors opacity-0 group-hover:opacity-100 z-10 border border-white/10"
                                        title="Download Image"
                                    >
                                        <Download className="w-4 h-4" />
                                    </button>
                                    <div className="absolute bottom-0 left-0 right-0 p-3 bg-gradient-to-t from-black/90 via-black/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
                                        <p className="text-[10px] text-slate-200 line-clamp-2 leading-tight drop-shadow-md">{img.prompt}</p>
                                    </div>
                                </>
                            ) : img.status === 'loading' ? (
                                <div className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center">
                                    <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin mb-2"></div>
                                    <span className="text-xs text-indigo-400 font-medium">Generating...</span>
                                </div>
                            ) : (
                                <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-500">
                                    <AlertCircle className="w-8 h-8 mb-2 opacity-50" />
                                    <span className="text-xs">Failed</span>
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            </div>
        )}

        {/* Lightbox Modal */}
        {selectedImage && (
            <div 
                className="fixed inset-0 z-50 bg-black/95 backdrop-blur-xl flex items-center justify-center p-4 md:p-10 animate-fade-in"
                onClick={() => setSelectedImage(null)}
            >
                <button 
                    onClick={() => setSelectedImage(null)}
                    className="absolute top-4 right-4 p-2 text-slate-400 hover:text-white bg-white/10 hover:bg-white/20 rounded-full transition-colors z-50 border border-white/10"
                >
                    <X className="w-6 h-6" />
                </button>
                
                <div 
                    className="relative max-w-full max-h-full flex flex-col items-center" 
                    onClick={e => e.stopPropagation()}
                >
                    <img 
                        src={selectedImage.url} 
                        alt="Zoomed variant" 
                        className="max-w-full max-h-[85vh] object-contain rounded-lg shadow-2xl shadow-indigo-500/10 border border-white/10" 
                    />
                    <div className="mt-4 flex gap-4">
                        <button
                            onClick={() => {
                                const idx = generatedImages.findIndex(i => i.id === selectedImage.id);
                                downloadImage(selectedImage, idx);
                            }}
                            className="flex items-center gap-2 px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-full font-medium transition-colors shadow-lg shadow-indigo-500/20"
                        >
                            <Download className="w-4 h-4" />
                            Download Full Quality
                        </button>
                    </div>
                </div>
            </div>
        )}

    </div>
  );
};