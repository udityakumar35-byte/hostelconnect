package com.example.hostelconnect.dto;

import java.time.LocalDateTime;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public class LeaveApplicationCreateRequest {

    // Optional fallback if student's Branch is not yet recorded on profile
    private String branch;

    @NotBlank(message = "Leave type is required")
    private String leaveType;

    @NotBlank(message = "Reason for leave is required")
    private String reason;

    @NotNull(message = "Departure date and time is required")
    private LocalDateTime departureDateTime;

    @NotNull(message = "Expected return date and time is required")
    private LocalDateTime expectedReturnDateTime;

    @NotBlank(message = "Destination address is required")
    private String destinationAddress;

    @NotBlank(message = "City is required")
    private String city;

    @NotBlank(message = "Contact number during leave is required")
    private String contactDuringLeave;

    // Parent/Guardian details kept strictly for record purposes
    @NotBlank(message = "Parent/Guardian name is required")
    private String parentName;

    @NotBlank(message = "Parent/Guardian mobile number is required")
    private String parentMobile;

    private boolean parentInformedDeclaration;

    public String getBranch() {
        return branch;
    }

    public void setBranch(String branch) {
        this.branch = branch;
    }

    public String getLeaveType() {
        return leaveType;
    }

    public void setLeaveType(String leaveType) {
        this.leaveType = leaveType;
    }

    public String getReason() {
        return reason;
    }

    public void setReason(String reason) {
        this.reason = reason;
    }

    public LocalDateTime getDepartureDateTime() {
        return departureDateTime;
    }

    public void setDepartureDateTime(LocalDateTime departureDateTime) {
        this.departureDateTime = departureDateTime;
    }

    public LocalDateTime getExpectedReturnDateTime() {
        return expectedReturnDateTime;
    }

    public void setExpectedReturnDateTime(LocalDateTime expectedReturnDateTime) {
        this.expectedReturnDateTime = expectedReturnDateTime;
    }

    public String getDestinationAddress() {
        return destinationAddress;
    }

    public void setDestinationAddress(String destinationAddress) {
        this.destinationAddress = destinationAddress;
    }

    public String getCity() {
        return city;
    }

    public void setCity(String city) {
        this.city = city;
    }

    public String getContactDuringLeave() {
        return contactDuringLeave;
    }

    public void setContactDuringLeave(String contactDuringLeave) {
        this.contactDuringLeave = contactDuringLeave;
    }

    public String getParentName() {
        return parentName;
    }

    public void setParentName(String parentName) {
        this.parentName = parentName;
    }

    public String getParentMobile() {
        return parentMobile;
    }

    public void setParentMobile(String parentMobile) {
        this.parentMobile = parentMobile;
    }

    public boolean isParentInformedDeclaration() {
        return parentInformedDeclaration;
    }

    public void setParentInformedDeclaration(boolean parentInformedDeclaration) {
        this.parentInformedDeclaration = parentInformedDeclaration;
    }
}
