param(
    [string]$BaseUrl = "https://api.dify.ai",
    [switch]$RunSmokeTest
)

$ErrorActionPreference = "Stop"

function Set-EnvValue {
    param(
        [System.Collections.Generic.List[string]]$Lines,
        [string]$Name,
        [string]$Value
    )

    $pattern = '^\s*' + [regex]::Escape($Name) + '\s*='
    for ($i = 0; $i -lt $Lines.Count; $i++) {
        if ($Lines[$i] -match $pattern) {
            $Lines[$i] = "$Name=$Value"
            return
        }
    }
    $Lines.Add("$Name=$Value")
}

function Protect-ErrorText {
    param([string]$Message)
    if ([string]::IsNullOrWhiteSpace($Message)) { return "Unknown error" }
    $Message = $Message -replace '(?i)Bearer\s+\S+', 'Bearer [REDACTED]'
    $Message = $Message -replace '(?i)(api[_-]?key|authorization|secret|token)(\s*[:=]\s*)[^,;\s"]+', '$1$2[REDACTED]'
    return $Message
}

$parsedBase = [Uri]$BaseUrl
if ($parsedBase.Scheme -ne "https" -or -not $parsedBase.Host -or $parsedBase.UserInfo -or $parsedBase.Query -or $parsedBase.Fragment -or $parsedBase.AbsolutePath.Trim("/") -ne "") {
    throw "BaseUrl must be an HTTPS origin only, such as https://api.dify.ai"
}
$BaseUrl = $BaseUrl.TrimEnd("/")

$backendDir = Split-Path -Parent $PSScriptRoot
$repoRoot = Split-Path -Parent $backendDir
$envPath = Join-Path $backendDir ".env"
$examplePath = Join-Path $repoRoot ".env.example"

if (-not (Test-Path -LiteralPath $envPath)) {
    if (-not (Test-Path -LiteralPath $examplePath)) { throw "backend/.env and repository .env.example were not found." }
    Copy-Item -LiteralPath $examplePath -Destination $envPath
    Write-Host "Created backend/.env from .env.example."
}

Write-Host "Dify SmartNet setup"
Write-Host "Base URL: $BaseUrl"
Write-Host "Checking the Dify app key without running a model request..."

$secureKey = Read-Host "Paste the Dify Workflow app API key (input is hidden)" -AsSecureString
if ($secureKey.Length -lt 16) { throw "The Dify API key appears too short." }

$ptr = [IntPtr]::Zero
$apiKey = $null
try {
    $ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secureKey)
    $apiKey = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr)

    $info = Invoke-RestMethod -Method Get -Uri "$BaseUrl/v1/info" -Headers @{ Authorization = "Bearer $apiKey"; Accept = "application/json" } -TimeoutSec 20

    if (-not $info.mode -or "$($info.mode)".ToLowerInvariant() -ne "workflow") {
        $mode = if ($info.mode) { [string]$info.mode } else { "unknown" }
        throw "The Dify key is valid, but the app mode is '$mode'. SmartNet requires a published Workflow app."
    }

    Write-Host "Dify API authentication: PASS" -ForegroundColor Green
    Write-Host "Dify app mode: workflow"
    if ($info.name) { Write-Host "Dify app name: $($info.name)" }

    $lines = [System.Collections.Generic.List[string]]::new()
    foreach ($line in [System.IO.File]::ReadAllLines($envPath)) { $lines.Add($line) }

    $backupPath = "$envPath.bak.dify.$(Get-Date -Format 'yyyyMMdd-HHmmss')"
    Copy-Item -LiteralPath $envPath -Destination $backupPath

    Set-EnvValue -Lines $lines -Name "AGENT_RUNTIME" -Value "dify"
    Set-EnvValue -Lines $lines -Name "DIFY_ENABLED" -Value "true"
    Set-EnvValue -Lines $lines -Name "DIFY_BASE_URL" -Value $BaseUrl
    Set-EnvValue -Lines $lines -Name "DIFY_API_KEY" -Value $apiKey
    Set-EnvValue -Lines $lines -Name "DIFY_TIMEOUT_SECONDS" -Value "45"
    Set-EnvValue -Lines $lines -Name "DIFY_OUTPUT_KEY" -Value "result_json"
    Set-EnvValue -Lines $lines -Name "N8N_ENABLED" -Value "false"

    [System.IO.File]::WriteAllText($envPath, [string]::Join([Environment]::NewLine, $lines), [System.Text.UTF8Encoding]::new($false))
    Write-Host "backend/.env updated successfully."
    Write-Host "Backup created: $backupPath"
    Write-Host "n8n was disabled in this Backend environment only; its local workflows were not deleted."

    if ($RunSmokeTest) {
        Write-Host ""
        Write-Host "Running exactly one Dify workflow smoke test for agent 01..."

        $requestId = [Guid]::NewGuid().ToString()
        $safePayload = @{ request_id = $requestId } | ConvertTo-Json -Compress -Depth 5
        $body = @{
            inputs = @{
                agent_id = "01"
                request_id = $requestId
                payload_json = $safePayload
            }
            response_mode = "blocking"
            user = "smartnet-bootstrap-check"
        } | ConvertTo-Json -Compress -Depth 8

        try {
            $run = Invoke-RestMethod -Method Post -Uri "$BaseUrl/v1/workflows/run" -Headers @{ Authorization = "Bearer $apiKey"; Accept = "application/json" } -ContentType "application/json" -Body $body -TimeoutSec 90
        }
        catch {
            $statusCode = $null
            if ($_.Exception.Response -and $_.Exception.Response.StatusCode) { $statusCode = [int]$_.Exception.Response.StatusCode }
            $message = Protect-ErrorText -Message $_.Exception.Message
            if ($statusCode) { throw "Dify workflow smoke test failed (HTTP $statusCode): $message" }
            throw "Dify workflow smoke test failed: $message"
        }

        $workflowData = if ($run.data) { $run.data } else { $run }
        if ($workflowData.status -ne "succeeded") {
            $runStatus = if ($workflowData.status) { $workflowData.status } else { "unknown" }
            throw "Dify Workflow did not succeed. Status: $runStatus"
        }

        if (-not $workflowData.outputs -or -not ($workflowData.outputs.PSObject.Properties.Name -contains "result_json")) {
            throw "Dify Workflow succeeded, but its outputs do not contain the required result_json field."
        }

        $resultValue = $workflowData.outputs.result_json
        if ($resultValue -is [string]) {
            try { $agentResult = $resultValue | ConvertFrom-Json -ErrorAction Stop }
            catch { throw "Dify Workflow result_json is not valid JSON." }
        }
        else {
            $agentResult = $resultValue
        }

        if ($null -eq $agentResult -or $agentResult -is [string] -or $agentResult -is [ValueType]) {
            throw "Dify Workflow returned an empty or non-object result_json."
        }

        $agentStatus = if ($agentResult.status) { [string]$agentResult.status } else { "result_received" }
        Write-Host "Dify workflow smoke test: PASS" -ForegroundColor Green
        Write-Host "Agent: 01 - Repository Auditor"
        Write-Host "Workflow status: $($workflowData.status)"
        Write-Host "Agent result status: $agentStatus"
        Write-Host "Request ID: $requestId"
    }
    else {
        Write-Host "No model request was sent. Re-run with -RunSmokeTest to execute one agent 01 test."
    }

    Write-Host ""
    Write-Host "Restart FastAPI from the backend directory to load the updated environment."
}
finally {
    if ($ptr -ne [IntPtr]::Zero) { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr) }
    if ($secureKey) { $secureKey.Dispose() }
    $apiKey = $null
}
