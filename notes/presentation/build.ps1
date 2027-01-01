# Run .\build.ps1 for both PDFs and the source ZIP. PowerPoint is a separate snapshot.
param([switch]$TalkOnly)
$ErrorActionPreference = 'Stop'
Push-Location -LiteralPath $PSScriptRoot
try {
    New-Item -ItemType Directory -Force -Path 'output', 'output/.latex' | Out-Null
    $buildDir = (Resolve-Path -LiteralPath "output/.latex").Path
    $jobs = [ordered]@{'UDA-StrokeSeg-Beamer-20min'='talk.tex'}
    if (!$TalkOnly) { $jobs['UDA-StrokeSeg']='presentation.tex' }
    foreach ($job in $jobs.Keys) {
        $inputFile = $jobs[$job]
        foreach ($pass in 1..2) {
            & pdflatex -halt-on-error -interaction=nonstopmode -file-line-error "-output-directory=$buildDir" "-jobname=$job" $inputFile
            if ($LASTEXITCODE -ne 0) { throw "pdfLaTeX failed on pass $pass. Check output/.latex/$job.log." }
        }
        $issues = Select-String -Path "output/.latex/$job.log" -Pattern 'Overfull|undefined references'
        if ($issues) { Write-Warning ($issues.Line -join [Environment]::NewLine) }
        Copy-Item -LiteralPath "output/.latex/$job.pdf" -Destination "output/$job.pdf" -Force
    }
    Compress-Archive -Path 'presentation.tex','talk.tex','contents','figures','images','Rehearsal.md','render_defense.py','defense.css','print_defense.cjs','export_powerpoint.py','diagram_details.py','audit_deck.py','report-titles.txt','Script.md','QnA.md','build.ps1' -DestinationPath 'output/UDA-StrokeSeg-source.zip' -Force
} finally {
    Pop-Location
}
