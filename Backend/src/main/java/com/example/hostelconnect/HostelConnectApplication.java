package com.example.hostelconnect;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

import com.example.hostelconnect.config.DatabaseUrlEnvironmentPostProcessor;

@SpringBootApplication
@EnableScheduling
public class HostelConnectApplication {

	public static void main(String[] args) {
		DatabaseUrlEnvironmentPostProcessor.configureSystemPropertiesFromEnv();
		SpringApplication.run(HostelConnectApplication.class, args);
	}

}
