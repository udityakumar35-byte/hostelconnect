package com.example.hostelconnect.dto;

import jakarta.validation.constraints.NotBlank;

public class AnnouncementCreateDto {

    @NotBlank(message = "Title is required")
    private String title;

    @NotBlank(message = "Content is required")
    private String content;

    private String category = "GENERAL";
    private String targetBlock = "ALL";
    private Boolean pinned = false;

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getContent() { return content; }
    public void setContent(String content) { this.content = content; }
    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }
    public String getTargetBlock() { return targetBlock; }
    public void setTargetBlock(String targetBlock) { this.targetBlock = targetBlock; }
    public Boolean getPinned() { return pinned; }
    public void setPinned(Boolean pinned) { this.pinned = pinned; }
}
