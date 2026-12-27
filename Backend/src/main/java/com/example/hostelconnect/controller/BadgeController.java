package com.example.hostelconnect.controller;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.example.hostelconnect.dto.BadgeResponse;
import com.example.hostelconnect.service.BadgeService;

@RestController
@RequestMapping("/api/badges")
public class BadgeController {

    private final BadgeService badgeService;

    public BadgeController(BadgeService badgeService) {
        this.badgeService = badgeService;
    }

    // Award badge
    @PostMapping
    public BadgeResponse awardBadge(
            @RequestParam Long userId,
            @RequestParam String name,
            @RequestParam String description) {

        return badgeService.awardBadge(
                userId,
                name,
                description
        );
    }

    // Get user's badges
    @GetMapping("/user/{userId}")
    public List<BadgeResponse> getUserBadges(
            @PathVariable Long userId) {

        return badgeService.getUserBadges(userId);
    }
}