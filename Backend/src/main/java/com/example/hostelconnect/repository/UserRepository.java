package com.example.hostelconnect.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.example.hostelconnect.entity.User;

public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByEmail(String email);

    List<User> findAllByOrderByPointsDesc();

    List<User> findByRoleIgnoreCase(String role);

    List<User> findByRoleIn(List<String> roles);

    long countByRoleIgnoreCase(String role);
}
