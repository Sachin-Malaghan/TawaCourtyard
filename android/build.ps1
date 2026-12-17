param([Parameter(Mandatory)]$Tools,[Parameter(Mandatory)]$Platform,[Parameter(Mandatory)]$Jdk,[Parameter(Mandatory)]$Scratch)
$ErrorActionPreference='Stop'
function Invoke-BuildTool($program,[string[]]$parameters){
 & $program @parameters
 if($LASTEXITCODE -ne 0){throw "$program failed with code $LASTEXITCODE"}
}
$env:JAVA_HOME=$Jdk
$env:Path="$Jdk\bin;$env:Path"
$apk="$PSScriptRoot\..\Tawa-Courtyard-test.apk"
$jar="$Platform\android.jar"
New-Item -ItemType Directory -Force "$Scratch\classes" | Out-Null
Invoke-BuildTool "$Tools\aapt2.exe" @('compile','--dir',"$PSScriptRoot\res",'-o',"$Scratch\res.zip")
Invoke-BuildTool "$Tools\aapt2.exe" @('link',"$Scratch\res.zip",'-I',$jar,'--manifest',"$PSScriptRoot\AndroidManifest.xml",'-A',"$PSScriptRoot\..\web",'-o',"$Scratch\raw.apk")
Invoke-BuildTool "$Jdk\bin\javac.exe" @('--release','8','-classpath',$jar,'-d',"$Scratch\classes","$PSScriptRoot\Game.java")
Invoke-BuildTool "$Jdk\bin\jar.exe" @('cf',"$Scratch\game.jar",'-C',"$Scratch\classes",'.')
Invoke-BuildTool "$Jdk\bin\java.exe" @('-cp',"$Tools\lib\d8.jar",'com.android.tools.r8.D8','--min-api','26','--lib',$jar,'--output',$Scratch,"$Scratch\game.jar")
Invoke-BuildTool "$Jdk\bin\jar.exe" @('uf',"$Scratch\raw.apk",'-C',$Scratch,'classes.dex')
Invoke-BuildTool "$Tools\zipalign.exe" @('-f','4',"$Scratch\raw.apk","$Scratch\aligned.apk")
$key="$Scratch\preview.jks"
if(!(Test-Path $key)){
 Invoke-BuildTool "$Jdk\bin\keytool.exe" @('-genkeypair','-keystore',$key,'-alias','preview','-keyalg','RSA','-validity','365','-storepass','android','-keypass','android','-dname','CN=Local Test Only')
}
Invoke-BuildTool "$Jdk\bin\java.exe" @('-jar',"$Tools\lib\apksigner.jar",'sign','--ks',$key,'--ks-pass','pass:android','--v4-signing-enabled','false','--out',$apk,"$Scratch\aligned.apk")
Invoke-BuildTool "$Jdk\bin\java.exe" @('-jar',"$Tools\lib\apksigner.jar",'verify','--verbose',$apk)
Invoke-BuildTool "$Tools\aapt2.exe" @('dump','permissions',$apk)

