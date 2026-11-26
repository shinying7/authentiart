@echo off
rem Compile and run AuthentiArt (Windows). Run it from the project root: run.bat
rem javac compiles every class that ApiServer uses, found through -sourcepath.
if not exist out mkdir out
javac --release 17 -encoding UTF-8 -sourcepath src -d out src\authentiart\server\ApiServer.java
if errorlevel 1 exit /b 1
java -cp out authentiart.server.ApiServer
