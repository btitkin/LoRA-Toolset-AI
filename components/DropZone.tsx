import React, { useCallback, useState } from 'react';
import { Upload, Image as ImageIcon, Plus } from 'lucide-react';

interface DropZoneProps {
  onFilesAdded: (files: File[]) => void;
}

export const DropZone: React.FC<DropZoneProps> = ({ onFilesAdded }) => {
  const [isDragActive, setIsDragActive] = useState(false);

  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragActive(false);
      
      const files = Array.from(e.dataTransfer.files).filter((file) =>
        (file as File).type.startsWith('image/')
      ) as File[];
      if (files.length > 0) {
        onFilesAdded(files);
      }
    },
    [onFilesAdded]
  );

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const files = Array.from(e.target.files).filter((file) =>
        (file as File).type.startsWith('image/')
      ) as File[];
      if (files.length > 0) {
        onFilesAdded(files);
      }
    }
  };

  return (
    <div
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      className={`
        group relative flex flex-col items-center justify-center w-full h-56 
        rounded-2xl transition-all duration-300 cursor-pointer overflow-hidden
        ${isDragActive 
            ? 'bg-indigo-500/10 border-2 border-indigo-500 scale-[1.01] shadow-[0_0_30px_rgba(99,102,241,0.2)]' 
            : 'bg-slate-900/40 border-2 border-dashed border-slate-700 hover:border-indigo-400 hover:bg-slate-800/60'
        }
      `}
    >
      <input
        type="file"
        multiple
        accept="image/*"
        onChange={handleChange}
        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-20"
      />
      
      <div className={`flex flex-col items-center justify-center transition-transform duration-300 ${isDragActive ? 'scale-110' : 'scale-100'}`}>
        <div className={`
            p-4 mb-4 rounded-full transition-all duration-300 relative
            ${isDragActive ? 'bg-indigo-500 text-white shadow-lg' : 'bg-slate-800 text-slate-400 group-hover:text-indigo-400 group-hover:bg-slate-700'}
        `}>
            {isDragActive ? <Plus className="w-8 h-8" /> : <Upload className="w-8 h-8" />}
            
            {/* Ping animation */}
            {!isDragActive && (
                <span className="absolute top-0 right-0 flex h-3 w-3">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-20 group-hover:opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-indigo-500 opacity-0 group-hover:opacity-100 transition-opacity"></span>
                </span>
            )}
        </div>
        
        <p className="mb-2 text-lg font-medium text-slate-300 group-hover:text-white transition-colors">
          {isDragActive ? (
              <span className="text-indigo-400 font-bold">Drop files here to upload</span>
          ) : (
             <>
               <span className="text-indigo-400">Click to upload</span> or drag and drop
             </>
          )}
        </p>
        <p className={`text-sm transition-colors ${isDragActive ? 'text-indigo-300/70' : 'text-slate-500'}`}>
          Supports PNG, JPG, WEBP (Dataset Images)
        </p>
      </div>
      
      {/* Decorative background accent */}
      <div className={`absolute -right-20 -bottom-20 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl transition-opacity duration-500 pointer-events-none ${isDragActive ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}></div>
      <div className={`absolute -left-20 -top-20 w-64 h-64 bg-violet-500/10 rounded-full blur-3xl transition-opacity duration-500 pointer-events-none ${isDragActive ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}></div>
    </div>
  );
};