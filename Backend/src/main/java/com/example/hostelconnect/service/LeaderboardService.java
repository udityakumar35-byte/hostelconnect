package com.example.hostelconnect.service;

import java.util.List;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;

import com.example.hostelconnect.dto.LeaderboardResponse;
import com.example.hostelconnect.entity.Badge;
import com.example.hostelconnect.entity.User;
import com.example.hostelconnect.repository.BadgeRepository;
import com.example.hostelconnect.repository.UserRepository;

@Service
public class LeaderboardService {

    private final UserRepository userRepository;
    private final BadgeRepository badgeRepository;

    public LeaderboardService(
            UserRepository userRepository,
            BadgeRepository badgeRepository) {

        this.userRepository = userRepository;
        this.badgeRepository = badgeRepository;
    }

    public List<LeaderboardResponse> getLeaderboard() {

        return userRepository.findAllByOrderByPointsDesc()
                .stream()
                .map(this::convertToResponse)
                .collect(Collectors.toList());
    }

    private LeaderboardResponse convertToResponse(User user) {

        List<Badge> badges = badgeRepository.findByUserId(user.getId());

        String badgeName = badges.isEmpty()
                ? null
                : badges.get(badges.size() - 1).getName();

        return new LeaderboardResponse(
                user.getId(),
                user.getName(),
                user.getPoints(),
                badgeName
        );
    }
}