package com.example.hostelconnect.dto;

public class AiChallengeResponse {
    private String challenge;
    private String reason;
    private int suggestedPoints;
    private String category;
    private String difficulty;
    private String badgeName;
    private String completionTip;

    public AiChallengeResponse() {}

    public String getChallenge() { return challenge; }
    public void setChallenge(String v) { challenge = v; }

    public String getReason() { return reason; }
    public void setReason(String v) { reason = v; }

    public int getSuggestedPoints() { return suggestedPoints; }
    public void setSuggestedPoints(int v) { suggestedPoints = v; }

    public String getCategory() { return category; }
    public void setCategory(String v) { category = v; }

    public String getDifficulty() { return difficulty; }
    public void setDifficulty(String v) { difficulty = v; }

    public String getBadgeName() { return badgeName; }
    public void setBadgeName(String v) { badgeName = v; }

    public String getCompletionTip() { return completionTip; }
    public void setCompletionTip(String v) { completionTip = v; }
}
