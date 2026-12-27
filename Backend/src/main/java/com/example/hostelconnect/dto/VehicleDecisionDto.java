package com.example.hostelconnect.dto;

public class VehicleDecisionDto {
    private String remarks;
    private String rejectionReason;
    private Boolean forwardToAdmin = true;

    public String getRemarks() { return remarks; }
    public void setRemarks(String remarks) { this.remarks = remarks; }
    public String getRejectionReason() { return rejectionReason; }
    public void setRejectionReason(String rejectionReason) { this.rejectionReason = rejectionReason; }
    public Boolean getForwardToAdmin() { return forwardToAdmin; }
    public void setForwardToAdmin(Boolean forwardToAdmin) { this.forwardToAdmin = forwardToAdmin; }
}
