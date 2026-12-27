package com.example.hostelconnect;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.Properties;

import org.junit.jupiter.api.Test;
import org.springframework.boot.SpringApplication;
import org.springframework.core.io.ClassPathResource;
import org.springframework.core.io.support.PropertiesLoaderUtils;
import org.springframework.mock.env.MockEnvironment;

import com.example.hostelconnect.config.DatabaseUrlEnvironmentPostProcessor;

class DatabaseUrlEnvironmentPostProcessorTest {

    @Test
    void convertsRenderDatabaseUrlWithoutPostgresProfile() {
        MockEnvironment env = new MockEnvironment()
                .withProperty("DATABASE_URL", "psql 'postgresql://hc_user:s3cr%40t@dpg-12345-a.oregon-postgres.render.com/hc_db'");

        DatabaseUrlEnvironmentPostProcessor processor = new DatabaseUrlEnvironmentPostProcessor();
        processor.postProcessEnvironment(env, new SpringApplication(HostelConnectApplication.class));

        assertEquals(
                "jdbc:postgresql://dpg-12345-a.oregon-postgres.render.com:5432/hc_db?sslmode=require",
                env.getProperty("spring.datasource.url")
        );
        assertEquals("hc_user", env.getProperty("spring.datasource.username"));
        assertEquals("s3cr@t", env.getProperty("spring.datasource.password"));
        assertEquals("org.postgresql.Driver", env.getProperty("spring.datasource.driver-class-name"));
        assertEquals("true", env.getProperty("spring.jpa.properties.hibernate.globally_quoted_identifiers"));
    }

    @Test
    void configuresPostgresFromDbHostEvenWithoutProfile() {
        MockEnvironment env = new MockEnvironment()
                .withProperty("DB_HOST", "dpg-999-a")
                .withProperty("DB_NAME", "hostelconnect");

        new DatabaseUrlEnvironmentPostProcessor().postProcessEnvironment(env, new SpringApplication(HostelConnectApplication.class));

        assertEquals("jdbc:postgresql://dpg-999-a:5432/hostelconnect?sslmode=require", env.getProperty("spring.datasource.url"));
        assertEquals("org.postgresql.Driver", env.getProperty("spring.datasource.driver-class-name"));
    }

    @Test
    void springFactoriesRegistersPostProcessor() throws Exception {
        Properties props = PropertiesLoaderUtils.loadProperties(new ClassPathResource("META-INF/spring.factories"));
        String value = props.getProperty("org.springframework.boot.env.EnvironmentPostProcessor", "");
        assertTrue(value.contains(DatabaseUrlEnvironmentPostProcessor.class.getName()));
    }

    @Test
    void detectsCustomEnvVarNameHoldingPostgresUrl() {
        java.util.Map<String, String> rawEnv = java.util.Map.of(
                "postgres_hostle",
                "postgresql://postgres_hostle_o0tw_user:pass123@dpg-dcoksou8bjmc739482q0-a/postgres_hostle_o0tw"
        );
        java.util.Map<String, Object> resolved = DatabaseUrlEnvironmentPostProcessor.resolveFromLookup(rawEnv::get, rawEnv);
        assertEquals(
                "jdbc:postgresql://dpg-dcoksou8bjmc739482q0-a:5432/postgres_hostle_o0tw?sslmode=require",
                resolved.get("spring.datasource.url")
        );
        assertEquals("postgres_hostle_o0tw_user", resolved.get("spring.datasource.username"));
        assertEquals("pass123", resolved.get("spring.datasource.password"));
    }
}
