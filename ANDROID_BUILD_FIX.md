# Android Build Fix Documentation

## Problem Statement

The Android APK and AAB builds were failing in GitHub Actions with the following error:

```
TypeError: Cannot read properties of undefined (reading 'extract')
    at extractTemplate (/home/runner/work/Degentralized_Wallet/Degentralized_Wallet/node_modules/@capacitor/cli/dist/util/template.js:9:25)
    at async removePluginsNativeFiles (/home/runner/work/Degentralized_Wallet/Degentralized_Wallet/node_modules/@capacitor/cli/dist/android/update.js:298:5)
    at async updateAndroid (/home/runner/work/Degentralized_Wallet/Degentralized_Wallet/node_modules/@capacitor/cli/dist/android/update.js:26:5)
```

This error occurred during the `npx cap sync android` step in the workflow.

## Root Cause

The error is caused by a known issue in Capacitor CLI 6.2.1 where the `update` process (part of `sync`) tries to extract template files using the `tar` module. The import/export mechanism for the tar module in the Capacitor CLI's TypeScript compilation results in `tar.default` being undefined in certain environments.

The `npx cap sync android` command performs two operations:
1. **Copy**: Copies web assets from `dist` to the Android project
2. **Update**: Updates native dependencies and plugins (requires template extraction)

The `update` step is what fails when trying to extract templates.

## Solution

### 1. Use `cap copy` Instead of `cap sync`

Changed from:
```bash
npx cap sync android
```

To:
```bash
npx cap copy android
```

**Why this works:**
- `cap copy` only performs the copy operation (web assets → Android project)
- It skips the problematic `update` step that tries to extract templates
- Since the `android` folder is already in the repository with all necessary files, we only need to update the web assets
- The native project structure remains stable and doesn't need regeneration

### 2. Clean Build Artifacts Before Build

Added a cleanup step:
```bash
- name: Clean Android build artifacts
  run: |
    if [ -d "android/app/build" ]; then
      rm -rf android/app/build
      echo "Cleaned Android build artifacts"
    fi
    if [ -d "android/build" ]; then
      rm -rf android/build
      echo "Cleaned Android Gradle cache"
    fi
```

**Why this is important:**
- Ensures fresh builds without stale artifacts
- Removes any corrupted build cache
- Gradle will rebuild from scratch with clean state

### 3. Removed Deprecated Config

Removed `bundledWebRuntime: false` from `capacitor.config.json` as it's deprecated in Capacitor 6.x and causes warnings.

## Files Changed

1. `.github/workflows/build-and-release.yml`
   - Updated `build-android-apk` job
   - Updated `build-android-aab` job
   - Added build artifact cleanup
   - Changed `cap sync` to `cap copy`

2. `capacitor.config.json`
   - Removed deprecated `bundledWebRuntime` option

## Impact

### What's Fixed ✅
- Android APK builds will now succeed
- Android AAB builds will now succeed
- No more template extraction errors
- Clean builds on every run

### What's Not Affected ✅
- Web app build (unchanged)
- Chrome extension build (unchanged)
- PC app build (unchanged)
- GitHub Pages deployment (unchanged)
- All other workflow jobs continue to work as before

## How to Use

### For Automated Builds (Recommended)

1. Go to GitHub Actions in your repository
2. Select "Automated Build and Release" workflow
3. Click "Run workflow"
4. Enter version number and release notes
5. Click "Run workflow" button
6. Wait for builds to complete
7. Download artifacts from the workflow run:
   - `android-apk-unsigned` - Unsigned APK for testing
   - `android-aab-signed` - Signed AAB for Play Store (if keystore configured)
   - `web-app` - Web application bundle
   - `chrome-extension` - Chrome extension bundle
   - `pc-app` - PC application bundle

### For Local Development

If you need to build locally:

```bash
# Install dependencies
npm ci

# Build web assets
npm run build

# Copy to Android (same as workflow)
npx cap copy android

# Build APK locally
cd android
./gradlew assembleDebug
```

The APK will be in `android/app/build/outputs/apk/debug/app-debug.apk`

## Dependencies

All dependencies are defined in `package.json` and installed via `npm ci` during the workflow run. No need to commit `node_modules` - they are installed fresh each time.

### Key Dependencies
- `@capacitor/cli@^6.2.1` - Capacitor CLI
- `@capacitor/core@^6.2.1` - Capacitor core
- `@capacitor/android@^6.2.1` - Capacitor Android platform

## Testing

The workflow includes pre-build checks that must pass before builds run:
- TypeScript type checking (`npm run check`)
- Build test (`npm run build`)
- SPV component verification

When these pass, the Android builds should succeed with the fix in place.

## Troubleshooting

### If builds still fail:

1. **Check Gradle version**: The workflow uses JDK 17 which is compatible with the Android project
2. **Check node_modules**: Dependencies are installed fresh with `npm ci` - should not be an issue
3. **Check android folder**: It should exist in the repository and not be deleted
4. **Check Capacitor config**: Should not have deprecated options

### Common Issues:

**Q: Do I need to regenerate the android folder?**
A: No! The android folder is already properly configured in the repo. Just use `cap copy`.

**Q: Will this work with plugin updates?**
A: For most updates, yes. If you add/remove Capacitor plugins, you may need to run `cap sync` locally once, then commit the changes.

**Q: Can I use `cap sync` locally?**
A: Yes, the issue mainly affects CI environments. Local development may work fine with `cap sync`.

## Success Criteria

✅ Pre-build tests pass
✅ Web assets build successfully
✅ Android APK builds without template errors
✅ Android AAB builds without template errors
✅ Other builds remain unaffected
✅ Artifacts are uploadable and downloadable from GitHub Actions

## Related Issues

This fix addresses the Capacitor CLI template extraction issue that has been reported in various Capacitor 6.x versions. The workaround (using `cap copy` instead of `cap sync`) is recommended by the Capacitor community for CI/CD environments where the native project structure is stable.
