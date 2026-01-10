
import os
import sys

# --- DLL Injection for Windows NV libs (Fix for cudnn missing) ---
# MUST BE DONE BEFORE IMPORTING ONNXRUNTIME/INSIGHTFACE/REMBG
if os.name == 'nt':
    try:
        import nvidia.cudnn
        import nvidia.cublas
        
        cudnn_path = list(nvidia.cudnn.__path__)[0] if getattr(nvidia.cudnn, '__path__', None) else None
        cublas_path = list(nvidia.cublas.__path__)[0] if getattr(nvidia.cublas, '__path__', None) else None
        
        if cudnn_path and cublas_path:
            # Check for 'bin' subdirectory (common in Windows pip wheels)
            cudnn_bin = os.path.join(cudnn_path, 'bin')
            if os.path.isdir(cudnn_bin): cudnn_path = cudnn_bin
            
            cublas_bin = os.path.join(cublas_path, 'bin')
            if os.path.isdir(cublas_bin): cublas_path = cublas_bin

            # Add to PATH so onnxruntime can find the DLLs
            os.environ['PATH'] = cudnn_path + os.pathsep + cublas_path + os.pathsep + os.environ['PATH']
            
            # Also explicit add for python 3.8+ DLL search mechanism
            if hasattr(os, 'add_dll_directory'):
                os.add_dll_directory(cudnn_path)
                os.add_dll_directory(cublas_path)
                
            print(f"Injecting NVIDIA DLL paths:\n - {cudnn_path}\n - {cublas_path}")
        else:
            print("NVIDIA libs found but no __file__ attribute. Skipping injection.")
    except ImportError:
        print("NVIDIA python libs not found. Relying on system CUDA/CuDNN.")
    except Exception as e:
        print(f"Error injecting DLL paths: {e}")

import io
import cv2
import numpy as np
import insightface
from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response, JSONResponse
from rembg import remove, new_session
from PIL import Image
from typing import Optional
from typing import Optional
import base64
import requests
from tqdm import tqdm



app = FastAPI()

# Enable CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- Global Models ---
REMBG_SESSION = new_session()

FACE_SWAPPER = None
FACE_ANALYSER = None

MODELS_DIR = os.path.join(os.path.dirname(__file__), "models")
INSWAPPER_PATH = os.path.join(MODELS_DIR, "inswapper_128.onnx")

def get_face_analyser():
    global FACE_ANALYSER
    if FACE_ANALYSER is None:
        print("Initializing InsightFace Analyser...")
        # Explicitly try falling back? InsightFace auto-detects.
        # We specify providers to control order.
        providers = ['CUDAExecutionProvider', 'CPUExecutionProvider']
        try:
            FACE_ANALYSER = insightface.app.FaceAnalysis(name='buffalo_l', providers=providers)
            FACE_ANALYSER.prepare(ctx_id=0, det_size=(640, 640))
        except Exception as e:
            print(f"[WARNING] GPU Init failed for Analyser: {e}. Retrying with CPU...")
            FACE_ANALYSER = insightface.app.FaceAnalysis(name='buffalo_l', providers=['CPUExecutionProvider'])
            FACE_ANALYSER.prepare(ctx_id=0, det_size=(640, 640))
    return FACE_ANALYSER

def download_file(url, filename):
    print(f"Downloading {filename}...")
    response = requests.get(url, stream=True)
    total_size_in_bytes = int(response.headers.get('content-length', 0))
    block_size = 1024 # 1 Kibibyte
    progress_bar = tqdm(total=total_size_in_bytes, unit='iB', unit_scale=True)
    with open(filename, 'wb') as file:
        for data in response.iter_content(block_size):
            progress_bar.update(len(data))
            file.write(data)
    progress_bar.close()
    if total_size_in_bytes != 0 and progress_bar.n != total_size_in_bytes:
        print("ERROR, something went wrong")

def get_face_swapper():
    global FACE_SWAPPER
    if FACE_SWAPPER is None:
        if not os.path.exists(INSWAPPER_PATH):
            print(f"inswapper_128.onnx not found. Downloading...")
            os.makedirs(MODELS_DIR, exist_ok=True)
            download_file(
                "https://huggingface.co/ezioruan/inswapper_128.onnx/resolve/main/inswapper_128.onnx",
                INSWAPPER_PATH
            )
            
        print("Initializing Inswapper Model...")
        FACE_SWAPPER = insightface.model_zoo.get_model_file(INSWAPPER_PATH)
    return FACE_SWAPPER

# --- Helper Functions ---

def image_to_base64(img_np):
    _, buffer = cv2.imencode('.png', img_np)
    return base64.b64encode(buffer).decode('utf-8')

def read_image_file(file_bytes) -> Image.Image:
    return Image.open(io.BytesIO(file_bytes))

def read_cv2_image(file_bytes):
    nparr = np.frombuffer(file_bytes, np.uint8)
    return cv2.imdecode(nparr, cv2.IMREAD_COLOR)

# --- Routes ---

@app.get("/health")
def health_check():
    return {"status": "ok", "gpu_available": insightface.runtime.runtime_probe() if hasattr(insightface, 'runtime') else "unknown"}

@app.post("/remove-bg")
async def remove_background(
    file: UploadFile = File(...), 
    mode: str = Form("transparent") # transparent, white, black
):
    try:
        contents = await file.read()
        input_image = Image.open(io.BytesIO(contents))
        
        # Process
        output_image = remove(input_image, session=REMBG_SESSION)
        
        if mode != 'transparent':
            bg_color = (255, 255, 255) if mode == 'white' else (0, 0, 0)
            new_image = Image.new("RGB", output_image.size, bg_color)
            new_image.paste(output_image, (0, 0), output_image)
            output_image = new_image

        # Return as PNG
        img_byte_arr = io.BytesIO()
        output_image.save(img_byte_arr, format='PNG')
        return Response(content=img_byte_arr.getvalue(), media_type="image/png")
        
    except Exception as e:
        print(f"Error in remove-bg: {e}")
        return HTTPException(status_code=500, detail=str(e))

@app.post("/swap-face")
async def swap_face(
    source: UploadFile = File(...),
    target: UploadFile = File(...)
):
    try:
        # Load Images
        source_bytes = await source.read()
        target_bytes = await target.read()
        
        source_img = read_cv2_image(source_bytes)
        target_img = read_cv2_image(target_bytes)

        if source_img is None or target_img is None:
            raise HTTPException(status_code=400, detail="Invalid image data")

        # Initialize Models
        analyser = get_face_analyser()
        swapper = get_face_swapper() # This loads the ONNX model

        # Detect Faces
        source_faces = analyser.get(source_img)
        if not source_faces:
            raise HTTPException(status_code=400, detail="No face detected in source image")
        
        # Sort by size to find largest face (main subject)
        source_faces = sorted(source_faces, key=lambda x: x.bbox[2]*x.bbox[3], reverse=True)
        source_face = source_faces[0]

        target_faces = analyser.get(target_img)
        if not target_faces:
             raise HTTPException(status_code=400, detail="No face detected in target image")

        # Perform Swap
        res_img = target_img.copy()
        
        # Swap all faces in target for now, or just largest? Use logic similar to FaceMingle
        # FaceMingle swaps onto the target face. Let's swap onto all target faces found.
        # Use swapper model directly. Note: insightface model loading varies.
        # If get_model_file returns a path, we load specifically. 
        # Actually standard insightface encoding:
        
        # The 'swapper' from get_model_file returns the actual model object if using library correctly,
        # but locally loaded onnx often needs specific INSwapper class usage.
        # Let's use the explicit Loading method if generic fails. 
        
        # Simple fix: create swapper instance manually if regular get fails or just use it.
        # Assuming standard 'inswapper_128.onnx' usage:
        
        # We need a proper swapper instance. 
        # Since we use `insightface.model_zoo.get_model_file` it might just return path.
        # Let's instantiate explicitly as INSwapper is usually preferred.
        
        if isinstance(swapper, str): # Verify if it returned a path
             try:
                swapper = insightface.model_zoo.get_model(swapper, providers=['CUDAExecutionProvider', 'CPUExecutionProvider'])
             except Exception as e:
                print(f"[WARNING] GPU Init failed for Swapper: {e}. Retrying with CPU...")
                swapper = insightface.model_zoo.get_model(swapper, providers=['CPUExecutionProvider'])

        for face in target_faces:
            res_img = swapper.get(res_img, face, source_face, paste_back=True)

        return JSONResponse({
            "result_image": image_to_base64(res_img)
        })

    except Exception as e:
        import traceback
        traceback.print_exc()
        return HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
