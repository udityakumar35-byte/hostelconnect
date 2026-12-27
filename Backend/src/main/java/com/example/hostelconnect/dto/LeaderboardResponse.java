package com.example.hostelconnect.dto;

public class LeaderboardResponse {

    private Long id;
    private String name;
    private int points;
    private String badgeName;

    public LeaderboardResponse() {
    }

    public LeaderboardResponse(Long id, String name, int points, String badgeName) {
        this.id = id;
        this.name = name;
        this.points = points;
        this.badgeName = badgeName;
    }

    public Long getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public int getPoints() {
        return points;
    }

    public String getBadgeName() {
        return badgeName;
    }
}