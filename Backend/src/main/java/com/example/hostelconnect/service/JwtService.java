package com.example.hostelconnect.service;

import java.nio.charset.StandardCharsets;
import java.util.Date;

import javax.crypto.SecretKey;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;

@Service
public class JwtService {

    private static final String DEFAULT_SECRET_KEY =
            "HostelConnectPlatformSecretKeyForJwtAuthentication2026Secure";

    private static final long DEFAULT_EXPIRATION_MS = 1000L * 60 * 60 * 24; // 24 hours

    private final SecretKey key;
    private final long expirationMs;

    public JwtService() {
        this(DEFAULT_SECRET_KEY, DEFAULT_EXPIRATION_MS);
    }

    @Autowired
    public JwtService(
            @Value("${jwt.secret:" + DEFAULT_SECRET_KEY + "}") String secretKey,
            @Value("${jwt.expiration-ms:" + DEFAULT_EXPIRATION_MS + "}") long expirationMs) {
        String resolved = (secretKey != null && secretKey.trim().length() >= 32)
                ? secretKey.trim()
                : DEFAULT_SECRET_KEY;
        this.key = Keys.hmacShaKeyFor(resolved.getBytes(StandardCharsets.UTF_8));
        this.expirationMs = expirationMs > 0 ? expirationMs : DEFAULT_EXPIRATION_MS;
    }

    public String generateToken(String email, String role) {
        return Jwts.builder()
                .subject(email)
                .claim("role", role)
                .issuedAt(new Date())
                .expiration(new Date(System.currentTimeMillis() + expirationMs))
                .signWith(key)
                .compact();
    }

    public String extractEmail(String token) {
        return extractClaims(token).getSubject();
    }

    public String extractRole(String token) {
        return extractClaims(token).get("role", String.class);
    }

    public boolean isTokenValid(String token) {
        try {
            Claims claims = extractClaims(token);
            return claims.getExpiration() != null && claims.getExpiration().after(new Date());
        } catch (Exception e) {
            return false;
        }
    }

    private Claims extractClaims(String token) {
        return Jwts.parser()
                .verifyWith(key)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }
}
