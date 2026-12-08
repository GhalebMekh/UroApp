# Generates the Android launcher icons from the iOS app icon.
#   powershell -File tools/android-icons.ps1
# Legacy (API 24-25): the full square icon, and a circle crop for ic_launcher_round.
# Adaptive (API 26+): the white "U" lifted out of the icon onto a transparent
# foreground, shrunk into the 66dp safe zone; the background is the violet
# gradient in res/drawable/ic_launcher_background.xml.
Add-Type -AssemblyName System.Drawing
$root = Split-Path -Parent $PSScriptRoot
$src = [System.Drawing.Bitmap]::FromFile((Join-Path $root 'ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-1024.png'))
$res = Join-Path $root 'android/app/src/main/res'

# Foreground: white where the icon is white, alpha from how white it is (keeps anti-aliasing).
$fgFull = New-Object System.Drawing.Bitmap 1024, 1024, ([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
for ($y = 0; $y -lt 1024; $y++) {
  for ($x = 0; $x -lt 1024; $x++) {
    $c = $src.GetPixel($x, $y)
    $m = [Math]::Min($c.R, [Math]::Min($c.G, $c.B))
    $a = [int][Math]::Max(0, [Math]::Min(255, ($m - 150) * 255 / 105))
    if ($a -gt 0) { $fgFull.SetPixel($x, $y, [System.Drawing.Color]::FromArgb($a, 255, 255, 255)) }
  }
}

function Save-Scaled($img, $size, $path, [double]$scale = 1.0, [switch]$circle) {
  $bmp = New-Object System.Drawing.Bitmap $size, $size, ([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.InterpolationMode = 'HighQualityBicubic'; $g.SmoothingMode = 'AntiAlias'; $g.PixelOffsetMode = 'HighQuality'
  $g.Clear([System.Drawing.Color]::Transparent)
  if ($circle) {
    $gp = New-Object System.Drawing.Drawing2D.GraphicsPath
    $gp.AddEllipse(0, 0, $size, $size); $g.SetClip($gp)
  }
  $w = $size * $scale; $o = ($size - $w) / 2
  $g.DrawImage($img, [single]$o, [single]$o, [single]$w, [single]$w)
  $g.Dispose(); $bmp.Save($path, [System.Drawing.Imaging.ImageFormat]::Png); $bmp.Dispose()
}

$densities = @{ mdpi = 1.0; hdpi = 1.5; xhdpi = 2.0; xxhdpi = 3.0; xxxhdpi = 4.0 }
foreach ($d in $densities.Keys) {
  $f = $densities[$d]; $dir = Join-Path $res "mipmap-$d"
  Save-Scaled $src ([int](48 * $f)) (Join-Path $dir 'ic_launcher.png')
  Save-Scaled $src ([int](48 * $f)) (Join-Path $dir 'ic_launcher_round.png') -circle
  # The U spans ~78% of the icon's diagonal from centre; 0.72 keeps it inside the 66dp circle.
  Save-Scaled $fgFull ([int](108 * $f)) (Join-Path $dir 'ic_launcher_foreground.png') 0.72
}
$fgFull.Dispose(); $src.Dispose()

# Splash: centre-crop the iOS splash (navy, logo in the middle) to each size Capacitor uses.
$splash = [System.Drawing.Bitmap]::FromFile((Join-Path $root 'ios/App/App/Assets.xcassets/Splash.imageset/splash-2732x2732.png'))
Get-ChildItem $res -Recurse -Filter splash.png | ForEach-Object {
  $old = [System.Drawing.Image]::FromFile($_.FullName); $w = $old.Width; $h = $old.Height; $old.Dispose()
  $bmp = New-Object System.Drawing.Bitmap $w, $h
  $g = [System.Drawing.Graphics]::FromImage($bmp); $g.InterpolationMode = 'HighQualityBicubic'
  # Cover the longer side, so the navy fills the frame and the logo stays centred.
  $side = [Math]::Max($w, $h)
  $g.DrawImage($splash, [single](($w - $side) / 2), [single](($h - $side) / 2), [single]$side, [single]$side)
  $g.Dispose(); $bmp.Save($_.FullName, [System.Drawing.Imaging.ImageFormat]::Png); $bmp.Dispose()
}
$splash.Dispose()
Write-Output 'Android icons and splash written.'
