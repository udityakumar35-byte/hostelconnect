package com.example.hostelconnect.dto;

import java.time.LocalDateTime;
import java.util.List;

public class ComplaintDto {

    private Long id;
    private String complaintCode;
    private String title;
    private String description;
    private Long categoryId;
    private String categoryName;
    private String hostelBlock;
    private String roomNumber;
    private String priority;
    private String imageUrl;
    private String videoUrl;
    private String status;
    private String wardenRemarks;
    private String resolutionNotes;

    private Long studentId;
    private String studentName;
    private String studentCode;
    private String studentPhone;

    private Long assignedStaffId;
    private String assignedStaffName;
    private String assignedStaffSpecialty;
    private String assignedStaffPhone;

    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private LocalDateTime assignedAt;
    private LocalDateTime resolvedAt;

    private List<StatusHistoryItem> history;

    public static class StatusHistoryItem {
        private String oldStatus;
        private String newStatus;
        private String remarks;
        private String changedByName;
        private LocalDateTime changedAt;

        public StatusHistoryItem(String oldStatus, String newStatus, String remarks, String changedByName, LocalDateTime changedAt) {
            this.oldStatus = oldStatus;
            this.newStatus = newStatus;
            this.remarks = remarks;
            this.changedByName = changedByName;
            this.changedAt = changedAt;
        }

        public String getOldStatus() { return oldStatus; }
        public String getNewStatus() { return newStatus; }
        public String getRemarks() { return remarks; }
        public String getChangedByName() { return changedByName; }
        public LocalDateTime getChangedAt() { return changedAt; }
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getComplaintCode() { return complaintCode; }
    public void setComplaintCode(String complaintCode) { this.complaintCode = complaintCode; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public Long getCategoryId() { return categoryId; }
    public void setCategoryId(Long categoryId) { this.categoryId = categoryId; }
    public String getCategoryName() { return categoryName; }
    public void setCategoryName(String categoryName) { this.categoryName = categoryName; }
    public String getHostelBlock() { return hostelBlock; }
    public void setHostelBlock(String hostelBlock) { this.hostelBlock = hostelBlock; }
    public String getRoomNumber() { return roomNumber; }
    public void setRoomNumber(String roomNumber) { this.roomNumber = roomNumber; }
    public String getPriority() { return priority; }
    public void setPriority(String priority) { this.priority = priority; }
    public String getImageUrl() { return imageUrl; }
    public void setImageUrl(String imageUrl) { this.imageUrl = imageUrl; }
    public String getVideoUrl() { return videoUrl; }
    public void setVideoUrl(String videoUrl) { this.videoUrl = videoUrl; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public String getWardenRemarks() { return wardenRemarks; }
    public void setWardenRemarks(String wardenRemarks) { this.wardenRemarks = wardenRemarks; }
    public String getResolutionNotes() { return resolutionNotes; }
    public void setResolutionNotes(String resolutionNotes) { this.resolutionNotes = resolutionNotes; }
    public Long getStudentId() { return studentId; }
    public void setStudentId(Long studentId) { this.studentId = studentId; }
    public String getStudentName() { return studentName; }
    public void setStudentName(String studentName) { this.studentName = studentName; }
    public String getStudentCode() { return studentCode; }
    public void setStudentCode(String studentCode) { this.studentCode = studentCode; }
    public String getStudentPhone() { return studentPhone; }
    public void setStudentPhone(String studentPhone) { this.studentPhone = studentPhone; }
    public Long getAssignedStaffId() { return assignedStaffId; }
    public void setAssignedStaffId(Long assignedStaffId) { this.assignedStaffId = assignedStaffId; }
    public String getAssignedStaffName() { return assignedStaffName; }
    public void setAssignedStaffName(String assignedStaffName) { this.assignedStaffName = assignedStaffName; }
    public String getAssignedStaffSpecialty() { return assignedStaffSpecialty; }
    public void setAssignedStaffSpecialty(String assignedStaffSpecialty) { this.assignedStaffSpecialty = assignedStaffSpecialty; }
    public String getAssignedStaffPhone() { return assignedStaffPhone; }
    public void setAssignedStaffPhone(String assignedStaffPhone) { this.assignedStaffPhone = assignedStaffPhone; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
    public LocalDateTime getAssignedAt() { return assignedAt; }
    public void setAssignedAt(LocalDateTime assignedAt) { this.assignedAt = assignedAt; }
    public LocalDateTime getResolvedAt() { return resolvedAt; }
    public void setResolvedAt(LocalDateTime resolvedAt) { this.resolvedAt = resolvedAt; }
    public List<StatusHistoryItem> getHistory() { return history; }
    public void setHistory(List<StatusHistoryItem> history) { this.history = history; }
}
