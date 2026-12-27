package com.example.hostelconnect.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.example.hostelconnect.entity.AuthOtpToken;

public interface AuthOtpTokenRepository extends JpaRepository<AuthOtpToken, Long> {

    Optional<AuthOtpToken> findTopByEmailIgnoreCaseAndPurposeAndUsedFalseOrderByCreatedAtDesc(
            String email,
            String purpose);

    List<AuthOtpToken> findByEmailIgnoreCaseAndPurposeAndUsedFalse(String email, String purpose);
}
