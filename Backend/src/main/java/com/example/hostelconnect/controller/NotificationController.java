package com.example.hostelconnect.controller;

import java.util.List;
import java.util.Map;

import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.example.hostelconnect.dto.NotificationResponse;
import com.example.hostelconnect.entity.User;
import com.example.hostelconnect.service.AuthUserService;
import com.example.hostelconnect.service.NotificationService;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final NotificationService notificationService;
    private final AuthUserService authUserService;

    public NotificationController(
            NotificationService notificationService,
            AuthUserService authUserService) {
        this.notificationService = notificationService;
        this.authUserService = authUserService;
    }

    @PostMapping
    public NotificationResponse createNotification(
            @RequestParam Long userId,
            @RequestParam String message) {
        return notificationService.createNotification(userId, message);
    }

    @GetMapping
    public List<NotificationResponse> getMyNotifications() {
        User current = authUserService.getCurrentUser();
        return notificationService.getUserNotifications(current.getId());
    }

    @GetMapping("/unread-count")
    public Map<String, Long> getUnreadCount() {
        User current = authUserService.getCurrentUser();
        return Map.of("unreadCount", notificationService.getUnreadCount(current.getId()));
    }

    @GetMapping("/user/{userId}")
    public List<NotificationResponse> getUserNotifications(@PathVariable Long userId) {
        User current = authUserService.getCurrentUser();
        String role = authUserService.normalizedRole(current);
        if (!current.getId().equals(userId) && !"ADMIN".equals(role)) {
            throw new AccessDeniedException("Cannot view another user's notifications.");
        }
        return notificationService.getUserNotifications(userId);
    }

    @PutMapping("/{notificationId}/read")
    public NotificationResponse markAsRead(@PathVariable Long notificationId) {
        return notificationService.markAsRead(notificationId);
    }

    @PutMapping("/read-all")
    public Map<String, String> markAllAsRead() {
        User current = authUserService.getCurrentUser();
        notificationService.markAllAsRead(current.getId());
        return Map.of("message", "All notifications marked as read");
    }
}
