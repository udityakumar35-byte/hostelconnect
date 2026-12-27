package com.example.hostelconnect.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.example.hostelconnect.entity.HostelServiceRequest;

public interface HostelServiceRequestRepository extends JpaRepository<HostelServiceRequest, Long> {
    List<HostelServiceRequest> findAllByOrderByCreatedAtDesc();
    List<HostelServiceRequest> findByStudentIdOrderByCreatedAtDesc(Long studentId);
    long countByStatusIgnoreCase(String status);
}
