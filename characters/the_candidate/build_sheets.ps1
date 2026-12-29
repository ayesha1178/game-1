param(
    [string]$RefDir = "c:\Users\ayesh\OneDrive\Desktop\game\characters\the_candidate\references",
    [string]$OutDir = "c:\Users\ayesh\OneDrive\Desktop\game\characters\the_candidate\sheets"
)

Add-Type -AssemblyName System.Drawing
New-Item -ItemType Directory -Force -Path $OutDir | Out-Null

function Build-ContactSheet {
    param(
        [string]$Title,
        [string]$Subtitle,
        [array]$Items,
        [string]$OutputPath,
        [int]$Cols = 4,
        [int]$CellW = 540,
        [int]$CellH = 720
    )

    $existing = $Items | Where-Object { Test-Path (Join-Path $RefDir $_.File) }
    if ($existing.Count -eq 0) {
        Write-Host "Skipping $OutputPath - no source images found."
        return
    }

    $Rows = [math]::Ceiling($Items.Count / $Cols)
    $Pad = 24
    $HeaderH = 92
    $LabelH = 44
    $CanvasW = $Pad + $Cols * ($CellW + $Pad)
    $CanvasH = $HeaderH + $Pad + $Rows * ($CellH + $LabelH + $Pad)

    $bmp = New-Object System.Drawing.Bitmap($CanvasW, $CanvasH)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::ClearTypeGridFit

    # Dark studio slate background
    $bgBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(24, 26, 30))
    $g.FillRectangle($bgBrush, 0, 0, $CanvasW, $CanvasH)

    # Header bar
    $headerBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(34, 37, 43))
    $g.FillRectangle($headerBrush, 0, 0, $CanvasW, $HeaderH)
    $accentPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(118, 169, 214), 2)
    $g.DrawLine($accentPen, 0, $HeaderH, $CanvasW, $HeaderH)

    $titleFont = New-Object System.Drawing.Font("Segoe UI", 24, [System.Drawing.FontStyle]::Bold)
    $subFont = New-Object System.Drawing.Font("Segoe UI", 12, [System.Drawing.FontStyle]::Regular)
    $labelFont = New-Object System.Drawing.Font("Segoe UI", 12, [System.Drawing.FontStyle]::Bold)
    $whiteBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(240, 242, 245))
    $mutedBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(165, 174, 186))
    $cellBg = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(138, 141, 145))
    $borderPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(62, 68, 76), 1)
    $labelBg = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(36, 40, 46))

    $g.DrawString($Title, $titleFont, $whiteBrush, $Pad, 18)
    $g.DrawString($Subtitle, $subFont, $mutedBrush, $Pad, 58)

    $sf = New-Object System.Drawing.StringFormat
    $sf.Alignment = [System.Drawing.StringAlignment]::Center
    $sf.LineAlignment = [System.Drawing.StringAlignment]::Center

    for ($i = 0; $i -lt $Items.Count; $i++) {
        $col = $i % $Cols
        $row = [math]::Floor($i / $Cols)
        $x = $Pad + $col * ($CellW + $Pad)
        $y = $HeaderH + $Pad + $row * ($CellH + $LabelH + $Pad)

        $g.FillRectangle($cellBg, $x, $y, $CellW, $CellH)
        $imgPath = Join-Path $RefDir $Items[$i].File
        if (Test-Path $imgPath) {
            $img = [System.Drawing.Image]::FromFile($imgPath)
            # Aspect-fit inside cell
            $ratio = [math]::Min($CellW / $img.Width, $CellH / $img.Height)
            $dw = [int]($img.Width * $ratio)
            $dh = [int]($img.Height * $ratio)
            $dx = $x + [int](($CellW - $dw) / 2)
            $dy = $y + [int](($CellH - $dh) / 2)
            $g.DrawImage($img, $dx, $dy, $dw, $dh)
            $img.Dispose()
        } else {
            $g.DrawString("PENDING", $labelFont, $whiteBrush, (New-Object System.Drawing.RectangleF($x, $y, $CellW, $CellH)), $sf)
        }

        $g.FillRectangle($labelBg, $x, $y + $CellH, $CellW, $LabelH)
        $g.DrawRectangle($borderPen, $x, $y, $CellW, $CellH + $LabelH)
        $labelY = $y + $CellH
        $labelRect = New-Object System.Drawing.RectangleF($x, $labelY, $CellW, $LabelH)
        $g.DrawString($Items[$i].Label, $labelFont, $whiteBrush, $labelRect, $sf)
    }

    $bmp.Save($OutputPath, [System.Drawing.Imaging.ImageFormat]::Png)
    $g.Dispose()
    $bmp.Dispose()
    Write-Host "Saved $OutputPath"
}

Build-ContactSheet -Title "THE CANDIDATE - Full-Body A-Pose Turnaround" `
    -Subtitle "UE5 Studio Reference | 23yo Male | Light Blue Formal Shirt, Charcoal Trousers, Brown Derby Shoes, Wristwatch" `
    -Cols 4 `
    -Items @(
        @{ File = "01_apose_front.jpg"; Label = "01  FRONT A-POSE" },
        @{ File = "02_apose_back.jpg";  Label = "02  BACK A-POSE" },
        @{ File = "03_apose_left.jpg";  Label = "03  LEFT-SIDE A-POSE" },
        @{ File = "04_apose_right.jpg"; Label = "04  RIGHT-SIDE A-POSE" }
    ) `
    -OutputPath (Join-Path $OutDir "sheet_01_apose_turnaround.png")

Build-ContactSheet -Title "THE CANDIDATE - Facial Angles & Close-Up Identity" `
    -Subtitle "Locked Facial Identity | 85mm Studio Portrait | Neutral Baseline" `
    -Cols 3 `
    -Items @(
        @{ File = "06_facial_profile_left.jpg";  Label = "06  LEFT FACIAL PROFILE" },
        @{ File = "05_facial_closeup_front.jpg"; Label = "05  FRONT FACIAL CLOSE-UP" },
        @{ File = "07_facial_profile_right.jpg"; Label = "07  RIGHT FACIAL PROFILE" }
    ) `
    -OutputPath (Join-Path $OutDir "sheet_02_facial_angles.png")

Build-ContactSheet -Title "THE CANDIDATE - Facial Expression Blendshape Targets" `
    -Subtitle "Corporate Interview Simulation States | ARKit-52 Mapped Expression Reference" `
    -Cols 5 `
    -CellW 432 -CellH 576 `
    -Items @(
        @{ File = "08_expression_neutral.jpg";     Label = "08  NEUTRAL" },
        @{ File = "09_expression_nervous.jpg";     Label = "09  NERVOUS" },
        @{ File = "10_expression_happy.jpg";       Label = "10  HAPPY" },
        @{ File = "11_expression_embarrassed.jpg"; Label = "11  EMBARRASSED" },
        @{ File = "12_expression_surprised.jpg";   Label = "12  SURPRISED" }
    ) `
    -OutputPath (Join-Path $OutDir "sheet_03_expressions.png")
