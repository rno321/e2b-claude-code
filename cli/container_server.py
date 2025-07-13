#!/usr/bin/env python3
"""
Container Server - Runs inside the Docker container
Receives prompts from the host CLI and executes Claude Code
"""

import os
import json
import asyncio
import subprocess
import tempfile
from datetime import datetime
from typing import Optional, Dict, Any, List
from fastapi import FastAPI, HTTPException, WebSocket, WebSocketDisconnect
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
import uvicorn
from fastapi.middleware.cors import CORSMiddleware
import logging

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(title="Claude Container Server", version="1.0.0")

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class PromptRequest(BaseModel):
    prompt: str
    system_prompt: Optional[str] = None
    model: str = "claude-sonnet-4-20250514"
    tools: List[str] = ["Edit", "Write", "MultiEdit", "Read", "Bash"]
    output_format: str = "stream-json"
    verbose: bool = True
    max_tokens: Optional[int] = None
    temperature: Optional[float] = None
    working_directory: str = "/workspace"

class CommandResponse(BaseModel):
    success: bool
    output: str
    error: Optional[str] = None
    timestamp: datetime
    execution_time: float

# Store active connections
active_connections: List[WebSocket] = []

async def manager_connect(websocket: WebSocket):
    await websocket.accept()
    active_connections.append(websocket)

def manager_disconnect(websocket: WebSocket):
    active_connections.remove(websocket)

async def broadcast_message(message: str):
    for connection in active_connections:
        try:
            await connection.send_text(message)
        except:
            pass

@app.get("/")
async def root():
    return {
        "message": "Claude Container Server",
        "version": "1.0.0",
        "status": "running",
        "working_directory": "/workspace"
    }

@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {"status": "healthy", "timestamp": datetime.now()}

@app.get("/status")
async def get_status():
    """Get container status and available tools"""
    
    # Check if claude-code is installed
    try:
        result = subprocess.run(
            ["claude", "--version"], 
            capture_output=True, 
            text=True, 
            timeout=5
        )
        claude_version = result.stdout.strip() if result.returncode == 0 else "Not installed"
    except:
        claude_version = "Not available"
    
    # Check working directory
    workspace_exists = os.path.exists("/workspace")
    workspace_files = []
    if workspace_exists:
        try:
            workspace_files = os.listdir("/workspace")[:10]  # First 10 files
        except:
            workspace_files = []
    
    return {
        "claude_version": claude_version,
        "workspace_exists": workspace_exists,
        "workspace_files": workspace_files,
        "python_version": subprocess.run(
            ["python3", "--version"], 
            capture_output=True, 
            text=True
        ).stdout.strip(),
        "available_tools": ["Edit", "Write", "MultiEdit", "Read", "Bash", "Task", "Glob", "Grep", "LS"],
        "working_directory": "/workspace"
    }

@app.post("/execute")
async def execute_prompt(request: PromptRequest):
    """Execute a prompt using Claude Code"""
    
    start_time = datetime.now()
    
    try:
        # Change to working directory
        os.chdir(request.working_directory)
        
        # Build claude command
        cmd = ["claude"]
        
        # Add system prompt if provided
        if request.system_prompt:
            cmd.extend(["--append-system-prompt", request.system_prompt])
        
        # Add other options
        cmd.extend([
            "--output-format", request.output_format,
            "--model", request.model,
            "--allowedTools", ",".join(request.tools)
        ])
        
        if request.verbose:
            cmd.append("--verbose")
        
        if request.max_tokens:
            cmd.extend(["--max-tokens", str(request.max_tokens)])
        
        if request.temperature:
            cmd.extend(["--temperature", str(request.temperature)])
        
        # Add the prompt
        cmd.append(request.prompt)
        
        logger.info(f"Executing: {' '.join(cmd)}")
        
        # Execute the command
        process = subprocess.Popen(
            cmd,
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            text=True,
            cwd=request.working_directory
        )
        
        # Stream output
        async def generate():
            output_lines = []
            while True:
                line = process.stdout.readline()
                if not line:
                    break
                output_lines.append(line)
                yield f"data: {json.dumps({'type': 'output', 'content': line})}\n\n"
            
            # Wait for process to complete
            return_code = process.wait()
            
            end_time = datetime.now()
            execution_time = (end_time - start_time).total_seconds()
            
            # Send completion message
            yield f"data: {json.dumps({'type': 'complete', 'return_code': return_code, 'execution_time': execution_time})}\n\n"
        
        return StreamingResponse(
            generate(),
            media_type="text/plain",
            headers={
                "Cache-Control": "no-cache",
                "Connection": "keep-alive",
            }
        )
        
    except Exception as e:
        end_time = datetime.now()
        execution_time = (end_time - start_time).total_seconds()
        
        logger.error(f"Error executing prompt: {e}")
        raise HTTPException(
            status_code=500,
            detail=f"Error executing prompt: {str(e)}"
        )

@app.post("/execute-sync")
async def execute_prompt_sync(request: PromptRequest):
    """Execute a prompt synchronously and return complete result"""
    
    start_time = datetime.now()
    
    try:
        # Change to working directory
        os.chdir(request.working_directory)
        
        # Build claude command
        cmd = ["claude"]
        
        # Add system prompt if provided
        if request.system_prompt:
            cmd.extend(["--append-system-prompt", request.system_prompt])
        
        # Add other options
        cmd.extend([
            "--output-format", "text",  # Force text for sync
            "--model", request.model,
            "--allowedTools", ",".join(request.tools)
        ])
        
        if request.verbose:
            cmd.append("--verbose")
        
        # Add the prompt
        cmd.append(request.prompt)
        
        logger.info(f"Executing sync: {' '.join(cmd)}")
        
        # Execute the command
        result = subprocess.run(
            cmd,
            capture_output=True,
            text=True,
            cwd=request.working_directory,
            timeout=300  # 5 minute timeout
        )
        
        end_time = datetime.now()
        execution_time = (end_time - start_time).total_seconds()
        
        return CommandResponse(
            success=result.returncode == 0,
            output=result.stdout,
            error=result.stderr if result.stderr else None,
            timestamp=end_time,
            execution_time=execution_time
        )
        
    except subprocess.TimeoutExpired:
        raise HTTPException(status_code=408, detail="Command timed out")
    except Exception as e:
        end_time = datetime.now()
        execution_time = (end_time - start_time).total_seconds()
        
        logger.error(f"Error executing sync prompt: {e}")
        return CommandResponse(
            success=False,
            output="",
            error=str(e),
            timestamp=end_time,
            execution_time=execution_time
        )

@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    """WebSocket endpoint for real-time communication"""
    await manager_connect(websocket)
    try:
        while True:
            # Receive message from client
            data = await websocket.receive_text()
            message = json.loads(data)
            
            if message.get("type") == "prompt":
                # Execute prompt
                request = PromptRequest(**message.get("data", {}))
                
                # Change to working directory
                os.chdir(request.working_directory)
                
                # Build command
                cmd = ["claude"]
                if request.system_prompt:
                    cmd.extend(["--append-system-prompt", request.system_prompt])
                
                cmd.extend([
                    "--output-format", request.output_format,
                    "--model", request.model,
                    "--allowedTools", ",".join(request.tools)
                ])
                
                if request.verbose:
                    cmd.append("--verbose")
                
                cmd.append(request.prompt)
                
                # Execute and stream results
                process = subprocess.Popen(
                    cmd,
                    stdout=subprocess.PIPE,
                    stderr=subprocess.STDOUT,
                    text=True,
                    cwd=request.working_directory
                )
                
                while True:
                    line = process.stdout.readline()
                    if not line:
                        break
                    await websocket.send_text(json.dumps({
                        "type": "output",
                        "content": line
                    }))
                
                return_code = process.wait()
                await websocket.send_text(json.dumps({
                    "type": "complete",
                    "return_code": return_code
                }))
                
    except WebSocketDisconnect:
        manager_disconnect(websocket)

@app.get("/files")
async def list_files(path: str = "/workspace"):
    """List files in the workspace"""
    try:
        if not os.path.exists(path):
            raise HTTPException(status_code=404, detail="Path not found")
        
        files = []
        for item in os.listdir(path):
            item_path = os.path.join(path, item)
            files.append({
                "name": item,
                "path": item_path,
                "is_directory": os.path.isdir(item_path),
                "size": os.path.getsize(item_path) if os.path.isfile(item_path) else None,
                "modified": datetime.fromtimestamp(os.path.getmtime(item_path)).isoformat()
            })
        
        return {"files": files, "path": path}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    print("🚀 Starting Claude Container Server...")
    print("📡 Server will be available at http://localhost:8001")
    print("🔗 WebSocket endpoint: ws://localhost:8001/ws")
    print("📁 Working directory: /workspace")
    
    uvicorn.run(
        app,
        host="0.0.0.0",
        port=8001,
        log_level="info",
        access_log=True
    ) 