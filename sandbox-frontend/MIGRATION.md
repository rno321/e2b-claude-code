# Migration Guide: Vibekit to Snapshot-Enabled Daytona Provider

## Configuration Changes

### Before (vibekit original):
```typescript
const sandbox = await provider.create({
  apiKey: 'your-key',
  image: 'ubuntu:22.04'
}, envs);
```

### After (with snapshot support):
```typescript
const sandbox = await provider.create({
  apiKey: 'your-key',
  snapshotName: 'my-preconfigured-snapshot', // New: Use snapshots
  autoStop: 30, // New: Auto-stop timeout in minutes
  // image: 'ubuntu:22.04' // Fallback if no snapshot
}, envs);
```

## Key Improvements

1. **Snapshot Support**: Pre-configured environments with all dependencies
2. **Better Session Management**: Exact copy of vibekit's proven approach
3. **Cleaner Logs**: Automatic null byte removal from output
4. **Validated Resume**: Ensures correct sandbox ID on resume

## API Compatibility

The API remains 100% compatible with vibekit's interface:
- `sandbox.commands.run()` - Same signature
- `sandbox.getHost()` - Same behavior  
- `sandbox.kill()` - Same functionality
- `sandbox.pause()` - Same (no-op) behavior

## Environment Variables

Add these to your `.env`:
```bash
DAYTONA_API_KEY=your-api-key
DAYTONA_SNAPSHOT_NAME=default-snapshot  # Optional
DAYTONA_AUTO_STOP=30                    # Optional, in minutes
```

## Breaking Changes

None! The implementation is fully backward compatible while adding new features. 