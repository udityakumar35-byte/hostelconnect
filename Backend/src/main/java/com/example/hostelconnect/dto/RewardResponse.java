package com.example.hostelconnect.dto;

import java.time.LocalDateTime;

public class RewardResponse {

    private Long id;
    private String action;
    private int points;
    private LocalDateTime createdAt;

    private Long userId;
    private String userName;

    public RewardResponse() {
    }

    public RewardResponse(
            Long id,
            String action,
            int points,
            LocalDateTime createdAt,
            Long userId,
            String userName) {

        this.id = id;
        this.action = action;
        this.points = points;
        this.createdAt = createdAt;
        this.userId = userId;
        this.userName = userName;
    }

    public Long getId() {
        return id;
    }

    public String getAction() {
        return action;
    }

    public int getPoints() {
        return points;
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