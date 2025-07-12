FROM python:3.11-slim

# Set environment variables
ENV PYTHONUNBUFFERED=1
ENV PYTHONDONTWRITEBYTECODE=1

# Install system dependencies
RUN apt-get update && apt-get install -y \
    curl \
    git \
    nodejs \
    npm \
    procps \
    && rm -rf /var/lib/apt/lists/*

# Install uv
RUN pip install uv

# Install claude-code using npm (recommended method)
RUN npm install -g @anthropic-ai/claude-code@latest

RUN curl -fsSL https://cli.github.com/packages/githubcli-archive-keyring.gpg | dd of=/usr/share/keyrings/githubcli-archive-keyring.gpg \
    && chmod go+r /usr/share/keyrings/githubcli-archive-keyring.gpg \
    && echo "deb [arch=$(dpkg --print-architecture) signed-by=/usr/share/keyrings/githubcli-archive-keyring.gpg] https://cli.github.com/packages stable main" | tee /etc/apt/sources.list.d/github-cli.list > /dev/null \
    && apt-get update \
    && apt-get install -y gh

# Install Prefect
RUN pip install prefect

# Set Prefect API URL
ENV PREFECT_API_URL=http://127.0.0.1:4200/api

# Create working directory
WORKDIR /workspace

# Copy start script to workspace
COPY start.sh ./start.sh
RUN chmod +x ./start.sh

# Expose Prefect port
EXPOSE 4200

# Use start script to run Prefect server
CMD ["./start.sh"]
