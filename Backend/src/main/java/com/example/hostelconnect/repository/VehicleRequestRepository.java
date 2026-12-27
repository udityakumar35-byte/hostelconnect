package com.example.hostelconnect.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.example.hostelconnect.entity.VehicleRequest;

public interface VehicleRequestRepository extends JpaRepository<VehicleRequest, Long> {
    List<VehicleRequest> findAllByOrderByCreatedAtDesc();
    List<VehicleRequest> findByStudentIdOrderByCreatedAtDesc(Long studentId);
    List<VehicleRequest> findByStatusInOrderByCreatedAtDesc(List<String> statuses);
    long countByStatusIgnoreCase(String status);
}
