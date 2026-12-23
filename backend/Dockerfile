# Build the Spring Boot application with the same Java release used at runtime.
FROM maven:3.9.9-eclipse-temurin-21 AS build
WORKDIR /workspace

COPY pom.xml .
RUN mvn -B -q dependency:go-offline

COPY src ./src
RUN mvn -B -q clean package -DskipTests

# Keep the runtime image small and independent from the Maven toolchain.
FROM eclipse-temurin:21-jre
WORKDIR /app

COPY --from=build /workspace/target/catalog-api-1.0.0.jar app.jar

EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
