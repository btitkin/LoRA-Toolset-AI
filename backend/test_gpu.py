
import os
import sys

print("------------------------------------------------")
print("STARTING GPU VERIFICATION TEST")
print("------------------------------------------------")

try:
    print("1. Testing DLL Injection...")
    import nvidia.cudnn
    import nvidia.cublas
    cudnn_path = list(nvidia.cudnn.__path__)[0] if getattr(nvidia.cudnn, '__path__', None) else None
    cublas_path = list(nvidia.cublas.__path__)[0] if getattr(nvidia.cublas, '__path__', None) else None
    
    if cudnn_path and cublas_path:
        # Check for 'bin' subdirectory
        cudnn_bin = os.path.join(cudnn_path, 'bin')
        if os.path.isdir(cudnn_bin): cudnn_path = cudnn_bin
        
        cublas_bin = os.path.join(cublas_path, 'bin')
        if os.path.isdir(cublas_bin): cublas_path = cublas_bin

        os.environ['PATH'] = cudnn_path + os.pathsep + cublas_path + os.pathsep + os.environ['PATH']
        if hasattr(os, 'add_dll_directory'):
            os.add_dll_directory(cudnn_path)
            os.add_dll_directory(cublas_path)
        print("   DLL Injection Successful")
        print(f"   Injected: {cudnn_path}")
    else:
        print("   WARNING: NVIDIA libs found but __file__ missing. Skipping injection.")
except ImportError:
    print("   FAIL: nvidia-cudnn-cu12 or nvidia-cublas-cu12 module not found!")
    print("   Cannot proceed with DLL injection.")
except Exception as e:
    print(f"   FAIL: Error during injection: {e}")

print("------------------------------------------------")
print("2. Importing Libraries...")
try:
    import onnxruntime
    print(f"   ONNX Runtime Version: {onnxruntime.__version__}")
    print(f"   Available Providers: {onnxruntime.get_available_providers()}")
    
    if 'CUDAExecutionProvider' in onnxruntime.get_available_providers():
        print("   SUCCESS: CUDA Provider Detected!")
    else:
        print("   WARNING: CUDA Provider NOT detected in get_available_providers()")
        print("            Use simple install-cpu.bat if you don't have a GPU.")

except ImportError as e:
    print(f"   FAIL: Could not import onnxruntime: {e}")
except Exception as e:
    print(f"   FAIL: Error checking providers: {e}")

print("------------------------------------------------")
print("3. Testing InsightFace Initialization (Simulated)...")
try:
    import insightface
    print("   InsightFace imported.")
    # Attempting to load a simple model or just checking if it crashes on init
    # We won't load the full model to save time/bandwidth, but importing it is the main test for DLLs
    print("   SUCCESS: InsightFace import didn't crash.")
except Exception as e:
    print(f"   FAIL: InsightFace crashed: {e}")

print("------------------------------------------------")
print("TEST COMPLETE")
