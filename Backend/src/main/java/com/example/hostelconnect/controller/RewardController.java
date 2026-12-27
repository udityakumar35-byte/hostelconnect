package com.example.hostelconnect.controller;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.example.hostelconnect.dto.RewardResponse;
import com.example.hostelconnect.service.RewardService;

@RestController
@RequestMapping("/api/rewards")
public class RewardController {

    private final RewardService rewardService;

    public RewardController(RewardService rewardService) {
        this.rewardService = rewardService;
    }

    // Add reward points
    @PostMapping
    public RewardResponse addReward(
            @RequestParam Long userId,
            @RequestParam String action,
            @RequestParam int points) {

        return rewardService.addReward(
                userId,
                action,
                points
        );
    }

    // Get user's reward history
    @GetMapping("/user/{userId}")
    public List<RewardResponse> getUserRewards(
            @PathVariable Long userId) {

        return rewardService.getUserRewards(userId);
    }
}