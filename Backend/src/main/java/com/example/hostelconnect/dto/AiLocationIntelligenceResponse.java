package com.example.hostelconnect.dto;

import java.util.List;

public class AiLocationIntelligenceResponse {
    private Double latitude;
    private Double longitude;
    private int totalNearbyIssues;
    private String riskLevel;
    private String areaName;
    private String nearestHotspot;
    private List<String> topNearbyCategories;
    private List<String> keyIssuesInArea;
    private String actionPlan;
    private String safetyScore;

    public AiLocationIntelligenceResponse() {}

    public Double getLatitude() { return latitude; }
    public void setLatitude(Double latitude) { this.latitude = latitude; }

    public Double getLongitude() { return longitude; }
    public void setLongitude(Double longitude) { this.longitude = longitude; }

    public int getTotalNearbyIssues() { return totalNearbyIssues; }
    public void setTotalNearbyIssues(int totalNearbyIssues) { this.totalNearbyIssues = totalNearbyIssues; }

    public String getRiskLevel() { return riskLevel; }
    public void setRiskLevel(String riskLevel) { this.riskLevel = riskLevel; }

    public String getAreaName() { return areaName; }
    public void setAreaName(String areaName) { this.areaName = areaName; }

    public String getNearestHotspot() { return nearestHotspot; }
    public void setNearestHotspot(String nearestHotspot) { this.nearestHotspot = nearestHotspot; }

    public List<String> getTopNearbyCategories() { return topNearbyCategories; }
    public void setTopNearbyCategories(List<String> topNearbyCategories) { this.topNearbyCategories = topNearbyCategories; }

    public List<String> getKeyIssuesInArea() { return keyIssuesInArea; }
    public void setKeyIssuesInArea(List<String> keyIssuesInArea) { this.keyIssuesInArea = keyIssuesInArea; }

    public String getActionPlan() { return actionPlan; }
    public void setActionPlan(String actionPlan) { this.actionPlan = actionPlan; }

    public String getSafetyScore() { return safetyScore; }
    public void setSafetyScore(String safetyScore) { this.safetyScore = safetyScore; }
}
