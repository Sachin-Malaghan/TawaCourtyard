param(
 [Parameter(Mandatory)]$Tools,      # Android build-tools folder (aapt2)
 [Parameter(Mandatory)]$Platform,   # Android platform folder (android.jar)
 [Parameter(Mandatory)]$Jdk,
 [Parameter(Mandatory)]$Bundletool, # bundletool-all jar
 [Parameter(Mandatory)]$KeystoreProperties, # file with storeFile, alias, password; kept outside Git
 [Parameter(Mandatory)]$Scratch,
 [Parameter(Mandatory)]$Out,        # output .aab path
 $Web="$PSScriptRoot\..\build\store" # store version; pass ..\web for a test build with the master key
)
# Builds the Play Store app bundle (.aab) signed with the upload key.
$ErrorActionPreference='Stop'
function Invoke-BuildTool($program,[string[]]$parameters){
 $old=$ErrorActionPreference;$ErrorActionPreference='Continue'
 & $program @parameters 2>&1 | ForEach-Object { "$_" }
 $ErrorActionPreference=$old
 if($LASTEXITCODE -ne 0){throw "$program failed with code $LASTEXITCODE"}
}
$env:JAVA_HOME=$Jdk
$env:Path="$Jdk\bin;$env:Path"
if(-not (Test-Path "$Web\game.js")){throw 'Run npm run build:store first'}
$jar="$Platform\android.jar"
$manifest="$PSScriptRoot\AndroidManifest.xml"
$m=Get-Content $manifest -Raw
$code=[regex]::Match($m,'versionCode="(\d+)"').Groups[1].Value
$name=[regex]::Match($m,'versionName="([^"]+)"').Groups[1].Value
if(Test-Path $Scratch){Remove-Item -Recurse -Force $Scratch}
New-Item -ItemType Directory -Force "$Scratch\classes","$Scratch\base" | Out-Null
Invoke-BuildTool "$Tools\aapt2.exe" @('compile','--dir',"$PSScriptRoot\res",'-o',"$Scratch\res.zip")
Invoke-BuildTool "$Tools\aapt2.exe" @('link','--proto-format',"$Scratch\res.zip",'-I',$jar,'--manifest',$manifest,'-A',$Web,'--version-code',$code,'--version-name',$name,'-o',"$Scratch\proto.zip")
Invoke-BuildTool "$Jdk\bin\javac.exe" @('--release','8','-Xlint:-options','-classpath',$jar,'-d',"$Scratch\classes","$PSScriptRoot\Game.java")
Invoke-BuildTool "$Jdk\bin\jar.exe" @('cf',"$Scratch\game.jar",'-C',"$Scratch\classes",'.')
Invoke-BuildTool "$Jdk\bin\java.exe" @('-cp',"$Tools\lib\d8.jar",'com.android.tools.r8.D8','--release','--min-api','26','--lib',$jar,'--output',$Scratch,"$Scratch\game.jar")
# Lay the base module out as bundletool expects it.
Expand-Archive "$Scratch\proto.zip" "$Scratch\base" -Force
New-Item -ItemType Directory "$Scratch\base\manifest","$Scratch\base\dex" | Out-Null
Move-Item "$Scratch\base\AndroidManifest.xml" "$Scratch\base\manifest\AndroidManifest.xml"
Copy-Item "$Scratch\classes.dex" "$Scratch\base\dex\classes.dex"
Invoke-BuildTool "$Jdk\bin\jar.exe" @('cfM',"$Scratch\base.zip",'-C',"$Scratch\base",'.')
if(Test-Path $Out){Remove-Item -Force $Out}
Invoke-BuildTool "$Jdk\bin\java.exe" @('-jar',$Bundletool,'build-bundle',"--modules=$Scratch\base.zip","--output=$Out")
# Sign with the upload key.
$p=@{}
Get-Content $KeystoreProperties | ForEach-Object { if($_ -match '^([^=]+)=(.*)$'){$p[$Matches[1]]=$Matches[2]} }
$store=Join-Path (Split-Path $KeystoreProperties) $p.storeFile
Invoke-BuildTool "$Jdk\bin\jarsigner.exe" @('-keystore',$store,'-storepass',$p.password,'-keypass',$p.password,'-sigalg','SHA256withRSA','-digestalg','SHA-256',$Out,$p.alias)
Invoke-BuildTool "$Jdk\bin\jarsigner.exe" @('-verify',$Out)
Write-Host "Built $Out (versionCode $code, versionName $name)"
