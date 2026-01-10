import React, { useState, useEffect } from 'react';
import { Key, Save, ExternalLink, X, Eye, EyeOff, Lock, Server, Cpu, AlertTriangle, ShieldCheck } from 'lucide-react';

interface ApiKeyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (provider: 'gemini' | 'local') => void;
}

export const ApiKeyModal: React.FC<ApiKeyModalProps> = ({ isOpen, onClose, onSave }) => {
  const [activeTab, setActiveTab] = useState<'gemini' | 'local'>('gemini');
  const [apiKey, setApiKey] = useState('');
  const [localUrl, setLocalUrl] = useState('');
  const [localModel, setLocalModel] = useState('');
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setApiKey(localStorage.getItem('GEMINI_API_KEY') || '');
      setLocalUrl(localStorage.getItem('LOCAL_LLM_URL') || 'http://localhost:1234/v1');
      setLocalModel(localStorage.getItem('LOCAL_LLM_MODEL') || 'llava-v1.5-7b');

      // Default to what's configured if key missing but local set? 
      // Simplified: Just load values.
    }
  }, [isOpen]);

  const handleSave = () => {
    if (activeTab === 'gemini') {
      if (apiKey.trim()) {
        localStorage.setItem('GEMINI_API_KEY', apiKey.trim());
        // Ensure we switch provider preference logic in App or just save key
      } else {
        localStorage.removeItem('GEMINI_API_KEY');
      }
    } else {
      localStorage.setItem('LOCAL_LLM_URL', localUrl.trim());
      localStorage.setItem('LOCAL_LLM_MODEL', localModel.trim());
      // We might want to save a "PREFERRED_PROVIDER" here too?
      // For now, App.tsx logic relies on ControlPanel toggle, but we can hint intention.
    }
    onSave(activeTab);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-md bg-slate-900 border border-white/10 rounded-2xl shadow-2xl overflow-hidden relative">

        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-indigo-500"></div>

        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-500 hover:text-white transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="p-6">
          <h3 className="text-xl font-bold text-white mb-1">Configuration</h3>
          <p className="text-xs text-slate-400 mb-6">Setup your AI Provider</p>

          {/* Tabs */}
          <div className="flex bg-slate-950/50 p-1 rounded-lg mb-6 border border-slate-800">
            <button
              onClick={() => setActiveTab('gemini')}
              className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-md text-sm font-bold transition-all ${activeTab === 'gemini' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-white'}`}
            >
              <Key className="w-4 h-4" />
              Gemini Cloud
            </button>
            <button
              onClick={() => setActiveTab('local')}
              className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-md text-sm font-bold transition-all ${activeTab === 'local' ? 'bg-green-600 text-white shadow' : 'text-slate-400 hover:text-white'}`}
            >
              <Server className="w-4 h-4" />
              Local LLM
            </button>
          </div>

          {activeTab === 'gemini' ? (
            <div className="space-y-4 animate-fade-in">
              <p className="text-slate-300 text-sm leading-relaxed">
                Use Google's Gemini Vision API. Requires a free API key.
              </p>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider ml-1">Gemini API Key</label>
                <div className="relative group">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 group-focus-within:text-indigo-400 transition-colors" />
                  <input
                    type={isVisible ? "text" : "password"}
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    placeholder="AIzaSy..."
                    className="w-full bg-slate-950/50 border border-slate-700 text-white text-sm rounded-xl focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 block pl-10 pr-10 p-3 placeholder-slate-700 shadow-inner transition-all font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setIsVisible(!isVisible)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors"
                  >
                    {isVisible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                <div className="mt-3 flex items-start gap-2 text-[11px] text-slate-400 bg-slate-950/30 p-2 rounded-lg border border-slate-800/50">
                  <ShieldCheck className="w-3.5 h-3.5 text-green-400 flex-shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p>
                      <span className="text-slate-300 font-semibold">Privacy Assurance:</span> Your key is stored locally in your browser and communicates directly with Google. It is never sent to our servers.
                    </p>
                    <p>
                      For full transparency, the source code is available on <a href="https://github.com/btitkin/LoRA-Toolset-AI" target="_blank" rel="noopener noreferrer" className="text-indigo-400 hover:text-indigo-300 hover:underline">GitHub</a>.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4 animate-fade-in">
              <div className="p-3 bg-yellow-500/10 border border-yellow-500/20 rounded-xl flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-yellow-500 flex-shrink-0 mt-0.5" />
                <div className="text-xs text-yellow-200/80 leading-relaxed">
                  <strong className="text-yellow-400 block mb-0.5">Experimental Feature</strong>
                  Local LLM support is currently unfinished. Active development has been paused to prioritize the Gemini API. You are welcome to improve it, but it is provided "as-is".
                </div>
              </div>

              <p className="text-slate-300 text-sm leading-relaxed">
                Connect to a local OpenAI-compatible server (e.g., LM Studio, Oobabooga).
              </p>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider ml-1">Local Server URL</label>
                <div className="relative group">
                  <Server className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                  <input
                    type="text"
                    value={localUrl}
                    onChange={(e) => setLocalUrl(e.target.value)}
                    placeholder="http://localhost:1234/v1"
                    className="w-full bg-slate-950/50 border border-slate-700 text-white text-sm rounded-xl focus:ring-2 focus:ring-green-500/50 focus:border-green-500 block pl-10 p-3 placeholder-slate-700 shadow-inner font-mono"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider ml-1">Model Name</label>
                <div className="relative group">
                  <Cpu className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                  <input
                    type="text"
                    value={localModel}
                    onChange={(e) => setLocalModel(e.target.value)}
                    placeholder="llava-v1.5-7b"
                    className="w-full bg-slate-950/50 border border-slate-700 text-white text-sm rounded-xl focus:ring-2 focus:ring-green-500/50 focus:border-green-500 block pl-10 p-3 placeholder-slate-700 shadow-inner font-mono"
                  />
                </div>
              </div>
            </div>
          )}

          <button
            onClick={handleSave}
            className={`w-full mt-6 py-3 text-white rounded-xl font-bold transition-all shadow-lg active:scale-[0.98] flex items-center justify-center gap-2 ${activeTab === 'gemini' ? 'bg-indigo-600 hover:bg-indigo-500 shadow-indigo-500/20' : 'bg-green-600 hover:bg-green-500 shadow-green-500/20'}`}
          >
            <Save className="w-4 h-4" />
            Save Settings
          </button>

          {activeTab === 'gemini' && (
            <div className="mt-4 pt-4 border-t border-white/5 flex justify-center">
              <a
                href="https://aistudio.google.com/app/apikey"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 text-xs font-medium text-indigo-400 hover:text-indigo-300 transition-colors hover:underline"
              >
                Get a free API Key here <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};