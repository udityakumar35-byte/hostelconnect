package com.example.hostelconnect;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import com.example.hostelconnect.entity.AuthOtpToken;
import com.example.hostelconnect.entity.User;
import com.example.hostelconnect.repository.AuthOtpTokenRepository;
import com.example.hostelconnect.repository.HostelRepository;
import com.example.hostelconnect.repository.StaffRepository;
import com.example.hostelconnect.repository.StudentRepository;
import com.example.hostelconnect.repository.UserRepository;
import com.example.hostelconnect.repository.WardenRepository;
import com.example.hostelconnect.service.AuthOtpService;
import com.example.hostelconnect.service.AuthUserService;
import com.example.hostelconnect.service.EmailService;
import com.example.hostelconnect.service.JwtService;

@ExtendWith(MockitoExtension.class)
class AuthOtpServiceTest {

    @Mock private AuthOtpTokenRepository otpRepo;
    @Mock private UserRepository userRepo;

    private PasswordEncoder encoder;
    private JwtService jwtService;
    private AuthOtpService otpService;
    private User student;

    @SuppressWarnings("unchecked")
    @BeforeEach
    void setUp() {
        encoder = new BCryptPasswordEncoder();
        jwtService = new JwtService();
        ObjectProvider<JavaMailSender> emptyMail = mock(ObjectProvider.class);
        EmailService emailService = new EmailService(emptyMail, "", "", "noreply@hostelconnect.edu");
        AuthUserService authUserService = new AuthUserService(
                userRepo,
                mock(StudentRepository.class),
                mock(WardenRepository.class),
                mock(StaffRepository.class),
                mock(HostelRepository.class),
                encoder,
                jwtService,
                emailService
        );
        otpService = new AuthOtpService(
                otpRepo, userRepo, encoder, jwtService, authUserService, emailService, true
        );

        student = new User();
        student.setId(10L);
        student.setName("Aarav Mehta");
        student.setEmail("student@hostelconnect.edu");
        student.setPassword(encoder.encode("Student@123"));
        student.setRole("STUDENT");
        student.setActive(true);
    }

    @Test
    void sendAndVerifyLoginOtp_returnsJwtAndConsumesToken() {
        when(userRepo.findByEmail("student@hostelconnect.edu")).thenReturn(Optional.of(student));
        when(otpRepo.findByEmailIgnoreCaseAndPurposeAndUsedFalse("student@hostelconnect.edu", AuthOtpService.PURPOSE_LOGIN))
                .thenReturn(List.of());

        final AuthOtpToken[] savedHolder = new AuthOtpToken[1];
        when(otpRepo.save(any(AuthOtpToken.class))).thenAnswer(inv -> {
            AuthOtpToken t = inv.getArgument(0);
            savedHolder[0] = t;
            return t;
        });

        var sendRes = otpService.sendLoginOtp("student@hostelconnect.edu");
        assertEquals(true, sendRes.get("sent"));
        assertEquals("LOCAL_PREVIEW", sendRes.get("delivery"));
        String code = (String) sendRes.get("demoOtp");
        assertNotNull(code);
        assertEquals(6, code.length());

        when(otpRepo.findTopByEmailIgnoreCaseAndPurposeAndUsedFalseOrderByCreatedAtDesc(
                "student@hostelconnect.edu", AuthOtpService.PURPOSE_LOGIN))
                .thenReturn(Optional.of(savedHolder[0]));

        var loginResp = otpService.verifyLoginOtp("student@hostelconnect.edu", code);
        assertNotNull(loginResp.getToken());
        assertEquals("STUDENT", loginResp.getRole());
        assertTrue(savedHolder[0].isUsed());
    }

    @Test
    void resetPassword_rejectsExpiredOtpAndUpdatesEncodedPasswordWhenValid() {
        when(userRepo.findByEmail("student@hostelconnect.edu")).thenReturn(Optional.of(student));

        AuthOtpToken expired = new AuthOtpToken();
        expired.setEmail("student@hostelconnect.edu");
        expired.setPurpose(AuthOtpService.PURPOSE_RESET);
        expired.setOtpCode("123456");
        expired.setExpiresAt(LocalDateTime.now().minusMinutes(1));
        when(otpRepo.findTopByEmailIgnoreCaseAndPurposeAndUsedFalseOrderByCreatedAtDesc(
                "student@hostelconnect.edu", AuthOtpService.PURPOSE_RESET))
                .thenReturn(Optional.of(expired));

        assertThrows(RuntimeException.class,
                () -> otpService.resetPassword("student@hostelconnect.edu", "123456", "NewPass@123"));
        assertTrue(expired.isUsed());

        AuthOtpToken fresh = new AuthOtpToken();
        fresh.setEmail("student@hostelconnect.edu");
        fresh.setPurpose(AuthOtpService.PURPOSE_RESET);
        fresh.setOtpCode("654321");
        fresh.setExpiresAt(LocalDateTime.now().plusMinutes(10));
        when(otpRepo.findTopByEmailIgnoreCaseAndPurposeAndUsedFalseOrderByCreatedAtDesc(
                "student@hostelconnect.edu", AuthOtpService.PURPOSE_RESET))
                .thenReturn(Optional.of(fresh));

        var res = otpService.resetPassword("student@hostelconnect.edu", "654321", "NewPass@123");
        assertFalse(res.get("message").isBlank());
        assertTrue(fresh.isUsed());
        assertTrue(encoder.matches("NewPass@123", student.getPassword()));
        verify(userRepo).save(student);
    }
}
