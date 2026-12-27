package com.example.hostelconnect.repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.example.hostelconnect.entity.LeaveApplication;

public interface LeaveApplicationRepository extends JpaRepository<LeaveApplication, Long> {

    List<LeaveApplication> findByStudentIdOrderByCreatedAtDesc(Long studentId);

    List<LeaveApplication> findAllByOrderByCreatedAtDesc();

    List<LeaveApplication> findByStatusIgnoreCaseOrderByCreatedAtDesc(String status);

    Optional<LeaveApplication> findByQrToken(String qrToken);

    Optional<LeaveApplication> findByPassCodeIgnoreCase(String passCode);

    Optional<LeaveApplication> findByLeaveCodeIgnoreCase(String leaveCode);

    long countByStatusIgnoreCase(String status);

    long countByStudentIdAndStatusIgnoreCase(Long studentId, String status);

    List<LeaveApplication> findByStatusIgnoreCaseAndReturnReminderSentFalseAndExpectedReturnDateTimeBetween(
            String status, LocalDateTime from, LocalDateTime to);
}
