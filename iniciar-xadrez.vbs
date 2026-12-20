' Duplo clique para jogar: abre o servidor local e o jogo em tela cheia,
' sem janela de console e sem precisar de Python nem de administrador.
' Funciona de qualquer pasta (inclusive copiada por pen drive).
Option Explicit
Dim fso, sh, pasta, cmd
Set fso = CreateObject("Scripting.FileSystemObject")
Set sh  = CreateObject("WScript.Shell")
pasta = fso.GetParentFolderName(WScript.ScriptFullName)
' -ExecutionPolicy Bypass vale só para esta execução: não pede nada e não muda o Windows
cmd = "powershell.exe -NoProfile -NonInteractive -ExecutionPolicy Bypass -WindowStyle Hidden -File """ & pasta & "\servidor.ps1"""
' 0 = janela oculta; False = não espera terminar
sh.Run cmd, 0, False
