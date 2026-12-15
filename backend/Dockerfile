# ---- Build ----
FROM maven:3.10.0-eclipse-temurin-27 AS build
WORKDIR /app
COPY pom.xml .
RUN mvn -q -B dependency:go-offline
COPY src ./src
RUN mvn -q -B package -DskipTests

# ---- Exécution ----
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app
RUN addgroup -S acjm && adduser -S acjm -G acjm \
    && mkdir -p /var/data/uploads && chown -R acjm:acjm /var/data
COPY --from=build /app/target/acjm-api.jar app.jar
USER acjm
ENV STORAGE_DIR=/var/data/uploads \
    JAVA_OPTS="-XX:MaxRAMPercentage=75 -XX:+UseSerialGC"
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --retries=3 \
  CMD wget -qO- http://localhost:${PORT:-8080}/actuator/health || exit 1
ENTRYPOINT ["sh", "-c", "exec java $JAVA_OPTS -jar app.jar"]
