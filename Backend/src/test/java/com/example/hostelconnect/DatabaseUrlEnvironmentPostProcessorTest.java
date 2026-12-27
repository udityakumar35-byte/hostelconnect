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
}
