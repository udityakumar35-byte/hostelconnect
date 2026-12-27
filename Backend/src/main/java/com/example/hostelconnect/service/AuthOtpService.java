package com.example.hostelconnect.service;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.hostelconnect.dto.LoginResponse;
import com.example.hostelconnect.entity.AuthOtpToken;
import com.example.hostelconnect.entity.User;
import com.example.hostelconnect.repository.AuthOtpTokenRepository;
import com.example.hostelconnect.repository.UserRepository;

@Service
public class AuthOtpService {

    public static final String PURPOSE_LOGIN = "LOGIN";
    public static final String PURPOSE_RESET = "RESET";
    private static final int OTP_EXPIRY_MINUTES = 10;
    private static final int MAX_ATTEMPTS = 5;

    private final SecureRandom secureRandom = new SecureRandom();
    private final AuthOtpTokenRepository otpTokenRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AuthUserService authUserService;
    private final EmailService emailService;
    private final boolean exposeDemoOtp;

    public AuthOtpService(
            AuthOtpTokenRepository otpTokenRepository,
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            AuthUserService authUserService,
            EmailService emailService,
            @Value("${app.mail.expose-demo-otp:true}") boolean exposeDemoOtp) {
        this.otpTokenRepository = otpTokenRepository;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.authUserService = authUserService;
        this.emailService = emailService;
        this.exposeDemoOtp = exposeDemoOtp;
    }

    public Map<String, Object> getMailStatus() {
        return Map.of("smtpConfigured", emailService.isSmtpConfigured());
    }

    @Transactional
    public Map<String, Object> sendLoginOtp(String email) {
        return issueOtp(email, PURPOSE_LOGIN);
    }

    @Transactional
    public LoginResponse verifyLoginOtp(String email, String otp) {
        User user = validateAndConsumeOtp(email, otp, PURPOSE_LOGIN);
        String token = jwtService.generateToken(user.getEmail(), authUserService.normalizedRole(user));
        return authUserService.toLoginResponse(token, user);
    }

    @Transactional
    public Map<String, Object> sendPasswordResetOtp(String email) {
        return issueOtp(email, PURPOSE_RESET);
    }

    @Transactional
    public Map<String, String> resetPassword(String email, String otp, String newPassword) {
        if (newPassword == null || newPassword.trim().length() < 6) {
            throw new RuntimeException("New password must be at least 6 characters.");
        }
        User user = validateAndConsumeOtp(email, otp, PURPOSE_RESET);
        user.setPassword(passwordEncoder.encode(newPassword.trim()));
        userRepository.save(user);
        return Map.of("message", "Password has been reset successfully. You can now sign in.");
    }

    private Map<String, Object> issueOtp(String rawEmail, String purpose) {
        String email = normalizeEmail(rawEmail);
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("No HostelConnect account found for " + email));

        if (!Boolean.TRUE.equals(user.getActive())) {
            throw new RuntimeException("Your account is deactivated. Please contact the Hostel Administrator.");
        }

        // Invalidate previous active OTPs for this email & purpose
        List<AuthOtpToken> previous = otpTokenRepository.findByEmailIgnoreCaseAndPurposeAndUsedFalse(email, purpose);
        if (!previous.isEmpty()) {
            for (AuthOtpToken t : previous) {
                t.setUsed(true);
            }
            otpTokenRepository.saveAll(previous);
        }

        String code = String.format("%06d", secureRandom.nextInt(1_000_000));
        AuthOtpToken token = new AuthOtpToken();
        token.setEmail(email);
        token.setOtpCode(code);
        token.setPurpose(purpose);
        token.setExpiresAt(LocalDateTime.now().plusMinutes(OTP_EXPIRY_MINUTES));
        token.setUsed(false);
        token.setAttempts(0);
        otpTokenRepository.save(token);

        boolean sentViaEmail = emailService.sendOtpEmail(email, user.getName(), code, purpose);

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("sent", true);
        result.put("expiresInMinutes", OTP_EXPIRY_MINUTES);
        if (sentViaEmail) {
            result.put("delivery", "EMAIL");
            result.put("message", "A 6-digit verification code has been sent to " + email + ".");
        } else {
            result.put("delivery", "LOCAL_PREVIEW");
            result.put(
                    "message",
                    "SMTP is not configured yet. Configure MAIL_USERNAME & MAIL_PASSWORD for Gmail delivery, or use the preview code below for local testing."
            );
            if (exposeDemoOtp) {
                result.put("demoOtp", code);
            }
        }
        return result;
    }

    private User validateAndConsumeOtp(String rawEmail, String rawOtp, String purpose) {
        String email = normalizeEmail(rawEmail);
        String otp = rawOtp != null ? rawOtp.trim() : "";
        if (otp.length() != 6) {
            throw new RuntimeException("Please enter a valid 6-digit verification code.");
        }

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("No HostelConnect account found for " + email));

        if (!Boolean.TRUE.equals(user.getActive())) {
            throw new RuntimeException("Your account is deactivated. Please contact the Hostel Administrator.");
        }

        AuthOtpToken token = otpTokenRepository
                .findTopByEmailIgnoreCaseAndPurposeAndUsedFalseOrderByCreatedAtDesc(email, purpose)
                .orElseThrow(() -> new RuntimeException("No active verification code found. Please request a new code."));

        if (token.getExpiresAt().isBefore(LocalDateTime.now())) {
            token.setUsed(true);
            otpTokenRepository.save(token);
            throw new RuntimeException("This verification code has expired. Please request a new code.");
        }

        if (!token.getOtpCode().equals(otp)) {
            int nextAttempts = token.getAttempts() + 1;
            token.setAttempts(nextAttempts);
            if (nextAttempts >= MAX_ATTEMPTS) {
                token.setUsed(true);
            }
            otpTokenRepository.save(token);
            throw new RuntimeException(
                    nextAttempts >= MAX_ATTEMPTS
                            ? "Too many incorrect attempts. Please request a new verification code."
                            : "Incorrect verification code. Please check and try again."
            );
        }

        token.setUsed(true);
        otpTokenRepository.save(token);
        return user;
    }

    private String normalizeEmail(String rawEmail) {
        if (rawEmail == null || rawEmail.isBlank()) {
            throw new RuntimeException("Campus email address is required.");
        }
        return rawEmail.trim().toLowerCase(Locale.ROOT);
    }
}
