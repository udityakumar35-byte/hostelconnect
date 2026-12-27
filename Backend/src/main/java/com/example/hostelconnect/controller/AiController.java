package com.example.hostelconnect.controller;

import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.example.hostelconnect.dto.AiAnalyzeRequest;
import com.example.hostelconnect.dto.AiAnalyzeResponse;
import com.example.hostelconnect.dto.AiAssistantRequest;
import com.example.hostelconnect.dto.AiChallengeResponse;
import com.example.hostelconnect.dto.AiDuplicateCheckRequest;
import com.example.hostelconnect.dto.AiDuplicateCheckResponse;
import com.example.hostelconnect.dto.AiImageClassifyRequest;
import com.example.hostelconnect.dto.AiImageClassifyResponse;
import com.example.hostelconnect.dto.AiInsightsResponse;
import com.example.hostelconnect.dto.AiLocationIntelligenceResponse;
import com.example.hostelconnect.dto.AiNotificationRequest;
import com.example.hostelconnect.service.AiService;

@RestController
@RequestMapping("/api/ai")
@CrossOrigin(origins = "*")
public class AiController {

    private final AiService aiService;

    public AiController(AiService aiService) {
        this.aiService = aiService;
    }

    // 1. Image Classification Endpoint (Computer Vision)
    @PostMapping("/classify-image")
    public ResponseEntity<AiImageClassifyResponse> classifyImage(@RequestBody AiImageClassifyRequest request) {
        AiImageClassifyResponse response = aiService.classifyImage(request);
        return ResponseEntity.ok(response);
    }

    // 2. Full Complaint AI Analysis (Category, Priority, Department, Spam, Sentiment, SLA Risk)
    @PostMapping("/analyze")
    public ResponseEntity<AiAnalyzeResponse> analyze(@RequestBody AiAnalyzeRequest request) {
        AiAnalyzeResponse response = aiService.analyze(request);
        return ResponseEntity.ok(response);
    }

    // 3. Dedicated Duplicate Complaint Detection
    @PostMapping("/duplicate-check")
    public ResponseEntity<AiDuplicateCheckResponse> duplicateCheck(@RequestBody AiDuplicateCheckRequest request) {
        AiDuplicateCheckResponse response = aiService.duplicateCheck(request);
        return ResponseEntity.ok(response);
    }

    // 4. AI Citizen Assistant (Chatbot & Q&A) - with produces = application/json
    @PostMapping(value = "/assistant", produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<String> assistant(@RequestBody(required = false) AiAssistantRequest request) {
        String text = (request != null && request.getText() != null) ? request.getText() : "";
        String response = aiService.assistant(text);
        return ResponseEntity.ok(response);
    }

    // 5. AI Admin Insights (Hotspot detection, SLA risk, Admin summary, Trend prediction)
    @GetMapping("/insights")
    public ResponseEntity<AiInsightsResponse> insights() {
        AiInsightsResponse response = aiService.insights();
        return ResponseEntity.ok(response);
    }

    // 6. Location Intelligence & Nearby Issues
    @GetMapping("/location-intelligence")
    public ResponseEntity<AiLocationIntelligenceResponse> locationIntelligence(
            @RequestParam(required = false) Double lat,
            @RequestParam(required = false) Double lng) {
        AiLocationIntelligenceResponse response = aiService.getLocationIntelligence(lat, lng);
        return ResponseEntity.ok(response);
    }

    // 7. Smart Notifications Generator - with produces = application/json
    @PostMapping(value = "/smart-notification", produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<String> smartNotification(@RequestBody AiNotificationRequest request) {
        String response = aiService.smartNotification(request);
        return ResponseEntity.ok(response);
    }

    // 8. Personalized Civic Challenges
    @GetMapping("/challenge/{userId}")
    public ResponseEntity<AiChallengeResponse> challenge(@PathVariable Long userId) {
        AiChallengeResponse response = aiService.challenge(userId);
        return ResponseEntity.ok(response);
    }
}