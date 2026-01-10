import React, { useRef, useEffect } from 'react';
import { FileText, RefreshCw, X, AlertCircle, Copy, CheckCircle2, Download } from 'lucide-react';
import { DatasetImage } from '../types';

interface ImageCardProps {
  item: DatasetImage;
  onRemove: (id: string) => void;
  onCaptionChange: (id: string, newCaption: string) => void;
  onRegenerate: (id: string) => void;
  onDownload: (item: DatasetImage) => void;
}

export const ImageCard: React.FC<ImageCardProps> = ({
  item,
  onRemove,
  onCaptionChange,
  onRegenerate,
  onDownload
}) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = textareaRef.current.scrollHeight + 'px';
    }
  }, [item.caption]);

  const copyToClipboard = () => {
    navigator.clipboard.writeText(item.caption);
  };

  return (
    <div className="group relative bg-slate-900/60 border border-slate-800 hover:border-indigo-500/30 rounded-xl overflow-hidden transition-all duration-300 shadow-sm hover:shadow-lg flex flex-col md:flex-row backdrop-blur-sm">
      
      {/* Image Preview */}
      <div className="relative w-full md:w-56 h-56 md:h-auto flex-shrink-0 bg-black/40 flex items-center justify-center overflow-hidden border-b md:border-b-0 md:border-r border-slate-800">
        <img 
            src={item.previewUrl} 
            alt="Dataset source" 
            className="w-full h-full object-contain p-2 opacity-90 group-hover:opacity-100 transition-opacity"
        />
        
        {/* Filename Badge */}
        <div className="absolute top-2 left-2 right-2 flex justify-between items-start">
             <div className="px-2 py-1 bg-black/70 backdrop-blur-md rounded text-[10px] text-slate-300 font-mono truncate max-w-[120px] border border-white/5">
                {item.file.name}
             </div>
             <button 
                onClick={() => onRemove(item.id)}
                className="md:hidden p-1.5 bg-black/70 text-slate-400 hover:text-red-400 rounded backdrop-blur-md border border-white/5"
            >
                <X className="w-3.5 h-3.5" />
            </button>
        </div>

        {/* Status Overlay */}
        {item.status === 'loading' && (
            <div className="absolute inset-0 bg-black/60 flex items-center justify-center backdrop-blur-sm z-10">
                <RefreshCw className="w-8 h-8 text-indigo-400 animate-spin" />
            </div>
        )}
        {item.status === 'error' && (
             <div className="absolute inset-0 bg-red-950/80 flex items-center justify-center backdrop-blur-sm z-10">
                <div className="text-center p-4">
                    <AlertCircle className="w-8 h-8 text-red-500 mx-auto mb-2" />
                    <span className="text-xs text-red-200 font-medium">Generation Failed</span>
                </div>
            </div>
        )}
      </div>

      {/* Content Area */}
      <div className="flex-1 flex flex-col min-w-0 p-1">
        
        {/* Toolbar */}
        <div className="flex justify-between items-center p-3 border-b border-white/5 bg-slate-900/30">
             <div className="flex items-center gap-2.5">
                {item.status === 'success' && <CheckCircle2 className="w-4 h-4 text-green-500" />}
                {item.status === 'loading' && <div className="w-4 h-4 border-2 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin"></div>}
                {item.status === 'idle' && <div className="w-2 h-2 rounded-full bg-slate-600"></div>}
                {item.status === 'error' && <div className="w-2 h-2 rounded-full bg-red-500"></div>}
                
                <span className={`text-xs font-bold tracking-wide uppercase ${
                    item.status === 'success' ? 'text-green-500/80' :
                    item.status === 'loading' ? 'text-indigo-400' :
                    item.status === 'error' ? 'text-red-400' :
                    'text-slate-500'
                }`}>
                    {item.status === 'idle' ? 'Pending' : item.status}
                </span>
             </div>
             
             <div className="flex gap-1">
                 <button 
                    onClick={() => onRegenerate(item.id)}
                    className="p-1.5 text-slate-400 hover:text-indigo-400 hover:bg-slate-800 rounded transition-colors group/btn"
                    title="Regenerate Caption"
                    disabled={item.status === 'loading'}
                 >
                     <RefreshCw className={`w-3.5 h-3.5 ${item.status === 'loading' ? 'animate-spin' : 'group-hover/btn:rotate-180 transition-transform'}`} />
                 </button>
                 <button 
                     onClick={() => onRemove(item.id)}
                     className="hidden md:block p-1.5 text-slate-400 hover:text-red-400 hover:bg-slate-800 rounded transition-colors"
                     title="Remove Image"
                 >
                     <X className="w-3.5 h-3.5" />
                 </button>
             </div>
         </div>

        <div className="flex-1 p-3">
             <textarea
                ref={textareaRef}
                value={item.caption}
                onChange={(e) => onCaptionChange(item.id, e.target.value)}
                placeholder="AI generated caption will appear here..."
                disabled={item.status === 'loading'}
                className="w-full h-full bg-transparent border-none text-sm text-slate-300 placeholder-slate-600 focus:ring-0 outline-none resize-none leading-relaxed font-mono min-h-[100px]"
            />
            
            {item.errorMessage && (
                <div className="mt-2 p-2 bg-red-950/30 border border-red-900/50 rounded-lg text-xs text-red-400 flex items-start gap-2">
                    <AlertCircle className="w-3 h-3 mt-0.5 flex-shrink-0" />
                    {item.errorMessage}
                </div>
            )}
        </div>

        {/* Footer */}
        <div className="flex justify-between items-center px-3 py-2 bg-slate-950/30 border-t border-white/5">
            <span className="text-[10px] text-slate-600 font-mono flex items-center gap-1">
                <FileText className="w-3 h-3 opacity-50" />
                {item.caption.length} chars
            </span>
            <div className="flex gap-2">
                <button
                    onClick={copyToClipboard}
                    disabled={!item.caption}
                    className="flex items-center gap-1.5 px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 bg-slate-800 hover:bg-slate-700 hover:text-white rounded transition-colors disabled:opacity-50"
                >
                    <Copy className="w-3 h-3" /> Copy
                </button>
                <button
                    onClick={() => onDownload(item)}
                    disabled={!item.caption}
                    className="flex items-center gap-1.5 px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-indigo-300 bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/20 rounded transition-colors disabled:opacity-50"
                >
                    <Download className="w-3 h-3" /> Save .txt
                </button>
            </div>
        </div>
      </div>
    </div>
  );
};