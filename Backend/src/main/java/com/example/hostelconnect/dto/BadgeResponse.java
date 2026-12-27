package com.example.hostelconnect.dto;

public class BadgeResponse {

    private Long id;
    private String name;
    private String description;

    private Long userId;
    private String userName;

    public BadgeResponse() {
    }

    public BadgeResponse(
            Long id,
            String name,
            String description,
            Long userId,
            String userName) {

        this.id = id;
        this.name = name;
        this.description = description;
        this.userId = userId;
        this.userName = userName;
    }

    public Long getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public String getDescription() {
        return description;
    }

    public Long getUserId() {
        return userId;
    }

    public String getUserName() {
        return userName;
    }
}