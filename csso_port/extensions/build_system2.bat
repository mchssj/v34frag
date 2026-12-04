@echo off
rem Compila System2 para el SourceMod de CSS Source Offensive (sourcemod-offensive, API de extensiones 9+, 32 bits).
rem El System2 3.3.2 publicado es de la API 8 y el SourceMod de CSSO no lo carga ("Extension version is too old").
rem
rem Uso: build_system2.bat <carpeta de trabajo>
rem   La carpeta tiene que tener: System2\ (github.com/dordnung/System2), zlib-1.3.1\, curl-8.11.1\ y
rem   sm-offensive\ (github.com/sourcemod-offensive/sourcemod, clonado con --recursive).
rem Necesita Visual Studio Build Tools con C++ (probado con la 18).
rem Deja system2.ext.dll en <carpeta>\out\.

setlocal
set W=%~1
if "%W%"=="" ( echo Falta la carpeta de trabajo & exit /b 1 )

for /f "tokens=*" %%i in ('"%ProgramFiles(x86)%\Microsoft Visual Studio\Installer\vswhere.exe" -latest -products * -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property installationPath') do set "VS=%%i"
if "%VS%"=="" ( echo No encuentro Visual Studio con C++ & exit /b 1 )
call "%VS%\VC\Auxiliary\Build\vcvarsall.bat" x86 || exit /b 1

rem zlib estático con la CRT estática (/MT)
cd /d "%W%\zlib-1.3.1" || exit /b 1
nmake /nologo /f win32\Makefile.msc LOC=-MT zlib.lib || exit /b 1
if not exist lib mkdir lib
if not exist include mkdir include
copy /Y zlib.lib lib\ >nul
copy /Y *.h include\ >nul
set ZLIB=%W%\zlib-1.3.1

rem libcurl estático con Schannel (TLS de Windows, sin OpenSSL) y zlib
cd /d "%W%\curl-8.11.1\winbuild" || exit /b 1
nmake /nologo /f Makefile.vc mode=static WITH_ZLIB=static ZLIB_PATH="%ZLIB%" RTLIBCFG=static VC=17 MACHINE=x86 ENABLE_SCHANNEL=yes || exit /b 1
for /d %%d in ("%W%\curl-8.11.1\builds\libcurl-vc17-x86-release-static-zlib-static-*") do if exist "%%d\lib\libcurl_a.lib" set "CURL=%%d"
if "%CURL%"=="" ( echo No encuentro el libcurl compilado & exit /b 1 )

rem System2
set SOURCEMOD=%W%\sm-offensive
set OUT=%W%\out
if not exist "%OUT%" mkdir "%OUT%"
cd /d "%W%\System2" || exit /b 1
rem Parche: el SourcePawn nuevo ya no tiene IPluginRuntime::GetContext(); la funcion da su contexto con GetParentContext()
powershell -NoProfile -Command "$f='extension.cpp'; $t=[IO.File]::ReadAllText($f); $t=$t.Replace('function->GetParentRuntime()->GetDefaultContext()->GetContext()','function->GetParentContext()'); [IO.File]::WriteAllText($f,$t)" || exit /b 1
msbuild msvc19\system2.vcxproj /nologo /v:minimal /p:Configuration=Release /p:Platform=Win32 /p:PlatformToolset=v145 /p:WindowsTargetPlatformVersion=10.0 "/p:OutDir=%OUT%\\" || exit /b 1
echo Listo: %OUT%\system2.ext.dll
