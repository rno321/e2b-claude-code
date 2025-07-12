FROM e2bdev/code-interpreter:latest

# Set environment variables
ENV PYTHONUNBUFFERED=1
ENV PYTHONDONTWRITEBYTECODE=1

# Install system dependencies
RUN apt-get update && apt-get install -y \
    curl \
    git \
    && rm -rf /var/lib/apt/lists/*

# Install uv
RUN pip install uv

# Install claude-code using npm (recommended method)
RUN npm install -g @anthropic-ai/claude-code

# Create working directory
WORKDIR /workspace
