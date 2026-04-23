Add-Type -AssemblyName System.Drawing
$img = [System.Drawing.Image]::FromFile('icon.png')
$img.Save('icon_fixed.png', [System.Drawing.Imaging.ImageFormat]::Png)
$img.Dispose()
