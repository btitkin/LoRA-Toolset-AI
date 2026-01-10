
import React from 'react';
import { ShieldAlert, Gavel, AlertTriangle, CheckCircle2, XCircle, Scale } from 'lucide-react';

interface DisclaimerModalProps {
  onAccept: () => void;
  onReject: () => void;
}

export const DisclaimerModal: React.FC<DisclaimerModalProps> = ({ onAccept, onReject }) => {
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/95 backdrop-blur-xl animate-fade-in">
      <div className="w-full max-w-2xl bg-slate-900 border border-red-500/30 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="p-6 border-b border-white/10 bg-gradient-to-r from-slate-900 to-slate-800 flex items-center gap-4">
          <div className="p-3 bg-red-500/10 rounded-xl border border-red-500/20">
            <Scale className="w-8 h-8 text-red-400" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-white">Legal Disclaimer & Terms of Use</h2>
            <p className="text-xs text-slate-400 uppercase tracking-widest font-semibold mt-1">Read carefully before proceeding</p>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="p-6 overflow-y-auto text-slate-300 text-sm leading-relaxed space-y-6 custom-scrollbar">
            
            <div className="bg-slate-950/50 p-4 rounded-xl border border-slate-800">
                <p className="font-bold text-white mb-2">Notice to User:</p>
                <p>
                    This application ("LoRA Toolset AI") provides advanced AI-driven tools for image processing and dataset creation. 
                    These tools are provided free of charge for educational, research, and creative purposes. 
                    <strong>By accessing this application, you agree to assume full responsibility for how these tools are used.</strong>
                </p>
            </div>

            <div>
                <h3 className="text-white font-bold text-base mb-2 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-400" /> Toolset Capabilities
                </h3>
                <p className="mb-2">This suite includes the following utilities, each carrying specific responsibilities:</p>
                <ul className="list-disc pl-5 space-y-1 text-slate-400">
                    <li><strong>Captioner & Scorer:</strong> For analyzing images using Google Gemini Vision.</li>
                    <li><strong>Face Cropper & Deduplicator:</strong> For manipulating datasets and biometric features.</li>
                    <li><strong>Background Remover:</strong> For automated segmentation of images.</li>
                    <li><strong>Face Swap & Generator:</strong> For generating synthetic media and altering identities.</li>
                </ul>
            </div>

            <div className="p-4 border-l-4 border-red-500 bg-red-500/5 rounded-r-xl">
                <h3 className="text-red-400 font-bold text-base mb-2 flex items-center gap-2">
                    <Gavel className="w-4 h-4" /> Legal Compliance & Face Swap Warning
                </h3>
                <p className="mb-3">
                    <strong>You are strictly responsible for verifying the legality of your actions in your local jurisdiction.</strong>
                </p>
                <p>
                    The <strong>Face Swap</strong> and <strong>Image Generation</strong> tools allow for the manipulation of facial features and identities. 
                    Creating non-consensual deepfakes, impersonating individuals without their permission, or creating Non-Consensual Intimate Imagery (NCII) 
                    is <strong>illegal</strong> in many jurisdictions and may result in severe criminal and civil penalties.
                </p>
                <p className="mt-2 font-semibold text-white">
                    DO NOT use these tools to harm, harass, defame, or impersonate others.
                </p>
            </div>

            <div>
                <h3 className="text-white font-bold text-base mb-2 flex items-center gap-2">
                    <ShieldAlert className="w-4 h-4 text-indigo-400" /> Limitation of Liability
                </h3>
                <p>
                    The developer of this software provides these tools "AS IS" without warranty of any kind. 
                    The developer <strong>shall not be held liable</strong> for any damages, legal actions, or consequences resulting from the user's misuse of this software.
                    You acknowledge that you are the sole creator of the generated content and bear all legal responsibility for its distribution and usage.
                </p>
            </div>

        </div>

        {/* Footer Actions */}
        <div className="p-6 border-t border-white/10 bg-slate-900 flex flex-col sm:flex-row gap-4 justify-between items-center">
            <p className="text-xs text-slate-500 text-center sm:text-left max-w-[200px]">
                By clicking "Accept", you confirm you are of legal age and agree to these terms.
            </p>
            
            <div className="flex gap-4 w-full sm:w-auto">
                <button
                    onClick={onReject}
                    className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-6 py-3 rounded-xl border border-slate-700 text-slate-400 hover:bg-red-500/10 hover:text-red-400 hover:border-red-500/30 transition-all font-bold text-sm"
                >
                    <XCircle className="w-4 h-4" /> Decline & Exit
                </button>
                <button
                    onClick={onAccept}
                    className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-8 py-3 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white rounded-xl shadow-lg shadow-indigo-500/20 transition-all font-bold text-sm transform hover:scale-[1.02]"
                >
                    <CheckCircle2 className="w-4 h-4" /> I Accept
                </button>
            </div>
        </div>

      </div>
    </div>
  );
};
