package com.example.hostelconnect.controller;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.example.hostelconnect.dto.IssueResponse;
import com.example.hostelconnect.service.IssueFilterService;

@RestController
@RequestMapping("/api/issues")
public class IssueFilterController {

    private final IssueFilterService issueFilterService;

    public IssueFilterController(IssueFilterService issueFilterService) {
        this.issueFilterService = issueFilterService;
    }

    @GetMapping("/filter")
    public List<IssueResponse> filterIssues(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String priority) {

        return issueFilterService.filterIssues(
                status,
                category,
                priority
        );
    }
}