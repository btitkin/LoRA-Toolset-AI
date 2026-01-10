
import React, { useState, useRef } from 'react';
import { Upload, RefreshCw, ArrowRight, Download, ScanFace, Image as ImageIcon, Sparkles, Sliders } from 'lucide-react';

export const FaceSwapView: React.FC = () => {
    const [sourceFile, setSourceFile] = useState<File | null>(null);
    const [sourcePreview, setSourcePreview] = useState<string | null>(null);

    const [targetFile, setTargetFile] = useState<File | null>(null);
    const [targetPreview, setTargetPreview] = useState<string | null>(null);

    const [resultUrl, setResultUrl] = useState<string | null>(null);
    const [isGenerating, setIsGenerating] = useState(false);
    const [statusMessage, setStatusMessage] = useState<string>('Ready');

    const sourceInputRef = useRef<HTMLInputElement>(null);
    const targetInputRef = useRef<HTMLInputElement>(null);

    const handleSourceChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            setSourceFile(file);
            setSourcePreview(URL.createObjectURL(file));
            setResultUrl(null);
        }
    };

    const handleTargetChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            setTargetFile(file);
            setTargetPreview(URL.createObjectURL(file));
            setResultUrl(null);
        }
    };

    const handleSwap = async () => {
        if (!sourceFile || !targetFile) return;

        setIsGenerating(true);
        setStatusMessage("Sending to Backend...");

        try {
            const formData = new FormData();
            formData.append('source', sourceFile);
            formData.append('target', targetFile);

            const response = await fetch('http://localhost:8000/swap-face', {
                method: 'POST',
                body: formData,
            });

            if (!response.ok) {
                const err = await response.json();
                throw new Error(err.detail || response.statusText);
            }

            const data = await response.json();
            const base64Image = `data:image/png;base64,${data.result_image}`;
            setResultUrl(base64Image);
            setStatusMessage("Complete!");

        } catch (error: any) {
            console.error(error);
            let msg = error.message;
            if (msg.includes("Failed to fetch")) {
                msg = "Could not connect to backend. Is start_backend.bat running?";
            }
            alert("Face Swap Error: " + msg);
        } finally {
            setIsGenerating(false);
            setStatusMessage("Ready");
        }
    };

    const handleDownload = () => {
        if (!resultUrl) return;
        const link = document.createElement('a');
        link.href = resultUrl;
        link.download = `faceswap_result_${Date.now()}.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const clearAll = () => {
        setSourceFile(null);
        setSourcePreview(null);
        setTargetFile(null);
        setTargetPreview(null);
        setResultUrl(null);
    };

    const UploadBox = ({
        label,
        preview,
        inputRef,
        onChange,
        icon: Icon,
        subLabel
    }: {
        label: string,
        preview: string | null,
        inputRef: React.RefObject<HTMLInputElement>,
        onChange: (e: React.ChangeEvent<HTMLInputElement>) => void,
        icon: any,
        subLabel: string
    }) => (
        <div className="flex flex-col gap-3">
            <label className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                <Icon className="w-3.5 h-3.5" /> {label}
            </label>
            <div
                onClick={() => inputRef.current?.click()}
                className={`
                relative aspect-square rounded-2xl border-2 border-dashed flex flex-col items-center justify-center cursor-pointer overflow-hidden transition-all group
                ${preview ? 'border-indigo-500/50 bg-black' : 'border-slate-700 bg-slate-900/50 hover:border-indigo-400 hover:bg-slate-800'}
            `}
            >
                {preview ? (
                    <>
                        <img src={preview} alt="Upload" className="w-full h-full object-contain opacity-90 group-hover:opacity-100 transition-opacity" />
                        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                            <span className="px-4 py-2 bg-slate-800 text-white text-xs font-bold rounded-lg border border-slate-600">Change</span>
                        </div>
                    </>
                ) : (
                    <div className="text-center p-6">
                        <Upload className="w-8 h-8 text-slate-500 mx-auto mb-3" />
                        <h3 className="text-white font-bold mb-1">Upload</h3>
                        <p className="text-xs text-slate-500">{subLabel}</p>
                    </div>
                )}
                <input
                    ref={inputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={onChange}
                />
            </div>
        </div>
    );

    return (
        <div className="animate-fade-in pb-10">
            <div className="text-center max-w-2xl mx-auto mb-10">
                <h2 className="text-3xl font-bold text-white mb-3">Realtime Face Swap</h2>
                <p className="text-slate-400">
                    High-fidelity face swapping powered by <span className="text-indigo-400 font-bold">InsightFace</span> (Python Backend).
                </p>
            </div>

            <div className="max-w-5xl mx-auto">
                {/* Input Area */}
                <div className="glass border border-white/5 rounded-3xl p-6 md:p-8 relative">

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center mt-2">
                        <UploadBox
                            label="Source Face (Identity)"
                            subLabel="The face you want to use"
                            preview={sourcePreview}
                            inputRef={sourceInputRef}
                            onChange={handleSourceChange}
                            icon={ScanFace}
                        />

                        <UploadBox
                            label="Target Image (Body)"
                            subLabel="Where the face goes"
                            preview={targetPreview}
                            inputRef={targetInputRef}
                            onChange={handleTargetChange}
                            icon={ImageIcon}
                        />
                    </div>

                    {/* Arrow Indicator */}
                    <div className="absolute left-1/2 top-[50%] md:top-[50%] -translate-x-1/2 -translate-y-1/2 z-10 hidden md:flex items-center justify-center w-12 h-12 rounded-full bg-slate-800 border border-slate-700 shadow-xl">
                        <ArrowRight className="w-6 h-6 text-indigo-400" />
                    </div>

                    {/* Action Bar */}
                    <div className="mt-6 flex flex-col md:flex-row justify-between items-center gap-4 pt-6 border-t border-white/5">
                        <button
                            onClick={clearAll}
                            disabled={isGenerating || (!sourceFile && !targetFile)}
                            className="text-sm text-slate-500 hover:text-red-400 font-medium px-4 py-2 hover:bg-slate-800/50 rounded-lg transition-colors"
                        >
                            Clear All
                        </button>

                        <button
                            onClick={handleSwap}
                            disabled={!sourceFile || !targetFile || isGenerating}
                            className={`
                            px-8 py-4 rounded-xl font-bold text-lg flex items-center justify-center gap-2 transition-all shadow-lg min-w-[200px]
                            ${(!sourceFile || !targetFile)
                                    ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                                    : isGenerating
                                        ? 'bg-slate-800 text-slate-300 cursor-wait'
                                        : 'bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white hover:shadow-indigo-500/25 active:scale-[0.98]'
                                }
                        `}
                        >
                            {isGenerating ? (
                                <>
                                    <RefreshCw className="w-5 h-5 animate-spin" />
                                    {statusMessage}
                                </>
                            ) : (
                                <>
                                    <Sparkles className="w-5 h-5" />
                                    Swap Faces
                                </>
                            )}
                        </button>
                    </div>

                </div>

                {/* Result Area */}
                {resultUrl && (
                    <div className="mt-8 animate-fade-in-up">
                        <div className="glass border border-indigo-500/20 rounded-3xl p-1 bg-indigo-950/10 overflow-hidden">
                            <div className="flex justify-between items-center px-6 py-4 border-b border-white/5 bg-slate-900/40">
                                <span className="font-bold text-white flex items-center gap-2">
                                    <Sparkles className="w-5 h-5 text-indigo-400" /> Result
                                </span>
                                <button
                                    onClick={handleDownload}
                                    className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-sm font-bold transition-colors shadow-lg shadow-indigo-500/20"
                                >
                                    <Download className="w-4 h-4" />
                                    Download Image
                                </button>
                            </div>
                            <div className="p-4 md:p-8 flex justify-center bg-black/20">
                                <img
                                    src={resultUrl}
                                    alt="Face Swap Result"
                                    className="max-w-full max-h-[80vh] rounded-xl shadow-2xl border border-white/5"
                                />
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};
