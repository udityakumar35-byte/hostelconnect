package com.example.hostelconnect.dto;

public class AiDuplicateCheckResponse {
    private boolean duplicate;
    private double duplicateScore;
    private Long matchingIssueId;
    private String matchingIssueTitle;
    private String matchingIssueCategory;
    private Double distanceMeters;
    private String similarityReason;

    public AiDuplicateCheckResponse() {}

    public boolean isDuplicate() { return duplicate; }
    public void setDuplicate(boolean duplicate) { this.duplicate = duplicate; }

    public double getDuplicateScore() { return duplicateScore; }
    public void setDuplicateScore(double duplicateScore) { this.duplicateScore = duplicateScore; }

    public Long getMatchingIssueId() { return matchingIssueId; }
    public void setMatchingIssueId(Long matchingIssueId) { this.matchingIssueId = matchingIssueId; }

    public String getMatchingIssueTitle() { return matchingIssueTitle; }
    public void setMatchingIssueTitle(String matchingIssueTitle) { this.matchingIssueTitle = matchingIssueTitle; }

    public String getMatchingIssueCategory() { return matchingIssueCategory; }
    public void setMatchingIssueCategory(String matchingIssueCategory) { this.matchingIssueCategory = matchingIssueCategory; }

    public Double getDistanceMeters() { return distanceMeters; }
    public void setDistanceMeters(Double distanceMeters) { this.distanceMeters = distanceMeters; }

    public String getSimilarityReason() { return similarityReason; }
    public void setSimilarityReason(String similarityReason) { this.similarityReason = similarityReason; }
}
