package com.flowbridge.controller;
import com.flowbridge.dto.ApiResponse;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.RequestMapping;

import java.util.Map;

import org.springframework.web.bind.annotation.GetMapping;
@RestController
@RequestMapping("/api/v1")
public class HealthController {
@GetMapping("/health")
public ApiResponse checkHealth() {
	Map<String, String> healthData= Map.of("status","UP","application","FLOWBRIDGE");
	
	return new ApiResponse(
	true,
	"Health check successful",
	healthData
);
}
}