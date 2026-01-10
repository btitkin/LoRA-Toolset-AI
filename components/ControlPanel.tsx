import React from 'react';
import { Settings2, Wand2, Download, Trash2, Zap, ScanFace, Hash, Type, AlignLeft, Volume2, Sparkles, TestTube2 } from 'lucide-react';
import { CaptionStyle, GenerationConfig, CaptionLength, CaptionTone } from '../types';
import { STYLE_LABELS } from '../constants';

interface ControlPanelProps {
    config: GenerationConfig;
    setConfig: React.Dispatch<React.SetStateAction<GenerationConfig>>;
    onGenerateAll: () => void;
    onDownloadAll: () => void;
    onClearAll: () => void;
    isGenerating: boolean;
    totalImages: number;
    completedImages: number;
}

export const ControlPanel: React.FC<ControlPanelProps> = ({
    config,
    setConfig,
    onGenerateAll,
    onDownloadAll,
    onClearAll,
    isGenerating,
    totalImages,
    completedImages
}) => {

    const handleStyleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        setConfig((prev) => ({ ...prev, style: e.target.value as CaptionStyle }));
    };

    const handleLengthChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        setConfig((prev) => ({ ...prev, length: e.target.value as CaptionLength }));
    };

    const handleToneChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        setConfig((prev) => ({ ...prev, tone: e.target.value as CaptionTone }));
    };

    const handlePrefixChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setConfig((prev) => ({ ...prev, prefix: e.target.value }));
    };

    const handleSuffixChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setConfig((prev) => ({ ...prev, suffix: e.target.value }));
    };

    const handleFaceLoraChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setConfig((prev) => ({ ...prev, isFaceModel: e.target.checked }));
    }

    const handleMockChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setConfig((prev) => ({ ...prev, useMock: e.target.checked }));
    }

    const progress = totalImages > 0 ? (completedImages / totalImages) * 100 : 0;

    return (
        <div className={`sticky top-4 z-20 w-full glass border rounded-2xl shadow-2xl p-5 mb-8 transition-all duration-300 ${config.useMock ? 'border-yellow-500/30 bg-yellow-900/10' : 'border-white/10'}`}>
            <div className="flex flex-col gap-5">

                {/* Top Row: Model Selection & JoyCaption Controls */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">

                    {/* Model Target */}
                    <div className="lg:col-span-4 space-y-1.5">
                        <label className="text-[10px] font-bold text-indigo-300 uppercase tracking-widest ml-1 flex items-center gap-1">
                            <Sparkles className="w-3 h-3" /> Target Model
                        </label>
                        <div className="relative group">
                            <Settings2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 group-focus-within:text-indigo-400 transition-colors" />
                            <select
                                value={config.style}
                                onChange={handleStyleChange}
                                className="w-full bg-slate-900/80 border border-slate-700 text-slate-200 text-sm rounded-xl focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 block pl-10 pr-4 py-2.5 appearance-none cursor-pointer hover:bg-slate-800/80 transition-all shadow-inner font-medium"
                                disabled={isGenerating}
                            >
                                <optgroup label="Standard Models">
                                    <option value={CaptionStyle.FLUX_NATURAL}>{STYLE_LABELS[CaptionStyle.FLUX_NATURAL]}</option>
                                    <option value={CaptionStyle.SDXL_ARTISTIC}>{STYLE_LABELS[CaptionStyle.SDXL_ARTISTIC]}</option>
                                </optgroup>
                                <optgroup label="Specialized / Trending">
                                    <option value={CaptionStyle.QWEN_VISION}>{STYLE_LABELS[CaptionStyle.QWEN_VISION]}</option>
                                    <option value={CaptionStyle.WAN_CONTENT}>{STYLE_LABELS[CaptionStyle.WAN_CONTENT]}</option>
                                    <option value={CaptionStyle.Z_IMAGE_TURBO}>{STYLE_LABELS[CaptionStyle.Z_IMAGE_TURBO]}</option>
                                    <option value={CaptionStyle.MIDJOURNEY_PROMPT}>{STYLE_LABELS[CaptionStyle.MIDJOURNEY_PROMPT]}</option>
                                </optgroup>
                                <optgroup label="Tag Based">
                                    <option value={CaptionStyle.BOORU_TAGS}>{STYLE_LABELS[CaptionStyle.BOORU_TAGS]}</option>
                                    <option value={CaptionStyle.SDXL_TAGS}>{STYLE_LABELS[CaptionStyle.SDXL_TAGS]}</option>
                                </optgroup>
                                <optgroup label="New Styles">
                                    <option value={CaptionStyle.SOCIAL_MEDIA}>{STYLE_LABELS[CaptionStyle.SOCIAL_MEDIA]}</option>
                                    <option value={CaptionStyle.SCENE_DETAILED}>{STYLE_LABELS[CaptionStyle.SCENE_DETAILED]}</option>
                                </optgroup>
                                <optgroup label="Other">
                                    <option value={CaptionStyle.GENERAL_VLM}>{STYLE_LABELS[CaptionStyle.GENERAL_VLM]}</option>
                                </optgroup>
                            </select>
                            <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                                <div className="w-0 h-0 border-l-4 border-l-transparent border-r-4 border-r-transparent border-t-4 border-t-slate-500"></div>
                            </div>
                        </div>
                    </div>

                    {/* JoyCaption Controls: Length & Tone */}
                    <div className="lg:col-span-8 grid grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1 flex items-center gap-1">
                                <AlignLeft className="w-3 h-3" /> Length
                            </label>
                            <div className="relative">
                                <select
                                    value={config.length}
                                    onChange={handleLengthChange}
                                    disabled={isGenerating || config.style === CaptionStyle.SDXL_TAGS || config.style === CaptionStyle.BOORU_TAGS || config.isFaceModel}
                                    className="w-full bg-slate-900/50 border border-slate-700 text-slate-300 text-sm rounded-xl focus:ring-2 focus:ring-indigo-500/50 block px-3 py-2.5 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-slate-800/50"
                                >
                                    <option value="very_short">Very Short (10 words)</option>
                                    <option value="short">Short (1-2 sentences)</option>
                                    <option value="medium">Medium (Standard)</option>
                                    <option value="long">Long (Detailed)</option>
                                    <option value="very_long">Very Long (Exhaustive)</option>
                                </select>
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1 flex items-center gap-1">
                                <Volume2 className="w-3 h-3" /> Tone
                            </label>
                            <div className="relative">
                                <select
                                    value={config.tone}
                                    onChange={handleToneChange}
                                    disabled={isGenerating || config.style === CaptionStyle.SDXL_TAGS || config.style === CaptionStyle.BOORU_TAGS || config.isFaceModel}
                                    className="w-full bg-slate-900/50 border border-slate-700 text-slate-300 text-sm rounded-xl focus:ring-2 focus:ring-indigo-500/50 block px-3 py-2.5 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-slate-800/50"
                                >
                                    <option value="objective">Objective / Neutral</option>
                                    <option value="casual">Casual / Natural</option>
                                    <option value="artistic">Artistic / Expressive</option>
                                    <option value="clinical">Clinical / Technical</option>
                                </select>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="h-px bg-white/5 w-full my-1"></div>

                {/* Middle Row: Trigger Words & Action */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">

                    {/* Prompt Engineering Group */}
                    <div className="lg:col-span-8 flex gap-3">
                        <div className="flex-1 space-y-1.5">
                            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Trigger Word (Prefix)</label>
                            <div className="relative group">
                                <Hash className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 group-focus-within:text-indigo-400 transition-colors" />
                                <input
                                    type="text"
                                    value={config.prefix}
                                    onChange={handlePrefixChange}
                                    placeholder="e.g. ohwx"
                                    className="w-full bg-slate-900/50 border border-slate-700 text-slate-200 text-sm rounded-xl focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 block pl-10 p-2.5 placeholder-slate-600 shadow-inner hover:bg-slate-800/50 transition-colors"
                                    disabled={isGenerating}
                                />
                            </div>
                        </div>

                        <div className="flex-1 space-y-1.5">
                            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Suffix</label>
                            <div className="relative group">
                                <Type className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 group-focus-within:text-indigo-400 transition-colors" />
                                <input
                                    type="text"
                                    value={config.suffix}
                                    onChange={handleSuffixChange}
                                    placeholder="e.g. 4k, best quality"
                                    className="w-full bg-slate-900/50 border border-slate-700 text-slate-200 text-sm rounded-xl focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 block pl-10 p-2.5 placeholder-slate-600 shadow-inner hover:bg-slate-800/50 transition-colors"
                                    disabled={isGenerating}
                                />
                            </div>
                        </div>
                    </div>

                    {/* Action Group */}
                    <div className="lg:col-span-4 flex justify-end">
                        <button
                            onClick={onGenerateAll}
                            disabled={isGenerating || totalImages === 0}
                            className={`
                        relative w-full flex items-center justify-center gap-2 px-6 py-2.5 text-sm font-bold text-white rounded-xl shadow-lg 
                        transition-all duration-200 overflow-hidden group
                        ${isGenerating
                                    ? 'bg-slate-800 cursor-wait border border-slate-700'
                                    : 'bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 hover:scale-[1.02] hover:shadow-indigo-500/25 active:scale-[0.98] border border-indigo-500/50'
                                } 
                        disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none disabled:shadow-none
                    `}
                        >
                            {isGenerating ? (
                                <>
                                    <div className="absolute inset-0 bg-slate-700/50 animate-pulse"></div>
                                    <Zap className="w-4 h-4 animate-bounce relative z-10 text-yellow-400" />
                                    <span className="relative z-10">Processing {Math.round(progress)}%</span>
                                </>
                            ) : (
                                <>
                                    <Wand2 className="w-4 h-4 relative z-10" />
                                    <span className="relative z-10">Generate Captions</span>
                                </>
                            )}
                        </button>
                    </div>
                </div>

                {/* Bottom Bar: Toggles & Utils */}
                <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-3 border-t border-white/5">

                    <div className="flex items-center gap-4">
                        {/* Face Toggle */}
                        <label className={`
                    flex items-center gap-3 cursor-pointer p-2 pr-4 rounded-xl border transition-all duration-200
                    ${config.isFaceModel
                                ? 'bg-indigo-500/10 border-indigo-500/30'
                                : 'bg-transparent border-transparent hover:bg-slate-800/50'
                            }
                `}>
                            <div className="relative inline-flex items-center">
                                <input
                                    type="checkbox"
                                    className="sr-only peer"
                                    checked={config.isFaceModel}
                                    onChange={handleFaceLoraChange}
                                    disabled={isGenerating}
                                />
                                <div className="w-9 h-5 bg-slate-700 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-indigo-500/50 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-indigo-500 shadow-inner"></div>
                            </div>
                            <div className="flex items-center gap-2">
                                <div className={`p-1 rounded ${config.isFaceModel ? 'bg-indigo-500 text-white' : 'bg-slate-800 text-slate-400'}`}>
                                    <ScanFace className="w-3.5 h-3.5" />
                                </div>
                                <div className="flex flex-col">
                                    <span className={`text-xs font-bold ${config.isFaceModel ? 'text-indigo-200' : 'text-slate-300'}`}>Face LoRA</span>
                                </div>
                            </div>
                        </label>

                        {/* Mock Mode Toggle */}
                        <label className={`
                    flex items-center gap-3 cursor-pointer p-2 pr-4 rounded-xl border transition-all duration-200
                    ${config.useMock
                                ? 'bg-yellow-500/10 border-yellow-500/30'
                                : 'bg-transparent border-transparent hover:bg-slate-800/50'
                            }
                `}>
                            <div className="relative inline-flex items-center">
                                <input
                                    type="checkbox"
                                    className="sr-only peer"
                                    checked={config.useMock}
                                    onChange={handleMockChange}
                                    disabled={isGenerating}
                                />
                                <div className="w-9 h-5 bg-slate-700 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-yellow-500/50 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-yellow-600 shadow-inner"></div>
                            </div>
                            <div className="flex items-center gap-2">
                                <div className={`p-1 rounded ${config.useMock ? 'bg-yellow-600 text-white' : 'bg-slate-800 text-slate-400'}`}>
                                    <TestTube2 className="w-3.5 h-3.5" />
                                </div>
                                <div className="flex flex-col">
                                    <span className={`text-xs font-bold ${config.useMock ? 'text-yellow-200' : 'text-slate-300'}`}>Simulation</span>
                                </div>
                            </div>
                        </label>
                    </div>

                    {/* Utility Buttons */}
                    <div className="flex items-center gap-2">
                        <button
                            onClick={onClearAll}
                            disabled={isGenerating || totalImages === 0}
                            className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-slate-400 bg-transparent hover:bg-red-500/10 hover:text-red-400 rounded-lg transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                        >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span className="">Clear</span>
                        </button>

                        <div className="h-4 w-px bg-slate-800 mx-1"></div>

                        <button
                            onClick={onDownloadAll}
                            disabled={isGenerating || completedImages === 0}
                            className="flex items-center gap-2 px-4 py-2 text-xs font-bold text-slate-200 bg-slate-800 hover:bg-slate-700 hover:text-white rounded-lg border border-slate-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
                        >
                            <Download className="w-3.5 h-3.5" />
                            <span>Download Zip</span>
                        </button>
                    </div>
                </div>

                {/* Provider Toggle (New) */}
                <div className="flex items-center justify-center gap-4 pt-3 border-t border-white/5 mt-2">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Provider:</label>
                    <div className="flex bg-slate-900/50 p-1 rounded-lg border border-slate-800">
                        <button
                            onClick={() => setConfig(prev => ({ ...prev, apiProvider: 'gemini' }))}
                            className={`px-3 py-1 rounded-md text-xs font-bold transition-all ${config.apiProvider === 'gemini' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-white'}`}
                        >
                            Gemini Cloud
                        </button>
                        <button
                            onClick={() => setConfig(prev => ({ ...prev, apiProvider: 'local' }))}
                            className={`px-3 py-1 rounded-md text-xs font-bold transition-all ${config.apiProvider === 'local' ? 'bg-green-600 text-white shadow' : 'text-slate-400 hover:text-white'}`}
                        >
                            Local LLM
                        </button>
                    </div>
                    {config.apiProvider === 'local' && (
                        <span className="text-[10px] text-slate-500 font-mono">
                            {config.localBaseUrl} | {config.localModelName}
                        </span>
                    )}
                </div>

            </div>

            {/* Progress Bar Line */}
            {totalImages > 0 && (
                <div className="absolute bottom-0 left-0 w-full h-[2px] rounded-b-2xl overflow-hidden bg-slate-800/50">
                    <div
                        className={`h-full transition-all duration-300 ease-out ${progress === 100 ? 'bg-green-500' : 'bg-indigo-500'}`}
                        style={{ width: `${progress}%` }}
                    >
                        {isGenerating && <div className="w-full h-full animate-shimmer bg-white/20"></div>}
                    </div>
                </div>
            )}
        </div>
    );
};