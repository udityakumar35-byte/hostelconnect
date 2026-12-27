package com.example.hostelconnect.config;

import java.net.URI;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.env.EnvironmentPostProcessor;
import org.springframework.core.Ordered;
import org.springframework.core.env.ConfigurableEnvironment;
import org.springframework.core.env.MapPropertySource;

/**
 * Resolves PostgreSQL JDBC properties from Render environment variables
 * (DATABASE_URL, INTERNAL_DATABASE_URL, POSTGRES_URL, DB_URL, DB_HOST)
 * and overrides default MySQL properties cleanly.
 */
public class DatabaseUrlEnvironmentPostProcessor implements EnvironmentPostProcessor, Ordered {

    private static final List<String> URL_ENV_KEYS = List.of(
            "SPRING_DATASOURCE_URL",
            "DATABASE_URL",
            "INTERNAL_DATABASE_URL",
            "POSTGRES_URL",
            "POSTGRESQL_URL",
            "DB_URL"
    );

    @Override
    public int getOrder() {
        return Ordered.LOWEST_PRECEDENCE - 10;
    }

    /**
     * Applies resolved PostgreSQL properties as JVM system properties before SpringApplication.run
     * and fails fast on Render if no PostgreSQL database environment variable is configured.
     */
    public static void configureSystemPropertiesFromEnv() {
        Map<String, String> env = System.getenv();
        Map<String, Object> resolved = resolveFromLookup(env::get, env);
        resolved.forEach((k, v) -> System.setProperty(k, String.valueOf(v)));

        boolean isRender = "true".equalsIgnoreCase(cleanValue(env.get("RENDER")));
        String activeProfile = cleanValue(env.get("SPRING_PROFILES_ACTIVE"));

        if (resolved.isEmpty() && isRender && (activeProfile == null || !activeProfile.contains("postgres"))) {
            String dbKeysPresent = env.keySet().stream()
                    .filter(k -> {
                        String up = k.toUpperCase();
                        return up.contains("DB") || up.contains("DATA") || up.contains("SQL")
                                || up.contains("POSTGRES") || up.contains("PG") || up.contains("RENDER");
                    })
                    .sorted()
                    .collect(Collectors.joining(", "));

            String msg = "\n========================================================================\n"
                    + "HOSTELCONNECT STARTUP ERROR: No PostgreSQL database configured on Render!\n"
                    + "Detected DB/Render env keys: [" + dbKeysPresent + "]\n"
                    + "Fix: In Render Dashboard -> Your Web Service -> Environment:\n"
                    + "  Add Key = DATABASE_URL\n"
                    + "  Value   = <Internal Database URL from your Render PostgreSQL service>\n"
                    + "Then click Save Changes / Manual Deploy.\n"
                    + "========================================================================\n";
            System.err.println(msg);
            throw new IllegalStateException("Missing DATABASE_URL (or DB_HOST) environment variable on Render.");
        }
    }

    @Override
    public void postProcessEnvironment(ConfigurableEnvironment environment, SpringApplication application) {
        Map<String, Object> overrides = resolveFromLookup(environment::getProperty, System.getenv());
        if (!overrides.isEmpty()) {
            environment.getPropertySources().addFirst(new MapPropertySource("renderPostgresAutoConfig", overrides));
        }
    }

    @FunctionalInterface
    public interface PropertyLookup {
        String get(String key);
    }

    public static Map<String, Object> resolveFromLookup(PropertyLookup lookup) {
        return resolveFromLookup(lookup, Map.of());
    }

    public static Map<String, Object> resolveFromLookup(PropertyLookup lookup, Map<String, String> rawEnv) {
        Map<String, Object> overrides = new LinkedHashMap<>();

        for (String key : URL_ENV_KEYS) {
            String candidate = stripPsqlPrefix(cleanValue(lookup.get(key)));
            if (candidate == null) {
                continue;
            }
            if (candidate.startsWith("jdbc:postgresql:")) {
                overrides.put("spring.datasource.url", candidate);
                applyPostgresDefaults(overrides);
                return overrides;
            }
            if (candidate.startsWith("postgres://") || candidate.startsWith("postgresql://")) {
                parsePostgresUri(candidate, overrides);
                return overrides;
            }
            if ("SPRING_DATASOURCE_URL".equals(key)) {
                return overrides;
            }
        }

        // Fallback: detect custom-named Render env vars (e.g., "postgres_hostle") whose value is a Postgres URL
        if (rawEnv != null) {
            for (Map.Entry<String, String> entry : rawEnv.entrySet()) {
                String candidate = stripPsqlPrefix(cleanValue(entry.getValue()));
                if (candidate == null) {
                    continue;
                }
                if (candidate.startsWith("jdbc:postgresql:")) {
                    overrides.put("spring.datasource.url", candidate);
                    applyPostgresDefaults(overrides);
                    return overrides;
                }
                if (candidate.startsWith("postgres://") || candidate.startsWith("postgresql://")) {
                    parsePostgresUri(candidate, overrides);
                    return overrides;
                }
            }
        }

        String dbHost = cleanValue(lookup.get("DB_HOST"));
        if (dbHost != null) {
            String port = cleanValue(lookup.get("DB_PORT"));
            String dbName = cleanValue(lookup.get("DB_NAME"));
            String sslMode = cleanValue(lookup.get("DB_SSL_MODE"));
            String jdbcUrl = String.format(
                    "jdbc:postgresql://%s:%s/%s?sslmode=%s",
                    dbHost,
                    port != null ? port : "5432",
                    dbName != null ? dbName : "hostelconnect",
                    sslMode != null ? sslMode : "require"
            );
            overrides.put("spring.datasource.url", jdbcUrl);

            String dbUser = cleanValue(lookup.get("DB_USERNAME"));
            if (dbUser == null) {
                dbUser = cleanValue(lookup.get("DB_USER"));
            }
            if (dbUser != null) {
                overrides.put("spring.datasource.username", dbUser);
            }
            String dbPass = cleanValue(lookup.get("DB_PASSWORD"));
            if (dbPass != null) {
                overrides.put("spring.datasource.password", dbPass);
            }
            applyPostgresDefaults(overrides);
        }

        return overrides;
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

    private static String stripPsqlPrefix(String value) {
        if (value == null) {
            return null;
        }
        if (value.regionMatches(true, 0, "psql ", 0, 5)) {
            return cleanValue(value.substring(5));
        }
        return value;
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
