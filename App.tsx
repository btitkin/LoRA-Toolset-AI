
import React, { useState, useCallback, useRef, useEffect } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { BrainCircuit, Image as ImageIcon, FileText, Crop, Key, Sparkles, ScanFace, Activity, Layers, Eraser } from 'lucide-react';
import { DatasetImage, CaptionStyle, GenerationConfig, AppMode } from './types';
import { DropZone } from './components/DropZone';
import { ControlPanel } from './components/ControlPanel';
import { ImageCard } from './components/ImageCard';
import { GeneratorView } from './components/GeneratorView';
import { FaceCropperView } from './components/FaceCropperView';
import { Image2PromptView } from './components/Image2PromptView';
import { FaceSwapView } from './components/FaceSwapView';
import { QualityScorerView } from './components/QualityScorerView';
import { DeduplicatorView } from './components/DeduplicatorView';
import { BackgroundRemoverView } from './components/BackgroundRemoverView'; // New Import
import { Background } from './components/Background';
import { ZipProgressModal } from './components/ZipProgressModal';
import { ApiKeyModal } from './components/ApiKeyModal';
import { DisclaimerModal } from './components/DisclaimerModal';
import { generateGeminiCaption, detectFaceBoundingBoxes, generateFaceSwapFromCrops, rateImageQuality } from './services/geminiService';
import { generateLocalCaption } from './services/localLlmService';
import { downloadSingleCaption, downloadAllZip } from './services/fileUtils';
import { DEFAULT_CONCURRENCY } from './constants';

const App: React.FC = () => {
    const [mode, setMode] = useState<AppMode>('caption');

    // Disclaimer State - Defaults to TRUE so it shows on every reload
    const [showDisclaimer, setShowDisclaimer] = useState(true);

    // Transfer State (For moving files between tools)
    const [pendingFiles, setPendingFiles] = useState<File[]>([]);

    // Captioner State
    const [images, setImages] = useState<DatasetImage[]>([]);
    const [isGenerating, setIsGenerating] = useState(false);
    const [config, setConfig] = useState<GenerationConfig>({
        style: CaptionStyle.FLUX_NATURAL,
        length: 'medium',
        tone: 'objective',
        prefix: '',
        suffix: '',
        isFaceModel: false,
        concurrency: DEFAULT_CONCURRENCY,
        useMock: false, // Default to real API
        apiProvider: 'gemini',
        localBaseUrl: 'http://localhost:1234/v1',
        localModelName: 'llava-v1.5-7b'
    });

    // ZIP Progress State
    const [zipState, setZipState] = useState({
        isOpen: false,
        progress: 0,
        isCancelling: false
    });

    // API Key Modal State
    const [isApiKeyModalOpen, setIsApiKeyModalOpen] = useState(false);

    // Ref to track cancellation without re-renders during loops
    const cancelZipRef = useRef(false);

    // Check for API key on mount
    useEffect(() => {
        // Only check API key if disclaimer is accepted AND we are in Gemini mode
        if (!showDisclaimer) {
            const key = localStorage.getItem('GEMINI_API_KEY') || import.meta.env.VITE_GEMINI_API_KEY;

            // If config is gemini, require key. If local, we assume url is sufficient (or user configures it)
            if (config.apiProvider === 'gemini' && !key && !config.useMock) {
                setIsApiKeyModalOpen(true);
            }
        }
    }, [config.useMock, showDisclaimer, config.apiProvider]);

    const handleDisclaimerAccept = () => {
        setShowDisclaimer(false);
    };

    const handleDisclaimerReject = () => {
        window.location.href = "https://www.google.com";
    };

    // Handle new files (Captioner)
    const handleFilesAdded = useCallback((files: File[]) => {
        const newImages: DatasetImage[] = files.map(file => ({
            id: uuidv4(),
            file,
            previewUrl: URL.createObjectURL(file),
            caption: '',
            status: 'idle',
            selected: true
        }));
        setImages(prev => [...prev, ...newImages]);
    }, []);

    // Inter-tool Transfer Handler
    const handleTransfer = (files: File[], targetMode: AppMode) => {
        if (files.length === 0) return;

        if (targetMode === 'caption') {
            // If going to captioner, process immediately and clear pending
            handleFilesAdded(files);
            setPendingFiles([]);
        } else {
            // If going to other tools, set pending state to be consumed by component
            setPendingFiles(files);
        }
        setMode(targetMode);
    };

    // Consume pending files when a sub-component mounts/updates
    const clearPendingFiles = () => setPendingFiles([]);

    // Remove image
    const handleRemoveImage = (id: string) => {
        setImages(prev => {
            const target = prev.find(img => img.id === id);
            if (target) {
                URL.revokeObjectURL(target.previewUrl);
            }
            return prev.filter(img => img.id !== id);
        });
    };

    // Clear all
    const handleClearAll = () => {
        images.forEach(img => URL.revokeObjectURL(img.previewUrl));
        setImages([]);
    };

    // Update caption manually
    const handleCaptionChange = (id: string, newCaption: string) => {
        setImages(prev => prev.map(img =>
            img.id === id ? { ...img, caption: newCaption } : img
        ));
    };

    // Processing Queue Logic
    const processQueue = async (queue: DatasetImage[]) => {
        // Check key before starting
        const key = localStorage.getItem('GEMINI_API_KEY') || import.meta.env.VITE_GEMINI_API_KEY;
        if (config.apiProvider === 'gemini' && !key && !config.useMock) {
            setIsApiKeyModalOpen(true);
            setIsGenerating(false);
            return;
        }

        const limit = config.concurrency;
        let index = 0;

        const runWorker = async () => {
            while (index < queue.length) {
                const currentIndex = index++;
                const item = queue[currentIndex];

                // Skip if already success or not idle (unless forcing regen)
                if (item.status === 'success') continue;

                // Update status to loading
                setImages(prev => prev.map(img =>
                    img.id === item.id ? { ...img, status: 'loading', errorMessage: undefined } : img
                ));

                try {
                    let caption = '';
                    if (config.apiProvider === 'local') {
                        caption = await generateLocalCaption(
                            item.file,
                            config.style,
                            config.prefix,
                            config.suffix,
                            config.isFaceModel,
                            config.length,
                            config.tone,
                            config.localBaseUrl,
                            config.localModelName
                        );
                    } else {
                        caption = await generateGeminiCaption(
                            item.file,
                            config.style,
                            config.prefix,
                            config.suffix,
                            config.isFaceModel,
                            config.length,
                            config.tone,
                            config.useMock
                        );
                    }

                    setImages(prev => prev.map(img =>
                        img.id === item.id ? { ...img, caption, status: 'success' } : img
                    ));
                } catch (err: any) {
                    // If API key invalid error
                    if (err.message.includes("API Key is missing") || err.message.includes("403") || err.message.includes("401")) {
                        setIsApiKeyModalOpen(true);
                    }

                    setImages(prev => prev.map(img =>
                        img.id === item.id ? { ...img, status: 'error', errorMessage: err.message || "Failed" } : img
                    ));
                }
            }
        };

        const workers = Array(limit).fill(null).map(() => runWorker());
        await Promise.all(workers);
    };

    const handleGenerateAll = async () => {
        setIsGenerating(true);
        const toProcess = images.filter(img => img.status !== 'loading');
        await processQueue(toProcess);
        setIsGenerating(false);
    };

    const handleRegenerateSingle = async (id: string) => {
        // Check key
        const key = localStorage.getItem('GEMINI_API_KEY') || import.meta.env.VITE_GEMINI_API_KEY;
        if (config.apiProvider === 'gemini' && !key && !config.useMock) {
            setIsApiKeyModalOpen(true);
            return;
        }

        const target = images.find(img => img.id === id);
        if (!target) return;

        setImages(prev => prev.map(img =>
            img.id === id ? { ...img, status: 'loading', errorMessage: undefined } : img
        ));

        try {
            let caption = '';
            if (config.apiProvider === 'local') {
                caption = await generateLocalCaption(
                    target.file,
                    config.style,
                    config.prefix,
                    config.suffix,
                    config.isFaceModel,
                    config.length,
                    config.tone,
                    config.localBaseUrl,
                    config.localModelName
                );
            } else {
                caption = await generateGeminiCaption(
                    target.file,
                    config.style,
                    config.prefix,
                    config.suffix,
                    config.isFaceModel,
                    config.length,
                    config.tone,
                    config.useMock
                );
            }
            setImages(prev => prev.map(img =>
                img.id === id ? { ...img, caption, status: 'success' } : img
            ));
        } catch (err: any) {
            if (err.message.includes("API Key is missing") || err.message.includes("403") || err.message.includes("401")) {
                setIsApiKeyModalOpen(true);
            }
            setImages(prev => prev.map(img =>
                img.id === id ? { ...img, status: 'error', errorMessage: err.message } : img
            ));
        }
    };

    const handleDownloadZip = async () => {
        setZipState({ isOpen: true, progress: 0, isCancelling: false });
        cancelZipRef.current = false;

        try {
            await downloadAllZip(
                images,
                (progress) => {
                    setZipState(prev => ({ ...prev, progress }));
                },
                () => cancelZipRef.current // Check cancellation
            );

            // Close modal after short delay on success
            setTimeout(() => {
                setZipState(prev => ({ ...prev, isOpen: false }));
            }, 500);

        } catch (error: any) {
            console.log("ZIP export:", error.message);
            setZipState(prev => ({ ...prev, isOpen: false }));
            if (error.message !== "Cancelled by user" && error.message !== "No generated captions to download.") {
                alert("Error creating ZIP: " + error.message);
            }
        }
    };

    const handleCancelZip = () => {
        cancelZipRef.current = true;
        setZipState(prev => ({ ...prev, isCancelling: true }));
    };

    // Helper for Nav Buttons
    const NavBtn = ({ modeKey, icon: Icon, label }: { modeKey: AppMode, icon: any, label: string }) => (
        <button
            onClick={() => setMode(modeKey)}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs md:text-sm font-medium transition-all flex-shrink-0 ${mode === modeKey
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/20'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
                }`}
        >
            <Icon className="w-3.5 h-3.5 md:w-4 md:h-4" />
            {label}
        </button>
    );

    return (
        <div className="min-h-screen text-slate-200 relative overflow-x-hidden selection:bg-indigo-500/30">

            {/* High Performance Canvas Background */}
            <Background />

            {/* BLOCKING DISCLAIMER MODAL */}
            {showDisclaimer && (
                <DisclaimerModal
                    onAccept={handleDisclaimerAccept}
                    onReject={handleDisclaimerReject}
                />
            )}

            {/* Only render other modals if disclaimer is passed */}
            {!showDisclaimer && (
                <>
                    <ZipProgressModal
                        isOpen={zipState.isOpen}
                        progress={zipState.progress}
                        onCancel={handleCancelZip}
                        isCancelling={zipState.isCancelling}
                    />

                    <ApiKeyModal
                        isOpen={isApiKeyModalOpen}
                        onClose={() => setIsApiKeyModalOpen(false)}
                        onSave={(provider) => {
                            // Reload local settings into config AND switch provider
                            setConfig(prev => ({
                                ...prev,
                                apiProvider: provider,
                                localBaseUrl: localStorage.getItem('LOCAL_LLM_URL') || prev.localBaseUrl,
                                localModelName: localStorage.getItem('LOCAL_LLM_MODEL') || prev.localModelName
                            }));
                        }}
                    />
                </>
            )}

            {/* Header */}
            <header className={`border-b border-white/5 bg-slate-950/40 backdrop-blur-xl sticky top-0 z-30 transition-colors duration-500 ${showDisclaimer ? 'blur-md pointer-events-none' : ''}`}>
                <div className="max-w-7xl mx-auto px-6 h-18 flex items-center justify-between py-4">
                    <div className="flex items-center gap-4">
                        <div className="relative group">
                            <div className="absolute -inset-0.5 bg-gradient-to-r from-indigo-500 to-purple-600 rounded-xl opacity-75 group-hover:opacity-100 blur transition duration-1000 group-hover:duration-200"></div>
                            <div className="relative bg-slate-900 p-2.5 rounded-lg border border-slate-800">
                                <BrainCircuit className="w-6 h-6 text-indigo-400" />
                            </div>
                        </div>
                        <div>
                            <h1 className="font-bold text-xl leading-tight tracking-tight text-white flex items-center gap-2">
                                LoRA Toolset <span className="text-indigo-500">AI</span>
                            </h1>
                            <p className="text-xs text-slate-400 font-medium tracking-wide">Gemini Vision 1.5/2.5</p>
                        </div>
                    </div>

                    {/* Right Side Group: Navigation + API Key */}
                    <div className="flex items-center gap-4">
                        {/* Navigation Tabs (Desktop) */}
                        <div className="hidden lg:flex bg-slate-900/50 p-1 rounded-xl border border-white/5 backdrop-blur-md">
                            <NavBtn modeKey="caption" icon={FileText} label="Captioner" />
                            <NavBtn modeKey="generate" icon={ImageIcon} label="Gen" />
                            <NavBtn modeKey="crop" icon={Crop} label="Crop" />
                            <NavBtn modeKey="image2prompt" icon={Sparkles} label="Img2P" />
                            <NavBtn modeKey="faceswap" icon={ScanFace} label="Swap" />
                            <div className="w-px h-6 bg-white/10 mx-1 self-center"></div>
                            <NavBtn modeKey="scorer" icon={Activity} label="Scorer" />
                            <NavBtn modeKey="dedup" icon={Layers} label="Cleaner" />
                            <NavBtn modeKey="removebg" icon={Eraser} label="Remove BG" />
                        </div>

                        {/* API Key Button */}
                        <div className="hidden md:block">
                            <button
                                onClick={() => setIsApiKeyModalOpen(true)}
                                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800 border border-slate-700 hover:bg-slate-700 hover:text-indigo-400 transition-colors text-slate-400"
                                title="API Key Settings"
                            >
                                <Key className="w-4 h-4" />
                                <span className="text-xs font-bold uppercase tracking-wide">Settings</span>
                            </button>
                        </div>
                    </div>

                </div>
            </header>

            {/* Mobile / Tablet Nav Tabs */}
            <div className={`lg:hidden px-6 py-4 border-b border-white/5 bg-slate-900/30 backdrop-blur-md overflow-x-auto scrollbar-hide ${showDisclaimer ? 'blur-md pointer-events-none' : ''}`}>
                <div className="flex bg-slate-900/70 p-1 rounded-xl border border-white/5 min-w-max gap-1">
                    <NavBtn modeKey="caption" icon={FileText} label="Caption" />
                    <NavBtn modeKey="generate" icon={ImageIcon} label="Gen" />
                    <NavBtn modeKey="crop" icon={Crop} label="Crop" />
                    <NavBtn modeKey="image2prompt" icon={Sparkles} label="I2P" />
                    <NavBtn modeKey="faceswap" icon={ScanFace} label="Swap" />
                    <NavBtn modeKey="scorer" icon={Activity} label="Score" />
                    <NavBtn modeKey="dedup" icon={Layers} label="Clean" />
                    <NavBtn modeKey="removebg" icon={Eraser} label="BG" />
                </div>
            </div>

            <main className={`max-w-7xl mx-auto px-6 py-10 relative z-10 ${showDisclaimer ? 'blur-md pointer-events-none opacity-50' : ''}`}>

                {mode === 'generate' ? (
                    <GeneratorView />
                ) : mode === 'crop' ? (
                    <FaceCropperView
                        initialFiles={pendingFiles}
                        onFilesConsumed={clearPendingFiles}
                        onNavigate={handleTransfer}
                    />
                ) : mode === 'image2prompt' ? (
                    <Image2PromptView />
                ) : mode === 'faceswap' ? (
                    <FaceSwapView />
                ) : mode === 'scorer' ? (
                    <QualityScorerView
                        initialFiles={pendingFiles}
                        onFilesConsumed={clearPendingFiles}
                        onNavigate={handleTransfer}
                    />
                ) : mode === 'dedup' ? (
                    <DeduplicatorView
                        initialFiles={pendingFiles}
                        onFilesConsumed={clearPendingFiles}
                        onNavigate={handleTransfer}
                    />
                ) : mode === 'removebg' ? (
                    <BackgroundRemoverView
                        initialFiles={pendingFiles}
                        onFilesConsumed={clearPendingFiles}
                        onNavigate={handleTransfer}
                    />
                ) : (
                    <>
                        {/* Intro / Empty State Check */}
                        {images.length === 0 && (
                            <div className="mt-4 mb-12 text-center max-w-3xl mx-auto animate-fade-in-up">
                                <h2 className="text-4xl md:text-5xl font-extrabold text-white mb-6 tracking-tight drop-shadow-lg">
                                    Auto-Caption <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-violet-400">Datasets</span>
                                </h2>
                                <p className="text-slate-400 text-lg md:text-xl mb-10 leading-relaxed font-light">
                                    Generate detailed captions for <span className="text-indigo-300 font-semibold">Flux, SDXL, Qwen, Wan, Z-Image</span> and more.
                                </p>
                            </div>
                        )}

                        {/* Controls */}
                        {images.length > 0 && (
                            <ControlPanel
                                config={config}
                                setConfig={setConfig}
                                onGenerateAll={handleGenerateAll}
                                onDownloadAll={handleDownloadZip}
                                onClearAll={handleClearAll}
                                isGenerating={isGenerating}
                                totalImages={images.length}
                                completedImages={images.filter(i => i.status === 'success').length}
                            />
                        )}

                        {/* Uploader */}
                        <div className="mb-10">
                            <DropZone onFilesAdded={handleFilesAdded} />
                        </div>

                        {/* Image Grid */}
                        <div className="grid grid-cols-1 gap-5">
                            {images.map((img) => (
                                <ImageCard
                                    key={img.id}
                                    item={img}
                                    onRemove={handleRemoveImage}
                                    onCaptionChange={handleCaptionChange}
                                    onRegenerate={handleRegenerateSingle}
                                    onDownload={downloadSingleCaption}
                                />
                            ))}
                        </div>

                        {images.length > 0 && (
                            <div className="mt-12 pb-8 text-center border-t border-slate-800/50 pt-8">
                                <p className="text-slate-500 text-sm">
                                    Review and refine captions for optimal training results.
                                </p>
                            </div>
                        )}
                    </>
                )}

            </main>
        </div>
    );
};

export default App;
