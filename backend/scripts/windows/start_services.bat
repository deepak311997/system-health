@echo off
:: start_services.bat

echo Starting System Health Services...

:: Create PID files directory if it doesn't exist
if not exist "pids" mkdir pids

:: Create and activate virtual environment
if not exist "backend\env" (
    echo Creating virtual environment...
    python -m venv backend\env
)

:: Activate virtual environment
echo Activating virtual environment...
call backend\env\Scripts\activate.bat

:: Install Python dependencies
echo Installing Python dependencies...
pip install -r backend\requirements.txt

:: Install frontend dependencies
echo Installing frontend dependencies...
cd frontend
npm install
cd ..

:: Start FastAPI and save PID
start "FastAPI Server" cmd /k "call backend\env\Scripts\activate.bat && cd backend && uvicorn app.main:app --host 0.0.0.0 --port 8000"
for /f "tokens=2" %%a in ('tasklist /fi "windowtitle eq FastAPI Server*" /fo list ^| find "PID:"') do (
    echo %%a > pids\fastapi.pid
)

timeout /t 5

:: Start Celery Worker and save PID
start "Celery Worker" cmd /k "call backend\env\Scripts\activate.bat && cd backend && celery -A celery_worker.celery_app worker --loglevel=info"
for /f "tokens=2" %%a in ('tasklist /fi "windowtitle eq Celery Worker*" /fo list ^| find "PID:"') do (
    echo %%a > pids\celery_worker.pid
)

timeout /t 5

:: Start Celery Beat and save PID
start "Celery Beat" cmd /k "call backend\env\Scripts\activate.bat && cd backend && celery -A celery_worker.celery_app beat --loglevel=info"
for /f "tokens=2" %%a in ('tasklist /fi "windowtitle eq Celery Beat*" /fo list ^| find "PID:"') do (
    echo %%a > pids\celery_beat.pid
)

timeout /t 5

:: Start Frontend and save PID
start "Frontend Server" cmd /k "cd frontend && npm run dev"
for /f "tokens=2" %%a in ('tasklist /fi "windowtitle eq Frontend Server*" /fo list ^| find "PID:"') do (
    echo %%a > pids\frontend.pid
)

echo All services have been started. To stop all services, run stop_services.bat
echo Process IDs have been saved in the pids directory.