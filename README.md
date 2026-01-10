# LoRA Toolset AI

LoRA Toolset AI is a comprehensive suite of utilities designed to streamline the preparation of image datasets for Local LoRA (Low-Rank Adaptation) training. It provides a unified, modern interface for advanced image processing tasks, including automated captioning, semantic tagging, background removal, and face swapping, utilizing both cloud-based Gemini Vision APIs and local Large Language Models.

## Overview

This application serves as a central hub for dataset curation, offering tools to clean, annotate, and augment image data. It is built with a focus on privacy, modularity, and ease of use, allowing researchers and hobbyists to prepare high-quality training data for AI model fine-tuning.

## Key Features

*   **Automated Captioning**: Generate high-fidelity, natural language captions for images using Google's Gemini Vision API.
*   **Local LLM Integration**: Connect to local inference servers (e.g., LM Studio, Oobabooga) for privacy-focused captioning and tagging.
*   **Background Removal**: Remove image backgrounds instantly using high-performance server-side models (Rembg) or browser-based WASM inference.
*   **Face Swapping**: Replace faces in training datasets using the InsightFace library to maintain anonymity or augment data diversity.
*   **Intelligent Cropping**: Automatically detect and crop faces to standard training resolutions while preserving subject composition.
*   **Privacy-First Architecture**: API keys are stored locally in the browser and never transmitted to intermediate servers.

## System Requirements

*   **Operating System**: Windows 10 or Windows 11
*   **Runtime Environment**:
    *   [Node.js (LTS Version)](https://nodejs.org/)
    *   [Python 3.10 or higher](https://www.python.org/downloads/) (Ensure "Add to PATH" is selected during installation)
*   **Hardware Acceleration (Optional but Recommended)**:
    *   NVIDIA Graphics Card
    *   CUDA Toolkit 11.8 or higher

## Installation

The application provides automated installers for both GPU-accelerated and CPU-only environments.

### Option A: NVIDIA GPU Installation (Recommended)
Use this option for the best performance, particularly for Face Swapping and Background Removal tasks.

1.  Clone the repository or download the source code.
2.  Double-click **`Install-GPU.bat`**.
3.  The installer will create a virtual environment, install GPU-optimized dependencies (PyTorch CUDA, ONNX Runtime GPU), and download required models.

### Option B: CPU Installation
Use this option if you do not have a compatible NVIDIA GPU. Processing speeds will be significantly slower.

1.  Clone the repository or download the source code.
2.  Double-click **`Install-CPU.bat`**.
3.  The installer will set up the environment using standard CPU-compatible libraries.

## Getting Started

1.  **Launch the Application**: Double-click **`Launcher.bat`** to start both the Python backend and the React frontend.
2.  **Access the Interface**: The application will automatically open in your default web browser (typically at `http://localhost:5173`).
3.  **Configure API Provider**:
    *   Click the **Key Icon** in the top-right corner.
    *   **Gemini API**: Enter your Google Gemini API key. This is the recommended provider for stability and quality.
    *   **Local LLM**: Configure your local inference server URL (e.g., `http://localhost:1234/v1`).

## Local LLM Support Disclaimer

**Status: Experimental**

The Local LLM feature is currently in an experimental state. While functional, it may lack the refinement and stability of the Gemini API integration. Active development is currently prioritized on the Gemini implementation. Users are welcome to utilize and improve the Local LLM integration, but it is provided "as-is" without official support guarantees.

## Troubleshooting

### "System cannot find path specified"
Ensure that both Node.js and Python 3.10+ are installed and added to your system PATH. You may need to restart your computer after installation.

### DLL Load Failed / ONNX Runtime Errors
If you encounter errors related to `cudnn64` or `onnxruntime` while using the GPU mode, it indicates incorrectly installed CUDA drivers.
*   **Solution**: Run **`Install-CPU.bat`** to switch to the stable CPU mode, or reinstall the NVIDIA CUDA Toolkit.

## License

This project is open-source. Please refer to the repository for licensing information.

---
**Repository**: [https://github.com/btitkin/LoRA-Toolset-AI](https://github.com/btitkin/LoRA-Toolset-AI)
