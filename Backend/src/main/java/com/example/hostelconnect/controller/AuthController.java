package com.example.hostelconnect.controller;

import java.util.Map;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.example.hostelconnect.dto.AuthLoginRequest;
import com.example.hostelconnect.dto.AuthRegisterRequest;
import com.example.hostelconnect.dto.ChangePasswordRequest;
import com.example.hostelconnect.dto.LoginResponse;
import com.example.hostelconnect.dto.ProfileUpdateRequest;
import com.example.hostelconnect.dto.UserResponse;
import com.example.hostelconnect.service.AuthOtpService;
import com.example.hostelconnect.service.AuthUserService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthUserService authUserService;
    private final AuthOtpService authOtpService;

    public AuthController(AuthUserService authUserService, AuthOtpService authOtpService) {
        this.authUserService = authUserService;
        this.authOtpService = authOtpService;
    }

    @PostMapping("/register")
    public LoginResponse register(@Valid @RequestBody AuthRegisterRequest request) {
        return authUserService.registerStudent(request);
    }

    @PostMapping("/login")
    public LoginResponse login(@Valid @RequestBody AuthLoginRequest request) {
        return authUserService.login(request);
    }

    @GetMapping("/mail-status")
    public Map<String, Object> mailStatus() {
        return authOtpService.getMailStatus();
    }

    @PostMapping("/send-otp")
    public Map<String, Object> sendOtp(@RequestBody Map<String, String> body) {
        return authOtpService.sendLoginOtp(body != null ? body.get("email") : null);
    }

    @PostMapping("/verify-otp")
    public LoginResponse verifyOtp(@RequestBody Map<String, String> body) {
        String email = body != null ? body.get("email") : null;
        String otp = body != null ? body.get("otp") : null;
        return authOtpService.verifyLoginOtp(email, otp);
    }

    @PostMapping("/forgot-password")
    public Map<String, Object> forgotPassword(@RequestBody Map<String, String> body) {
        return authOtpService.sendPasswordResetOtp(body != null ? body.get("email") : null);
    }

    @PostMapping("/reset-password")
    public Map<String, String> resetPassword(@RequestBody Map<String, String> body) {
        String email = body != null ? body.get("email") : null;
        String otp = body != null ? body.get("otp") : null;
        String newPassword = body != null ? body.get("newPassword") : null;
        return authOtpService.resetPassword(email, otp, newPassword);
    }

    @PostMapping("/logout")
    public Map<String, String> logout() {
        return Map.of("message", "Logged out successfully");
    }

    @GetMapping("/me")
    public UserResponse me() {
        return authUserService.getProfile();
    }

    @PutMapping("/profile")
    public UserResponse updateProfile(@RequestBody ProfileUpdateRequest request) {
        return authUserService.updateProfile(request);
    }

    @PutMapping("/change-password")
    public Map<String, String> changePassword(@Valid @RequestBody ChangePasswordRequest request) {
        authUserService.changePassword(request);
        return Map.of("message", "Password updated successfully");
    }
}
