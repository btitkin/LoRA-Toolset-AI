import React, { useState, useRef } from 'react';
import { Upload, Zap, Copy, RefreshCw, ScanFace, User, Image as ImageIcon, Sparkles, Microscope, Feather, Target, Scale } from 'lucide-react';
import { PromptFocus, PromptPrecision, CaptionStyle } from '../types';
import { STYLE_LABELS } from '../constants';
import { generateDetailedAnalysis } from '../services/geminiService';

export const Image2PromptView: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [result, setResult] = useState<string>('');
  const [isGenerating, setIsGenerating] = useState(false);
  
  // Settings
  const [focus, setFocus] = useState<PromptFocus>('full_picture');
  const [precision, setPrecision] = useState<PromptPrecision>('high');
  const [modelStyle, setModelStyle] = useState<CaptionStyle>(CaptionStyle.FLUX_NATURAL);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      setFile(selectedFile);
      setPreview(URL.createObjectURL(selectedFile));
      setResult('');
    }
  };

  const handleGenerate = async () => {
    if (!file) return;
    setIsGenerating(true);
    setResult('');

    try {
        const text = await generateDetailedAnalysis(file, focus, precision, modelStyle);
        setResult(text);
    } catch (error) {
        setResult("Error generating prompt. Please check your API key and try again.");
    } finally {
        setIsGenerating(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(result);
  };

  const FocusOption = ({ id, label, icon: Icon, active }: any) => (
      <button
        onClick={() => setFocus(id)}
        className={`flex-1 flex flex-col items-center gap-2 p-3 rounded-xl border transition-all ${
            active 
            ? 'bg-indigo-600 border-indigo-500 text-white shadow-lg shadow-indigo-500/20' 
            : 'bg-slate-900/50 border-slate-700 text-slate-400 hover:bg-slate-800 hover:text-white'
        }`}
      >
          <Icon className="w-5 h-5" />
          <span className="text-xs font-bold uppercase tracking-wider">{label}</span>
      </button>
  );

  const PrecisionOption = ({ id, label, icon: Icon, desc, active }: any) => (
      <button
        onClick={() => setPrecision(id)}
        className={`w-full flex items-center gap-3 p-3 rounded-xl border transition-all text-left group ${
            active 
            ? 'bg-indigo-500/10 border-indigo-500 text-white' 
            : 'bg-slate-900/30 border-slate-700/50 text-slate-400 hover:bg-slate-800 hover:border-slate-600'
        }`}
      >
          <div className={`p-2 rounded-lg ${active ? 'bg-indigo-500 text-white' : 'bg-slate-800 text-slate-500 group-hover:text-indigo-400'}`}>
              <Icon className="w-4 h-4" />
          </div>
          <div>
              <div className={`text-sm font-bold ${active ? 'text-indigo-200' : 'text-slate-300'}`}>{label}</div>
              <div className="text-[10px] text-slate-500 font-medium">{desc}</div>
          </div>
      </button>
  );

  return (
    <div className="animate-fade-in pb-10">
        <div className="text-center max-w-2xl mx-auto mb-10">
            <h2 className="text-3xl font-bold text-white mb-3">Image to Prompt</h2>
            <p className="text-slate-400">
                Reverse engineer your images into high-quality prompts. 
                Select a <span className="text-indigo-400 font-bold">Focus Area</span> and <span className="text-indigo-400 font-bold">Precision Level</span>.
            </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 max-w-6xl mx-auto">
            
            {/* LEFT COLUMN: Input & Settings */}
            <div className="lg:col-span-5 space-y-6">
                
                {/* Image Upload */}
                <div 
                    onClick={() => fileInputRef.current?.click()}
                    className={`
                        relative aspect-square md:aspect-[4/3] rounded-2xl border-2 border-dashed flex flex-col items-center justify-center cursor-pointer overflow-hidden transition-all group
                        ${preview ? 'border-indigo-500/50 bg-black' : 'border-slate-700 bg-slate-900/50 hover:border-indigo-400 hover:bg-slate-800'}
                    `}
                >
                    {preview ? (
                        <>
                            <img src={preview} alt="Upload" className="w-full h-full object-contain" />
                            <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                <span className="px-4 py-2 bg-slate-800 text-white text-xs font-bold rounded-lg border border-slate-600">Change Image</span>
                            </div>
                        </>
                    ) : (
                        <div className="text-center p-6">
                            <Upload className="w-10 h-10 text-slate-500 mx-auto mb-3" />
                            <h3 className="text-white font-bold mb-1">Click to Upload</h3>
                            <p className="text-xs text-slate-500">JPG, PNG, WEBP</p>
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

                {/* Settings Panel */}
                <div className="glass border border-white/5 rounded-2xl p-5 space-y-6">
                    
                    {/* Focus Mode */}
                    <div className="space-y-3">
                        <label className="text-xs font-bold text-slate-500 uppercase tracking-widest flex items-center gap-2">
                            <Target className="w-3.5 h-3.5" /> Focus Mode
                        </label>
                        <div className="flex gap-2">
                            <FocusOption id="face" label="Face" icon={ScanFace} active={focus === 'face'} />
                            <FocusOption id="full_body" label="Body" icon={User} active={focus === 'full_body'} />
                            <FocusOption id="full_picture" label="Full Pic" icon={ImageIcon} active={focus === 'full_picture'} />
                        </div>
                    </div>

                    {/* Target Model */}
                     <div className="space-y-3">
                        <label className="text-xs font-bold text-slate-500 uppercase tracking-widest flex items-center gap-2">
                            <Sparkles className="w-3.5 h-3.5" /> Target Model
                        </label>
                        <select 
                            value={modelStyle}
                            onChange={(e) => setModelStyle(e.target.value as CaptionStyle)}
                            className="w-full bg-slate-900 border border-slate-700 text-slate-200 text-sm rounded-xl p-3 focus:ring-2 focus:ring-indigo-500/50 outline-none"
                        >
                             <option value={CaptionStyle.FLUX_NATURAL}>{STYLE_LABELS[CaptionStyle.FLUX_NATURAL]}</option>
                             <option value={CaptionStyle.SDXL_ARTISTIC}>{STYLE_LABELS[CaptionStyle.SDXL_ARTISTIC]}</option>
                             <option value={CaptionStyle.SDXL_TAGS}>{STYLE_LABELS[CaptionStyle.SDXL_TAGS]}</option>
                             <option value={CaptionStyle.BOORU_TAGS}>{STYLE_LABELS[CaptionStyle.BOORU_TAGS]}</option>
                             <option value={CaptionStyle.MIDJOURNEY_PROMPT}>{STYLE_LABELS[CaptionStyle.MIDJOURNEY_PROMPT]}</option>
                             <option value={CaptionStyle.QWEN_VISION}>{STYLE_LABELS[CaptionStyle.QWEN_VISION]}</option>
                             <option value={CaptionStyle.SCENE_DETAILED}>{STYLE_LABELS[CaptionStyle.SCENE_DETAILED]}</option>
                        </select>
                    </div>

                    {/* Precision Level */}
                    <div className="space-y-3">
                        <label className="text-xs font-bold text-slate-500 uppercase tracking-widest flex items-center gap-2">
                            <Scale className="w-3.5 h-3.5" /> Precision
                        </label>
                        <div className="grid grid-cols-1 gap-2">
                            <PrecisionOption 
                                id="surgical" 
                                label="Surgical Precision" 
                                icon={Microscope} 
                                desc="Technical, anatomical, exact details. No fluff."
                                active={precision === 'surgical'} 
                            />
                            <PrecisionOption 
                                id="medium" 
                                label="Medium / Balanced" 
                                icon={Scale} 
                                desc="Standard high-quality generation prompt."
                                active={precision === 'medium'} 
                            />
                            <PrecisionOption 
                                id="loose" 
                                label="Loose / Creative" 
                                icon={Feather} 
                                desc="Focus on vibe, artistic style, and mood."
                                active={precision === 'loose'} 
                            />
                        </div>
                    </div>
                    
                    {/* Generate Button */}
                    <button
                        onClick={handleGenerate}
                        disabled={!file || isGenerating}
                        className={`w-full py-4 rounded-xl font-bold text-lg flex items-center justify-center gap-2 transition-all shadow-lg
                            ${!file 
                                ? 'bg-slate-800 text-slate-500 cursor-not-allowed' 
                                : isGenerating 
                                    ? 'bg-slate-700 text-slate-300 cursor-wait'
                                    : 'bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white hover:shadow-indigo-500/25 active:scale-[0.98]'
                            }
                        `}
                    >
                        {isGenerating ? (
                            <>
                                <Zap className="w-5 h-5 animate-pulse" />
                                Analyzing...
                            </>
                        ) : (
                            <>
                                <Sparkles className="w-5 h-5" />
                                Generate Prompt
                            </>
                        )}
                    </button>

                </div>
            </div>

            {/* RIGHT COLUMN: Output */}
            <div className="lg:col-span-7 flex flex-col h-full min-h-[500px]">
                <div className="flex-1 glass border border-white/5 rounded-2xl p-1 flex flex-col relative overflow-hidden">
                    
                    <div className="flex justify-between items-center px-4 py-3 border-b border-white/5 bg-slate-900/40">
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                            <Sparkles className="w-4 h-4 text-indigo-400" /> AI Output
                        </span>
                        <div className="flex gap-2">
                            <button 
                                onClick={handleGenerate}
                                disabled={!file || isGenerating}
                                className="p-2 text-slate-400 hover:text-indigo-400 hover:bg-slate-800 rounded-lg transition-colors"
                                title="Regenerate"
                            >
                                <RefreshCw className={`w-4 h-4 ${isGenerating ? 'animate-spin' : ''}`} />
                            </button>
                             <button 
                                onClick={handleCopy}
                                disabled={!result}
                                className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
                                title="Copy to Clipboard"
                            >
                                <Copy className="w-4 h-4" />
                            </button>
                        </div>
                    </div>

                    <div className="flex-1 relative bg-black/20">
                        {result ? (
                            <textarea
                                value={result}
                                readOnly
                                className="w-full h-full bg-transparent p-6 text-slate-200 font-mono text-sm leading-relaxed resize-none focus:outline-none"
                            />
                        ) : (
                            <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-600">
                                {isGenerating ? (
                                    <div className="flex flex-col items-center gap-4">
                                        <div className="w-12 h-12 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
                                        <span className="text-sm font-medium text-indigo-400 animate-pulse">Analyzing Image Details...</span>
                                    </div>
                                ) : (
                                    <>
                                        <Sparkles className="w-12 h-12 mb-4 opacity-20" />
                                        <p className="text-sm">Upload an image and click Generate to see the prompt.</p>
                                    </>
                                )}
                            </div>
                        )}
                    </div>
                    
                    {result && (
                         <div className="px-4 py-2 bg-slate-900/60 border-t border-white/5 text-right">
                            <span className="text-[10px] text-slate-500 font-mono">{result.length} chars</span>
                        </div>
                    )}
                </div>
            </div>

        </div>
    </div>
  );
};