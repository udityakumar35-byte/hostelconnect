package com.example.hostelconnect.dto;

import java.time.LocalDateTime;

public class NotificationResponse {

    private Long id;
    private String title;
    private String message;
    private String type;
    private Long referenceId;
    private String referenceType;
    private boolean read;
    private LocalDateTime createdAt;
    private Long userId;
    private String userName;

    public NotificationResponse() {
    }

    public NotificationResponse(
            Long id,
            String message,
            boolean read,
            LocalDateTime createdAt,
            Long userId,
            String userName) {
        this.id = id;
        this.message = message;
        this.read = read;
        this.createdAt = createdAt;
        this.userId = userId;
        this.userName = userName;
    }

    public NotificationResponse(
            Long id,
            String title,
            String message,
            String type,
            Long referenceId,
            String referenceType,
            boolean read,
            LocalDateTime createdAt,
            Long userId,
            String userName) {
        this(id, message, read, createdAt, userId, userName);
        this.title = title;
        this.type = type;
        this.referenceId = referenceId;
        this.referenceType = referenceType;
    }

    public Long getId() {
        return id;
    }

    public String getTitle() {
        return title;
    }

    public String getMessage() {
        return message;
    }

    public String getType() {
        return type;
    }

    public Long getReferenceId() {
        return referenceId;
    }

    public String getReferenceType() {
        return referenceType;
    }

    public boolean isRead() {
        return read;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public Long getUserId() {
        return userId;
    }

    public String getUserName() {
        return userName;
    }
}
