package com.example.hostelconnect;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class HostelConnectApplication {

	public static void main(String[] args) {
		SpringApplication.run(HostelConnectApplication.class, args);
	}

}
