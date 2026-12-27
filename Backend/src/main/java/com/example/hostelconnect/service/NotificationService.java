package com.example.hostelconnect.service;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.stereotype.Service;

import com.example.hostelconnect.dto.NotificationResponse;
import com.example.hostelconnect.entity.Notification;
import com.example.hostelconnect.entity.User;
import com.example.hostelconnect.repository.NotificationRepository;
import com.example.hostelconnect.repository.UserRepository;

@Service
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;

    public NotificationService(
            NotificationRepository notificationRepository,
            UserRepository userRepository) {
        this.notificationRepository = notificationRepository;
        this.userRepository = userRepository;
    }

    public NotificationResponse createNotification(Long userId, String message) {
        return createNotification(userId, "Update", message, "GENERAL", null, null);
    }

    public NotificationResponse createNotification(
            Long userId,
            String title,
            String message,
            String type,
            Long referenceId,
            String referenceType) {

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        Notification notification = new Notification();
        notification.setTitle(title);
        notification.setMessage(message);
        notification.setType(type);
        notification.setReferenceId(referenceId);
        notification.setReferenceType(referenceType);
        notification.setRead(false);
        notification.setCreatedAt(LocalDateTime.now());
        notification.setUser(user);

        Notification saved = notificationRepository.save(notification);
        return convertToResponse(saved);
    }

    public void notifyRole(String role, String title, String message, String type, Long referenceId, String referenceType) {
        List<User> recipients = userRepository.findByRoleIgnoreCase(role);
        for (User u : recipients) {
            if (Boolean.TRUE.equals(u.getActive())) {
                createNotification(u.getId(), title, message, type, referenceId, referenceType);
            }
        }
    }

    public List<NotificationResponse> getUserNotifications(Long userId) {
        return notificationRepository
                .findByUserIdOrderByCreatedAtDesc(userId)
                .stream()
                .map(this::convertToResponse)
                .toList();
    }

    public long getUnreadCount(Long userId) {
        return notificationRepository.countByUserIdAndIsReadFalse(userId);
    }

    public NotificationResponse markAsRead(Long notificationId) {
        Notification notification = notificationRepository.findById(notificationId)
                .orElseThrow(() -> new RuntimeException("Notification not found"));
        notification.setRead(true);
        return convertToResponse(notificationRepository.save(notification));
    }

    public void markAllAsRead(Long userId) {
        List<Notification> list = notificationRepository.findByUserIdOrderByCreatedAtDesc(userId);
        for (Notification n : list) {
            if (!n.isRead()) {
                n.setRead(true);
            }
        }
        notificationRepository.saveAll(list);
    }

    private NotificationResponse convertToResponse(Notification notification) {
        Long userId = notification.getUser() != null ? notification.getUser().getId() : null;
        String userName = notification.getUser() != null ? notification.getUser().getName() : null;

        return new NotificationResponse(
                notification.getId(),
                notification.getTitle(),
                notification.getMessage(),
                notification.getType(),
                notification.getReferenceId(),
                notification.getReferenceType(),
                notification.isRead(),
                notification.getCreatedAt(),
                userId,
                userName
        );
    }
}
