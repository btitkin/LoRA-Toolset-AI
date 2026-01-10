@echo off
echo Starting LoRA Toolset AI Backend...
cd backend
python -m uvicorn server:app --reload --host 0.0.0.0 --port 8000
pause
