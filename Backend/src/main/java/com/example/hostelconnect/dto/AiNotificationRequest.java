package com.example.hostelconnect.dto;

public class AiNotificationRequest {
    private String status;
    private String title;
    private String category;
    private String priority;
    private String userName;
    private Long issueId;
    private String departmentName;
    private String customNote;

    public AiNotificationRequest() {}

    public String getStatus() { return status; }
    public void setStatus(String v) { status = v; }

    public String getTitle() { return title; }
    public void setTitle(String v) { title = v; }

    public String getCategory() { return category; }
    public void setCategory(String v) { category = v; }

    public String getPriority() { return priority; }
    public void setPriority(String v) { priority = v; }

    public String getUserName() { return userName; }
    public void setUserName(String v) { userName = v; }

    public Long getIssueId() { return issueId; }
    public void setIssueId(Long v) { issueId = v; }

    public String getDepartmentName() { return departmentName; }
    public void setDepartmentName(String v) { departmentName = v; }

    public String getCustomNote() { return customNote; }
    public void setCustomNote(String v) { customNote = v; }
}
