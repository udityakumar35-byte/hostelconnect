package com.example.hostelconnect.dto;

public class AdminDashboardResponse {

    private long totalIssues;
    private long pendingIssues;
    private long inProgressIssues;
    private long resolvedIssues;
    private long closedIssues;
    private long overdueIssues;

    public AdminDashboardResponse() {
    }

    public AdminDashboardResponse(
            long totalIssues,
            long pendingIssues,
            long inProgressIssues,
            long resolvedIssues,
            long closedIssues,
            long overdueIssues) {

        this.totalIssues = totalIssues;
        this.pendingIssues = pendingIssues;
        this.inProgressIssues = inProgressIssues;
        this.resolvedIssues = resolvedIssues;
        this.closedIssues = closedIssues;
        this.overdueIssues = overdueIssues;
    }

    public long getTotalIssues() {
        return totalIssues;
    }

    public long getPendingIssues() {
        return pendingIssues;
    }

    public long getInProgressIssues() {
        return inProgressIssues;
    }

    public long getResolvedIssues() {
        return resolvedIssues;
    }

    public long getClosedIssues() {
        return closedIssues;
    }

    public long getOverdueIssues() {
        return overdueIssues;
    }
}