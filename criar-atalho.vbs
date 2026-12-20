' Duplo clique para criar o atalho "Xadrez" na Área de Trabalho (com o logotipo do cavalo).
' O atalho aponta para ESTA pasta: copie a pasta do jogo para o computador antes
' (ex.: Documentos) e rode este arquivo de lá. Se mudar a pasta de lugar, rode de novo.
Option Explicit
Dim fso, sh, pasta, desktop, lnk
Set fso = CreateObject("Scripting.FileSystemObject")
Set sh  = CreateObject("WScript.Shell")
pasta   = fso.GetParentFolderName(WScript.ScriptFullName)
desktop = sh.SpecialFolders("Desktop")   ' acerta também quando a Área de Trabalho está no OneDrive

Set lnk = sh.CreateShortcut(desktop & "\Xadrez.lnk")
lnk.TargetPath       = sh.ExpandEnvironmentStrings("%SystemRoot%") & "\System32\wscript.exe"
lnk.Arguments        = """" & pasta & "\iniciar-xadrez.vbs"""
lnk.WorkingDirectory = pasta
lnk.IconLocation     = pasta & "\img\logo.ico"
lnk.Description      = "Jogar xadrez"
lnk.Save

MsgBox "Pronto! O atalho ""Xadrez"" foi criado na Área de Trabalho.", 64, "Xadrez"
