package com.example.hostelconnect.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

@Configuration
@EnableMethodSecurity
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtAuthenticationFilter;

    public SecurityConfig(JwtAuthenticationFilter jwtAuthenticationFilter) {
        this.jwtAuthenticationFilter = jwtAuthenticationFilter;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
            .csrf(csrf -> csrf.disable())
            .cors(cors -> {})
            .sessionManagement(session ->
                session.sessionCreationPolicy(SessionCreationPolicy.STATELESS)
            )
            .authorizeHttpRequests(auth -> auth
                // Public Auth & Static Media & Public Lookup
                .requestMatchers(
                    "/api/auth/login",
                    "/api/auth/logout",
                    "/api/auth/mail-status",
                    "/api/auth/send-otp",
                    "/api/auth/verify-otp",
                    "/api/auth/forgot-password",
                    "/api/auth/reset-password",
                    "/api/users/login",
                    "/uploads/**"
                ).permitAll()
                .requestMatchers("/api/auth/register", "/api/users/register").hasAnyRole("WARDEN", "ADMIN")
                .requestMatchers(HttpMethod.GET, "/api/hostels/**", "/api/categories/**", "/api/rooms/**").permitAll()

                // Role-protected Admin routes
                .requestMatchers("/api/admin/**").hasRole("ADMIN")
                .requestMatchers("/api/rewards", "/api/badges").hasRole("ADMIN")
                .requestMatchers("/api/users", "/api/users/**").hasRole("ADMIN")
                .requestMatchers(HttpMethod.POST, "/api/hostels/**", "/api/categories/**", "/api/rooms/**").hasRole("ADMIN")
                .requestMatchers(HttpMethod.PUT, "/api/hostels/**", "/api/categories/**", "/api/rooms/**").hasRole("ADMIN")
                .requestMatchers(HttpMethod.DELETE, "/api/hostels/**", "/api/categories/**", "/api/rooms/**").hasRole("ADMIN")

                // Vehicle fleet management (Admin writes, Warden & Admin read)
                .requestMatchers(HttpMethod.GET, "/api/vehicles/**").hasAnyRole("ADMIN", "WARDEN")
                .requestMatchers(HttpMethod.POST, "/api/vehicles/**").hasRole("ADMIN")
                .requestMatchers(HttpMethod.PUT, "/api/vehicles/**").hasRole("ADMIN")
                .requestMatchers(HttpMethod.DELETE, "/api/vehicles/**").hasRole("ADMIN")

                // Warden, Staff Manager & Staff endpoints
                .requestMatchers("/api/warden/staff/**").hasAnyRole("WARDEN", "ADMIN", "STAFF_MANAGER")
                .requestMatchers("/api/warden/**").hasAnyRole("WARDEN", "ADMIN")
                .requestMatchers("/api/staff-manager/**").hasAnyRole("STAFF_MANAGER", "WARDEN", "ADMIN")
                .requestMatchers("/api/staff/**").hasAnyRole("STAFF", "STAFF_MANAGER", "WARDEN", "ADMIN")

                // Announcements (all authenticated users read; Warden/Admin manage)
                .requestMatchers(HttpMethod.POST, "/api/announcements/**").hasAnyRole("WARDEN", "ADMIN")
                .requestMatchers(HttpMethod.PUT, "/api/announcements/**").hasAnyRole("WARDEN", "ADMIN")
                .requestMatchers(HttpMethod.DELETE, "/api/announcements/**").hasAnyRole("WARDEN", "ADMIN")

                // Everything else requires authentication (fine-grained role rules enforced in services/controllers)
                .anyRequest().authenticated()
            )
            .addFilterBefore(
                jwtAuthenticationFilter,
                UsernamePasswordAuthenticationFilter.class
            );

        return http.build();
    }
}
