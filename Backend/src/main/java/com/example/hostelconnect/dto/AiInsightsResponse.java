package com.example.hostelconnect.dto;

import java.util.List;
import java.util.Map;

public class AiInsightsResponse {
    private String summary;
    private String trendPrediction;
    private String hotspotSummary;
    private String locationIntelligence;
    private String slaRiskSummary;
    private String spamSummary;
    private int totalIssues;
    private int overdueIssues;
    private int highRiskIssues;
    private int criticalIssues;
    private List<String> topCategories;
    private List<String> hotspotAreas;
    private Map<String, Long> sentimentDistribution;
    private List<String> aiRecommendationPoints;

    public AiInsightsResponse() {}

    public String getSummary() { return summary; }
    public void setSummary(String v) { summary = v; }

    public String getTrendPrediction() { return trendPrediction; }
    public void setTrendPrediction(String v) { trendPrediction = v; }

    public String getHotspotSummary() { return hotspotSummary; }
    public void setHotspotSummary(String v) { hotspotSummary = v; }

    public String getLocationIntelligence() { return locationIntelligence; }
    public void setLocationIntelligence(String v) { locationIntelligence = v; }

    public String getSlaRiskSummary() { return slaRiskSummary; }
    public void setSlaRiskSummary(String v) { slaRiskSummary = v; }

    public String getSpamSummary() { return spamSummary; }
    public void setSpamSummary(String v) { spamSummary = v; }

    public int getTotalIssues() { return totalIssues; }
    public void setTotalIssues(int v) { totalIssues = v; }

    public int getOverdueIssues() { return overdueIssues; }
    public void setOverdueIssues(int v) { overdueIssues = v; }

    public int getHighRiskIssues() { return highRiskIssues; }
    public void setHighRiskIssues(int v) { highRiskIssues = v; }

    public int getCriticalIssues() { return criticalIssues; }
    public void setCriticalIssues(int v) { criticalIssues = v; }

    public List<String> getTopCategories() { return topCategories; }
    public void setTopCategories(List<String> v) { topCategories = v; }

    public List<String> getHotspotAreas() { return hotspotAreas; }
    public void setHotspotAreas(List<String> v) { hotspotAreas = v; }

    public Map<String, Long> getSentimentDistribution() { return sentimentDistribution; }
    public void setSentimentDistribution(Map<String, Long> v) { sentimentDistribution = v; }

    public List<String> getAiRecommendationPoints() { return aiRecommendationPoints; }
    public void setAiRecommendationPoints(List<String> v) { aiRecommendationPoints = v; }
}
