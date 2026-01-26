# 🔧 Workflow Failed After Merge - Troubleshooting Guide

## What This Guide Is For

✅ Workflow runs successfully in testing  
❌ Workflow FAILS when you run it after merging  
❓ What to do next?

This guide will help you:
1. Identify which job failed
2. Understand the error
3. Fix it or build manually
4. Get your APK/AAB files anyway

---

## 📊 Step 1: Identify What Failed

### Go to GitHub Actions
1. Go to: https://github.com/GreatApe42069/Degentralized_Wallet/actions
2. Click on your failed workflow run
3. You'll see a list of jobs with ✅ or ❌ next to them

### Common Failure Patterns

#### Pattern A: Pre-build Checks Failed ❌
```
❌ pre-build-checks
⚪ build-web-app (skipped)
⚪ build-chrome-extension (skipped)
⚪ build-android-apk (skipped)
⚪ build-android-aab (skipped)
```

**What it means**: TypeScript errors, missing files, or build test failed  
**What to do**: See [Fix Pre-build Failures](#fix-pre-build-failures)

---

#### Pattern B: Android Builds Failed ❌
```
✅ pre-build-checks
✅ build-web-app
✅ build-chrome-extension
❌ build-android-apk
❌ build-android-aab
```

**What it means**: Gradle configuration error, missing dependencies, or signing issues  
**What to do**: See [Fix Android Build Failures](#fix-android-build-failures)

---

#### Pattern C: Chrome Extension Failed ❌
```
✅ pre-build-checks
✅ build-web-app
❌ build-chrome-extension
✅ build-android-apk
✅ build-android-aab
```

**What it means**: Icon files missing or manifest.json error  
**What to do**: See [Fix Chrome Extension Failures](#fix-chrome-extension-failures)

---

#### Pattern D: GitHub Pages Failed ❌
```
✅ pre-build-checks
✅ build-web-app
✅ build-chrome-extension
✅ build-android-apk
✅ build-android-aab
❌ deploy-github-pages
```

**What it means**: Deployment permissions or build configuration error  
**What to do**: See [Fix GitHub Pages Failures](#fix-github-pages-failures)

---

#### Pattern E: Branch Deployments Failed ❌
```
✅ pre-build-checks
✅ build-web-app
❌ build-chrome-extension (extension branch deploy failed)
❌ build-android-apk (android branch deploy failed)
```

**What it means**: GitHub token permissions or branch protection  
**What to do**: See [Fix Branch Deployment Failures](#fix-branch-deployment-failures)

---

## 🔍 Step 2: Read the Error Logs

### How to Find the Error
1. Click on the ❌ failed job name
2. Expand the failed step (it will have a ❌)
3. Read the error message at the bottom

### Common Error Messages

#### Error Type 1: Gradle Configuration
```
FAILURE: Build failed with an exception.
* What went wrong:
Could not determine the dependencies of task ':app:compileDebugJavaWithJavac'.
> Could not resolve all task dependencies for configuration ':app:debugCompileClasspath'.
   > Could not find :capacitor-android.
```

**Problem**: The `settings.gradle` change didn't apply or was reverted  
**Solution**: See [Fix: Module Not Found](#fix-module-not-found)

---

#### Error Type 2: Icon Files Missing
```
Error: ENOENT: no such file or directory, open 'dist/DogeWallet_icon.png'
```

**Problem**: The icon file wasn't copied during build  
**Solution**: See [Fix: Icon Files Missing](#fix-icon-files-missing)

---

#### Error Type 3: Base URL Error
```
error during build:
Error: [@vitejs/plugin-react] Could not resolve "./Degentralized_Wallet/..." 
```

**Problem**: Base URL misconfiguration in vite.config.ts  
**Solution**: See [Fix: Base URL Issues](#fix-base-url-issues)

---

#### Error Type 4: Permission Denied
```
Error: Resource not accessible by integration
```

**Problem**: GitHub Actions doesn't have write permissions  
**Solution**: See [Fix: Permission Issues](#fix-permission-issues)

---

#### Error Type 5: Node/NPM Version
```
Error: Cannot find module '@capacitor/cli'
```

**Problem**: Dependencies not installed or npm cache issue  
**Solution**: See [Fix: Dependency Issues](#fix-dependency-issues)

---

## 🔧 Step 3: Apply the Fix

### Fix Pre-build Failures

#### TypeScript Errors
```bash
# Clone repo locally
git clone https://github.com/GreatApe42069/Degentralized_Wallet.git
cd Degentralized_Wallet
git checkout main

# Run type check
npm ci
npm run check

# Fix any errors shown, then commit and push
git add .
git commit -m "Fix TypeScript errors"
git push origin main
```

#### Build Test Fails
```bash
npm run build

# If it fails, check the error and fix
# Usually related to import errors or missing files
```

---

### Fix Android Build Failures

#### Fix: Module Not Found

**Problem**: `:capacitor-android` module not found

**Check 1**: Verify settings.gradle
```bash
# View the file
cat android/settings.gradle

# Should contain:
# include ':capacitor-android'
```

If it doesn't, the merge didn't apply correctly:

```bash
# Edit the file
nano android/settings.gradle
# Or on Windows: notepad android\settings.gradle

# Add this line after "apply from: 'capacitor.settings.gradle'":
include ':capacitor-android'

# Save, commit, push
git add android/settings.gradle
git commit -m "Fix: Add explicit capacitor-android inclusion"
git push origin main
```

**Check 2**: Verify workflow uses cap sync

```bash
# View workflow
grep "npx cap" .github/workflows/build-and-release.yml

# Should show:
# npx cap sync android (NOT cap copy)
```

If it shows `cap copy`, fix it:
```bash
# Edit workflow
nano .github/workflows/build-and-release.yml
# Or on Windows: notepad .github\workflows\build-and-release.yml

# Find "npx cap copy android" and change to:
# npx cap sync android

# Do this in TWO places:
# 1. build-android-apk job (around line 198)
# 2. build-android-aab job (around line 266)

# Save, commit, push
git add .github/workflows/build-and-release.yml
git commit -m "Fix: Use cap sync instead of cap copy"
git push origin main
```

#### Fix: Gradle Version Issues

**Error**: Unsupported Java version or Gradle version

**Solution**: Workflow already uses JDK 17, but if still failing:

```yaml
# In .github/workflows/build-and-release.yml
# Make sure this is set:
- name: Set up JDK 17
  uses: actions/setup-java@v4
  with:
    java-version: '17'
    distribution: 'temurin'
```

---

### Fix Chrome Extension Failures

#### Fix: Icon Files Missing

**Check 1**: Verify DogeWallet_icon.png exists
```bash
ls -la public/DogeWallet_icon.png

# Should exist and be ~557KB
```

If missing, you need to restore it from Git history or get a new icon.

**Check 2**: Verify workflow copies icons

```bash
# Check workflow has this step
grep -A 5 "Prepare extension icons" .github/workflows/build-and-release.yml

# Should show:
# cp dist/DogeWallet_icon.png dist/icon-128.png
# cp dist/DogeWallet_icon.png dist/icon-48.png
# cp dist/DogeWallet_icon.png dist/icon-16.png
```

If the step is missing, the merge didn't apply correctly:

```bash
# Re-apply the icon preparation step
# Edit .github/workflows/build-and-release.yml
# Add after "Build extension" step:

      - name: Prepare extension icons
        run: |
          # Copy the PNG icon files (Chrome prefers PNG over ICO)
          cp dist/DogeWallet_icon.png dist/icon-128.png
          cp dist/DogeWallet_icon.png dist/icon-48.png
          cp dist/DogeWallet_icon.png dist/icon-16.png

# Commit and push
git add .github/workflows/build-and-release.yml
git commit -m "Fix: Add icon preparation step"
git push origin main
```

---

### Fix GitHub Pages Failures

#### Fix: Base URL Issues

**Check**: Verify vite.config.ts has base URL

```bash
cat vite.config.ts | grep -A 2 "base:"

# Should show:
# base: isGitHubPages ? '/Degentralized_Wallet/' : '/',
```

If missing:

```bash
# Edit vite.config.ts
# Add before the closing });

  base: isGitHubPages ? '/Degentralized_Wallet/' : '/',

# Also add at the top:
const isGitHubPages = process.env.GITHUB_PAGES === 'true';

# Commit and push
git add vite.config.ts
git commit -m "Fix: Add base URL for GitHub Pages"
git push origin main
```

#### Fix: Permission Issues

**Error**: "Resource not accessible by integration"

**Solution**: Check workflow permissions

```yaml
# In .github/workflows/build-and-release.yml
# Under deploy-github-pages job, ensure:
deploy-github-pages:
  permissions:
    contents: write
    pages: write
    id-token: write
```

**Also check repository settings**:
1. Go to: Repository Settings → Actions → General
2. Under "Workflow permissions"
3. Select "Read and write permissions"
4. Save

---

### Fix Branch Deployment Failures

#### Fix: Branch Protection

If branches `extension` or `android` have protection rules:

1. Go to: Repository Settings → Branches
2. Find `extension` and `android` branch rules
3. Either:
   - Remove protection, OR
   - Add `github-actions[bot]` to bypass list

#### Fix: Missing Deployment Steps

**Check**: Verify workflow has branch deployments

```bash
grep -n "publish_branch: extension" .github/workflows/build-and-release.yml
grep -n "publish_branch: android" .github/workflows/build-and-release.yml

# Should find both
```

If missing, re-apply the deployment steps (see the PR changes).

---

### Fix Dependency Issues

#### NPM Cache Issues

If you see "Cannot find module" errors:

**In the workflow**, add cache clearing:

```yaml
- name: Clear npm cache
  run: npm cache clean --force

- name: Install dependencies
  run: npm ci
```

---

## 🚨 Emergency: Build Manually on Windows

If all else fails and you need the APK/AAB files NOW:

### Quick Manual Build
```powershell
# 1. Clone repo
git clone https://github.com/GreatApe42069/Degentralized_Wallet.git
cd Degentralized_Wallet

# 2. Install and build
npm ci
npm run build
npx cap sync android

# 3. Build APK (unsigned - for testing)
cd android
.\gradlew.bat assembleDebug

# Output: android\app\build\outputs\apk\debug\app-debug.apk
```

**See MANUAL_BUILD_WINDOWS.md for complete instructions including signing.**

---

## 📋 Workflow Failure Checklist

Use this checklist when debugging:

### Android Build Failures
- [ ] Check `android/settings.gradle` has `include ':capacitor-android'`
- [ ] Check workflow uses `npx cap sync android` (not `cap copy`)
- [ ] Check JDK version is 17 in workflow
- [ ] Check Gradle version compatibility
- [ ] Try manual build to isolate issue

### Chrome Extension Failures
- [ ] Check `public/DogeWallet_icon.png` exists
- [ ] Check workflow has icon preparation step
- [ ] Check manifest.json uses PNG icons (not ICO)
- [ ] Verify build step completes successfully

### GitHub Pages Failures
- [ ] Check `vite.config.ts` has base URL configuration
- [ ] Check `GITHUB_PAGES=true` environment variable in workflow
- [ ] Check `.nojekyll` file is added
- [ ] Check repository permissions (Settings → Actions)
- [ ] Verify Pages is enabled (Settings → Pages)

### Branch Deployment Failures
- [ ] Check branches `extension` and `android` aren't protected
- [ ] Check workflow has peaceiris/actions-gh-pages steps
- [ ] Check `publish_branch` is set correctly
- [ ] Verify GitHub token has write permissions

---

## 🎯 Decision Tree: What to Do Next

```
Workflow Failed?
│
├─ YES → Which job failed?
│   │
│   ├─ Pre-build checks → Fix TypeScript/build errors, re-run workflow
│   │
│   ├─ Android builds → Check settings.gradle + cap sync → If still fails → Manual build
│   │
│   ├─ Chrome extension → Check icons exist → Fix workflow → Re-run
│   │
│   ├─ GitHub Pages → Check vite.config → Check permissions → Re-run
│   │
│   └─ Branch deploys → Check branch protection → Check permissions → Re-run
│
└─ NO → Success! Download artifacts from workflow
```

---

## 💡 Pro Tips

### 1. Compare Working vs Broken
If you're not sure what changed:
```bash
# Compare your branch to the PR branch
git diff origin/main origin/copilot/fix-capacitor-android-configuration

# Look for differences in:
# - android/settings.gradle
# - vite.config.ts
# - .github/workflows/build-and-release.yml
```

### 2. Test Locally First
Before re-running workflow:
```bash
# Test build locally
npm ci
npm run build
npx cap sync android

# If these work, workflow should work
```

### 3. Enable Debug Logging
Add to workflow for more details:
```yaml
- name: Build with debug
  run: npm run build
  env:
    DEBUG: '*'
```

### 4. Check Recent Commits
Sometimes a different PR or commit breaks things:
```bash
# View recent commits
git log --oneline -10

# If you see a suspicious commit, revert it:
git revert <commit-hash>
git push
```

---

## 📞 When to Build Manually

Build manually if:
- ✅ You've tried fixing 2-3 times and it still fails
- ✅ You need the APK/AAB urgently
- ✅ The error is complex and needs deeper investigation
- ✅ You want to test locally before fixing workflow

**Manual build takes 10-15 minutes** vs spending hours debugging workflow.

---

## 📚 Reference Documentation

- **MANUAL_BUILD_WINDOWS.md** - Complete manual build guide
- **QUICK_BUILD_WINDOWS.md** - Quick reference for manual build
- **COMPREHENSIVE_BUILD_FIX.md** - Technical details of all fixes
- **FIX_SUMMARY.md** - User-friendly guide for all fixes

---

## ✅ Success Criteria

You've fixed it when:
- [ ] Workflow runs without errors
- [ ] All jobs show ✅ green checkmarks
- [ ] Artifacts are available for download
- [ ] APK installs on Android device
- [ ] Chrome extension loads without errors
- [ ] GitHub Pages shows website (not 404)

---

**Remember**: If workflow keeps failing, building manually is a perfectly valid option. The workflow is for automation convenience, but manual builds work just as well for getting your APK/AAB files.

**Need immediate APK?** → Skip to QUICK_BUILD_WINDOWS.md  
**Need to debug workflow?** → Use this guide  
**Need detailed manual instructions?** → See MANUAL_BUILD_WINDOWS.md
