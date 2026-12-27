package com.example.hostelconnect.controller;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.example.hostelconnect.dto.IssueResponse;
import com.example.hostelconnect.service.AdminIssueService;

@RestController
@RequestMapping("/api/admin/issues")
public class AdminIssueController {

    private final AdminIssueService adminIssueService;

    public AdminIssueController(AdminIssueService adminIssueService) {
        this.adminIssueService = adminIssueService;
    }

    @GetMapping("/pending")
    public List<IssueResponse> getPendingIssues() {
        return adminIssueService.getPendingIssues();
    }

    @GetMapping("/overdue")
    public List<IssueResponse> getOverdueIssues() {
        return adminIssueService.getOverdueIssues();
    }
}