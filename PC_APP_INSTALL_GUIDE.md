# 🖥️ PC App Installation Guide

## What You Get

The Degentralized Wallet PC app comes as installers for multiple platforms:

### 🪟 Windows
- **NSIS Installer** (`.exe`) - Full installer with wizard
  - Creates desktop shortcut
  - Adds to Start Menu
  - Can choose installation directory
  - Recommended for most users

- **Portable** (`.exe`) - No installation needed
  - Run directly from USB drive
  - No admin rights required
  - Perfect for portable use

### 🐧 Linux
- **AppImage** (`.AppImage`) - Universal Linux package
  - Works on all distributions
  - No installation needed
  - Just make executable and run

- **DEB Package** (`.deb`) - For Debian/Ubuntu
  - Native package manager integration
  - Automatic updates through package manager
  - Desktop integration

### 🍎 macOS
- **DMG Image** (`.dmg`) - Standard Mac installer
  - Drag-and-drop installation
  - Native macOS experience

- **ZIP Archive** (`.zip`) - Alternative format
  - Extract and run
  - No DMG mounting needed

---

## 📦 Download

After the workflow runs successfully:

1. Go to: https://github.com/GreatApe42069/Degentralized_Wallet/actions
2. Click on your successful workflow run
3. Scroll to "Artifacts" section
4. Download `pc-app` artifact
5. Extract the ZIP file
6. Choose your platform installer

---

## 🪟 Windows Installation

### Option 1: NSIS Installer (Recommended)

**File**: `Degentralized Wallet-{version}-x64.exe` or `Degentralized Wallet-{version}-ia32.exe`

1. **Download** the installer
2. **Double-click** the `.exe` file
3. **Windows SmartScreen** may appear:
   - Click "More info"
   - Click "Run anyway"
   - (This happens because the app isn't signed with a code signing certificate)
4. **Installation Wizard** opens:
   - Click "Next"
   - Choose installation location (or keep default)
   - Check "Create desktop shortcut" ✅
   - Click "Install"
5. **Launch** the app:
   - Find "Degentralized Wallet" icon on desktop
   - OR find in Start Menu
   - Double-click to launch

**Location**: Default is `C:\Users\YourName\AppData\Local\Programs\degentralized-wallet\`

### Option 2: Portable Version

**File**: `Degentralized Wallet-{version}-x64.exe` (portable)

1. **Download** the portable exe
2. **Move** it to your desired location (Desktop, USB drive, etc.)
3. **Double-click** to run
4. No installation needed!

**Perfect for**:
- USB drives
- Shared computers
- Testing without installation

---

## 🐧 Linux Installation

### Option 1: AppImage (Recommended for most distros)

**File**: `Degentralized-Wallet-{version}.AppImage`

1. **Download** the AppImage file
2. **Make it executable**:
   ```bash
   chmod +x Degentralized-Wallet-*.AppImage
   ```
3. **Run it**:
   ```bash
   ./Degentralized-Wallet-*.AppImage
   ```

**Or using GUI**:
- Right-click the file
- Properties → Permissions → "Allow executing file as program" ✅
- Double-click to run

**Optional**: Integrate with desktop:
```bash
# Install AppImageLauncher (recommended)
sudo apt install appimagelauncher  # Ubuntu/Debian
# OR
sudo dnf install appimagelauncher  # Fedora

# Then just double-click the AppImage
# AppImageLauncher will offer to integrate it
```

### Option 2: DEB Package (Ubuntu/Debian/Mint)

**File**: `degentralized-wallet_{version}_amd64.deb`

1. **Download** the .deb file
2. **Install**:
   ```bash
   sudo dpkg -i degentralized-wallet_*.deb
   
   # If dependencies missing:
   sudo apt-get install -f
   ```

3. **Launch**:
   - Find "Degentralized Wallet" in application menu
   - OR run: `degentralized-wallet`

**Uninstall**:
```bash
sudo apt remove degentralized-wallet
```

---

## 🍎 macOS Installation

### Option 1: DMG Image (Recommended)

**File**: `Degentralized Wallet-{version}.dmg`

1. **Download** the DMG file
2. **Double-click** to mount
3. **Drag** "Degentralized Wallet" to Applications folder
4. **Eject** the DMG
5. **Launch** from Applications

**First Launch**:
- macOS may show "unidentified developer" warning
- Go to: System Preferences → Security & Privacy
- Click "Open Anyway"
- (This happens because the app isn't notarized by Apple)

### Option 2: ZIP Archive

**File**: `Degentralized-Wallet-{version}-mac.zip`

1. **Download** and extract
2. **Move** "Degentralized Wallet.app" to Applications
3. **Launch** from Applications

---

## ✨ Features

### Desktop Integration
- ✅ **Native Icon** - Beautiful Dogecoin-themed icon
- ✅ **Desktop Shortcut** - Quick access from desktop
- ✅ **Start Menu** (Windows) - Find in programs list
- ✅ **Application Menu** (macOS) - Native Mac experience
- ✅ **File Associations** - Opens wallet files

### Application Menu
The app includes a full menu bar:

**File Menu**:
- Quit (Ctrl/Cmd + Q)

**Edit Menu**:
- Undo (Ctrl/Cmd + Z)
- Redo (Ctrl/Cmd + Shift + Z)
- Cut (Ctrl/Cmd + X)
- Copy (Ctrl/Cmd + C)
- Paste (Ctrl/Cmd + V)

**View Menu**:
- Reload (Ctrl/Cmd + R)
- Force Reload (Ctrl/Cmd + Shift + R)
- Zoom In (Ctrl/Cmd + +)
- Zoom Out (Ctrl/Cmd + -)
- Reset Zoom (Ctrl/Cmd + 0)
- Fullscreen (F11)

**Help Menu**:
- About
- GitHub Repository

---

## 🎨 Icon

The app uses your DogeWallet_icon.png as the application icon:
- Windows: Icon in taskbar, Start Menu, and desktop shortcut
- Linux: Icon in application launcher and window
- macOS: Icon in Dock and Applications folder

---

## 🔧 Troubleshooting

### Windows: "Windows protected your PC"

This is Windows SmartScreen. The app isn't signed with a code signing certificate ($$$).

**Solution**:
1. Click "More info"
2. Click "Run anyway"

**Alternative**: Get a code signing certificate (~$200/year) to remove this warning.

### Linux: AppImage won't run

**Issue**: Permission denied

**Solution**:
```bash
chmod +x Degentralized-Wallet-*.AppImage
```

**Issue**: Missing FUSE

**Solution**:
```bash
# Ubuntu/Debian
sudo apt install fuse libfuse2

# Fedora
sudo dnf install fuse fuse-libs

# Arch
sudo pacman -S fuse2
```

### macOS: "Cannot open because developer cannot be verified"

**Solution**:
1. Right-click the app
2. Select "Open"
3. Click "Open" in dialog
4. OR go to: System Preferences → Security & Privacy → Click "Open Anyway"

### App won't start / White screen

**Issue**: Cache corruption

**Solution**:
```bash
# Windows
# Delete: C:\Users\YourName\AppData\Roaming\degentralized-wallet

# Linux
rm -rf ~/.config/degentralized-wallet

# macOS
rm -rf ~/Library/Application\ Support/degentralized-wallet
```

Then restart the app.

---

## 📏 System Requirements

### Minimum
- **RAM**: 2 GB
- **Disk Space**: 500 MB
- **OS**:
  - Windows 7 or later (64-bit or 32-bit)
  - Ubuntu 18.04 or later (or equivalent)
  - macOS 10.13 or later

### Recommended
- **RAM**: 4 GB or more
- **Disk Space**: 1 GB
- **OS**: Latest version of your operating system

---

## 🆚 PC App vs Web App vs Android App

| Feature | PC App | Web App | Android App |
|---------|--------|---------|-------------|
| Offline Use | ✅ Yes | ❌ No | ✅ Yes |
| Desktop Icon | ✅ Yes | ❌ No | ✅ Yes |
| Auto Updates | ⚠️ Manual | ✅ Auto | ✅ Auto |
| Installation | ✅ Easy | ❌ N/A | ✅ Easy |
| Notifications | ✅ Native | ⚠️ Limited | ✅ Native |
| File System Access | ✅ Yes | ❌ Limited | ⚠️ Limited |

**Use PC App if**:
- You want a desktop icon
- You prefer desktop applications
- You want offline access
- You need file system access

**Use Web App if**:
- You don't want to install anything
- You use multiple devices
- You want auto-updates
- You're on a restricted computer

**Use Android App if**:
- You're on mobile
- You want portability
- You need push notifications

---

## 🔄 Updates

### Auto-Update (Not Yet Implemented)

Currently, updates require downloading a new version.

**To update**:
1. Download new version
2. Run new installer (Windows/Mac)
3. OR replace old AppImage (Linux)

**Future**: The app will check for updates automatically.

### Manual Update Check

Check for new releases:
https://github.com/GreatApe42069/Degentralized_Wallet/releases

---

## 🗑️ Uninstallation

### Windows

**NSIS Installer**:
1. Settings → Apps → Degentralized Wallet
2. Click "Uninstall"
3. Follow wizard

**Portable**: Just delete the .exe file

### Linux

**AppImage**: Delete the file

**DEB**:
```bash
sudo apt remove degentralized-wallet
```

### macOS

1. Open Applications folder
2. Drag "Degentralized Wallet" to Trash
3. Empty Trash

**Clean user data**:
```bash
# macOS
rm -rf ~/Library/Application\ Support/degentralized-wallet

# Linux
rm -rf ~/.config/degentralized-wallet

# Windows
# Delete: C:\Users\YourName\AppData\Roaming\degentralized-wallet
```

---

## 💡 Tips

### Create Desktop Shortcut (Linux)

If AppImage doesn't create one automatically:

```bash
# Create .desktop file
cat > ~/.local/share/applications/degentralized-wallet.desktop << 'EOF'
[Desktop Entry]
Name=Degentralized Wallet
Exec=/path/to/Degentralized-Wallet.AppImage
Icon=/path/to/icon.png
Type=Application
Categories=Finance;Network;
EOF

# Make executable
chmod +x ~/.local/share/applications/degentralized-wallet.desktop
```

### Run from Command Line

**Windows**:
```cmd
"C:\Users\YourName\AppData\Local\Programs\degentralized-wallet\Degentralized Wallet.exe"
```

**Linux**:
```bash
degentralized-wallet  # If installed from deb
./Degentralized-Wallet-*.AppImage  # If using AppImage
```

**macOS**:
```bash
open -a "Degentralized Wallet"
```

---

## 🆘 Get Help

If you encounter issues:

1. **Check this guide** - Most issues are covered
2. **Check GitHub Issues**: https://github.com/GreatApe42069/Degentralized_Wallet/issues
3. **Create an issue** with:
   - Operating system and version
   - Error message
   - Steps to reproduce

---

## 📊 File Sizes (Approximate)

- **Windows NSIS Installer**: ~80-100 MB
- **Windows Portable**: ~80-100 MB
- **Linux AppImage**: ~90-110 MB
- **Linux DEB**: ~80-100 MB
- **macOS DMG**: ~85-105 MB

---

**Enjoy your Degentralized Wallet desktop app!** 🎉

**Version**: 1.0.0  
**Last Updated**: 2026-01-26
