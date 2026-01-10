
import React, { useState, useCallback, useEffect } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { DropZone } from './DropZone';
import { ScoredImage, AppMode } from '../types';
import { rateImageQuality } from '../services/geminiService';
import { downloadImageSetZip } from '../services/fileUtils';
import { Trash2, Activity, Play, CheckCircle2, Download, FileText, Crop, Layers } from 'lucide-react';

interface QualityScorerViewProps {
    initialFiles?: File[];
    onFilesConsumed?: () => void;
    onNavigate?: (files: File[], mode: AppMode) => void;
}

export const QualityScorerView: React.FC<QualityScorerViewProps> = ({
    initialFiles,
    onFilesConsumed,
    onNavigate
}) => {
  const [images, setImages] = useState<ScoredImage[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
      if (initialFiles && initialFiles.length > 0) {
          handleFilesAdded(initialFiles);
          if (onFilesConsumed) onFilesConsumed();
      }
  }, [initialFiles]);

  const handleFilesAdded = useCallback((files: File[]) => {
    const newImages: ScoredImage[] = files.map(file => ({
      id: uuidv4(),
      file,
      previewUrl: URL.createObjectURL(file),
      score: 0,
      reason: '',
      technical: { sharpness: 'Medium', noise: 'Medium', lighting: 'Good' },
      status: 'idle'
    }));
    setImages(prev => [...prev, ...newImages]);
  }, []);

  const runScoring = async () => {
    const queue = images.filter(i => i.status === 'idle');
    if (queue.length === 0) return;

    setIsProcessing(true);
    
    // Process 2 at a time
    const CONCURRENCY = 2;
    let idx = 0;

    const worker = async () => {
        while (idx < queue.length) {
            const item = queue[idx++];
            
            setImages(prev => prev.map(img => 
                img.id === item.id ? { ...img, status: 'loading' } : img
            ));

            try {
                const result = await rateImageQuality(item.file);
                setImages(prev => prev.map(img => 
                    img.id === item.id ? { 
                        ...img, 
                        status: 'success',
                        score: result.score,
                        reason: result.reason,
                        technical: result.technical
                    } : img
                ));
            } catch (e) {
                setImages(prev => prev.map(img => 
                    img.id === item.id ? { ...img, status: 'error', reason: 'Failed to analyze' } : img
                ));
            }
        }
    };

    await Promise.all(Array(CONCURRENCY).fill(null).map(worker));
    setIsProcessing(false);
  };

  const removeImage = (id: string) => {
    setImages(prev => prev.filter(i => i.id !== id));
  };

  const removeBadImages = () => {
      setImages(prev => prev.filter(i => i.score >= 6 || i.status !== 'success'));
  };

  const getHighQualityFiles = () => {
      // Return images that are either good quality (>=6) or haven't been scored yet (idle)
      // This prevents users from accidentally deleting unscored images if they transfer early
      return images
        .filter(i => (i.status === 'success' && i.score >= 6) || i.status === 'idle')
        .map(i => i.file);
  };

  const handleDownloadGood = () => {
      const goodFiles = images.filter(i => i.status === 'success' && i.score >= 6).map(i => i.file);
      downloadImageSetZip(goodFiles, "high_quality_dataset.zip");
  };

  const handleTransfer = (target: AppMode) => {
      if (onNavigate) {
          onNavigate(getHighQualityFiles(), target);
      }
  };

  return (
    <div className="animate-fade-in space-y-8 pb-10">
        <div className="text-center max-w-2xl mx-auto mb-8">
            <h2 className="text-3xl font-bold text-white mb-3">AI Quality Curator</h2>
            <p className="text-slate-400">
                Automatically rate images (1-10) for LoRA training suitability. 
                Detects blur, artifacts, and poor lighting using <span className="text-indigo-400 font-bold">Gemini Vision</span>.
            </p>
        </div>

        <div className="max-w-6xl mx-auto">
             {/* Controls */}
             <div className="flex flex-col md:flex-row justify-between items-center gap-4 mb-6 bg-slate-900/50 p-4 rounded-2xl border border-white/5">
                 <div className="flex gap-4">
                     <button
                        onClick={runScoring}
                        disabled={isProcessing || images.length === 0}
                        className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold text-white shadow-lg transition-all ${
                            isProcessing 
                            ? 'bg-slate-700 cursor-wait' 
                            : 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500'
                        }`}
                     >
                        {isProcessing ? <Activity className="w-4 h-4 animate-pulse" /> : <Play className="w-4 h-4" />}
                        {isProcessing ? 'Analyzing...' : 'Start Scoring'}
                     </button>

                     <button
                        onClick={removeBadImages}
                        disabled={isProcessing || !images.some(i => i.status === 'success' && i.score < 6)}
                        className="flex items-center gap-2 px-4 py-2.5 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 rounded-xl text-sm font-bold transition-colors disabled:opacity-50"
                     >
                        <Trash2 className="w-4 h-4" /> Purge Low Quality (&lt;6)
                     </button>
                 </div>

                 {/* Action Group */}
                 <div className="flex flex-wrap gap-2 items-center">
                    {images.some(i => i.status === 'success' && i.score >= 6) && (
                        <>
                             {/* Transfer Menu */}
                             <div className="flex items-center gap-2 bg-slate-900/80 p-1.5 rounded-xl border border-slate-700 mr-2">
                                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-1">Send to:</span>
                                <button 
                                    onClick={() => handleTransfer('caption')}
                                    className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-indigo-500/20 hover:text-indigo-300 text-slate-300 rounded-lg text-xs font-medium transition-colors border border-transparent hover:border-indigo-500/30"
                                >
                                    <FileText className="w-3.5 h-3.5" /> Captioner
                                </button>
                                <button 
                                    onClick={() => handleTransfer('dedup')}
                                    className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-amber-500/20 hover:text-amber-300 text-slate-300 rounded-lg text-xs font-medium transition-colors border border-transparent hover:border-amber-500/30"
                                >
                                    <Layers className="w-3.5 h-3.5" /> Cleaner
                                </button>
                                <button 
                                    onClick={() => handleTransfer('crop')}
                                    className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-violet-500/20 hover:text-violet-300 text-slate-300 rounded-lg text-xs font-medium transition-colors border border-transparent hover:border-violet-500/30"
                                >
                                    <Crop className="w-3.5 h-3.5" /> Cropper
                                </button>
                             </div>

                             <button
                                onClick={handleDownloadGood}
                                className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold transition-colors shadow-lg shadow-indigo-500/20 text-xs"
                             >
                                <Download className="w-3.5 h-3.5" /> Download HQ
                             </button>

                             <div className="h-8 w-px bg-white/10 mx-1 hidden md:block"></div>
                        </>
                    )}
                     <div className="text-xs text-slate-500 font-mono ml-2">
                        {images.filter(i => i.status === 'success').length} Scored
                     </div>
                 </div>
             </div>

             <DropZone onFilesAdded={handleFilesAdded} />

             {/* Grid */}
             <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 mt-8">
                 {images.map(img => (
                     <div key={img.id} className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden relative group">
                         <div className="h-48 relative bg-black/40">
                             <img src={img.previewUrl} className={`w-full h-full object-contain ${img.score < 6 && img.status === 'success' ? 'grayscale opacity-50' : ''}`} />
                             
                             {/* Score Badge */}
                             {img.status === 'success' && (
                                 <div className={`absolute top-2 right-2 w-10 h-10 flex items-center justify-center rounded-full font-bold text-lg border-2 shadow-xl ${
                                     img.score >= 8 ? 'bg-green-500 border-green-400 text-white' :
                                     img.score >= 6 ? 'bg-yellow-500 border-yellow-400 text-white' :
                                     'bg-red-500 border-red-400 text-white'
                                 }`}>
                                     {img.score}
                                 </div>
                             )}

                             {img.status === 'loading' && (
                                 <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                                     <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
                                 </div>
                             )}

                             <button 
                                onClick={() => removeImage(img.id)}
                                className="absolute top-2 left-2 p-1.5 bg-black/50 hover:bg-red-500 text-white rounded opacity-0 group-hover:opacity-100 transition-all"
                            >
                                <Trash2 className="w-4 h-4" />
                            </button>
                         </div>

                         <div className="p-4 space-y-3">
                             <div className="flex justify-between items-start">
                                 <span className="text-xs font-mono text-slate-500 truncate max-w-[120px]">{img.file.name}</span>
                                 {img.status === 'success' && (
                                     <div className="flex gap-1">
                                         <Badge label="Sharp" val={img.technical.sharpness} />
                                         <Badge label="Light" val={img.technical.lighting} />
                                     </div>
                                 )}
                             </div>
                             
                             {img.reason && (
                                 <p className="text-xs text-slate-300 leading-relaxed bg-slate-950/50 p-2 rounded border border-white/5">
                                     {img.reason}
                                 </p>
                             )}
                         </div>
                     </div>
                 ))}
             </div>
        </div>
    </div>
  );
};

const Badge = ({ label, val }: { label: string, val: string }) => {
    let color = 'text-slate-500 bg-slate-800';
    if (val === 'High' || val === 'Excellent') color = 'text-green-400 bg-green-500/10 border-green-500/20';
    if (val === 'Medium' || val === 'Good') color = 'text-yellow-400 bg-yellow-500/10 border-yellow-500/20';
    if (val === 'Low' || val === 'Bad') color = 'text-red-400 bg-red-500/10 border-red-500/20';

    return (
        <span className={`px-1.5 py-0.5 rounded text-[10px] border ${color}`}>
            {label}: {val}
        </span>
    );
}
