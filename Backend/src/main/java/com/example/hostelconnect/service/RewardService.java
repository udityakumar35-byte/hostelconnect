package com.example.hostelconnect.service;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.stereotype.Service;

import com.example.hostelconnect.dto.RewardResponse;
import com.example.hostelconnect.entity.Reward;
import com.example.hostelconnect.entity.User;
import com.example.hostelconnect.repository.RewardRepository;
import com.example.hostelconnect.repository.UserRepository;

@Service
public class RewardService {

    private final RewardRepository rewardRepository;
    private final UserRepository userRepository;
    private final BadgeService badgeService;

    public RewardService(
            RewardRepository rewardRepository,
            UserRepository userRepository,
            BadgeService badgeService) {

        this.rewardRepository = rewardRepository;
        this.userRepository = userRepository;
        this.badgeService = badgeService;
    }

    // Add reward points to user
    public RewardResponse addReward(
            Long userId,
            String action,
            int points) {

        User user = userRepository.findById(userId)
                .orElseThrow(() ->
                        new RuntimeException("User not found"));

        // Update total points
        user.setPoints(user.getPoints() + points);
        userRepository.save(user);

        // Create reward history
        Reward reward = new Reward();
        reward.setAction(action);
        reward.setPoints(points);
        reward.setCreatedAt(LocalDateTime.now());
        reward.setUser(user);

        Reward savedReward = rewardRepository.save(reward);

        // Check automatic badges
        badgeService.checkAndAwardBadges(user);

        return convertToResponse(savedReward);
    }

    // Get user's reward history
    public List<RewardResponse> getUserRewards(Long userId) {

        return rewardRepository
                .findByUserIdOrderByCreatedAtDesc(userId)
                .stream()
                .map(this::convertToResponse)
                .toList();
    }

    // Convert Reward entity to safe response
    private RewardResponse convertToResponse(Reward reward) {

        Long userId = null;
        String userName = null;

        if (reward.getUser() != null) {
            userId = reward.getUser().getId();
            userName = reward.getUser().getName();
        }

        return new RewardResponse(
                reward.getId(),
                reward.getAction(),
                reward.getPoints(),
                reward.getCreatedAt(),
                userId,
                userName
        );
    }
}