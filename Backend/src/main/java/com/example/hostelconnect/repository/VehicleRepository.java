package com.example.hostelconnect.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.example.hostelconnect.entity.Vehicle;

public interface VehicleRepository extends JpaRepository<Vehicle, Long> {
    Optional<Vehicle> findByRegistrationNumberIgnoreCase(String registrationNumber);
    List<Vehicle> findAllByOrderByCreatedAtDesc();
    List<Vehicle> findByStatusIgnoreCase(String status);
}
