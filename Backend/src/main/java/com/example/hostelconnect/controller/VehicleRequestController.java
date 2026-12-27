package com.example.hostelconnect.controller;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.example.hostelconnect.dto.VehicleAssignDto;
import com.example.hostelconnect.dto.VehicleDecisionDto;
import com.example.hostelconnect.dto.VehicleRequestCreateDto;
import com.example.hostelconnect.dto.VehicleRequestDto;
import com.example.hostelconnect.service.VehicleRequestService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/vehicle-requests")
public class VehicleRequestController {

    private final VehicleRequestService vehicleRequestService;

    public VehicleRequestController(VehicleRequestService vehicleRequestService) {
        this.vehicleRequestService = vehicleRequestService;
    }

    @PostMapping
    public VehicleRequestDto createRequest(@Valid @RequestBody VehicleRequestCreateDto request) {
        return vehicleRequestService.createRequest(request);
    }

    @GetMapping
    public List<VehicleRequestDto> getRequests(@RequestParam(required = false) String status) {
        return vehicleRequestService.getRequests(status);
    }

    @GetMapping("/{id}")
    public VehicleRequestDto getRequestById(@PathVariable Long id) {
        return vehicleRequestService.getRequestById(id);
    }

    @PutMapping("/{id}/approve")
    public VehicleRequestDto approveRequest(
            @PathVariable Long id,
            @RequestBody(required = false) VehicleDecisionDto decision) {
        return vehicleRequestService.approveRequest(id, decision);
    }

    @PutMapping("/{id}/reject")
    public VehicleRequestDto rejectRequest(
            @PathVariable Long id,
            @RequestBody VehicleDecisionDto decision) {
        return vehicleRequestService.rejectRequest(id, decision);
    }

    @PutMapping("/{id}/assign")
    public VehicleRequestDto assignVehicle(
            @PathVariable Long id,
            @Valid @RequestBody VehicleAssignDto assignDto) {
        return vehicleRequestService.assignVehicle(id, assignDto);
    }

    @PutMapping("/{id}/complete")
    public VehicleRequestDto completeRequest(@PathVariable Long id) {
        return vehicleRequestService.completeRequest(id);
    }

    @PutMapping("/{id}/cancel")
    public VehicleRequestDto cancelRequest(@PathVariable Long id) {
        return vehicleRequestService.cancelRequest(id);
    }
}
