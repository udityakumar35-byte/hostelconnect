package com.example.hostelconnect.service;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.stereotype.Service;

import com.example.hostelconnect.dto.AdminDashboardResponse;
import com.example.hostelconnect.entity.Issue;
import com.example.hostelconnect.repository.IssueRepository;

@Service
public class AdminDashboardService {

    private final IssueRepository issueRepository;

    public AdminDashboardService(IssueRepository issueRepository) {
        this.issueRepository = issueRepository;
    }

    public AdminDashboardResponse getDashboardStats() {

        List<Issue> issues = issueRepository.findAll();

        long totalIssues = issues.size();

        long pendingIssues = issues.stream()
                .filter(issue -> "PENDING".equalsIgnoreCase(issue.getStatus()))
                .count();

        long inProgressIssues = issues.stream()
                .filter(issue -> "IN_PROGRESS".equalsIgnoreCase(issue.getStatus()))
                .count();

        long resolvedIssues = issues.stream()
                .filter(issue -> "RESOLVED".equalsIgnoreCase(issue.getStatus()))
                .count();

        long closedIssues = issues.stream()
                .filter(issue -> "CLOSED".equalsIgnoreCase(issue.getStatus()))
                .count();

        long overdueIssues = issues.stream()
                .filter(issue ->
                        issue.getSlaDeadline() != null
                        && LocalDateTime.now().isAfter(issue.getSlaDeadline())
                        && !"RESOLVED".equalsIgnoreCase(issue.getStatus())
                        && !"CLOSED".equalsIgnoreCase(issue.getStatus())
                )
                .count();

        return new AdminDashboardResponse(
                totalIssues,
                pendingIssues,
                inProgressIssues,
                resolvedIssues,
                closedIssues,
                overdueIssues
        );
    }
}