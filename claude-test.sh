#!/bin/bash

# Test Claude CLI with a complete command including the prompt
claude -p \
  --append-system-prompt "you're an expert coding agent." \
  --output-format stream-json \
  --verbose \
  --allowedTools "Edit,Write,MultiEdit,Read,Bash" \
  --model claude-sonnet-4-20250514 \
  "deploy the simple_workflow.py to prefect cloud, modify the script as needed. add deployment details to the script. also add dependencies to the script using pep723 format. before deploying to prefect cloud, push to github and use the remote repo for the deployment."