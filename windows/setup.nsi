Unicode true
!include "MUI2.nsh"
Name "Sổ tay TDV OTC"
OutFile "SoTayTDVOTC-Setup-1.8.1.exe"
RequestExecutionLevel user
InstallDir "$LOCALAPPDATA\Programs\SoTayTDVOTC"
SetCompressor /SOLID lzma
!define MUI_ICON "app.ico"
!define MUI_UNICON "app.ico"
!define MUI_FINISHPAGE_RUN "$INSTDIR\SoTayTDVOTC.exe"
!define MUI_FINISHPAGE_RUN_TEXT "Mở Sổ tay TDV OTC"
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "Vietnamese"
VIProductVersion "1.8.1.0"
VIAddVersionKey "ProductName" "So tay TDV OTC"
VIAddVersionKey "FileVersion" "1.8.1"
VIAddVersionKey "FileDescription" "So tay TDV OTC - cai dat"
VIAddVersionKey "LegalCopyright" "chieneagle"
Section "App"
  SetOutPath "$INSTDIR"
  File "SoTayTDVOTC.exe"
  File "app.ico"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  CreateShortcut "$DESKTOP\Sổ tay TDV OTC.lnk" "$INSTDIR\SoTayTDVOTC.exe" "" "$INSTDIR\app.ico"
  CreateDirectory "$SMPROGRAMS\Sổ tay TDV OTC"
  CreateShortcut "$SMPROGRAMS\Sổ tay TDV OTC\Sổ tay TDV OTC.lnk" "$INSTDIR\SoTayTDVOTC.exe" "" "$INSTDIR\app.ico"
  CreateShortcut "$SMPROGRAMS\Sổ tay TDV OTC\Gỡ cài đặt.lnk" "$INSTDIR\Uninstall.exe"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\SoTayTDVOTC" "DisplayName" "Sổ tay TDV OTC"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\SoTayTDVOTC" "DisplayVersion" "1.8.1"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\SoTayTDVOTC" "DisplayIcon" "$INSTDIR\app.ico"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\SoTayTDVOTC" "UninstallString" "$\"$INSTDIR\Uninstall.exe$\""
  WriteRegDWORD HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\SoTayTDVOTC" "NoModify" 1
SectionEnd
Section "Uninstall"
  Delete "$DESKTOP\Sổ tay TDV OTC.lnk"
  RMDir /r "$SMPROGRAMS\Sổ tay TDV OTC"
  Delete "$INSTDIR\SoTayTDVOTC.exe"
  Delete "$INSTDIR\app.ico"
  Delete "$INSTDIR\Uninstall.exe"
  RMDir "$INSTDIR"
  DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\SoTayTDVOTC"
SectionEnd
