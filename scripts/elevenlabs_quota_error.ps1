param(
  [string]$AgentId = "agent_8401kqks9pchf7ktcf1rxym3tqa0",
  [string]$Message = "Agent has reached 100 credential uses and is now blocked from initiating new calls until quota is increased or reset.",
  [string]$Suggestion = "Verify ElevenLabs billing & rotate keys."
)

$width = 60
$border = "+" + ("-" * ($width)) + "+"

function PrintLine($text) {
  $inner = $width - 2
  if ($null -eq $text) { $text = "" }
  if ($text.Length -gt $inner) { $trimmed = $text.Substring(0,$inner) } else { $trimmed = $text }
  Write-Host ("| " + $trimmed.PadRight($inner) + " |") -ForegroundColor Yellow
}

Write-Host ""
Write-Host $border -ForegroundColor Yellow
PrintLine "ERROR: ElevenLabs Agent Quota Exceeded"
PrintLine ("Agent ID: " + $AgentId)
PrintLine ("Message: " + $Message)
PrintLine ""
PrintLine ("Suggested action: " + $Suggestion)
Write-Host $border -ForegroundColor Yellow
Write-Host ""

# Example usage:
# powershell -ExecutionPolicy Bypass -File Team_BeyondMinus/frontend/scripts/elevenlabs_quota_error.ps1 -AgentId "agent_XXXX" -Message "Custom message" -Suggestion "Do X"
