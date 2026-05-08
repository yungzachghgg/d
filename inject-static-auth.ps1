$root = (Resolve-Path 'c:\My Web Sites\https___pornokol.net_en_').Path.TrimEnd('\')
$files = Get-ChildItem -Path $root -Filter '*.html' -Recurse -File
$fixed = 0

foreach ($file in $files) {
    $content = Get-Content $file.FullName -Raw
    $original = $content

    # Check if auth-static.js is already included
    if ($content -match 'auth-static\.js') { continue }

    # Add auth-static.js before auth-ui.js
    if ($content -match 'auth-ui\.js') {
        $content = $content -replace '(<script src="[^"]*auth-ui\.js"></script>)', '<script src="../../auth-static.js"></script>`n$1'
    }

    if ($content -ne $original) {
        Set-Content -Path $file.FullName -Value $content -NoNewline
        $fixed++
    }
}

Write-Host ('Done! Injected auth-static.js into ' + $fixed + ' files.')
