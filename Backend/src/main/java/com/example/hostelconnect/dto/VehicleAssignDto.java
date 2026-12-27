package com.example.hostelconnect.dto;

import jakarta.validation.constraints.NotNull;

public class VehicleAssignDto {

    @NotNull(message = "Vehicle ID is required")
    private Long vehicleId;

    private String assignmentNotes;

    public Long getVehicleId() { return vehicleId; }
    public void setVehicleId(Long vehicleId) { this.vehicleId = vehicleId; }
    public String getAssignmentNotes() { return assignmentNotes; }
    public void setAssignmentNotes(String assignmentNotes) { this.assignmentNotes = assignmentNotes; }
}
