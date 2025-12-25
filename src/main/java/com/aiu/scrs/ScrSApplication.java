package com.aiu.scrs;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.core.env.Environment;

import lombok.extern.slf4j.Slf4j;

@SpringBootApplication
@Slf4j
public class ScrSApplication {

	public static void main(String[] args) {
		SpringApplication.run(ScrSApplication.class, args);
	}

	@EventListener(ApplicationReadyEvent.class)
	public void onApplicationReady(ApplicationReadyEvent event) {
		Environment env = event.getApplicationContext().getEnvironment();
		String port = env.getProperty("server.port", "8080");
		String contextPath = env.getProperty("server.servlet.context-path", "");
		String fullUrl = "http://localhost:" + port + contextPath;

		log.info("\n" +
				"╔══════════════════════════════════════════════════════╗\n" +
				"║     Student Complaint Resolution System Started      ║\n" +
				"╠══════════════════════════════════════════════════════╣\n" +
				"║ Application: AIU SCRS                                ║\n" +
				"║ Version: 1.0.0                                       ║\n" +
				"║ Port: " + port + "                                              ║\n" +
				"║ URL: " + String.format("%-40s", fullUrl) + "║\n" +
				"║ API: " + String.format("%-41s", fullUrl + "/api") + "║\n" +
				"║ Status: ✅ RUNNING                                  ║\n" +
				"╚══════════════════════════════════════════════════════╝");
	}
}