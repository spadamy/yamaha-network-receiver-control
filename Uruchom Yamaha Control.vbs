Option Explicit
Dim fso, shell, scriptDir, exePath

Set fso = CreateObject("Scripting.FileSystemObject")
Set shell = CreateObject("WScript.Shell")

scriptDir = fso.GetParentFolderName(WScript.ScriptFullName)
exePath = fso.BuildPath(scriptDir, "YamahaControl.exe")

If fso.FileExists(exePath) Then
    shell.Run """" & exePath & """", 1, False
End If
