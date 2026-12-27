package com.example.hostelconnect.controller;

import java.util.List;
import java.util.Optional;

import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.example.hostelconnect.dto.IssueRequest;
import com.example.hostelconnect.dto.IssueResponse;
import com.example.hostelconnect.dto.StatusRequest;
import com.example.hostelconnect.service.IssueService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/issues")
public class IssueController {

    private final IssueService issueService;

    public IssueController(IssueService issueService) {
        this.issueService = issueService;
    }

    // Create Issue
   @PostMapping
public IssueResponse createIssue(
        @Valid @RequestBody IssueRequest request) {

    return issueService.saveIssue(request);
}

    // Get All Issues
    @GetMapping
    public List<IssueResponse> getAllIssues() {
        return issueService.getAllIssues();
    }
    @GetMapping("/user/{userId}")
public List<IssueResponse> getIssuesByUser(@PathVariable Long userId) {
    return issueService.getIssuesByUser(userId);
}

    // Get Issue by ID
    @GetMapping("/{id}")
    public Optional<IssueResponse> getIssueById(
            @PathVariable Long id) {

        return issueService.getIssueById(id);
    }

    // Update Status
    @PutMapping("/{id}/status")
    public IssueResponse updateStatus(
            @PathVariable Long id,
               @Valid @RequestBody StatusRequest request) {

        return issueService.updateStatus(
                id,
                request.getStatus()
        );
    }

    // Delete Issue
    @DeleteMapping("/{id}")
    public String deleteIssue(@PathVariable Long id) {

        issueService.deleteIssue(id);

        return "Issue deleted successfully";
    }

    // Assign Department
    @PutMapping("/{issueId}/department/{departmentId}")
    public IssueResponse assignDepartment(
            @PathVariable Long issueId,
            @PathVariable Long departmentId) {

        return issueService.assignDepartment(
                issueId,
                departmentId
        );
    }
    @PutMapping("/{id}/confirm")
public IssueResponse confirmResolution(
        @PathVariable Long id) {

    return issueService.confirmResolution(id);
}

}