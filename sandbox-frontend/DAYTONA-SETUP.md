# Daytona Custom Docker Image Setup

This guide explains how to build and use a custom Docker image with Daytona sandboxes.

## 1. Build Your Custom Docker Image

The project includes a `Dockerfile` that creates a custom image with:
- Python 3.11
- Node.js and npm
- Claude CLI (@anthropic-ai/claude-code)
- GitHub CLI (gh)
- Prefect
- Various system utilities

### Build the image:

```bash
# Build the image locally
docker build -t your-docker-username/claude-prefect-sandbox:latest .

# Push to Docker Hub (or your preferred registry)
docker push your-docker-username/claude-prefect-sandbox:latest
```

### Alternative: Use GitHub Container Registry

```bash
# Build and tag for GitHub Container Registry
docker build -t ghcr.io/your-username/claude-prefect-sandbox:latest .

# Push to GitHub Container Registry
docker push ghcr.io/your-username/claude-prefect-sandbox:latest
```

## 2. Configure Environment Variables

Copy `.env.example` to `.env` and update the Daytona configuration:

```bash
cp .env.example .env
```

Update these key variables in your `.env` file:

```env
# === Daytona Configuration ===
DAYTONA_API_KEY=your-daytona-api-key-here
DAYTONA_DOCKER_IMAGE=your-docker-username/claude-prefect-sandbox:latest

# Optional resource configuration
DAYTONA_CPU=2
DAYTONA_MEMORY=2GiB
DAYTONA_DISK=10GiB
DAYTONA_AUTO_STOP=0  # 0 = no auto-stop, or specify minutes

# === Other required variables ===
ANTHROPIC_API_KEY=your-anthropic-api-key-here
GITHUB_PAT=your_github_token_here
# ... other variables as needed
```

## 3. Run the Daytona Script

```bash
cd sandbox-frontend
npx tsx simple-daytona-sandbox.ts
```

The script will:
1. ✅ Try to reuse an existing sandbox if available
2. 🆕 Create a new sandbox using your custom Docker image if needed
3. 🔧 Pass environment variables to the sandbox
4. 🚀 Run the startup script inside the sandbox
5. 📁 Execute a test command (`ls -la`)
6. 💾 Save the sandbox ID for future reuse

## 4. Customizing the Docker Image

To customize the image for your specific needs:

1. **Edit the Dockerfile** to add/remove packages:
   ```dockerfile
   # Add your custom tools
   RUN pip install your-python-package
   RUN npm install -g your-npm-package
   ```

2. **Rebuild and push**:
   ```bash
   docker build -t your-docker-username/your-custom-image:latest .
   docker push your-docker-username/your-custom-image:latest
   ```

3. **Update your environment variable**:
   ```env
   DAYTONA_DOCKER_IMAGE=your-docker-username/your-custom-image:latest
   ```

## 5. Resource Configuration

You can customize sandbox resources through environment variables:

- `DAYTONA_CPU`: Number of CPU cores (e.g., `2`)
- `DAYTONA_MEMORY`: Memory allocation (e.g., `2GiB`, `4GiB`)
- `DAYTONA_DISK`: Disk space (e.g., `10GiB`, `20GiB`)
- `DAYTONA_AUTO_STOP`: Auto-stop timeout in minutes (`0` = no auto-stop)

## 6. Managing Sandboxes

The script automatically:
- 💾 Saves sandbox IDs to `.daytona-sandbox-id.txt`
- ♻️  Reuses existing sandboxes when available
- 🔄 Starts stopped sandboxes automatically
- 🌐 Keeps sandboxes running after script completion

To manually clean up:
```bash
# Remove the saved sandbox ID to force creation of a new sandbox
rm sandbox-frontend/.daytona-sandbox-id.txt
```

## 7. Troubleshooting

### Common Issues:

1. **"Image not found" error**: Make sure your image is pushed to a public registry or Daytona has access to your private registry.

2. **"API key invalid"**: Verify your `DAYTONA_API_KEY` is correct.

3. **Resource allocation errors**: Reduce `DAYTONA_CPU`, `DAYTONA_MEMORY`, or `DAYTONA_DISK` values.

4. **Startup script fails**: Check that your environment variables (especially `GITHUB_PAT`, `ANTHROPIC_API_KEY`) are properly set.

### Debug Mode:

The script provides detailed logging. Look for these indicators:
- 🐳 Docker image being used
- 🔧 Number of environment variables passed
- 💾 Resource configuration (if custom)
- ⏰ Auto-stop configuration
- ✅ Sandbox connection status 