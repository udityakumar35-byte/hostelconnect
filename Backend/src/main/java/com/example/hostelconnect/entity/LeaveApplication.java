package com.example.hostelconnect.entity;

import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "leave_applications")
public class LeaveApplication {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 32)
    private String leaveCode;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "student_id", nullable = false)
    private User student;

    // Auto-filled student profile snapshot
    @Column(nullable = false)
    private String studentName;

    @Column(length = 64)
    private String enrollmentNumber;

    @Column(length = 120)
    private String branch;

    @Column(length = 120)
    private String hostelName;

    @Column(length = 32)
    private String roomNumber;

    @Column(length = 32)
    private String mobileNumber;

    // Leave details
    @Column(nullable = false, length = 64)
    private String leaveType;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String reason;

    @Column(nullable = false)
    private LocalDateTime departureDateTime;

    @Column(nullable = false)
    private LocalDateTime expectedReturnDateTime;

    @Column(nullable = false, length = 500)
    private String destinationAddress;

    @Column(nullable = false, length = 120)
    private String city;

    @Column(nullable = false, length = 32)
    private String contactDuringLeave;

    // Parent/Guardian details stored strictly for record purposes (no verification/approval)
    @Column(nullable = false, length = 160)
    private String parentName;

    @Column(nullable = false, length = 32)
    private String parentMobile;

    @Column(nullable = false)
    private boolean parentInformedDeclaration;

    // Warden review
    @Column(nullable = false, length = 32)
    private String status = "PENDING"; // PENDING, APPROVED, REJECTED, CANCELLED

    @Column(length = 1000)
    private String wardenRemarks;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "reviewed_by_id")
    private User reviewedBy;

    private LocalDateTime reviewedAt;

    // Digital Leave Pass & Security QR Verification
    @Column(unique = true, length = 32)
    private String passCode;

    @Column(unique = true, length = 128)
    private String qrToken;

    private LocalDateTime passGeneratedAt;

    private LocalDateTime checkedOutAt;

    private LocalDateTime returnedAt;

    @Column(length = 160)
    private String gateVerifiedBy;

    // Return-date approaching reminder flag
    @Column(nullable = false)
    private boolean returnReminderSent = false;

    @Column(nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    private LocalDateTime updatedAt = LocalDateTime.now();

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getLeaveCode() {
        return leaveCode;
    }

    public void setLeaveCode(String leaveCode) {
        this.leaveCode = leaveCode;
    }

    public User getStudent() {
        return student;
    }

    public void setStudent(User student) {
        this.student = student;
    }

    public String getStudentName() {
        return studentName;
    }

    public void setStudentName(String studentName) {
        this.studentName = studentName;
    }

    public String getEnrollmentNumber() {
        return enrollmentNumber;
    }

    public void setEnrollmentNumber(String enrollmentNumber) {
        this.enrollmentNumber = enrollmentNumber;
    }

    public String getBranch() {
        return branch;
    }

    public void setBranch(String branch) {
        this.branch = branch;
    }

    public String getHostelName() {
        return hostelName;
    }

    public void setHostelName(String hostelName) {
        this.hostelName = hostelName;
    }

    public String getRoomNumber() {
        return roomNumber;
    }

    public void setRoomNumber(String roomNumber) {
        this.roomNumber = roomNumber;
    }

    public String getMobileNumber() {
        return mobileNumber;
    }

    public void setMobileNumber(String mobileNumber) {
        this.mobileNumber = mobileNumber;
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

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public String getWardenRemarks() {
        return wardenRemarks;
    }

    public void setWardenRemarks(String wardenRemarks) {
        this.wardenRemarks = wardenRemarks;
    }

    public User getReviewedBy() {
        return reviewedBy;
    }

    public void setReviewedBy(User reviewedBy) {
        this.reviewedBy = reviewedBy;
    }

    public LocalDateTime getReviewedAt() {
        return reviewedAt;
    }

    public void setReviewedAt(LocalDateTime reviewedAt) {
        this.reviewedAt = reviewedAt;
    }

    public String getPassCode() {
        return passCode;
    }

    public void setPassCode(String passCode) {
        this.passCode = passCode;
    }

    public String getQrToken() {
        return qrToken;
    }

    public void setQrToken(String qrToken) {
        this.qrToken = qrToken;
    }

    public LocalDateTime getPassGeneratedAt() {
        return passGeneratedAt;
    }

    public void setPassGeneratedAt(LocalDateTime passGeneratedAt) {
        this.passGeneratedAt = passGeneratedAt;
    }

    public LocalDateTime getCheckedOutAt() {
        return checkedOutAt;
    }

    public void setCheckedOutAt(LocalDateTime checkedOutAt) {
        this.checkedOutAt = checkedOutAt;
    }

    public LocalDateTime getReturnedAt() {
        return returnedAt;
    }

    public void setReturnedAt(LocalDateTime returnedAt) {
        this.returnedAt = returnedAt;
    }

    public String getGateVerifiedBy() {
        return gateVerifiedBy;
    }

    public void setGateVerifiedBy(String gateVerifiedBy) {
        this.gateVerifiedBy = gateVerifiedBy;
    }

    public boolean isReturnReminderSent() {
        return returnReminderSent;
    }

    public void setReturnReminderSent(boolean returnReminderSent) {
        this.returnReminderSent = returnReminderSent;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(LocalDateTime updatedAt) {
        this.updatedAt = updatedAt;
    }
}
