# Manual Android Build Guide for Windows

## 📋 Prerequisites

Before you begin, ensure you have these installed:

### 1. Node.js 20.x
Download from: https://nodejs.org/
```powershell
node --version  # Should show v20.x.x
npm --version
```

### 2. JDK 17
Download from: https://adoptium.net/temurin/releases/?version=17
```powershell
java -version  # Should show version 17
```

Set JAVA_HOME environment variable:
```powershell
# Check if JAVA_HOME is set
$env:JAVA_HOME

# If not set, add it (adjust path to your JDK installation)
[System.Environment]::SetEnvironmentVariable('JAVA_HOME', 'C:\Program Files\Eclipse Adoptium\jdk-17.0.x', 'Machine')
```

### 3. Android SDK (Optional but Recommended)
Download Android Studio from: https://developer.android.com/studio
- Install Android Studio
- Open SDK Manager and install:
  - Android SDK Build-Tools 34.0.0
  - Android SDK Platform 34

Set ANDROID_HOME:
```powershell
[System.Environment]::SetEnvironmentVariable('ANDROID_HOME', 'C:\Users\YourUsername\AppData\Local\Android\Sdk', 'Machine')
```

### 4. Git
Download from: https://git-scm.com/download/win

---

## 🚀 Step 1: Clone Repository

Open PowerShell and navigate to where you want the project:

```powershell
# Clone the repository
git clone https://github.com/GreatApe42069/Degentralized_Wallet.git
cd Degentralized_Wallet

# Checkout the branch with the fixes
git checkout copilot/fix-capacitor-android-configuration

# Or if you've merged to main:
git checkout main
git pull origin main
```

---

## 📦 Step 2: Install Dependencies

```powershell
# Install Node.js dependencies
npm ci

# This may take 2-5 minutes
```

---

## 🏗️ Step 3: Build Web Assets

```powershell
# Build the web application
npm run build

# You should see "✓ built in X.XXs" at the end
# The dist folder will be created with the web assets
```

Verify the build:
```powershell
dir dist
# Should see index.html, assets folder, etc.
```

---

## 📱 Step 4: Sync Capacitor

```powershell
# Sync Capacitor (copies web assets and configures Android project)
npx cap sync android

# You should see:
# ✔ Copying web assets from dist to android\app\src\main\assets\public
# ✔ Creating capacitor.config.json in android\app\src\main\assets
# ✔ copy android in X.XXms
# ✔ Updating Android plugins
# ✔ update android in X.XXms
```

If you get an error about Capacitor CLI not found:
```powershell
npm install -g @capacitor/cli
```

---

## 🔨 Step 5: Build Unsigned APK (Debug)

```powershell
# Navigate to android folder
cd android

# Make sure gradlew is executable (on Windows, this should work by default)
# If you get permission errors, try:
# icacls gradlew /grant Everyone:F

# Clean previous builds
.\gradlew.bat clean

# Build debug APK (unsigned)
.\gradlew.bat assembleDebug

# If successful, you'll see:
# BUILD SUCCESSFUL in X.XXs
```

The APK will be located at:
```
android\app\build\outputs\apk\debug\app-debug.apk
```

Copy it to an easy location:
```powershell
# From android folder
Copy-Item app\build\outputs\apk\debug\app-debug.apk ..\degentralized-unsigned.apk
cd ..
```

---

## ✍️ Step 6: Create Keystore (For Signing)

If you don't have a keystore yet, create one:

```powershell
# Navigate to android/app folder
cd android\app

# Generate keystore (you'll be prompted for passwords and information)
keytool -genkey -v -keystore degentralized-keystore.jks `
  -keyalg RSA -keysize 2048 -validity 10000 `
  -alias degentralized

# Answer the prompts:
# - Enter keystore password: (choose a strong password)
# - Re-enter password: (same password)
# - Enter your name: Your Name
# - Enter organizational unit: Your Company
# - Enter organization: Your Company
# - Enter city: Your City
# - Enter state: Your State
# - Enter country code: US (or your country)
# - Correct? yes
# - Enter key password: (can be same as keystore password)

# ⚠️ IMPORTANT: Save this keystore file and passwords!
# You'll need them for ALL future updates to your app.
```

---

## 🔐 Step 7: Configure Signing

Create a `key.properties` file in the android folder:

```powershell
# Navigate back to android folder
cd ..  # Should be in android folder now

# Create key.properties file
@"
storePassword=YOUR_KEYSTORE_PASSWORD
keyPassword=YOUR_KEY_PASSWORD
keyAlias=degentralized
storeFile=app/degentralized-keystore.jks
"@ | Out-File -FilePath key.properties -Encoding UTF8
```

**Replace:**
- `YOUR_KEYSTORE_PASSWORD` with your keystore password
- `YOUR_KEY_PASSWORD` with your key password

---

## 📝 Step 8: Update build.gradle for Signing

Edit `android/app/build.gradle`:

```powershell
# Open in notepad
notepad app\build.gradle
```

Add this code RIGHT AFTER `android {` line (around line 3):

```gradle
android {
    // ADD THIS SECTION (lines below) ↓
    def keystorePropertiesFile = rootProject.file("key.properties")
    def keystoreProperties = new Properties()
    if (keystorePropertiesFile.exists()) {
        keystoreProperties.load(new FileInputStream(keystorePropertiesFile))
    }

    signingConfigs {
        release {
            keyAlias keystoreProperties['keyAlias']
            keyPassword keystoreProperties['keyPassword']
            storeFile file(keystoreProperties['storeFile'])
            storePassword keystoreProperties['storePassword']
        }
    }
    // END OF ADDED SECTION ↑

    namespace "com.degentralized.wallet"
    compileSdk rootProject.ext.compileSdkVersion
    // ... rest of existing code
```

Then find the `buildTypes` section and modify the `release` block:

```gradle
buildTypes {
    release {
        signingConfig signingConfigs.release  // ADD THIS LINE
        minifyEnabled false
        proguardFiles getDefaultProguardFile('proguard-android.txt'), 'proguard-rules.pro'
    }
}
```

Save and close the file.

---

## 🎯 Step 9: Build Signed APK

```powershell
# Make sure you're in android folder
# Clean first
.\gradlew.bat clean

# Build signed release APK
.\gradlew.bat assembleRelease

# If successful, you'll see:
# BUILD SUCCESSFUL in X.XXs
```

The signed APK will be at:
```
android\app\build\outputs\apk\release\app-release.apk
```

Copy it:
```powershell
Copy-Item app\build\outputs\apk\release\app-release.apk ..\degentralized-signed.apk
```

---

## 📦 Step 10: Build Signed AAB (for Play Store)

```powershell
# Make sure you're in android folder
# Clean first
.\gradlew.bat clean

# Build signed release AAB
.\gradlew.bat bundleRelease

# If successful, you'll see:
# BUILD SUCCESSFUL in X.XXs
```

The AAB will be at:
```
android\app\build\outputs\bundle\release\app-release.aab
```

Copy it:
```powershell
Copy-Item app\build\outputs\bundle\release\app-release.aab ..\degentralized-signed.aab
cd ..
```

---

## ✅ Verification

You should now have these files in your project root:

```powershell
dir *.apk, *.aab

# Should show:
# degentralized-unsigned.apk  (debug APK for testing)
# degentralized-signed.apk    (signed APK for distribution)
# degentralized-signed.aab    (signed AAB for Google Play Store)
```

---

## 📲 Installing APK on Android Device

### Option 1: USB Cable
1. Enable Developer Options on your Android device
2. Enable USB Debugging
3. Connect device to PC
4. Run:
```powershell
# If you have Android SDK installed
adb install degentralized-signed.apk

# Or just copy the APK to device and install manually
```

### Option 2: File Transfer
1. Copy the APK to your phone (email, cloud storage, USB)
2. Open the APK on your phone
3. Allow "Install from Unknown Sources" if prompted
4. Install

---

## 🐛 Troubleshooting

### Error: "JAVA_HOME is not set"
```powershell
# Set it permanently
[System.Environment]::SetEnvironmentVariable('JAVA_HOME', 'C:\Program Files\Eclipse Adoptium\jdk-17.0.x', 'Machine')

# Restart PowerShell after setting
```

### Error: "gradlew: command not found"
```powershell
# Use .\gradlew.bat instead of gradlew
.\gradlew.bat clean
```

### Error: "SDK location not found"
Create `android/local.properties`:
```powershell
@"
sdk.dir=C:\\Users\\YourUsername\\AppData\\Local\\Android\\Sdk
"@ | Out-File -FilePath android\local.properties -Encoding UTF8
```

### Error: "Execution failed for task ':app:validateSigningRelease'"
- Check that key.properties has correct passwords
- Check that keystore file path is correct
- Make sure keystore file exists

### Error: "Module not found" or "Cannot resolve :capacitor-android"
```powershell
# Check that settings.gradle includes :capacitor-android
cat android\settings.gradle

# Should show:
# include ':capacitor-android'
```

If not, add it:
```powershell
# Edit settings.gradle
notepad android\settings.gradle

# Add this line after "apply from: 'capacitor.settings.gradle'":
include ':capacitor-android'
```

### Build is very slow or hangs
```powershell
# Increase Gradle memory
$env:GRADLE_OPTS="-Xmx4096m -XX:MaxMetaspaceSize=512m"

# Then try build again
.\gradlew.bat assembleRelease
```

### Error: "npm install fails"
```powershell
# Clear npm cache
npm cache clean --force

# Try again
npm ci
```

---

## 📊 Build Output Sizes (Expected)

- **Unsigned APK**: ~20-40 MB
- **Signed APK**: ~20-40 MB  
- **Signed AAB**: ~18-35 MB (smaller than APK)

---

## 🔒 Security Notes

### CRITICAL: Protect Your Keystore!

1. **Backup the keystore file** (`degentralized-keystore.jks`)
2. **Save the passwords** in a secure password manager
3. **Never commit keystore to Git**
4. **Never share the keystore publicly**

**Why?**
- You NEED the same keystore to update your app on Play Store
- If you lose the keystore, you CANNOT update your app
- Users will have to uninstall and reinstall (losing data)

Store backups in:
- External hard drive
- Encrypted cloud storage (1Password, LastPass, etc.)
- Secure offline location

---

## 📝 Quick Reference Commands

### Full Clean Build
```powershell
# From project root
npm ci
npm run build
npx cap sync android
cd android
.\gradlew.bat clean
.\gradlew.bat assembleRelease  # For signed APK
.\gradlew.bat bundleRelease    # For signed AAB
cd ..
```

### Quick Rebuild (after code changes)
```powershell
npm run build
npx cap sync android
cd android
.\gradlew.bat assembleRelease
cd ..
```

### Debug Build (unsigned, faster)
```powershell
npm run build
npx cap sync android
cd android
.\gradlew.bat assembleDebug
cd ..
```

---

## 🎓 Understanding Build Types

### Debug APK (Unsigned)
- **Purpose**: Testing during development
- **Speed**: Fastest to build
- **Size**: Larger (includes debug symbols)
- **Installation**: Can install on any device with "Unknown Sources" enabled
- **Distribution**: NOT for public release

### Release APK (Signed)
- **Purpose**: Direct distribution (not through Play Store)
- **Speed**: Slower than debug
- **Size**: Optimized and compressed
- **Installation**: Requires signing with your keystore
- **Distribution**: Can share directly with users

### Release AAB (Signed)
- **Purpose**: Google Play Store distribution
- **Speed**: Similar to release APK
- **Size**: Smaller (Google Play generates optimized APKs)
- **Installation**: Cannot install directly (Play Store only)
- **Distribution**: Upload to Play Store Console

---

## 🚀 Next Steps After Building

### For Testing
1. Install the signed APK on your phone
2. Test all features
3. Check for crashes or errors

### For Play Store Release
1. Upload the signed AAB to Play Store Console
2. Fill in app information and screenshots
3. Submit for review

### For Direct Distribution
1. Share the signed APK via:
   - Your website
   - Direct download link
   - Email
   - Cloud storage

---

## 📞 Still Having Issues?

If manual build fails:

1. **Check the error message carefully**
   - Usually indicates which dependency is missing
   
2. **Check versions:**
   ```powershell
   node --version      # Should be 20.x
   java -version       # Should be 17.x
   npm --version       # Should be 10.x
   ```

3. **Try a completely clean build:**
   ```powershell
   # Delete node_modules and reinstall
   Remove-Item -Recurse -Force node_modules
   npm install
   
   # Delete Android build folders
   Remove-Item -Recurse -Force android\app\build
   Remove-Item -Recurse -Force android\build
   
   # Try build again from step 3
   ```

4. **Check Java/Gradle compatibility:**
   - JDK 17 is required for Android Gradle Plugin 8.x
   - JDK 11 may work but is not recommended

---

## ✅ Success Checklist

After manual build, you should have:
- [ ] Unsigned APK (for testing)
- [ ] Signed APK (for direct distribution)
- [ ] Signed AAB (for Play Store)
- [ ] Keystore backed up safely
- [ ] Passwords saved securely
- [ ] APK tested on Android device
- [ ] No errors during installation
- [ ] App launches and works correctly

---

**Last Updated**: 2026-01-26  
**Compatible with**: Degentralized Wallet v1.0+  
**Prerequisites**: Node.js 20, JDK 17, Gradle 8.x
