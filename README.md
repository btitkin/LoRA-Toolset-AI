# LoRA Toolset AI

**LoRA Toolset AI** is a comprehensive toolkit for preparing image datasets for Local LoRA training. It provides a modern, unified interface for captioning, tagging, cropping, background removal, and face swapping, leveraging both Gemini Vision and Local LLMs.

## 🚀 Installation

Choose the installer that matches your hardware:

### Option A: NVIDIA GPU (Fastest)
Run **`Install-GPU.bat`**.
*   **Requires**: NVIDIA Card + [CUDA Toolkit 11.8+](https://developer.nvidia.com/cuda-downloads).
*   **Best for**: Fast Face Swapping & Background Removal.

### Option B: CPU (Compatible)
Run **`Install-CPU.bat`**.
*   **Requires**: Any computer.
*   **Best for**: Compatibility if you don't have an NVIDIA GPU or encounter errors.

---

## 🚀 One-Click Startup
After installation, double-click **`Launcher.bat`** to start the app.

---

## ✨ Features

*   **Auto-Captioning**: Generate detailed captions using Gemini Vision (API) or Local LLMs (e.g., LLaVA, JoyCaption).
*   **Smart Background Removal**: Remove backgrounds using browser-based WASM or GPU-accelerated Server models.
*   **Face Swapping**: Replace faces in training data using InsightFace (Server-side).
*   **Face Cropping**: Automatically detect and crop faces for training.
*   **Quality Scoring**: (Coming Soon) Analyze and score dataset images.
*   **Deduplication**: (Coming Soon) Detect and remove duplicate images.

## ⚙️ Configuration

### API Keys (Gemini)
To use the Cloud Captioner, click the **Key Icon** in the top right and enter your Gemini API Key. This is stored locally in your browser.

### Local LLM
To use a Local LLM (e.g., via LM Studio or Oobabooga):
1.  Switch the "Provider" toggle in the Control Panel to **Local LLM**.
2.  Ensure your local server is running (default: `http://localhost:1234/v1`).
3.  Configure the URL and Model Name in the Settings (Key Icon -> Local LLM Tab).

## 🛠 Prerequisites

If the Launcher fails, ensure you have the following installed:
*   [Python 3.10+](https://www.python.org/downloads/) (Make sure to check "Add to PATH" during installation)
*   [Node.js LTS](https://nodejs.org/)

## 🧱 architecture

*   **Frontend**: React, Vite, TypeScript, TailwindCSS
*   **Backend**: Python, FastAPI, InsightFace, Rembg
*   **Storage**: Browser LocalStorage (Settings)

## 🔧 Troubleshooting

### "System cannot find path"
Run `Install-dependencies.bat` to properly set up the environment.

### "cudnn64_9.dll is missing" or ONNX errors
This means you are missing NVIDIA GPU drivers or libraries.
**Solution**: Run **`Repair-No-GPU.bat`**. 
This will switch the AI to CPU mode. It will be slower but will work on any computer.

---
*Created by Antigravity*
