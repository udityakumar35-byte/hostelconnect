package com.example.hostelconnect.service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;

import com.example.hostelconnect.dto.IssueRequest;
import com.example.hostelconnect.dto.IssueResponse;
import com.example.hostelconnect.entity.Department;
import com.example.hostelconnect.entity.Issue;
import com.example.hostelconnect.entity.IssueStatusHistory;
import com.example.hostelconnect.entity.User;
import com.example.hostelconnect.repository.DepartmentRepository;
import com.example.hostelconnect.repository.IssueRepository;
import com.example.hostelconnect.repository.IssueStatusHistoryRepository;
import com.example.hostelconnect.repository.UserRepository;

@Service
public class IssueService {

    private final IssueRepository issueRepository;
    private final DepartmentRepository departmentRepository;
    private final IssueStatusHistoryRepository issueStatusHistoryRepository;
    private final UserRepository userRepository;
    private final RewardService rewardService;
    private final NotificationService notificationService;

    public IssueService(
            IssueRepository issueRepository,
            DepartmentRepository departmentRepository,
            IssueStatusHistoryRepository issueStatusHistoryRepository,
            UserRepository userRepository,RewardService rewardService, NotificationService notificationService) {

        this.issueRepository = issueRepository;
        this.departmentRepository = departmentRepository;
        this.issueStatusHistoryRepository = issueStatusHistoryRepository;
        this.userRepository = userRepository;
        this.rewardService = rewardService;
         this.notificationService = notificationService;
    }

    // Convert Issue Entity → IssueResponse DTO
    private IssueResponse convertToResponse(Issue issue) {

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

        // Calculate SLA Status
        String slaStatus;

        if ("RESOLVED".equalsIgnoreCase(issue.getStatus())
                || "CLOSED".equalsIgnoreCase(issue.getStatus())) {

            slaStatus = "COMPLETED";

        } else if (issue.getSlaDeadline() != null
                && LocalDateTime.now().isAfter(issue.getSlaDeadline())) {

            slaStatus = "OVERDUE";

        } else {

            slaStatus = "ON_TIME";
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

    // Create Issue
    public IssueResponse saveIssue(IssueRequest request) {

        Issue issue = new Issue();

        issue.setTitle(request.getTitle());
        issue.setDescription(request.getDescription());
        issue.setCategory(request.getCategory());
        issue.setLatitude(request.getLatitude());
        issue.setLongitude(request.getLongitude());
        issue.setPhotoUrl(request.getPhotoUrl());
        issue.setPriority(request.getPriority());

        // Default status
        issue.setStatus("PENDING");

        // Set creation time
        LocalDateTime createdTime = LocalDateTime.now();
        issue.setCreatedAt(createdTime);

        // Set SLA deadline based on priority
        if ("HIGH".equalsIgnoreCase(request.getPriority())) {

            issue.setSlaDeadline(
                    createdTime.plusHours(24)
            );

        } else if ("MEDIUM".equalsIgnoreCase(request.getPriority())) {

            issue.setSlaDeadline(
                    createdTime.plusHours(48)
            );

        } else {

            issue.setSlaDeadline(
                    createdTime.plusHours(72)
            );
        }

        // Connect user
        if (request.getUserId() != null) {

            User user = userRepository
                    .findById(request.getUserId())
                    .orElseThrow(() ->
                            new RuntimeException("User not found"));

            issue.setUser(user);
        }

        Issue savedIssue = issueRepository.save(issue);
        if (savedIssue.getUser() != null) {
    rewardService.addReward(
            savedIssue.getUser().getId(),
            "REPORT_ISSUE",
            10
    );
}

        return convertToResponse(savedIssue);
    }

    // Get All Issues
    public List<IssueResponse> getAllIssues() {

        return issueRepository.findAll()
                .stream()
                .map(this::convertToResponse)
                .collect(Collectors.toList());
    }
    // Get Issues by User
public List<IssueResponse> getIssuesByUser(Long userId) {
    return issueRepository.findByUserId(userId)
            .stream()
            .map(this::convertToResponse)
            .collect(Collectors.toList());
}

    // Get Issue by ID
    public Optional<IssueResponse> getIssueById(Long id) {

        return issueRepository.findById(id)
                .map(this::convertToResponse);
    }

    // Update Status
    public IssueResponse updateStatus(Long id, String status) {

        Issue issue = issueRepository.findById(id)
                .orElseThrow(() ->
                        new RuntimeException("Issue not found"));

        // Store old status
        String oldStatus = issue.getStatus();

        // Update issue status
        issue.setStatus(status);

        Issue updatedIssue = issueRepository.save(issue);
        if (updatedIssue.getUser() != null) {

    String message = "Your complaint #" 
            + updatedIssue.getId()
            + " status changed to "
            + updatedIssue.getStatus();

    notificationService.createNotification(
            updatedIssue.getUser().getId(),
            message
    );
}

        // Create status history
        IssueStatusHistory history = new IssueStatusHistory();

        history.setOldStatus(oldStatus);
        history.setNewStatus(status);
        history.setChangedAt(LocalDateTime.now());
        history.setIssue(updatedIssue);

        issueStatusHistoryRepository.save(history);

        return convertToResponse(updatedIssue);
    }

    // Assign Department
    public IssueResponse assignDepartment(
            Long issueId,
            Long departmentId) {

        Issue issue = issueRepository.findById(issueId)
                .orElseThrow(() ->
                        new RuntimeException("Issue not found"));

        Department department = departmentRepository
                .findById(departmentId)
                .orElseThrow(() ->
                        new RuntimeException("Department not found"));

        issue.setDepartment(department);

        Issue updatedIssue = issueRepository.save(issue);

        return convertToResponse(updatedIssue);
    }

    // Delete Issue
    public void deleteIssue(Long id) {

        issueRepository.deleteById(id);
    }
    public IssueResponse confirmResolution(Long id) {

    Issue issue = issueRepository.findById(id)
            .orElseThrow(() -> new RuntimeException("Issue not found"));

    if (!"RESOLVED".equalsIgnoreCase(issue.getStatus())) {
        throw new RuntimeException(
                "Issue can only be confirmed after it is RESOLVED"
        );
    }

    issue.setStatus("CLOSED");

    Issue updatedIssue = issueRepository.save(issue);

    if (updatedIssue.getUser() != null) {
        notificationService.createNotification(
                updatedIssue.getUser().getId(),
                "Your complaint #" + updatedIssue.getId()
                        + " has been closed after resolution confirmation"
        );
    }

    return convertToResponse(updatedIssue);
}
}