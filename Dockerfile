FROM eclipse-temurin:17-jdk
WORKDIR /app
COPY . .
RUN mkdir -p out && javac --release 17 -encoding UTF-8 -sourcepath src -d out src/authentiart/server/ApiServer.java
EXPOSE 8080
CMD ["java", "-cp", "out", "authentiart.server.ApiServer"]
