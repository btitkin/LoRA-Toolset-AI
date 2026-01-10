import React from 'react';
import { Loader2, XCircle, FileArchive } from 'lucide-react';

interface ZipProgressModalProps {
  isOpen: boolean;
  progress: number;
  onCancel: () => void;
  isCancelling: boolean;
}

export const ZipProgressModal: React.FC<ZipProgressModalProps> = ({
  isOpen,
  progress,
  onCancel,
  isCancelling
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-md bg-slate-900 border border-white/10 rounded-2xl shadow-2xl overflow-hidden relative">
        
        {/* Decorative background glow */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-32 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none"></div>

        <div className="p-8 flex flex-col items-center text-center relative z-10">
          <div className="w-16 h-16 bg-slate-800 rounded-2xl flex items-center justify-center mb-6 border border-slate-700 shadow-inner">
            <FileArchive className="w-8 h-8 text-indigo-400" />
          </div>

          <h3 className="text-xl font-bold text-white mb-2">Compressing Dataset</h3>
          <p className="text-slate-400 text-sm mb-8 max-w-[250px]">
            Please wait while we package your captions and files into a ZIP archive.
          </p>

          {/* Progress Bar Container */}
          <div className="w-full mb-2">
            <div className="flex justify-between text-xs font-semibold mb-2">
                <span className="text-indigo-300">Processing...</span>
                <span className="text-white">{Math.round(progress)}%</span>
            </div>
            <div className="w-full h-3 bg-slate-800 rounded-full overflow-hidden border border-slate-700/50">
              <div 
                className="h-full bg-gradient-to-r from-indigo-600 to-violet-500 transition-all duration-300 ease-out relative"
                style={{ width: `${progress}%` }}
              >
                  <div className="absolute inset-0 bg-white/20 animate-shimmer"></div>
              </div>
            </div>
          </div>

          {/* Status Text */}
          <div className="h-6 mb-6">
            {isCancelling ? (
                <span className="text-xs text-red-400 font-medium animate-pulse">Cancelling operation...</span>
            ) : (
                <span className="text-xs text-slate-500">Do not close the window.</span>
            )}
          </div>

          {/* Cancel Button */}
          <button
            onClick={onCancel}
            disabled={isCancelling}
            className="group flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold text-slate-300 hover:text-white hover:bg-slate-800 transition-all border border-transparent hover:border-slate-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isCancelling ? (
                <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
                <XCircle className="w-4 h-4 group-hover:text-red-400 transition-colors" />
            )}
            Cancel Export
          </button>
        </div>
      </div>
    </div>
  );
};