package com.example.hostelconnect.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.example.hostelconnect.entity.Complaint;

public interface ComplaintRepository extends JpaRepository<Complaint, Long> {
    List<Complaint> findAllByOrderByCreatedAtDesc();
    List<Complaint> findByStudentIdOrderByCreatedAtDesc(Long studentId);
    List<Complaint> findByAssignedStaffIdOrderByCreatedAtDesc(Long staffId);
    long countByStatusIgnoreCase(String status);
    long countByAssignedStaffIdAndStatusIn(Long staffId, List<String> statuses);
}
