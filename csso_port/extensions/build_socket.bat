@echo off
rem Compila la extension Socket (sm-ext-socket 3.0.2) para el SourceMod de CSS Source Offensive
rem (sourcemod-offensive, API de extensiones 9+, 32 bits). La publicada es de la API 8 y no carga.
rem Solo la usa csstv_hud (UDP al relay del HUD).
rem
rem Uso: build_socket.bat <carpeta de trabajo>
rem   La carpeta tiene que tener: sm-ext-socket\ (github.com/JoinedSenses/sm-ext-socket),
rem   boostdl\boost_1_83_0\ (la 1.83 todavia tiene asio::io_service, que Socket usa) y
rem   sm-offensive\ (github.com/sourcemod-offensive/sourcemod, clonado con --recursive).
rem Necesita Visual Studio Build Tools con C++ (probado con la 18).
rem Deja socket.ext.dll en <carpeta>\out\.
rem
rem Boost.Thread y Boost.Chrono se compilan junto con la extension (b2 de la 1.83 no conoce el MSVC 14.5);
rem asio, system y date_time son solo cabeceras.

setlocal
set W=%~1
if "%W%"=="" ( echo Falta la carpeta de trabajo & exit /b 1 )

for /f "tokens=*" %%i in ('"%ProgramFiles(x86)%\Microsoft Visual Studio\Installer\vswhere.exe" -latest -products * -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property installationPath') do set "VS=%%i"
if "%VS%"=="" ( echo No encuentro Visual Studio con C++ & exit /b 1 )
call "%VS%\VC\Auxiliary\Build\vcvarsall.bat" x86 || exit /b 1

set BOOST=%W%\boostdl\boost_1_83_0
set SM=%W%\sm-offensive
set S=%W%\sm-ext-socket
set OUT=%W%\out
if not exist "%OUT%" mkdir "%OUT%"

rem Socket: el smsdk_ext del fork (declara la API 11) en lugar de la copia vieja que trae
copy /Y "%SM%\public\smsdk_ext.cpp" "%S%\sdk\smsdk_ext.cpp" >nul || exit /b 1
copy /Y "%SM%\public\smsdk_ext.h" "%S%\sdk\smsdk_ext.h" >nul || exit /b 1

if exist "%S%\obj" rmdir /s /q "%S%\obj"
mkdir "%S%\obj"
cd /d "%S%" || exit /b 1
set DEFS=/DWIN32 /DNDEBUG /D_WINDOWS /D_USRDLL /DSOCKET_EXPORTS /D_CRT_SECURE_NO_DEPRECATE /D_CRT_NONSTDC_NO_DEPRECATE /DSOURCEMOD_BUILD /D_WIN32_WINNT=0x0601 /D__STDC_LIMIT_MACROS /DBOOST_ALL_NO_LIB /DBOOST_THREAD_BUILD_LIB /DBOOST_CHRONO_STATIC_LINK /DBOOST_BIND_GLOBAL_PLACEHOLDERS
set INCS=/I. /Isdk /I"%SM%\public" /I"%SM%\sourcepawn\include" /I"%SM%\public\amtl" /I"%SM%\public\amtl\amtl" /I"%BOOST%"
set B=%BOOST%\libs
cl /nologo /c /O2 /MT /EHsc /std:c++17 /W1 /Fo"obj\\" %DEFS% %INCS% ^
  Callback.cpp CallbackHandler.cpp Extension.cpp Socket.cpp SocketHandler.cpp sdk\smsdk_ext.cpp ^
  "%B%\thread\src\future.cpp" "%B%\thread\src\win32\thread.cpp" "%B%\thread\src\win32\thread_primitives.cpp" ^
  "%B%\thread\src\win32\tss_dll.cpp" "%B%\thread\src\win32\tss_pe.cpp" ^
  "%B%\chrono\src\chrono.cpp" "%B%\chrono\src\process_cpu_clocks.cpp" "%B%\chrono\src\thread_clock.cpp" || exit /b 1
link /nologo /DLL /OUT:"%OUT%\socket.ext.dll" obj\*.obj ws2_32.lib mswsock.lib || exit /b 1
echo Listo: %OUT%\socket.ext.dll
