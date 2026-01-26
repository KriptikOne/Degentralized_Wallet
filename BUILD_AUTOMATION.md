# Build Automation Guide

## Overview

This project includes comprehensive GitHub Actions workflows for automated building, testing, and releasing across multiple platforms. See [BRANCH_STRATEGY.md](./BRANCH_STRATEGY.md) for detailed information about the multi-branch workflow.

## Branch Strategy

The project uses a **three-branch strategy** for platform separation:

- **`main`**: Web app (GitHub Pages) + Desktop app (Electron)
- **`android`**: Android APK/AAB builds with Capacitor
- **`chrome-extension`**: Chrome Web Store extension

**See [BRANCH_STRATEGY.md](./BRANCH_STRATEGY.md) for complete details.**

### Quick Branch Setup

```bash
# Run the interactive setup script
./setup-branches.sh

# Or manually create branches
git checkout -b android main
git push origin android

git checkout -b chrome-extension main
git push origin chrome-extension
```

## Workflows

### 1. Pre-Build Testing (`pre-build-test.yml`)

Runs automatically on push/PR to main, android, or Degentralized-extension branches.

**Tests Include:**
- TypeScript type checking
- Build verification
- API endpoint tests (DNS seeds, height, headers, checkpoints)
- SPV component verification
- Unit tests (when configured)

**Manual Trigger:**
```bash
# Via GitHub UI: Actions → Pre-Build Testing → Run workflow
```

### 2. Automated Build and Release (`build-and-release.yml`)

Creates multi-platform builds and GitHub release.

**Builds:**
- ✅ Web App (for GitHub Pages)
- ✅ Chrome Extension
- ⚠️ Android APK (unsigned) - requires Capacitor setup
- ⚠️ Android AAB (signed) - requires keystore secrets
- ⚠️ PC App (Electron) - requires full Electron configuration

**Manual Trigger:**
```bash
# Via GitHub UI: Actions → Automated Build and Release → Run workflow
# Input: version number (e.g., 1.0.0)
# Input: release notes
```

## Branch Strategy

### Main Branch
- **Purpose**: PC wallet app and web version
- **Deployed to**: GitHub Pages
- **Contains**: Full web application with SPV node
- **Builds**: Web app, Desktop (Electron)

### Android Branch
- **Purpose**: Android APK/AAB builds
- **Requires**: Capacitor configuration (`npx cap add android`)
- **Output**: APK (unsigned) and AAB (signed for Play Store)
- **Platform**: Android via Capacitor

### Chrome-Extension Branch
- **Purpose**: Chrome Web Store extension
- **Output**: Packaged extension with manifest.json
- **Submit to**: Chrome Web Store
- **Platform**: Browser extension (Chrome/Edge)

**See [BRANCH_STRATEGY.md](./BRANCH_STRATEGY.md) for complete workflow documentation.**

## Setup Requirements

### For Android Builds

1. **Install Capacitor:**
```bash
npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap init "Degentralized Wallet" "com.degentralized.wallet" --web-dir=dist
npx cap add android
```

2. **Configure Signing (for AAB):**

Add these secrets to GitHub repository settings:
- `ANDROID_KEYSTORE_BASE64` - Base64-encoded keystore file
- `ANDROID_KEYSTORE_PASSWORD` - Keystore password
- `ANDROID_KEY_ALIAS` - Key alias
- `ANDROID_KEY_PASSWORD` - Key password

Generate keystore:
```bash
keytool -genkey -v -keystore degentralized-release-key.keystore \
  -alias degentralized -keyalg RSA -keysize 2048 -validity 10000
```

Convert to base64:
```bash
base64 -i degentralized-release-key.keystore | pbcopy
```

### For PC App (Electron)

1. **Install Electron:**
```bash
npm install --save-dev electron electron-builder
```

2. **The workflow will auto-generate:**
- electron/main.js
- electron/preload.js
- Updated package.json with build config

3. **Signing (optional):**

For macOS:
- Add `CSC_LINK` and `CSC_KEY_PASSWORD` secrets (certificate)

For Windows:
- Add `CSC_LINK` and `CSC_KEY_PASSWORD` secrets (certificate)

### For Chrome Extension

No additional setup required. The workflow:
1. Builds the web app
2. Adds manifest.json
3. Packages as .zip

To publish:
1. Go to [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole)
2. Upload the generated .zip file
3. Submit for review

## Release Process

### 1. Prepare Release

```bash
# Ensure all changes are committed
git status

# Update version in package.json (optional - workflow does this)
npm version 1.0.0

# Push to main
git push origin main
```

### 2. Run Build Workflow

1. Go to GitHub repository → Actions tab
2. Select "Automated Build and Release"
3. Click "Run workflow"
4. Enter version: `1.0.0`
5. Enter release notes (optional)
6. Click "Run workflow"

### 3. Workflow Steps

The workflow will:
1. ✅ Run pre-build tests
2. ✅ Build web app
3. ✅ Build Chrome extension
4. ⚠️ Build Android APK (if configured)
5. ⚠️ Build Android AAB (if signing configured)
6. ⚠️ Build PC app (if Electron configured)
7. ✅ Deploy to GitHub Pages
8. ✅ Create GitHub release with tag `Degentralized-v1.0.0`
9. ✅ Bundle all artifacts
10. ✅ Update package.json version

### 4. Post-Release

After successful workflow:

**GitHub Pages:**
- Automatically deployed to `https://yourusername.github.io/Degentralized_Wallet`
- Users can access web wallet immediately

**Chrome Extension:**
- Download from release page
- Submit to Chrome Web Store

**Android APK:**
- Download from release page
- Install on devices for testing
- APK is unsigned (for testing only)

**Android AAB:**
- Download from release page
- Submit to Google Play Console

**PC App:**
- Download from release page
- Distribute as needed

## Versioning

Version format: `MAJOR.MINOR.PATCH`

- **MAJOR**: Breaking changes
- **MINOR**: New features (SPV node, hardware wallet, etc.)
- **PATCH**: Bug fixes

Examples:
- `1.0.0` - Initial release with SPV node
- `1.1.0` - Add hardware wallet support
- `1.1.1` - Fix SPV sync bug

## Testing Before Release

Always run pre-build tests first:

```bash
# Locally
npm run check
npm run build
npm test

# Via GitHub Actions
# Push to any branch → triggers pre-build-test.yml automatically
```

## Troubleshooting

### Build Fails

Check GitHub Actions logs:
1. Go to Actions tab
2. Click on failed workflow
3. Review job logs
4. Fix issues and re-run

### Android Build Issues

Ensure:
- ✅ Capacitor is initialized
- ✅ Android platform is added
- ✅ JDK 17 is being used
- ✅ Gradle build succeeds

### Electron Build Issues

Ensure:
- ✅ electron and electron-builder are installed
- ✅ dist/ folder contains built web app
- ✅ No missing dependencies

### GitHub Pages Not Updating

Ensure:
- ✅ GitHub Pages is enabled in repository settings
- ✅ Source is set to "gh-pages" branch
- ✅ Workflow has write permissions

## Manual Build Commands

If workflows don't work, build manually:

**Web App:**
```bash
npm run build
cd dist && zip -r ../degentralized-web.zip .
```

**Chrome Extension:**
```bash
npm run build
# Add manifest.json to dist/
cd dist && zip -r ../degentralized-extension.zip .
```

**Android:**
```bash
npx cap sync android
cd android && ./gradlew assembleRelease
```

**Electron:**
```bash
npm run build
npx electron-builder --linux --mac --win
```

## Security Notes

**Never commit:**
- ❌ Keystore files
- ❌ Passwords
- ❌ Private keys
- ❌ API secrets

**Always use:**
- ✅ GitHub Secrets for sensitive data
- ✅ .gitignore for build artifacts
- ✅ Environment variables

## Support

For issues with workflows:
1. Check workflow logs
2. Review this guide
3. Check Capacitor/Electron documentation
4. Open an issue in the repository

---

**Last Updated**: January 26, 2026  
**Workflow Version**: 1.0  
**Maintainer**: Degentralized Wallet Team
