FROM eclipse-temurin:17-jdk AS build
WORKDIR /app
# Dependencies are downloaded again only when pom.xml changes.
COPY mvnw pom.xml ./
COPY .mvn .mvn
RUN ./mvnw -B -q dependency:go-offline
COPY src src
RUN ./mvnw -B -q package -Dmaven.test.skip=true

FROM eclipse-temurin:17-jre-alpine
WORKDIR /app
RUN adduser -S nexacore
COPY --from=build /app/target/inventory-*.jar app.jar
USER nexacore
EXPOSE 8080
HEALTHCHECK --interval=5s --timeout=3s --start-period=90s --retries=5 \
  CMD wget -qO /dev/null http://127.0.0.1:8080/actuator/health || exit 1
ENTRYPOINT ["java", "-jar", "app.jar"]
