package com.example.hostelconnect.controller;

import java.util.List;
import java.util.Map;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.example.hostelconnect.dto.LeaveApplicationCreateRequest;
import com.example.hostelconnect.dto.LeaveApplicationDto;
import com.example.hostelconnect.dto.LeaveDecisionRequest;
import com.example.hostelconnect.dto.LeavePrefillDto;
import com.example.hostelconnect.dto.LeaveVerificationResponse;
import com.example.hostelconnect.service.LeaveApplicationService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/leave-applications")
public class LeaveApplicationController {

    private final LeaveApplicationService leaveService;

    public LeaveApplicationController(LeaveApplicationService leaveService) {
        this.leaveService = leaveService;
    }

    @GetMapping("/student-prefill")
    public LeavePrefillDto getStudentPrefill() {
        return leaveService.getStudentPrefill();
    }

    @PostMapping
    public LeaveApplicationDto submitLeave(@Valid @RequestBody LeaveApplicationCreateRequest request) {
        return leaveService.submitLeave(request);
    }

    @GetMapping
    public List<LeaveApplicationDto> listLeaveApplications(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String search) {
        return leaveService.listLeaveApplications(status, search);
    }

    @GetMapping("/{id}")
    public LeaveApplicationDto getLeaveById(@PathVariable Long id) {
        return leaveService.getLeaveById(id);
    }

    @PutMapping("/{id}/approve")
    public LeaveApplicationDto approveLeave(
            @PathVariable Long id,
            @RequestBody(required = false) LeaveDecisionRequest decision) {
        return leaveService.approveLeave(id, decision);
    }

    @PutMapping("/{id}/reject")
    public LeaveApplicationDto rejectLeave(
            @PathVariable Long id,
            @RequestBody LeaveDecisionRequest decision) {
        return leaveService.rejectLeave(id, decision);
    }

    @PutMapping("/{id}/cancel")
    public LeaveApplicationDto cancelLeave(@PathVariable Long id) {
        return leaveService.cancelLeave(id);
    }

    @GetMapping("/verify-pass")
    public LeaveVerificationResponse verifyLeavePass(@RequestParam String code) {
        return leaveService.verifyLeavePass(code);
    }

    @PostMapping("/{id}/gate-event")
    public LeaveApplicationDto recordGateMovement(
            @PathVariable Long id,
            @RequestBody Map<String, String> body) {
        return leaveService.recordGateMovement(id, body.get("action"));
    }
}
