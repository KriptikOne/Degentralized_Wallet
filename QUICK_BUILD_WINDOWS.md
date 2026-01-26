# 🚨 Quick Manual Build - Windows PowerShell

## TL;DR - If Workflow Fails

**Prerequisites**: Node.js 20, JDK 17, Git

### 1️⃣ Clone & Setup (5 minutes)
```powershell
git clone https://github.com/GreatApe42069/Degentralized_Wallet.git
cd Degentralized_Wallet
npm ci
```

### 2️⃣ Build Web Assets (2 minutes)
```powershell
npm run build
npx cap sync android
```

### 3️⃣ Build Unsigned APK (3 minutes)
```powershell
cd android
.\gradlew.bat clean
.\gradlew.bat assembleDebug
```
**Output**: `android\app\build\outputs\apk\debug\app-debug.apk`

### 4️⃣ Build Signed APK & AAB (OPTIONAL)

**First time only**: Create keystore
```powershell
cd app
keytool -genkey -v -keystore degentralized-keystore.jks -keyalg RSA -keysize 2048 -validity 10000 -alias degentralized
cd ..
```

**Create** `android\key.properties`:
```
storePassword=YOUR_PASSWORD
keyPassword=YOUR_PASSWORD
keyAlias=degentralized
storeFile=app/degentralized-keystore.jks
```

**Edit** `android\app\build.gradle` - add signing config (see MANUAL_BUILD_WINDOWS.md for details)

**Build signed files**:
```powershell
.\gradlew.bat clean
.\gradlew.bat assembleRelease   # Signed APK
.\gradlew.bat bundleRelease     # Signed AAB
```

**Output**:
- Signed APK: `android\app\build\outputs\apk\release\app-release.apk`
- Signed AAB: `android\app\build\outputs\bundle\release\app-release.aab`

---

## ⚡ Quick Troubleshooting

| Error | Fix |
|-------|-----|
| JAVA_HOME not set | `[System.Environment]::SetEnvironmentVariable('JAVA_HOME', 'C:\Program Files\Eclipse Adoptium\jdk-17', 'Machine')` |
| gradlew not found | Use `.\gradlew.bat` not `gradlew` |
| Module :capacitor-android not found | Add `include ':capacitor-android'` to `android\settings.gradle` |
| Build hangs | `$env:GRADLE_OPTS="-Xmx4096m"` |

---

## 📱 Install APK on Phone

### Option 1: USB
```powershell
adb install app-debug.apk
```

### Option 2: Manual
1. Copy APK to phone
2. Enable "Install from Unknown Sources"
3. Tap APK to install

---

## 📚 Full Instructions

See **MANUAL_BUILD_WINDOWS.md** for complete step-by-step guide with:
- Detailed prerequisites
- Troubleshooting section
- Security best practices
- Build type explanations

---

## ✅ Expected Build Times

- Web build: ~10-20 seconds
- Capacitor sync: ~5-10 seconds  
- Debug APK: ~1-3 minutes
- Release APK/AAB: ~2-5 minutes

---

## 🔒 IMPORTANT: Keystore Security

⚠️ **BACKUP YOUR KEYSTORE FILE AND PASSWORDS**

If you lose them, you **CANNOT** update your app on Play Store!

Store in:
- Password manager
- Encrypted cloud storage
- External hard drive

**NEVER** commit keystore to Git!

---

## 💡 Pro Tips

1. **Use Debug APK for testing** (unsigned, faster)
2. **Use Signed APK for direct distribution** (not Play Store)
3. **Use Signed AAB for Play Store** (required by Google)
4. **Clean build** if you get weird errors: `.\gradlew.bat clean`
5. **Delete node_modules** and reinstall if npm issues

---

**Need Help?** Check MANUAL_BUILD_WINDOWS.md for detailed instructions
