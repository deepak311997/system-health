@echo off
:: stop_services.bat

echo Stopping all System Health Services...

:: Function to kill process by PID file
:kill_process
if exist "pids\%~1.pid" (
    set /p PID=<"pids\%~1.pid"
    echo Stopping %~1 ^(PID: %PID%^)
    taskkill /F /PID %PID% 2>nul
    del "pids\%~1.pid"
)
goto :eof

:: Stop each service
call :kill_process frontend
call :kill_process celery_beat
call :kill_process celery_worker
call :kill_process fastapi

:: Clean up PID directory if empty
dir /b "pids\*.pid" >nul 2>&1
if errorlevel 1 (
    rmdir "pids"
)

:: Kill any remaining Python processes (optional, uncomment if needed)
:: taskkill /F /IM python.exe /T 2>nul
:: taskkill /F /IM bun.exe /T 2>nul

echo All services have been stopped.
timeout /t 3