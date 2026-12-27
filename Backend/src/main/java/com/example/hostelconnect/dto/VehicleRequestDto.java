package com.example.hostelconnect.dto;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;

public class VehicleRequestDto {

    private Long id;
    private String requestCode;

    private Long studentUserId;
    private String studentName;
    private String studentIdNumber;
    private String studentPhone;
    private String hostelBlock;
    private String roomNumber;

    private String purpose;
    private String purposeDetails;
    private String pickupLocation;
    private String destination;
    private LocalDate requiredDate;
    private LocalTime requiredTime;
    private LocalTime estimatedEndTime;
    private Integer passengerCount;
    private String additionalInfo;

    private String status;
    private String rejectionReason;
    private String wardenRemarks;
    private Boolean forwardedToAdmin;

    private String reviewedByName;
    private LocalDateTime reviewedAt;

    private Long assignedVehicleId;
    private String assignedVehicleRegNo;
    private String assignedVehicleType;
    private String assignedVehicleModel;
    private Integer assignedVehicleCapacity;
    private String driverName;
    private String driverPhone;
    private String driverLicense;

    private LocalDateTime assignedAt;
    private LocalDateTime completedAt;
    private LocalDateTime createdAt;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getRequestCode() { return requestCode; }
    public void setRequestCode(String requestCode) { this.requestCode = requestCode; }
    public Long getStudentUserId() { return studentUserId; }
    public void setStudentUserId(Long studentUserId) { this.studentUserId = studentUserId; }
    public String getStudentName() { return studentName; }
    public void setStudentName(String studentName) { this.studentName = studentName; }
    public String getStudentIdNumber() { return studentIdNumber; }
    public void setStudentIdNumber(String studentIdNumber) { this.studentIdNumber = studentIdNumber; }
    public String getStudentPhone() { return studentPhone; }
    public void setStudentPhone(String studentPhone) { this.studentPhone = studentPhone; }
    public String getHostelBlock() { return hostelBlock; }
    public void setHostelBlock(String hostelBlock) { this.hostelBlock = hostelBlock; }
    public String getRoomNumber() { return roomNumber; }
    public void setRoomNumber(String roomNumber) { this.roomNumber = roomNumber; }
    public String getPurpose() { return purpose; }
    public void setPurpose(String purpose) { this.purpose = purpose; }
    public String getPurposeDetails() { return purposeDetails; }
    public void setPurposeDetails(String purposeDetails) { this.purposeDetails = purposeDetails; }
    public String getPickupLocation() { return pickupLocation; }
    public void setPickupLocation(String pickupLocation) { this.pickupLocation = pickupLocation; }
    public String getDestination() { return destination; }
    public void setDestination(String destination) { this.destination = destination; }
    public LocalDate getRequiredDate() { return requiredDate; }
    public void setRequiredDate(LocalDate requiredDate) { this.requiredDate = requiredDate; }
    public LocalTime getRequiredTime() { return requiredTime; }
    public void setRequiredTime(LocalTime requiredTime) { this.requiredTime = requiredTime; }
    public LocalTime getEstimatedEndTime() { return estimatedEndTime; }
    public void setEstimatedEndTime(LocalTime estimatedEndTime) { this.estimatedEndTime = estimatedEndTime; }
    public Integer getPassengerCount() { return passengerCount; }
    public void setPassengerCount(Integer passengerCount) { this.passengerCount = passengerCount; }
    public String getAdditionalInfo() { return additionalInfo; }
    public void setAdditionalInfo(String additionalInfo) { this.additionalInfo = additionalInfo; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public String getRejectionReason() { return rejectionReason; }
    public void setRejectionReason(String rejectionReason) { this.rejectionReason = rejectionReason; }
    public String getWardenRemarks() { return wardenRemarks; }
    public void setWardenRemarks(String wardenRemarks) { this.wardenRemarks = wardenRemarks; }
    public Boolean getForwardedToAdmin() { return forwardedToAdmin; }
    public void setForwardedToAdmin(Boolean forwardedToAdmin) { this.forwardedToAdmin = forwardedToAdmin; }
    public String getReviewedByName() { return reviewedByName; }
    public void setReviewedByName(String reviewedByName) { this.reviewedByName = reviewedByName; }
    public LocalDateTime getReviewedAt() { return reviewedAt; }
    public void setReviewedAt(LocalDateTime reviewedAt) { this.reviewedAt = reviewedAt; }
    public Long getAssignedVehicleId() { return assignedVehicleId; }
    public void setAssignedVehicleId(Long assignedVehicleId) { this.assignedVehicleId = assignedVehicleId; }
    public String getAssignedVehicleRegNo() { return assignedVehicleRegNo; }
    public void setAssignedVehicleRegNo(String assignedVehicleRegNo) { this.assignedVehicleRegNo = assignedVehicleRegNo; }
    public String getAssignedVehicleType() { return assignedVehicleType; }
    public void setAssignedVehicleType(String assignedVehicleType) { this.assignedVehicleType = assignedVehicleType; }
    public String getAssignedVehicleModel() { return assignedVehicleModel; }
    public void setAssignedVehicleModel(String assignedVehicleModel) { this.assignedVehicleModel = assignedVehicleModel; }
    public Integer getAssignedVehicleCapacity() { return assignedVehicleCapacity; }
    public void setAssignedVehicleCapacity(Integer assignedVehicleCapacity) { this.assignedVehicleCapacity = assignedVehicleCapacity; }
    public String getDriverName() { return driverName; }
    public void setDriverName(String driverName) { this.driverName = driverName; }
    public String getDriverPhone() { return driverPhone; }
    public void setDriverPhone(String driverPhone) { this.driverPhone = driverPhone; }
    public String getDriverLicense() { return driverLicense; }
    public void setDriverLicense(String driverLicense) { this.driverLicense = driverLicense; }
    public LocalDateTime getAssignedAt() { return assignedAt; }
    public void setAssignedAt(LocalDateTime assignedAt) { this.assignedAt = assignedAt; }
    public LocalDateTime getCompletedAt() { return completedAt; }
    public void setCompletedAt(LocalDateTime completedAt) { this.completedAt = completedAt; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
