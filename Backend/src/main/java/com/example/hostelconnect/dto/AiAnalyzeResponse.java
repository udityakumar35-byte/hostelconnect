package com.example.hostelconnect.dto;

import java.util.List;

public class AiAnalyzeResponse {
    private String suggestedTitle;
    private String category;
    private String priority;
    private String department;
    private double duplicateScore;
    private Long duplicateIssueId;
    private String duplicateIssueTitle;
    private Double duplicateDistanceMeters;
    private boolean spamOrFraud;
    private String spamReason;
    private String sentiment;
    private double sentimentScore;
    private String slaRisk;
    private String slaRiskReason;
    private String imageObservation;
    private String explanation;
    private List<String> recommendedActions;
    private String detectedIssueType;

    public AiAnalyzeResponse() {}

    public String getSuggestedTitle() { return suggestedTitle; }
    public void setSuggestedTitle(String v) { suggestedTitle = v; }

    public String getCategory() { return category; }
    public void setCategory(String v) { category = v; }

    public String getPriority() { return priority; }
    public void setPriority(String v) { priority = v; }

    public String getDepartment() { return department; }
    public void setDepartment(String v) { department = v; }

    public double getDuplicateScore() { return duplicateScore; }
    public void setDuplicateScore(double v) { duplicateScore = v; }

    public Long getDuplicateIssueId() { return duplicateIssueId; }
    public void setDuplicateIssueId(Long v) { duplicateIssueId = v; }

    public String getDuplicateIssueTitle() { return duplicateIssueTitle; }
    public void setDuplicateIssueTitle(String v) { duplicateIssueTitle = v; }

    public Double getDuplicateDistanceMeters() { return duplicateDistanceMeters; }
    public void setDuplicateDistanceMeters(Double v) { duplicateDistanceMeters = v; }

    public boolean isSpamOrFraud() { return spamOrFraud; }
    public void setSpamOrFraud(boolean v) { spamOrFraud = v; }

    public String getSpamReason() { return spamReason; }
    public void setSpamReason(String v) { spamReason = v; }

    public String getSentiment() { return sentiment; }
    public void setSentiment(String v) { sentiment = v; }

    public double getSentimentScore() { return sentimentScore; }
    public void setSentimentScore(double v) { sentimentScore = v; }

    public String getSlaRisk() { return slaRisk; }
    public void setSlaRisk(String v) { slaRisk = v; }

    public String getSlaRiskReason() { return slaRiskReason; }
    public void setSlaRiskReason(String v) { slaRiskReason = v; }

    public String getImageObservation() { return imageObservation; }
    public void setImageObservation(String v) { imageObservation = v; }

    public String getExplanation() { return explanation; }
    public void setExplanation(String v) { explanation = v; }

    public List<String> getRecommendedActions() { return recommendedActions; }
    public void setRecommendedActions(List<String> v) { recommendedActions = v; }

    public String getDetectedIssueType() { return detectedIssueType; }
    public void setDetectedIssueType(String v) { detectedIssueType = v; }
}
