package com.example.hostelconnect.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public class ComplaintStatusUpdateRequest {

    @NotBlank(message = "Status is required")
    @Pattern(
        regexp = "SUBMITTED|PENDING|ASSIGNED|IN_PROGRESS|RESOLVED|REJECTED",
        message = "Invalid complaint status"
    )
    private String status;

    private String remarks;
    private String resolutionNotes;

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public String getRemarks() { return remarks; }
    public void setRemarks(String remarks) { this.remarks = remarks; }
    public String getResolutionNotes() { return resolutionNotes; }
    public void setResolutionNotes(String resolutionNotes) { this.resolutionNotes = resolutionNotes; }
}
