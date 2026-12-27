package com.example.hostelconnect.dto;

import java.util.List;

public class AiImageClassifyResponse {
    private String detectedIssue;
    private String category;
    private String priority;
    private String department;
    private double confidence;
    private String suggestedTitle;
    private String suggestedDescription;
    private String severityAssessment;
    private List<String> detectedObjects;
    private List<String> recommendedImmediateActions;

    public AiImageClassifyResponse() {}

    public String getDetectedIssue() { return detectedIssue; }
    public void setDetectedIssue(String detectedIssue) { this.detectedIssue = detectedIssue; }

    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }

    public String getPriority() { return priority; }
    public void setPriority(String priority) { this.priority = priority; }

    public String getDepartment() { return department; }
    public void setDepartment(String department) { this.department = department; }

    public double getConfidence() { return confidence; }
    public void setConfidence(double confidence) { this.confidence = confidence; }

    public String getSuggestedTitle() { return suggestedTitle; }
    public void setSuggestedTitle(String suggestedTitle) { this.suggestedTitle = suggestedTitle; }

    public String getSuggestedDescription() { return suggestedDescription; }
    public void setSuggestedDescription(String suggestedDescription) { this.suggestedDescription = suggestedDescription; }

    public String getSeverityAssessment() { return severityAssessment; }
    public void setSeverityAssessment(String severityAssessment) { this.severityAssessment = severityAssessment; }

    public List<String> getDetectedObjects() { return detectedObjects; }
    public void setDetectedObjects(List<String> detectedObjects) { this.detectedObjects = detectedObjects; }

    public List<String> getRecommendedImmediateActions() { return recommendedImmediateActions; }
    public void setRecommendedImmediateActions(List<String> recommendedImmediateActions) { this.recommendedImmediateActions = recommendedImmediateActions; }
}
