package com.example.hostelconnect.service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;

import com.example.hostelconnect.dto.IssueResponse;
import com.example.hostelconnect.entity.Issue;
import com.example.hostelconnect.repository.IssueRepository;

@Service
public class AdminIssueService {

    private final IssueRepository issueRepository;

    public AdminIssueService(IssueRepository issueRepository) {
        this.issueRepository = issueRepository;
    }

    public List<IssueResponse> getPendingIssues() {

        return issueRepository.findByStatus("PENDING")
                .stream()
                .map(this::convertToResponse)
                .collect(Collectors.toList());
    }

    public List<IssueResponse> getOverdueIssues() {

        return issueRepository
                .findBySlaDeadlineBeforeAndStatusNotIn(
                        LocalDateTime.now(),
                        List.of("RESOLVED", "CLOSED")
                )
                .stream()
                .map(this::convertToResponse)
                .collect(Collectors.toList());
    }

    private IssueResponse convertToResponse(Issue issue) {

        String slaStatus = "ON_TIME";

        if ("RESOLVED".equalsIgnoreCase(issue.getStatus())
                || "CLOSED".equalsIgnoreCase(issue.getStatus())) {

            slaStatus = "COMPLETED";

        } else if (issue.getSlaDeadline() != null
                && LocalDateTime.now().isAfter(issue.getSlaDeadline())) {

            slaStatus = "OVERDUE";
        }

        Long userId = null;
        String userName = null;

        if (issue.getUser() != null) {
            userId = issue.getUser().getId();
            userName = issue.getUser().getName();
        }

        Long departmentId = null;
        String departmentName = null;

        if (issue.getDepartment() != null) {
            departmentId = issue.getDepartment().getId();
            departmentName = issue.getDepartment().getName();
        }

        return new IssueResponse(
                issue.getId(),
                issue.getTitle(),
                issue.getDescription(),
                issue.getCategory(),
                issue.getLatitude(),
                issue.getLongitude(),
                issue.getPhotoUrl(),
                issue.getStatus(),
                issue.getPriority(),
                userId,
                userName,
                departmentId,
                departmentName,
                issue.getCreatedAt(),
                issue.getSlaDeadline(),
                slaStatus
        );
    }
}