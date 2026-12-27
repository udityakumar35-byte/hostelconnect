package com.example.hostelconnect.repository;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.example.hostelconnect.entity.Issue;

public interface IssueRepository extends JpaRepository<Issue, Long> {
    List<Issue> findByUserId(Long userId);

    List<Issue> findByStatus(String status);

    List<Issue> findBySlaDeadlineBeforeAndStatusNotIn(
            LocalDateTime time,
            List<String> statuses
    );

    List<Issue> findByCategoryIgnoreCase(String category);

    List<Issue> findByPriorityIgnoreCase(String priority);

    List<Issue> findByStatusIgnoreCase(String status);
}