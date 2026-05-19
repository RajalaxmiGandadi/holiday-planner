# Build stage
FROM eclipse-temurin:17-jdk AS build
WORKDIR /app
# Copy the backend folder contents to the container's /app
COPY backend/ . 
RUN chmod +x gradlew
RUN ./gradlew build -x test --no-daemon

# Run stage
FROM eclipse-temurin:17-jre
WORKDIR /app
# Copy the executable jar
COPY --from=build /app/build/libs/backend-0.0.1-SNAPSHOT.jar app.jar
EXPOSE 8080
ENTRYPOINT ["sh", "-c", "java -Dserver.port=${PORT:-8080} -jar app.jar"]
