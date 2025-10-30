Set WshShell = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")

' Get the directory where this script is located
scriptDir = fso.GetParentFolderName(WScript.ScriptFullName)

' Change to the script directory and run npm run gui
' 0 = Hide window, False = Don't wait
command = "cmd /c cd /d """ & scriptDir & """ && npm run gui"
WshShell.Run command, 0, False

Set WshShell = Nothing
Set fso = Nothing

