package com.example.hostelconnect.service;

import java.util.List;

import org.springframework.stereotype.Service;

import com.example.hostelconnect.dto.BadgeResponse;
import com.example.hostelconnect.entity.Badge;
import com.example.hostelconnect.entity.User;
import com.example.hostelconnect.repository.BadgeRepository;
import com.example.hostelconnect.repository.UserRepository;

@Service
public class BadgeService {

    private final BadgeRepository badgeRepository;
    private final UserRepository userRepository;

    public BadgeService(
            BadgeRepository badgeRepository,
            UserRepository userRepository) {

        this.badgeRepository = badgeRepository;
        this.userRepository = userRepository;
    }

    // Award a badge to a user
    public BadgeResponse awardBadge(
            Long userId,
            String name,
            String description) {

        User user = userRepository.findById(userId)
                .orElseThrow(() ->
                        new RuntimeException("User not found"));

        Badge badge = new Badge();
        badge.setName(name);
        badge.setDescription(description);
        badge.setUser(user);

        Badge savedBadge = badgeRepository.save(badge);

        return convertToResponse(savedBadge);
    }

    // Get user's badges
    public List<BadgeResponse> getUserBadges(Long userId) {

        return badgeRepository.findByUserId(userId)
                .stream()
                .map(this::convertToResponse)
                .toList();
    }

    // Automatic badge checking
    public void checkAndAwardBadges(User user) {

        List<Badge> existingBadges =
                badgeRepository.findByUserId(user.getId());

        boolean hasActiveCitizenBadge =
                existingBadges.stream()
                        .anyMatch(badge ->
                                badge.getName()
                                        .equalsIgnoreCase("Active Citizen"));

        if (user.getPoints() >= 10
                && !hasActiveCitizenBadge) {

            Badge badge = new Badge();

            badge.setName("Active Citizen");

            badge.setDescription(
                    "Earned for earning 10 or more civic points"
            );

            badge.setUser(user);

            badgeRepository.save(badge);
        }
    }

    // Convert Badge entity to safe response
    private BadgeResponse convertToResponse(Badge badge) {

        Long userId = null;
        String userName = null;

        if (badge.getUser() != null) {
            userId = badge.getUser().getId();
            userName = badge.getUser().getName();
        }

        return new BadgeResponse(
                badge.getId(),
                badge.getName(),
                badge.getDescription(),
                userId,
                userName
        );
    }
}