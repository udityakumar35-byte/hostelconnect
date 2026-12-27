package com.example.hostelconnect.dto;

import java.time.LocalDateTime;

public class IssueResponse {

    private Long id;
    private String title;
    private String description;
    private String category;

    private double latitude;
    private double longitude;

    private String photoUrl;
    private String status;
    private String priority;

    private Long userId;
    private String userName;

    private Long departmentId;
    private String departmentName;

    private LocalDateTime createdAt;
    private LocalDateTime slaDeadline;

    private String slaStatus;

    public IssueResponse() {
    }

    public IssueResponse(
            Long id,
            String title,
            String description,
            String category,
            double latitude,
            double longitude,
            String photoUrl,
            String status,
            String priority,
            Long userId,
            String userName,
            Long departmentId,
            String departmentName,
            LocalDateTime createdAt,
            LocalDateTime slaDeadline,
            String slaStatus) {

        this.id = id;
        this.title = title;
        this.description = description;
        this.category = category;
        this.latitude = latitude;
        this.longitude = longitude;
        this.photoUrl = photoUrl;
        this.status = status;
        this.priority = priority;
        this.userId = userId;
        this.userName = userName;
        this.departmentId = departmentId;
        this.departmentName = departmentName;
        this.createdAt = createdAt;
        this.slaDeadline = slaDeadline;
        this.slaStatus = slaStatus;
    }

    public Long getId() {
        return id;
    }

    public String getTitle() {
        return title;
    }

    public String getDescription() {
        return description;
    }

    public String getCategory() {
        return category;
    }

    public double getLatitude() {
        return latitude;
    }

    public double getLongitude() {
        return longitude;
    }

    public String getPhotoUrl() {
        return photoUrl;
    }

    public String getStatus() {
        return status;
    }

    public String getPriority() {
        return priority;
    }

    public Long getUserId() {
        return userId;
    }

    public String getUserName() {
        return userName;
    }

    public Long getDepartmentId() {
        return departmentId;
    }

    public String getDepartmentName() {
        return departmentName;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public LocalDateTime getSlaDeadline() {
        return slaDeadline;
    }

    public String getSlaStatus() {
        return slaStatus;
    }
}