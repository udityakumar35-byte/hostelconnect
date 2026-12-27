FROM eclipse-temurin:25-jdk AS build
WORKDIR /app
COPY Backend/pom.xml Backend/mvnw ./
COPY Backend/.mvn .mvn
RUN sed -i 's/\r$//' mvnw && chmod +x mvnw
COPY Backend/src src
RUN ./mvnw -DskipTests package

FROM eclipse-temurin:25-jre
WORKDIR /app
COPY --from=build /app/target/*.jar app.jar
RUN mkdir -p /app/uploads
EXPOSE 8081
ENTRYPOINT ["java", "-jar", "app.jar"]
