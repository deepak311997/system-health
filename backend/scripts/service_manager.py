# service_manager.py
import os
import sys
import subprocess
import signal
import psutil
import tkinter as tk
from tkinter import ttk, messagebox
import time

class ServiceManager:
    def __init__(self):
        self.root = tk.Tk()
        self.root.title("System Health Services Manager")
        self.root.geometry("600x700")
        
        # Create main frame with scrollbar
        self.main_frame = ttk.Frame(self.root)
        self.main_frame.grid(row=0, column=0, sticky='nsew')
        
        # Configure grid
        self.root.grid_rowconfigure(0, weight=1)
        self.root.grid_columnconfigure(0, weight=1)
		
        self.base_path = 'C:\\Users\\GlobalSafetySecurity\\Desktop\\health_check'
		
		# Create logs directory
        self.logs_dir = os.path.join(self.base_path, "logs")
        if not os.path.exists(self.logs_dir):
            os.makedirs(self.logs_dir)
		
		# Save PID
        if not os.path.exists(f'{self.base_path}\\pids'):
            os.makedirs(f'{self.base_path}\\pids')
        
        self.services = {
			'FastAPI': {
			    'port': '8000',
				'status': tk.StringVar(value="Stopped"),
				'process': None,
				'cmd': [
					f"{self.base_path}\\backend\\env\\Scripts\\python.exe",
					"-m", "uvicorn",
					"app.main:app",
					"--port",
					"8000",
					"--host",
					"0.0.0.0",
					"--workers",
					"4"
				],
				'cwd': f"{self.base_path}\\backend",
				'log_file': os.path.join(self.logs_dir, 'fastapi', f"fastapi_{time.strftime('%Y%m%d')}.log"),
				'pid_file': 'fastapi.pid'
			},
			'Celery Worker': {
				'status': tk.StringVar(value="Stopped"),
				'process': None,
				'cmd': [
					f"{self.base_path}\\backend\\env\\Scripts\\celery.exe",
					"-A", "celery_worker.celery_app",
					"worker",
					"--pool=solo",
					"-l", "info"
				],
				'cwd': f"{self.base_path}\\backend",
				'log_file': os.path.join(self.logs_dir, 'celery', f"worker_{time.strftime('%Y%m%d')}.log"),
				'pid_file': 'celery_worker.pid'
			},
			'Celery Beat': {
				'status': tk.StringVar(value="Stopped"),
				'process': None,
				'cmd': [
					f"{self.base_path}\\backend\\env\\Scripts\\celery.exe",
					"-A", "celery_worker.celery_app",
					"beat",
					"-l", "info"
				],
				'cwd': f"{self.base_path}\\backend",
				'log_file': os.path.join(self.logs_dir, 'celery', f"beat_{time.strftime('%Y%m%d')}.log"),
				'pid_file': 'celery_beat.pid'
			},
			'Frontend': {
			    'port': '3000',
				'status': tk.StringVar(value="Stopped"),
				'process': None,
				'cmd': [
				    f"C:\\Program Files\\nodejs\\npm.cmd",
					"run",
					"dev"
				],
				'cwd': f"{self.base_path}\\frontend",
				'log_file': os.path.join(self.logs_dir, 'frontend', f"frontend_{time.strftime('%Y%m%d')}.log"),
				'pid_file': 'frontend.pid'
			}
		}
		
		# Create individual log directories for each service
        for service in self.services.values():
            log_dir = os.path.dirname(service['log_file'])
            if not os.path.exists(log_dir):
                os.makedirs(log_dir)
        
        self.create_widgets()

    def create_widgets(self):
        style = ttk.Style()
        style.configure('Running.TLabel', foreground='green')
        style.configure('Stopped.TLabel', foreground='red')
        
        # Title
        title_frame = ttk.Frame(self.main_frame)
        title_frame.grid(row=0, column=0, columnspan=4, pady=20)
        ttk.Label(title_frame, text="System Health Services Manager", 
                 font=('Helvetica', 16, 'bold')).pack()

        # Headers
        headers = ['Service', 'Status', 'Port', 'Actions']
        for i, header in enumerate(headers):
            ttk.Label(self.main_frame, text=header, 
                     font=('Helvetica', 11, 'bold')).grid(row=1, column=i, pady=5, padx=10)

        # Service rows
        row = 2
        for service_name, service_data in self.services.items():
            # Service name
            ttk.Label(self.main_frame, text=service_name).grid(row=row, column=0, pady=5, padx=10)
            
            # Status with color
            status_label = ttk.Label(self.main_frame, 
                                   textvariable=service_data['status'],
                                   style='Stopped.TLabel')
            status_label.grid(row=row, column=1, pady=5, padx=10)
            
            # Port
            port = service_data.get('port', 'N/A')
            ttk.Label(self.main_frame, text=port).grid(row=row, column=2, pady=5, padx=10)
            
            # Action buttons
            button_frame = ttk.Frame(self.main_frame)
            button_frame.grid(row=row, column=3, pady=5, padx=10)
            
            ttk.Button(button_frame, text="Start", 
                      command=lambda n=service_name: self.start_service(n)).pack(side=tk.LEFT, padx=2)
            ttk.Button(button_frame, text="Stop", 
                      command=lambda n=service_name: self.stop_service(n)).pack(side=tk.LEFT, padx=2)
            ttk.Button(button_frame, text="Restart", 
                      command=lambda n=service_name: self.restart_service(n)).pack(side=tk.LEFT, padx=2)
            
            row += 1

        # Global controls
        control_frame = ttk.Frame(self.main_frame)
        control_frame.grid(row=row, column=0, columnspan=4, pady=20)
        
        ttk.Button(control_frame, text="Start All", 
                  command=self.start_all_services).pack(side=tk.LEFT, padx=10)
        ttk.Button(control_frame, text="Stop All", 
                  command=self.stop_all_services).pack(side=tk.LEFT, padx=10)
        ttk.Button(control_frame, text="Restart All", 
                  command=self.restart_all_services).pack(side=tk.LEFT, padx=10)

        # Log area
        log_frame = ttk.Frame(self.main_frame)
        log_frame.grid(row=row+1, column=0, columnspan=4, sticky='nsew', pady=10)
        
        # Add scrollbar to log
        scrollbar = ttk.Scrollbar(log_frame)
        scrollbar.pack(side=tk.RIGHT, fill=tk.Y)
        
        self.log_text = tk.Text(log_frame, height=10, width=70, 
                               yscrollcommand=scrollbar.set)
        self.log_text.pack(side=tk.LEFT, fill=tk.BOTH, expand=True)
        scrollbar.config(command=self.log_text.yview)

    def log(self, message):
        timestamp = time.strftime('%Y-%m-%d %H:%M:%S')
        self.log_text.insert(tk.END, f"[{timestamp}] {message}\n")
        self.log_text.see(tk.END)

    def kill_process_tree(self, pid):
        try:
            parent = psutil.Process(pid)
            for child in parent.children(recursive=True):
                try:
                    child.kill()
                except psutil.NoSuchProcess:
                    pass
            parent.kill()
        except psutil.NoSuchProcess:
            pass

    def start_service(self, service_name):
        if self.services[service_name]['status'].get() == "Running":
            self.log(f"{service_name} is already running")
            return

        try:
            # Open log file
            log_path = os.path.join(self.logs_dir, self.services[service_name]['log_file'])
            log_file = open(log_path, 'a')
						
			# Start process without window
            process = subprocess.Popen(
                self.services[service_name]['cmd'],
                cwd=self.services[service_name]['cwd'],
                stdout=log_file,
                stderr=subprocess.STDOUT,
                creationflags=subprocess.CREATE_NO_WINDOW
            )
            self.services[service_name]['process'] = process
            self.services[service_name]['status'].set("Running")
			
            self.log(f"{service_name} process started")
 
            # Update label style to Running
            for widget in self.main_frame.winfo_children():
                if isinstance(widget, ttk.Label) and widget.cget('textvariable') == self.services[service_name]['status']:
                    widget.configure(style='Running.TLabel')
            
            with open(f"{self.base_path}\\pids/{self.services[service_name]['pid_file']}", 'w') as f:
                f.write(str(process.pid))
                
            self.log(f"Started {service_name} (PID: {process.pid})")
            self.log(f"Logs available at: {log_path}")
        except Exception as e:
            self.log(f"Error starting {service_name}: {str(e)}")
            messagebox.showerror("Error", f"Failed to start {service_name}: {str(e)}")

    def stop_service(self, service_name):
        if self.services[service_name]['status'].get() == "Stopped":
            self.log(f"{service_name} is already stopped")
            return

        try:
            if self.services[service_name]['process']:
                pid = self.services[service_name]['process'].pid
                self.kill_process_tree(pid)
                self.services[service_name]['process'] = None
                self.services[service_name]['status'].set("Stopped")
                # Update label style to Stopped
                for widget in self.main_frame.winfo_children():
                    if isinstance(widget, ttk.Label) and widget.cget('textvariable') == self.services[service_name]['status']:
                        widget.configure(style='Stopped.TLabel')
                
                # Remove PID file
                pid_file = f"{self.base_path}\\pids/{self.services[service_name]['pid_file']}"
                if os.path.exists(pid_file):
                    os.remove(pid_file)
                    
                self.log(f"Stopped {service_name} (PID: {pid})")
        except Exception as e:
            self.log(f"Error stopping {service_name}: {str(e)}")
            messagebox.showerror("Error", f"Failed to stop {service_name}: {str(e)}")

    def restart_service(self, service_name):
        self.stop_service(service_name)
        time.sleep(2)  # Wait for service to stop
        self.start_service(service_name)

    def start_all_services(self):
        if not os.path.exists('pids'):
            os.makedirs('pids')
        for service_name in self.services:
            self.start_service(service_name)

    def stop_all_services(self):
        for service_name in reversed(list(self.services.keys())):
            self.stop_service(service_name)

    def restart_all_services(self):
        self.stop_all_services()
        time.sleep(2)  # Wait for services to stop
        self.start_all_services()

    def run(self):
        self.root.protocol("WM_DELETE_WINDOW", self.on_closing)
        self.root.mainloop()

    def on_closing(self):
        if messagebox.askokcancel("Quit", "Do you want to stop all services and quit?"):
            self.stop_all_services()
            self.root.destroy()

if __name__ == '__main__':
    app = ServiceManager()
    app.run()