#!/usr/bin/env -S uv run
# /// script
# requires-python = ">=3.8"
# dependencies = [
#     "click>=8.0.0",
# ]
# ///
"""
Claude CLI Client - Runs on the host machine
Executes Claude Code commands directly in the container via docker exec
"""

import os
import sys
import json
import click
import subprocess
import signal
import shlex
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
    def __init__(self, container_name: str = "claude-prefect-sandbox"):
        self.container_name = container_name
        
    def check_connection(self) -> bool:
        """Check if container is running"""
        try:
            result = subprocess.run(
                ["docker", "ps", "--filter", f"name={self.container_name}", "--format", "{{.Names}}"],
                capture_output=True,
                text=True,
                timeout=5
            )
            return self.container_name in result.stdout
        except:
            return False
    
    def get_status(self) -> Dict[str, Any]:
        """Get container status"""
        try:
            # Get container info
            result = subprocess.run(
                ["docker", "inspect", self.container_name],
                capture_output=True,
                text=True,
                timeout=10
            )
            
            if result.returncode == 0:
                info = json.loads(result.stdout)[0]
                state = info['State']
                
                # Check Claude Code version
                claude_result = subprocess.run(
                    ["docker", "exec", self.container_name, "claude", "--version"],
                    capture_output=True,
                    text=True,
                    timeout=5
                )
                claude_version = claude_result.stdout.strip() if claude_result.returncode == 0 else "Not available"
                
                return {
                    "container_name": self.container_name,
                    "status": state.get('Status', 'unknown'),
                    "running": state.get('Running', False),
                    "started_at": state.get('StartedAt', 'unknown'),
                    "claude_version": claude_version,
                    "working_directory": "/workspace"
                }
            else:
                return {"error": "Container not found"}
        except Exception as e:
            return {"error": str(e)}
    
    def execute_claude_command(self, prompt: str, system_prompt: Optional[str] = None,
                             model: str = "claude-sonnet-4-20250514", 
                             tools: Optional[List[str]] = None, 
                             output_format: str = "stream-json",
                             verbose: bool = True,
                             working_directory: str = "/workspace",
                             programmatic: bool = False,
                             continue_conversation: bool = False) -> int:
        """Execute claude command in container and stream output"""
        
        if tools is None:
            tools = ["Edit", "Write", "MultiEdit", "Read", "Bash"]
        
        # Build claude command
        claude_cmd = ["claude"]
        
        # Add programmatic flag if specified
        if programmatic:
            claude_cmd.append("-p")
        
        # Add continue flag if specified
        if continue_conversation:
            claude_cmd.append("--continue")
        
        # Add options
        if system_prompt:
            claude_cmd.extend(["--append-system-prompt", system_prompt])
        
        claude_cmd.extend([
            "--output-format", output_format,
            "--model", model,
            "--allowedTools", ",".join(tools)
        ])
        
        if verbose:
            claude_cmd.append("--verbose")
        
        # Add the prompt (properly escaped)
        claude_cmd.append(prompt)
        
        # Build docker exec command
        docker_cmd = ["docker", "exec"]
        
        # Add interactive flags only if not in programmatic mode
        if not programmatic:
            docker_cmd.extend(["-it"])  # Interactive TTY
        
        docker_cmd.extend([
            "-w", working_directory,  # Set working directory
            self.container_name
        ] + claude_cmd)
        
        try:
            print(f"🤖 Executing Claude Code in container:")
            print(f"   {' '.join(claude_cmd)}")
            print("-" * 60)
            
            # Execute command with real-time output
            process = subprocess.Popen(
                docker_cmd,
                stdout=subprocess.PIPE,
                stderr=subprocess.STDOUT,
                text=True,
                bufsize=1,  # Line buffered
                universal_newlines=True
            )
            
            # Stream output in real-time
            while True:
                output = process.stdout.readline()
                if output == '' and process.poll() is not None:
                    break
                if output:
                    print(output, end='')
            
            # Wait for process to complete and get return code
            return_code = process.wait()
            
            print("-" * 60)
            if return_code == 0:
                print("✅ Command completed successfully")
            else:
                print(f"❌ Command failed with exit code {return_code}")
            
            return return_code
            
        except KeyboardInterrupt:
            print("\n⚠️  Command interrupted by user")
            try:
                process.terminate()
                process.wait(timeout=5)
            except:
                process.kill()
            return 130  # Standard exit code for SIGINT
        except Exception as e:
            print(f"❌ Error executing command: {e}")
            return 1
    
    def list_files(self, path: str = "/workspace", programmatic: bool = False) -> Dict[str, Any]:
        """List files in the container workspace"""
        try:
            docker_cmd = ["docker", "exec"]
            if not programmatic:
                docker_cmd.extend(["-it"])
            docker_cmd.extend([self.container_name, "ls", "-la", path])
            
            result = subprocess.run(
                docker_cmd,
                capture_output=True,
                text=True,
                timeout=10
            )
            
            if result.returncode == 0:
                return {
                    "path": path,
                    "output": result.stdout,
                    "success": True
                }
            else:
                return {
                    "path": path,
                    "error": result.stderr,
                    "success": False
                }
        except Exception as e:
            return {"error": str(e), "success": False}

    def execute_command(self, command: List[str], working_directory: str = "/workspace", 
                       programmatic: bool = False) -> int:
        """Execute arbitrary command in container"""
        docker_cmd = ["docker", "exec"]
        
        # Add interactive flags only if not in programmatic mode
        if not programmatic:
            docker_cmd.extend(["-it"])
        
        docker_cmd.extend([
            "-w", working_directory,
            self.container_name
        ] + command)
        
        try:
            result = subprocess.run(docker_cmd)
            return result.returncode
        except KeyboardInterrupt:
            return 130
        except Exception:
            return 1

@click.group()
@click.version_option(version="1.0.0")
def cli():
    """Claude CLI - Execute Claude Code commands in container via docker exec"""
    pass

@cli.command()
@click.argument('prompt', required=False)
@click.option('--container', default='claude-prefect-sandbox', help='Container name')
@click.option('--model', '-m', default="claude-sonnet-4-20250514", help='Claude model to use')
@click.option('--system', '-s', help='System prompt')
@click.option('--tools', '-t', help='Comma-separated list of tools')
@click.option('--output-format', default='stream-json', 
              type=click.Choice(['stream-json', 'text', 'json']),
              help='Output format')
@click.option('--verbose/--no-verbose', default=True, help='Verbose output')
@click.option('--programmatic', '-p', is_flag=True, help='Non-interactive/programmatic mode')
@click.option('--interactive', '-i', is_flag=True, help='Interactive mode')
@click.option('--file', '-f', help='Read prompt from file')
@click.option('--working-dir', '-w', default='/workspace', help='Working directory in container')
@click.option('--continue', 'continue_conv', is_flag=True, help='Continue previous conversation')
def ask(prompt, container, model, system, tools, output_format, verbose, programmatic, interactive, file, working_dir, continue_conv):
    """Send a prompt to Claude Code in the container"""
    
    client = ContainerClient(container)
    
    # Check connection
    if not client.check_connection():
        click.echo(f"❌ Container '{container}' is not running")
        click.echo("   Start it with: docker-compose up -d")
        click.echo("   Or check the container name with: docker ps")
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
        click.echo("🚀 Claude CLI Interactive Mode (Docker Exec)")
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
                    files = client.list_files(programmatic=programmatic)
                    if files.get('success'):
                        click.echo(f"📁 Files in {files.get('path', '/workspace')}:")
                        click.echo(files.get('output', ''))
                    else:
                        click.echo(f"❌ Error: {files.get('error', 'Unknown error')}")
                    continue
                elif not user_input:
                    continue
                
                # Execute claude command
                client.execute_claude_command(
                    user_input, system, model, tool_list, 
                    output_format, verbose, working_dir, programmatic, continue_conv
                )
                    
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
        
        # Execute claude command
        exit_code = client.execute_claude_command(
            prompt, system, model, tool_list, 
            output_format, verbose, working_dir, programmatic, continue_conv
        )
        
        sys.exit(exit_code)

@cli.command()
@click.option('--container', default='claude-prefect-sandbox', help='Container name')
def status(container):
    """Check container status"""
    client = ContainerClient(container)
    
    if not client.check_connection():
        click.echo(f"❌ Container '{container}' is not running")
        sys.exit(1)
    
    status_info = client.get_status()
    click.echo("📋 Container Status:")
    click.echo("=" * 30)
    for key, value in status_info.items():
        click.echo(f"  {key}: {value}")

@cli.command()
@click.option('--container', default='claude-prefect-sandbox', help='Container name')
@click.option('--path', default='/workspace', help='Path to list')
@click.option('--programmatic', '-p', is_flag=True, help='Non-interactive mode')
def files(container, path, programmatic):
    """List files in container workspace"""
    client = ContainerClient(container)
    
    if not client.check_connection():
        click.echo(f"❌ Container '{container}' is not running")
        sys.exit(1)
    
    files_info = client.list_files(path, programmatic)
    if files_info.get('success'):
        click.echo(f"📁 Files in {files_info.get('path', path)}:")
        click.echo("=" * 40)
        click.echo(files_info.get('output', ''))
    else:
        click.echo(f"❌ Error: {files_info.get('error', 'Unknown error')}")

@cli.command()
@click.argument('prompt')
@click.option('--container', default='claude-prefect-sandbox', help='Container name')
@click.option('--model', '-m', default="claude-sonnet-4-20250514", help='Claude model to use')
@click.option('--working-dir', '-w', default='/workspace', help='Working directory in container')
@click.option('--programmatic', '-p', is_flag=True, help='Non-interactive mode')
@click.option('--continue', 'continue_conv', is_flag=True, help='Continue previous conversation')
def code(prompt, container, model, working_dir, programmatic, continue_conv):
    """Generate code using Claude Code in container"""
    client = ContainerClient(container)
    
    if not client.check_connection():
        click.echo(f"❌ Container '{container}' is not running")
        sys.exit(1)
    
    system_prompt = "You are an expert programmer. When asked to write code: 1. Provide clean, well-commented code 2. Include error handling where appropriate 3. Follow best practices for the language 4. Explain your approach briefly 5. Provide usage examples if helpful"
    
    click.echo(f"👤 You: {prompt}")
    exit_code = client.execute_claude_command(
        prompt, system_prompt, model, None, "text", True, working_dir, programmatic, continue_conv
    )
    
    sys.exit(exit_code)

@cli.command()
@click.argument('command', nargs=-1, required=True)
@click.option('--container', default='claude-prefect-sandbox', help='Container name')
@click.option('--working-dir', '-w', default='/workspace', help='Working directory in container')
@click.option('--programmatic', '-p', is_flag=True, help='Non-interactive mode')
def exec(command, container, working_dir, programmatic):
    """Execute arbitrary command in container"""
    client = ContainerClient(container)
    
    if not client.check_connection():
        click.echo(f"❌ Container '{container}' is not running")
        sys.exit(1)
    
    try:
        click.echo(f"🔧 Executing: {' '.join(command)}")
        click.echo("-" * 40)
        
        # Execute command with real-time output
        exit_code = client.execute_command(list(command), working_dir, programmatic)
        sys.exit(exit_code)
        
    except KeyboardInterrupt:
        click.echo("\n⚠️  Command interrupted by user")
        sys.exit(130)
    except Exception as e:
        click.echo(f"❌ Error executing command: {e}")
        sys.exit(1)

if __name__ == '__main__':
    cli() 