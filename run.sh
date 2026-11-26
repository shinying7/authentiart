#!/bin/sh
# Compile and run AuthentiArt (Mac/Linux). Run it from the project root: ./run.sh
# javac compiles every class that ApiServer uses, found through -sourcepath.
set -e
mkdir -p out
javac --release 17 -encoding UTF-8 -sourcepath src -d out src/authentiart/server/ApiServer.java
java -cp out authentiart.server.ApiServer
