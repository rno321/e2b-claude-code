#!/usr/bin/env -S uv run
# /// script
# requires-python = ">=3.8"
# dependencies = [
#     "click>=8.0.0",
#     "requests>=2.25.0",
#     "websockets>=10.0.0",
# ]
# ///
"""
Claude CLI Client - Runs on the host machine
Sends prompts to Claude Code running in the container
"""

import os
import sys
import json
import click
import asyncio
import requests
import websockets
import signal
from typing import Optional, List, Dict, Any
from datetime import datetime
import time

# Configure signal handling for graceful shutdown
def signal_handler(signum, frame):
    print("\n\nGracefully shutting down...")
    sys.exit(0)

signal.signal(signal.SIGINT, signal_handler)
signal.signal(signal.SIGTERM, signal_handler)

class ContainerClient:
    def __init__(self, host: str = "localhost", port: int = 8001):
        self.base_url = f"http://{host}:{port}"
        self.ws_url = f"ws://{host}:{port}/ws"
        
    def check_connection(self) -> bool:
        """Check if container server is running"""
        try:
            response = requests.get(f"{self.base_url}/health", timeout=5)
            return response.status_code == 200
        except:
            return False
    
    def get_status(self) -> Dict[str, Any]:
        """Get container status"""
        try:
            response = requests.get(f"{self.base_url}/status", timeout=10)
            return response.json() if response.status_code == 200 else {}
        except:
            return {}
    
    def execute_streaming(self, prompt: str, system_prompt: Optional[str] = None,
                         model: str = "claude-sonnet-4-20250514", 
                         tools: Optional[List[str]] = None, verbose: bool = True,
                         working_directory: str = "/workspace") -> None:
        """Execute prompt with streaming response"""
        
        if tools is None:
            tools = ["Edit", "Write", "MultiEdit", "Read", "Bash"]
        
        payload = {
            "prompt": prompt,
            "system_prompt": system_prompt,
            "model": model,
            "tools": tools,
            "output_format": "stream-json",
            "verbose": verbose,
            "working_directory": working_directory
        }
        
        try:
            print(f"\n🤖 Claude Code (in container):")
            print("-" * 50)
            
            response = requests.post(
                f"{self.base_url}/execute",
                json=payload,
                stream=True,
                timeout=300
            )
            
            if response.status_code != 200:
                print(f"❌ Error: {response.status_code} - {response.text}")
                return
            
            for line in response.iter_lines():
                if line:
                    line_str = line.decode('utf-8')
                    if line_str.startswith('data: '):
                        try:
                            data = json.loads(line_str[6:])
                            if data.get('type') == 'output':
                                print(data.get('content', ''), end='')
                            elif data.get('type') == 'complete':
                                print(f"\n{'-' * 50}")
                                print(f"✅ Completed in {data.get('execution_time', 0):.2f}s")
                                break
                        except json.JSONDecodeError:
                            continue
                            
        except requests.exceptions.Timeout:
            print("❌ Request timed out")
        except requests.exceptions.ConnectionError:
            print("❌ Could not connect to container. Is it running?")
        except Exception as e:
            print(f"❌ Error: {e}")
    
    def execute_sync(self, prompt: str, system_prompt: Optional[str] = None,
                    model: str = "claude-sonnet-4-20250514", 
                    tools: Optional[List[str]] = None, verbose: bool = True,
                    working_directory: str = "/workspace") -> Dict[str, Any]:
        """Execute prompt synchronously"""
        
        if tools is None:
            tools = ["Edit", "Write", "MultiEdit", "Read", "Bash"]
        
        payload = {
            "prompt": prompt,
            "system_prompt": system_prompt,
            "model": model,
            "tools": tools,
            "output_format": "text",
            "verbose": verbose,
            "working_directory": working_directory
        }
        
        try:
            response = requests.post(
                f"{self.base_url}/execute-sync",
                json=payload,
                timeout=300
            )
            
            if response.status_code == 200:
                return response.json()
            else:
                return {
                    "success": False,
                    "error": f"HTTP {response.status_code}: {response.text}",
                    "output": ""
                }
                
        except requests.exceptions.Timeout:
            return {"success": False, "error": "Request timed out", "output": ""}
        except requests.exceptions.ConnectionError:
            return {"success": False, "error": "Could not connect to container", "output": ""}
        except Exception as e:
            return {"success": False, "error": str(e), "output": ""}
    
    def list_files(self, path: str = "/workspace") -> Dict[str, Any]:
        """List files in the container workspace"""
        try:
            response = requests.get(f"{self.base_url}/files", params={"path": path})
            return response.json() if response.status_code == 200 else {}
        except:
            return {}

@click.group()
@click.version_option(version="1.0.0")
def cli():
    """Claude CLI - Send prompts to Claude Code running in container"""
    pass

@cli.command()
@click.argument('prompt', required=False)
@click.option('--host', default='localhost', help='Container host')
@click.option('--port', default=8001, help='Container port')
@click.option('--model', '-m', default="claude-sonnet-4-20250514", help='Claude model to use')
@click.option('--system', '-s', help='System prompt')
@click.option('--tools', '-t', help='Comma-separated list of tools')
@click.option('--verbose/--no-verbose', default=True, help='Verbose output')
@click.option('--interactive', '-i', is_flag=True, help='Interactive mode')
@click.option('--sync', is_flag=True, help='Synchronous execution')
@click.option('--file', '-f', help='Read prompt from file')
@click.option('--output', '-o', help='Save output to file')
@click.option('--working-dir', '-w', default='/workspace', help='Working directory in container')
def ask(prompt, host, port, model, system, tools, verbose, interactive, sync, file, output, working_dir):
    """Send a prompt to Claude Code in the container"""
    
    client = ContainerClient(host, port)
    
    # Check connection
    if not client.check_connection():
        click.echo(f"❌ Cannot connect to container at {host}:{port}")
        click.echo("   Make sure the container is running and the server is started")
        click.echo("   Try: docker-compose up")
        sys.exit(1)
    
    # Parse tools
    tool_list: Optional[List[str]] = None
    if tools:
        tool_list = [t.strip() for t in tools.split(',')]
    
    # Read prompt from file if specified
    if file:
        try:
            with open(file, 'r') as f:
                prompt = f.read().strip()
        except Exception as e:
            click.echo(f"❌ Error reading file: {e}")
            sys.exit(1)
    
    # Interactive mode
    if interactive:
        click.echo("🚀 Claude CLI Interactive Mode (Container)")
        click.echo("Type 'exit' to quit, 'status' for container status, 'files' to list files")
        click.echo("=" * 60)
        
        while True:
            try:
                user_input = input("\n👤 You: ").strip()
                
                if user_input.lower() == 'exit':
                    click.echo("👋 Goodbye!")
                    break
                elif user_input.lower() == 'status':
                    status = client.get_status()
                    click.echo(f"📋 Container Status:")
                    for key, value in status.items():
                        click.echo(f"  {key}: {value}")
                    continue
                elif user_input.lower() == 'files':
                    files = client.list_files()
                    click.echo(f"📁 Files in {files.get('path', '/workspace')}:")
                    for file_info in files.get('files', []):
                        icon = "📁" if file_info['is_directory'] else "📄"
                        click.echo(f"  {icon} {file_info['name']}")
                    continue
                elif not user_input:
                    continue
                
                if sync:
                    result = client.execute_sync(user_input, system, model, tool_list, verbose, working_dir)
                    if result['success']:
                        click.echo(f"\n🤖 Claude Code:")
                        click.echo("-" * 50)
                        click.echo(result['output'])
                        click.echo("-" * 50)
                    else:
                        click.echo(f"❌ Error: {result.get('error', 'Unknown error')}")
                else:
                    client.execute_streaming(user_input, system, model, tool_list, verbose, working_dir)
                
                if output:
                    # Save to file if specified
                    pass
                    
            except KeyboardInterrupt:
                click.echo("\n👋 Goodbye!")
                break
            except EOFError:
                click.echo("\n👋 Goodbye!")
                break
    
    # Single prompt mode
    else:
        if not prompt:
            click.echo("❌ Error: No prompt provided. Use --interactive for interactive mode.")
            sys.exit(1)
        
        click.echo(f"👤 You: {prompt}")
        
        if sync:
            result = client.execute_sync(prompt, system, model, tool_list, verbose, working_dir)
            if result['success']:
                click.echo(f"\n🤖 Claude Code:")
                click.echo("-" * 50)
                click.echo(result['output'])
                click.echo("-" * 50)
                click.echo(f"✅ Completed in {result.get('execution_time', 0):.2f}s")
            else:
                click.echo(f"❌ Error: {result.get('error', 'Unknown error')}")
        else:
            client.execute_streaming(prompt, system, model, tool_list, verbose, working_dir)

@cli.command()
@click.option('--host', default='localhost', help='Container host')
@click.option('--port', default=8001, help='Container port')
def status(host, port):
    """Check container status"""
    client = ContainerClient(host, port)
    
    if not client.check_connection():
        click.echo(f"❌ Cannot connect to container at {host}:{port}")
        sys.exit(1)
    
    status_info = client.get_status()
    click.echo("📋 Container Status:")
    click.echo("=" * 30)
    for key, value in status_info.items():
        click.echo(f"  {key}: {value}")

@cli.command()
@click.option('--host', default='localhost', help='Container host')
@click.option('--port', default=8001, help='Container port')
@click.option('--path', default='/workspace', help='Path to list')
def files(host, port, path):
    """List files in container workspace"""
    client = ContainerClient(host, port)
    
    if not client.check_connection():
        click.echo(f"❌ Cannot connect to container at {host}:{port}")
        sys.exit(1)
    
    files_info = client.list_files(path)
    click.echo(f"📁 Files in {files_info.get('path', path)}:")
    click.echo("=" * 40)
    
    for file_info in files_info.get('files', []):
        icon = "📁" if file_info['is_directory'] else "📄"
        size = f" ({file_info['size']} bytes)" if file_info['size'] is not None else ""
        click.echo(f"  {icon} {file_info['name']}{size}")

@cli.command()
@click.argument('prompt')
@click.option('--host', default='localhost', help='Container host')
@click.option('--port', default=8001, help='Container port')
@click.option('--model', '-m', default="claude-sonnet-4-20250514", help='Claude model to use')
@click.option('--output', '-o', help='Output file')
@click.option('--working-dir', '-w', default='/workspace', help='Working directory in container')
def code(prompt, host, port, model, output, working_dir):
    """Generate code using Claude Code in container"""
    client = ContainerClient(host, port)
    
    if not client.check_connection():
        click.echo(f"❌ Cannot connect to container at {host}:{port}")
        sys.exit(1)
    
    system_prompt = """You are an expert programmer. When asked to write code:
1. Provide clean, well-commented code
2. Include error handling where appropriate
3. Follow best practices for the language
4. Explain your approach briefly
5. Provide usage examples if helpful"""
    
    click.echo(f"👤 You: {prompt}")
    client.execute_streaming(prompt, system_prompt, model, None, True, working_dir)
    
    if output:
        click.echo(f"\n💡 Tip: Use the container's file system to save code")
        click.echo(f"   The code should be saved in {working_dir}")

if __name__ == '__main__':
    cli() 