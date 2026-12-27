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
 * Automatically configures PostgreSQL JDBC properties when Render provides
 * DATABASE_URL (postgres:// or postgresql://), DB_HOST, or a jdbc:postgresql: DB_URL,
 * even if SPRING_PROFILES_ACTIVE=postgres was not explicitly set.
 */
public class DatabaseUrlEnvironmentPostProcessor implements EnvironmentPostProcessor, Ordered {

    @Override
    public int getOrder() {
        return Ordered.HIGHEST_PRECEDENCE + 10;
    }

    @Override
    public void postProcessEnvironment(ConfigurableEnvironment environment, SpringApplication application) {
        Map<String, Object> overrides = new LinkedHashMap<>();

        String explicitSpringUrl = trimOrNull(environment.getProperty("SPRING_DATASOURCE_URL"));
        String dbUrl = trimOrNull(environment.getProperty("DB_URL"));
        String databaseUrl = trimOrNull(environment.getProperty("DATABASE_URL"));
        String dbHost = trimOrNull(environment.getProperty("DB_HOST"));

        if (explicitSpringUrl != null) {
            if (explicitSpringUrl.startsWith("jdbc:postgresql:")) {
                applyPostgresDefaults(overrides);
            }
        } else if (dbUrl != null && dbUrl.startsWith("jdbc:postgresql:")) {
            applyPostgresDefaults(overrides);
        } else if (databaseUrl != null && (databaseUrl.startsWith("postgres://")
                || databaseUrl.startsWith("postgresql://")
                || databaseUrl.startsWith("jdbc:postgresql://"))) {
            parsePostgresUri(databaseUrl, overrides);
        } else if (dbHost != null) {
            String port = trimOrNull(environment.getProperty("DB_PORT"));
            String dbName = trimOrNull(environment.getProperty("DB_NAME"));
            String sslMode = trimOrNull(environment.getProperty("DB_SSL_MODE"));
            String jdbcUrl = String.format(
                    "jdbc:postgresql://%s:%s/%s?sslmode=%s",
                    dbHost,
                    port != null ? port : "5432",
                    dbName != null ? dbName : "hostelconnect",
                    sslMode != null ? sslMode : "require"
            );
            overrides.put("spring.datasource.url", jdbcUrl);
            String dbUser = trimOrNull(environment.getProperty("DB_USERNAME"));
            if (dbUser == null) {
                dbUser = trimOrNull(environment.getProperty("DB_USER"));
            }
            if (dbUser != null) {
                overrides.put("spring.datasource.username", dbUser);
            }
            applyPostgresDefaults(overrides);
        }

        if (!overrides.isEmpty()) {
            environment.getPropertySources().addFirst(new MapPropertySource("renderPostgresAutoConfig", overrides));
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

    private static String trimOrNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
