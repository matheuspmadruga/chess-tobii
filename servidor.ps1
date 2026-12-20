# Servidor local + navegador em tela cheia para o Xadrez Tobii.
# Usa só o que já vem no Windows 11 (PowerShell 5.1 + HttpListener + Edge).
# Não precisa de Python, de administrador nem de instalação.
# Normalmente é chamado por "iniciar-xadrez.vbs" (sem janela de console).
# Fecha o servidor sozinho quando a janela do jogo é fechada.

$ErrorActionPreference = 'Stop'

$root     = Split-Path -Parent $MyInvocation.MyCommand.Path   # pasta do jogo (qualquer caminho)
$dataDir  = Join-Path $env:LOCALAPPDATA 'XadrezTobii'          # perfil do navegador, porta e log
$logFile  = Join-Path $dataDir 'log.txt'
$portFile = Join-Path $dataDir 'porta.txt'
$basePort = 8765        # porta fixa preferida: o localStorage (som, partida salva) é por endereço

New-Item -ItemType Directory -Force -Path $dataDir | Out-Null

function Write-Log($msg) {
    try { Add-Content -Path $logFile -Value ("{0:yyyy-MM-dd HH:mm:ss}  {1}" -f (Get-Date), $msg) } catch {}
}

function Show-Error($msg) {
    # Aviso simples em português (o jogo não tem console visível)
    try {
        Add-Type -AssemblyName System.Windows.Forms
        [System.Windows.Forms.MessageBox]::Show($msg, 'Xadrez', 'OK', 'Error') | Out-Null
    } catch {}
}

# --- Procura o Edge (ou o Chrome, se não houver Edge) ---
function Find-Browser {
    $candidates = @(
        "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe",
        "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe",
        "$env:LOCALAPPDATA\Microsoft\Edge\Application\msedge.exe",
        "$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
        "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe",
        "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe"
    )
    foreach ($c in $candidates) { if ($c -and (Test-Path $c)) { return $c } }
    return $null
}

# Abre o jogo em janela de aplicativo maximizada, sem barra de endereço.
# Perfil próprio (--user-data-dir): não mexe no Edge normal e o processo só termina ao fechar a janela.
function Start-Game($browser, $url) {
    $edgeArgs = @(
        "--app=$url",
        '--start-maximized',   # janela maximizada (não tela cheia): barra de tarefas e botões de fechar/minimizar continuam visíveis
        "--user-data-dir=`"$dataDir\perfil`"",
        '--no-first-run',
        '--no-default-browser-check',
        '--disable-background-mode',
        '--disable-features=Translate,msStartupBoost'
    )
    return Start-Process -FilePath $browser -ArgumentList $edgeArgs -PassThru
}

$browser = Find-Browser
if (-not $browser) {
    Show-Error 'Não encontrei o Microsoft Edge nem o Google Chrome neste computador.'
    exit 1
}

# --- Só uma cópia do servidor por vez ---
$createdNew = $false
$mutex = New-Object System.Threading.Mutex($true, 'Local\XadrezTobiiServidor', [ref]$createdNew)
if (-not $createdNew) {
    # Já há um servidor rodando: só abre outra janela do jogo nele.
    try {
        $port = [int](Get-Content $portFile -ErrorAction Stop | Select-Object -First 1)
        Start-Game $browser "http://localhost:$port/" | Out-Null
    } catch { Write-Log "Falha ao reabrir: $_" }
    exit 0
}

# --- Tipos de arquivo (o .wasm precisa de application/wasm) ---
$mime = @{
    '.html' = 'text/html; charset=utf-8';  '.js'   = 'text/javascript; charset=utf-8'
    '.css'  = 'text/css; charset=utf-8';   '.json' = 'application/json; charset=utf-8'
    '.wasm' = 'application/wasm';          '.webp' = 'image/webp'
    '.png'  = 'image/png';                 '.svg'  = 'image/svg+xml'
    '.ico'  = 'image/x-icon';              '.ogg'  = 'audio/ogg'
    '.woff2'= 'font/woff2';                '.txt'  = 'text/plain; charset=utf-8'
}

# --- Sobe o servidor (só em localhost, não precisa de administrador) ---
$listener = $null
$port = $basePort
for ($i = 0; $i -lt 20; $i++) {
    $port = $basePort + $i
    try {
        $l = New-Object System.Net.HttpListener
        $l.Prefixes.Add("http://localhost:$port/")
        $l.Start()
        $listener = $l
        break
    } catch { Write-Log "Porta $port ocupada: $_" }
}
if (-not $listener) {
    Show-Error 'Não consegui iniciar o servidor do jogo (portas ocupadas).'
    exit 1
}
Set-Content -Path $portFile -Value $port
Write-Log "Servidor em http://localhost:$port/ servindo $root"

$quit = $false
$proc = Start-Game $browser "http://localhost:$port/"
$rootFull = [System.IO.Path]::GetFullPath($root)

function Send-Response($ctx, $status, [byte[]]$bytes, $type) {
    $r = $ctx.Response
    $r.StatusCode = $status
    $r.ContentType = $type
    $r.Headers.Add('Cache-Control', 'no-cache')
    $r.ContentLength64 = $bytes.Length
    $r.OutputStream.Write($bytes, 0, $bytes.Length)
    $r.OutputStream.Close()
}

try {
    $task = $listener.GetContextAsync()
    # Enquanto a janela do jogo estiver aberta, atende os pedidos
    while (-not $proc.HasExited -and -not $quit) {
        if (-not $task.Wait(250)) { continue }
        $ctx = $task.Result
        $task = $listener.GetContextAsync()
        try {
            # Botão "Sair" do jogo: só POST com o cabeçalho X-Xadrez (outra página não consegue enviar sem pré-verificação)
            if ($ctx.Request.Url.AbsolutePath -eq '/sair') {
                if ($ctx.Request.HttpMethod -eq 'POST' -and $ctx.Request.Headers['X-Xadrez'] -eq '1') {
                    Send-Response $ctx 200 ([System.Text.Encoding]::UTF8.GetBytes('ok')) 'text/plain; charset=utf-8'
                    $quit = $true
                } else {
                    Send-Response $ctx 403 ([System.Text.Encoding]::UTF8.GetBytes('proibido')) 'text/plain; charset=utf-8'
                }
                continue
            }
            $rel = [System.Uri]::UnescapeDataString($ctx.Request.Url.AbsolutePath).TrimStart('/')
            if ($rel -eq '') { $rel = 'index.html' }
            $file = [System.IO.Path]::GetFullPath((Join-Path $rootFull $rel))
            # Só serve arquivos de dentro da pasta do jogo
            if (-not $file.StartsWith($rootFull, [System.StringComparison]::OrdinalIgnoreCase) -or
                -not (Test-Path -LiteralPath $file -PathType Leaf)) {
                Send-Response $ctx 404 ([System.Text.Encoding]::UTF8.GetBytes('Não encontrado')) 'text/plain; charset=utf-8'
                continue
            }
            $ext = [System.IO.Path]::GetExtension($file).ToLowerInvariant()
            $type = $mime[$ext]
            if (-not $type) { $type = 'application/octet-stream' }
            Send-Response $ctx 200 ([System.IO.File]::ReadAllBytes($file)) $type
        } catch {
            # Navegador cancelou o pedido, etc.: segue em frente
            Write-Log "Pedido falhou: $_"
            try { $ctx.Response.Abort() } catch {}
        }
    }
} finally {
    # Se saiu pelo botão "Sair", fecha a janela do jogo (e qualquer processo do perfil do jogo)
    if ($quit) {
        try { $proc.CloseMainWindow() | Out-Null; Start-Sleep -Milliseconds 800 } catch {}
        try {
            Get-CimInstance Win32_Process -Filter "Name='msedge.exe' OR Name='chrome.exe'" |
                Where-Object { $_.CommandLine -and $_.CommandLine.Contains("$dataDir\perfil") } |
                ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
        } catch { Write-Log "Falha ao fechar o navegador: $_" }
    }
    try { $listener.Stop() } catch {}
    try { $mutex.ReleaseMutex() } catch {}
    Write-Log 'Encerrado.'
}
