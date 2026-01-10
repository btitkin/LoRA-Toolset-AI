
import React, { useState, useCallback, useEffect } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { DropZone } from './DropZone';
import { DedupImage, AppMode } from '../types';
import { computeDHash, hammingDistance, getBucket } from '../services/imageProcessing';
import { downloadImageSetZip } from '../services/fileUtils';
import { Trash2, Search, CheckCircle2, Layers, Grid3X3, ArrowRight, Download, Share2, FileText, Crop, Activity } from 'lucide-react';

interface DeduplicatorViewProps {
    initialFiles?: File[];
    onFilesConsumed?: () => void;
    onNavigate?: (files: File[], mode: AppMode) => void;
}

export const DeduplicatorView: React.FC<DeduplicatorViewProps> = ({ 
    initialFiles, 
    onFilesConsumed,
    onNavigate 
}) => {
  const [images, setImages] = useState<DedupImage[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [groups, setGroups] = useState<Record<string, string[]>>({}); // groupId -> imageIds

  // Handle incoming files from App.tsx transfer
  useEffect(() => {
      if (initialFiles && initialFiles.length > 0) {
          handleFilesAdded(initialFiles);
          if (onFilesConsumed) onFilesConsumed();
      }
  }, [initialFiles]);

  const handleFilesAdded = useCallback((files: File[]) => {
    // Optimistic UI updates
    const newPlaceholders: DedupImage[] = files.map(file => ({
        id: uuidv4(),
        file,
        previewUrl: URL.createObjectURL(file),
        hash: '',
        isDuplicate: false,
        resolution: { w: 0, h: 0 },
        bucket: '...'
    }));
    
    setImages(prev => [...prev, ...newPlaceholders]);
    
    // Process immediately
    processImages(newPlaceholders);
  }, [images]);

  const processImages = async (newItems: DedupImage[]) => {
      setIsProcessing(true);
      
      const updatedItems: DedupImage[] = [];
      
      for (const item of newItems) {
          try {
              const { hash, width, height } = await computeDHash(item.previewUrl);
              updatedItems.push({
                  ...item,
                  hash,
                  resolution: { w: width, h: height },
                  bucket: getBucket(width, height)
              });
          } catch (e) {
              console.error("Hashing failed", e);
              updatedItems.push(item);
          }
      }

      setImages(prev => prev.map(p => updatedItems.find(u => u.id === p.id) || p));
      
      // Run clustering on ALL images (prev + new)
      setTimeout(() => clusterImages([...images.filter(i => !newItems.find(n => n.id === i.id)), ...updatedItems]), 100);
      setIsProcessing(false);
  };

  const clusterImages = (allImages: DedupImage[]) => {
      const THRESHOLD = 5; // Hamming distance threshold (0-64). < 5 is extremely similar.
      const clusters: Record<string, string[]> = {};
      const visited = new Set<string>();
      let groupIdCounter = 0;

      // Reset
      const processedImages = allImages.map(i => ({ ...i, isDuplicate: false, similarityGroup: undefined }));

      for (let i = 0; i < processedImages.length; i++) {
          if (visited.has(processedImages[i].id)) continue;
          
          const current = processedImages[i];
          const cluster = [current.id];
          visited.add(current.id);

          for (let j = i + 1; j < processedImages.length; j++) {
              if (visited.has(processedImages[j].id)) continue;
              
              if (current.hash && processedImages[j].hash) {
                  const dist = hammingDistance(current.hash, processedImages[j].hash);
                  if (dist <= THRESHOLD) {
                      cluster.push(processedImages[j].id);
                      visited.add(processedImages[j].id);
                  }
              }
          }

          if (cluster.length > 1) {
              const groupId = `group_${groupIdCounter++}`;
              clusters[groupId] = cluster;
              
              // Mark all but the first as duplicates
              cluster.forEach((id, idx) => {
                  const img = processedImages.find(p => p.id === id);
                  if (img) {
                      img.similarityGroup = groupIdCounter;
                      if (idx > 0) img.isDuplicate = true;
                  }
              });
          }
      }

      setImages(processedImages);
      setGroups(clusters);
  };

  const removeImage = (id: string) => {
    setImages(prev => prev.filter(i => i.id !== id));
  };

  const removeDuplicates = () => {
    setImages(prev => prev.filter(i => !i.isDuplicate));
    setGroups({});
  };

  const getCleanFiles = () => images.filter(i => !i.isDuplicate).map(i => i.file);

  const handleDownloadClean = () => {
      const cleanFiles = getCleanFiles();
      downloadImageSetZip(cleanFiles, "cleaned_dataset.zip");
  };

  const handleTransfer = (target: AppMode) => {
      if (onNavigate) {
          onNavigate(getCleanFiles(), target);
      }
  };

  return (
    <div className="animate-fade-in space-y-8 pb-10">
        <div className="text-center max-w-2xl mx-auto mb-8">
            <h2 className="text-3xl font-bold text-white mb-3">Dataset Cleaner</h2>
            <p className="text-slate-400">
                Identify exact duplicates and nearly identical bursts using <span className="text-indigo-400 font-bold">Perceptual Hashing (dHash)</span>.
                Also analyzes resolution buckets.
            </p>
        </div>

        <div className="max-w-6xl mx-auto">
             
             {/* Stats Bar */}
             <div className="flex flex-col md:flex-row gap-4 justify-between items-center mb-6 bg-slate-900/50 p-4 rounded-2xl border border-white/5">
                 <div className="flex gap-6">
                     <div className="flex flex-col">
                         <span className="text-xs text-slate-500 uppercase font-bold">Total Images</span>
                         <span className="text-xl font-mono text-white">{images.length}</span>
                     </div>
                     <div className="flex flex-col">
                         <span className="text-xs text-slate-500 uppercase font-bold">Duplicates Found</span>
                         <span className="text-xl font-mono text-amber-400">{Object.keys(groups).length > 0 ? images.filter(i => i.isDuplicate).length : 0}</span>
                     </div>
                 </div>

                 <div className="flex flex-wrap gap-3 justify-center items-center">
                    {images.filter(i => i.isDuplicate).length > 0 && (
                        <button
                            onClick={removeDuplicates}
                            className="flex items-center gap-2 px-4 py-2 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/20 rounded-xl font-bold transition-colors text-xs"
                        >
                            <Trash2 className="w-3.5 h-3.5" /> Remove Duplicates
                        </button>
                    )}
                    
                    {images.length > 0 && (
                        <>
                            <div className="h-8 w-px bg-white/10 mx-1 hidden md:block"></div>
                            
                            {/* Transfer Menu */}
                             <div className="flex items-center gap-2 bg-slate-900/50 p-1.5 rounded-xl border border-slate-700">
                                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-1">Send to:</span>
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

                            <button
                                onClick={handleDownloadClean}
                                className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold transition-colors shadow-lg shadow-indigo-500/20 text-xs ml-2"
                            >
                                <Download className="w-3.5 h-3.5" /> Download Clean
                            </button>
                        </>
                    )}
                 </div>
             </div>

             <DropZone onFilesAdded={handleFilesAdded} />

             {/* Groups Grid (if duplicates exist) */}
             {Object.keys(groups).length > 0 && (
                 <div className="mt-8 space-y-6">
                     <h3 className="text-lg font-bold text-slate-300 flex items-center gap-2">
                         <Layers className="w-5 h-5" /> Duplicate Groups
                     </h3>
                     
                     {Object.entries(groups).map(([groupId, ids]) => (
                         <div key={groupId} className="bg-slate-900/40 border border-slate-700/50 rounded-xl p-4">
                             <div className="flex gap-4 overflow-x-auto pb-2">
                                 {(ids as string[]).map(id => {
                                     const img = images.find(i => i.id === id);
                                     if (!img) return null;
                                     return (
                                         <div key={id} className={`relative flex-shrink-0 w-32 group ${img.isDuplicate ? 'opacity-70' : 'ring-2 ring-green-500 rounded-lg'}`}>
                                             <img src={img.previewUrl} className="w-32 h-32 object-cover rounded-lg" />
                                             <div className="absolute bottom-0 left-0 right-0 bg-black/60 text-[10px] text-white p-1 truncate text-center">
                                                 {img.resolution.w}x{img.resolution.h}
                                             </div>
                                             {img.isDuplicate && (
                                                <div className="absolute top-2 right-2 bg-amber-500 text-black text-[10px] font-bold px-1.5 rounded">
                                                    DUPE
                                                </div>
                                             )}
                                             <button 
                                                onClick={() => removeImage(id)}
                                                className="absolute top-1 left-1 p-1 bg-red-500 text-white rounded opacity-0 group-hover:opacity-100 transition-opacity"
                                             >
                                                 <Trash2 className="w-3 h-3" />
                                             </button>
                                         </div>
                                     );
                                 })}
                             </div>
                         </div>
                     ))}
                 </div>
             )}

             {/* All Images Grid */}
             <div className="mt-8">
                 <h3 className="text-lg font-bold text-slate-300 mb-4 flex items-center gap-2">
                     <Grid3X3 className="w-5 h-5" /> All Assets
                 </h3>
                 <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
                     {images.filter(i => !i.isDuplicate).map(img => (
                         <div key={img.id} className="relative group bg-slate-900 border border-slate-800 rounded-lg overflow-hidden">
                             <div className="aspect-square">
                                 <img src={img.previewUrl} className="w-full h-full object-cover" />
                             </div>
                             <div className="p-2">
                                 <div className="text-[10px] text-slate-400 font-mono flex justify-between">
                                     <span>{img.bucket}</span>
                                 </div>
                             </div>
                             <button 
                                onClick={() => removeImage(img.id)}
                                className="absolute top-1 right-1 p-1.5 bg-black/60 hover:bg-red-500 text-white rounded opacity-0 group-hover:opacity-100 transition-all"
                            >
                                <Trash2 className="w-3.5 h-3.5" />
                            </button>
                         </div>
                     ))}
                 </div>
             </div>

        </div>
    </div>
  );
};
