
import React, { useState, useRef, useEffect } from 'react';
import { Upload, Eraser, Download, Image as ImageIcon, CheckCircle2, AlertCircle, FileText, Activity, Layers, Crop, Server, Cpu } from 'lucide-react';
import imglyRemoveBackground from '@imgly/background-removal';
import { AppMode } from '../types';

interface BackgroundRemoverViewProps {
  initialFiles?: File[];
  onFilesConsumed?: () => void;
  onNavigate?: (files: File[], mode: AppMode) => void;
}

type BgMode = 'transparent' | 'white' | 'black';
type ServiceProvider = 'browser' | 'server';

export const BackgroundRemoverView: React.FC<BackgroundRemoverViewProps> = ({ 
    initialFiles, 
    onFilesConsumed, 
    onNavigate 
}) => {
  const [file, setFile] = useState<File | null>(null);
  const [originalPreview, setOriginalPreview] = useState<string | null>(null);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [bgMode, setBgMode] = useState<BgMode>('transparent');
  const [provider, setProvider] = useState<ServiceProvider>('browser');
  const [progress, setProgress] = useState<string>('');

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Handle incoming files
  useEffect(() => {
    if (initialFiles && initialFiles.length > 0) {
        const f = initialFiles[0];
        setFile(f);
        setOriginalPreview(URL.createObjectURL(f));
        setResultUrl(null);
        if (onFilesConsumed) onFilesConsumed();
    }
  }, [initialFiles]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const f = e.target.files[0];
      setFile(f);
      setOriginalPreview(URL.createObjectURL(f));
      setResultUrl(null);
    }
  };

  const processImage = async () => {
    if (!file) return;
    setIsProcessing(true);
    
    try {
        if (provider === 'browser') {
            setProgress("Initializing AI (WASM)...");
            // 1. Generate Transparent Blob
            const blob = await imglyRemoveBackground(file, {
                progress: (key, current, total) => {
                    const percent = Math.round((current / total) * 100);
                    setProgress(`Processing: ${percent}%`);
                }
            });

            // 2. If Transparent, we are done
            if (bgMode === 'transparent') {
                const url = URL.createObjectURL(blob);
                setResultUrl(url);
            } else {
                // 3. If Color, Composite on Canvas
                await compositeBackground(blob, bgMode);
            }
        } else {
            // Server Mode
            setProgress("Sending to Python Backend...");
            const formData = new FormData();
            formData.append('file', file);
            formData.append('mode', bgMode);

            const response = await fetch('http://localhost:8000/remove-bg', {
                method: 'POST',
                body: formData,
            });

            if (!response.ok) {
                throw new Error(`Server Error: ${response.statusText}`);
            }

            const blob = await response.blob();
            const url = URL.createObjectURL(blob);
            setResultUrl(url);
        }

    } catch (error: any) {
        console.error(error);
        alert(`Failed to remove background: ${error.message}. Make sure start_backend.bat is running if using Server mode.`);
    } finally {
        setIsProcessing(false);
        setProgress('');
    }
  };

  const compositeBackground = async (transparentBlob: Blob, mode: BgMode) => {
      const img = new Image();
      const url = URL.createObjectURL(transparentBlob);
      
      await new Promise((resolve) => {
          img.onload = resolve;
          img.src = url;
      });

      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Fill Background
      ctx.fillStyle = mode === 'white' ? '#FFFFFF' : '#000000';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Draw Image
      ctx.drawImage(img, 0, 0);

      canvas.toBlob((blob) => {
          if (blob) {
              setResultUrl(URL.createObjectURL(blob));
          }
      }, 'image/png');
  };

  const handleDownload = () => {
      if (!resultUrl) return;
      const link = document.createElement('a');
      link.href = resultUrl;
      link.download = `removed_bg_${bgMode}_${Date.now()}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
  };

  const handleTransfer = async (target: AppMode) => {
    if (!onNavigate || !resultUrl) return;
    
    try {
        const blob = await fetch(resultUrl).then(r => r.blob());
        const name = `removed_bg_${Date.now()}.png`;
        const f = new File([blob], name, { type: 'image/png' });
        onNavigate([f], target);
    } catch (e) {
        console.error("Transfer failed", e);
    }
  };

  return (
    <div className="animate-fade-in pb-10">
        <div className="text-center max-w-2xl mx-auto mb-10">
            <h2 className="text-3xl font-bold text-white mb-3">Background Remover</h2>
            <p className="text-slate-400">
                Remove backgrounds instantly or replace them with solid colors. 
            </p>
        </div>

        <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-12 gap-8">
            
            {/* Controls Side */}
            <div className="md:col-span-4 space-y-6">
                
                {/* Upload */}
                <div 
                    onClick={() => fileInputRef.current?.click()}
                    className={`
                        relative aspect-[4/3] rounded-2xl border-2 border-dashed flex flex-col items-center justify-center cursor-pointer overflow-hidden transition-all group
                        ${originalPreview ? 'border-indigo-500/50 bg-black' : 'border-slate-700 bg-slate-900/50 hover:border-indigo-400 hover:bg-slate-800'}
                    `}
                >
                    {originalPreview ? (
                        <>
                            <img src={originalPreview} className="w-full h-full object-contain opacity-60 group-hover:opacity-40 transition-opacity" />
                            <div className="absolute inset-0 flex items-center justify-center">
                                <span className="px-4 py-2 bg-slate-800 text-white text-xs font-bold rounded-lg border border-slate-600 shadow-xl">Change Image</span>
                            </div>
                        </>
                    ) : (
                        <div className="text-center p-6">
                            <Upload className="w-10 h-10 text-slate-500 mx-auto mb-3" />
                            <h3 className="text-white font-bold mb-1">Upload Image</h3>
                            <p className="text-xs text-slate-500">JPG, PNG, WEBP</p>
                        </div>
                    )}
                    <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
                </div>

                {/* Settings */}
                <div className="glass border border-white/5 rounded-2xl p-5 space-y-5">
                    
                    {/* Provider Toggle */}
                    <div>
                        <label className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3 block">Engine</label>
                        <div className="flex bg-slate-900/50 p-1 rounded-xl border border-slate-800">
                            <button
                                onClick={() => setProvider('browser')}
                                className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-bold transition-all ${provider === 'browser' ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-400 hover:text-white'}`}
                            >
                                <Cpu className="w-3.5 h-3.5" /> Browser
                            </button>
                            <button
                                onClick={() => setProvider('server')}
                                className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-bold transition-all ${provider === 'server' ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-400 hover:text-white'}`}
                            >
                                <Server className="w-3.5 h-3.5" /> Backend
                            </button>
                        </div>
                        {provider === 'server' && (
                            <p className="text-[10px] text-orange-400 mt-2 flex items-center gap-1">
                                <AlertCircle className="w-3 h-3" /> Requires start_backend.bat
                            </p>
                        )}
                    </div>

                    {/* Mode Selection */}
                    <div>
                        <label className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3 block">Output Mode</label>
                        <div className="grid grid-cols-1 gap-2">
                            <button
                                onClick={() => setBgMode('transparent')}
                                className={`flex items-center gap-3 p-3 rounded-xl border text-sm font-medium transition-all ${bgMode === 'transparent' ? 'bg-indigo-600 border-indigo-500 text-white' : 'bg-slate-900/50 border-slate-700 text-slate-400 hover:bg-slate-800'}`}
                            >
                                <div className="w-6 h-6 rounded border border-white/20 bg-[url('https://upload.wikimedia.org/wikipedia/commons/thumb/1/18/Transparent_square_tiles_texture.png/120px-Transparent_square_tiles_texture.png')] bg-cover"></div>
                                Transparent PNG
                            </button>
                            <button
                                onClick={() => setBgMode('white')}
                                className={`flex items-center gap-3 p-3 rounded-xl border text-sm font-medium transition-all ${bgMode === 'white' ? 'bg-indigo-600 border-indigo-500 text-white' : 'bg-slate-900/50 border-slate-700 text-slate-400 hover:bg-slate-800'}`}
                            >
                                <div className="w-6 h-6 rounded border border-white/20 bg-white"></div>
                                White Background
                            </button>
                            <button
                                onClick={() => setBgMode('black')}
                                className={`flex items-center gap-3 p-3 rounded-xl border text-sm font-medium transition-all ${bgMode === 'black' ? 'bg-indigo-600 border-indigo-500 text-white' : 'bg-slate-900/50 border-slate-700 text-slate-400 hover:bg-slate-800'}`}
                            >
                                <div className="w-6 h-6 rounded border border-white/20 bg-black"></div>
                                Black Background
                            </button>
                        </div>
                    </div>

                    <button
                        onClick={processImage}
                        disabled={!file || isProcessing}
                        className={`
                            w-full py-3 rounded-xl font-bold flex items-center justify-center gap-2 transition-all mt-4
                            ${!file 
                                ? 'bg-slate-800 text-slate-500 cursor-not-allowed' 
                                : isProcessing 
                                    ? 'bg-slate-700 text-slate-300 cursor-wait'
                                    : 'bg-indigo-500 hover:bg-indigo-400 text-white shadow-lg shadow-indigo-500/20'
                            }
                        `}
                    >
                        {isProcessing ? (
                            <>
                                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                                {progress || 'Processing...'}
                            </>
                        ) : (
                            <>
                                <Eraser className="w-4 h-4" />
                                Remove Background
                            </>
                        )}
                    </button>
                </div>
            </div>

            {/* Result Side */}
            <div className="md:col-span-8">
                <div className="glass border border-white/5 rounded-2xl p-1 h-full min-h-[500px] flex flex-col">
                    <div className="px-4 py-3 bg-slate-900/50 border-b border-white/5 flex justify-between items-center rounded-t-xl">
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                            <ImageIcon className="w-4 h-4" /> Result Preview
                        </span>
                        {resultUrl && (
                            <button 
                                onClick={handleDownload}
                                className="flex items-center gap-2 px-3 py-1.5 bg-green-600 hover:bg-green-500 text-white rounded-lg text-xs font-bold transition-colors"
                            >
                                <Download className="w-3.5 h-3.5" /> Download
                            </button>
                        )}
                    </div>
                    
                    <div className="flex-1 bg-[url('https://upload.wikimedia.org/wikipedia/commons/thumb/1/18/Transparent_square_tiles_texture.png/240px-Transparent_square_tiles_texture.png')] bg-repeat rounded-b-xl relative flex items-center justify-center overflow-hidden">
                        {resultUrl ? (
                            <img src={resultUrl} className="max-w-full max-h-[600px] object-contain shadow-2xl" />
                        ) : (
                            <div className="bg-slate-900/90 absolute inset-0 flex flex-col items-center justify-center text-slate-500">
                                <Eraser className="w-12 h-12 mb-4 opacity-20" />
                                <p>Processed image will appear here</p>
                            </div>
                        )}
                    </div>

                    {/* Footer Actions */}
                    {resultUrl && (
                        <div className="p-3 bg-slate-900/80 border-t border-white/5 flex flex-wrap gap-2 justify-center">
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2 py-1.5">Send to:</span>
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
                                onClick={() => handleTransfer('crop')}
                                className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-violet-500/20 hover:text-violet-300 text-slate-300 rounded-lg text-xs font-medium transition-colors border border-transparent hover:border-violet-500/30"
                            >
                                <Crop className="w-3.5 h-3.5" /> Cropper
                            </button>
                        </div>
                    )}
                </div>
            </div>

        </div>
    </div>
  );
};
