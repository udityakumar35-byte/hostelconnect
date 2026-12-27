package com.example.hostelconnect.config;

import java.net.URI;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.LinkedHashMap;
import java.util.Map;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.env.EnvironmentPostProcessor;
import org.springframework.core.Ordered;
import org.springframework.core.env.ConfigurableEnvironment;
import org.springframework.core.env.MapPropertySource;

/**
 * Runs after ConfigDataEnvironmentPostProcessor so PostgreSQL settings cleanly
 * override default MySQL values in application.properties when deployed on Render.
 */
public class DatabaseUrlEnvironmentPostProcessor implements EnvironmentPostProcessor, Ordered {

    @Override
    public int getOrder() {
        return Ordered.LOWEST_PRECEDENCE - 10;
    }

    @Override
    public void postProcessEnvironment(ConfigurableEnvironment environment, SpringApplication application) {
        Map<String, Object> overrides = new LinkedHashMap<>();

        String explicitSpringUrl = cleanValue(environment.getProperty("SPRING_DATASOURCE_URL"));
        String dbUrl = cleanValue(environment.getProperty("DB_URL"));
        String databaseUrl = cleanValue(environment.getProperty("DATABASE_URL"));
        String dbHost = cleanValue(environment.getProperty("DB_HOST"));
        String renderFlag = cleanValue(environment.getProperty("RENDER"));

        String mode = "default-mysql";

        if (explicitSpringUrl != null) {
            if (explicitSpringUrl.startsWith("jdbc:postgresql:")) {
                applyPostgresDefaults(overrides);
                mode = "SPRING_DATASOURCE_URL(postgres)";
            } else {
                mode = "SPRING_DATASOURCE_URL";
            }
        } else if (dbUrl != null && (dbUrl.startsWith("jdbc:postgresql:")
                || dbUrl.startsWith("postgres://")
                || dbUrl.startsWith("postgresql://"))) {
            if (dbUrl.startsWith("jdbc:postgresql:")) {
                overrides.put("spring.datasource.url", dbUrl);
                applyPostgresDefaults(overrides);
            } else {
                parsePostgresUri(dbUrl, overrides);
            }
            mode = "DB_URL(postgres)";
        } else if (databaseUrl != null && (databaseUrl.startsWith("postgres://")
                || databaseUrl.startsWith("postgresql://")
                || databaseUrl.startsWith("jdbc:postgresql://"))) {
            parsePostgresUri(databaseUrl, overrides);
            mode = "DATABASE_URL(postgres)";
        } else if (dbHost != null) {
            String port = cleanValue(environment.getProperty("DB_PORT"));
            String dbName = cleanValue(environment.getProperty("DB_NAME"));
            String sslMode = cleanValue(environment.getProperty("DB_SSL_MODE"));
            String jdbcUrl = String.format(
                    "jdbc:postgresql://%s:%s/%s?sslmode=%s",
                    dbHost,
                    port != null ? port : "5432",
                    dbName != null ? dbName : "hostelconnect",
                    sslMode != null ? sslMode : "require"
            );
            overrides.put("spring.datasource.url", jdbcUrl);
            String dbUser = cleanValue(environment.getProperty("DB_USERNAME"));
            if (dbUser == null) {
                dbUser = cleanValue(environment.getProperty("DB_USER"));
            }
            if (dbUser != null) {
                overrides.put("spring.datasource.username", dbUser);
            }
            String dbPass = cleanValue(environment.getProperty("DB_PASSWORD"));
            if (dbPass != null) {
                overrides.put("spring.datasource.password", dbPass);
            }
            applyPostgresDefaults(overrides);
            mode = "DB_HOST(postgres)";
        }

        if (!overrides.isEmpty()) {
            environment.getPropertySources().addFirst(new MapPropertySource("renderPostgresAutoConfig", overrides));
        }

        if ("true".equalsIgnoreCase(renderFlag) || !"default-mysql".equals(mode)) {
            System.out.println("[HostelConnect DB Config] mode=" + mode
                    + ", RENDER=" + (renderFlag != null ? renderFlag : "false")
                    + ", hasDATABASE_URL=" + (databaseUrl != null)
                    + ", hasDB_URL=" + (dbUrl != null)
                    + ", hasDB_HOST=" + (dbHost != null)
                    + ", hasSPRING_DATASOURCE_URL=" + (explicitSpringUrl != null));
        }
    }

    static void parsePostgresUri(String rawUrl, Map<String, Object> overrides) {
        String normalized = rawUrl.startsWith("jdbc:") ? rawUrl.substring("jdbc:".length()) : rawUrl;
        URI uri = URI.create(normalized);

        String host = uri.getHost();
        if (host == null || host.isBlank()) {
            return;
        }
        int port = uri.getPort() > 0 ? uri.getPort() : 5432;
        String path = uri.getPath();
        String database = (path != null && path.length() > 1) ? path.substring(1) : "hostelconnect";
        String query = uri.getRawQuery();

        StringBuilder jdbc = new StringBuilder("jdbc:postgresql://")
                .append(host)
                .append(":")
                .append(port)
                .append("/")
                .append(database);

        if (query != null && !query.isBlank()) {
            jdbc.append("?").append(query);
            if (!query.contains("sslmode=")) {
                jdbc.append("&sslmode=require");
            }
        } else {
            jdbc.append("?sslmode=require");
        }

        overrides.put("spring.datasource.url", jdbc.toString());

        String userInfo = uri.getRawUserInfo();
        if (userInfo != null && !userInfo.isBlank()) {
            int colon = userInfo.indexOf(':');
            if (colon >= 0) {
                overrides.put("spring.datasource.username", decode(userInfo.substring(0, colon)));
                overrides.put("spring.datasource.password", decode(userInfo.substring(colon + 1)));
            } else {
                overrides.put("spring.datasource.username", decode(userInfo));
            }
        }

        applyPostgresDefaults(overrides);
    }

    private static void applyPostgresDefaults(Map<String, Object> overrides) {
        overrides.put("spring.datasource.driver-class-name", "org.postgresql.Driver");
        overrides.put("spring.jpa.properties.hibernate.globally_quoted_identifiers", "true");
    }

    private static String decode(String value) {
        return URLDecoder.decode(value, StandardCharsets.UTF_8);
    }

    private static String cleanValue(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        if ((trimmed.startsWith("\"") && trimmed.endsWith("\""))
                || (trimmed.startsWith("'") && trimmed.endsWith("'"))) {
            if (trimmed.length() >= 2) {
                trimmed = trimmed.substring(1, trimmed.length() - 1).trim();
            }
        }
        return trimmed.isEmpty() ? null : trimmed;
    }
}
