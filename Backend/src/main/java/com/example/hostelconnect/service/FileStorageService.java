package com.example.hostelconnect.service;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

@Service
public class FileStorageService {

    private static final Set<String> IMAGE_EXTENSIONS = Set.of("jpg", "jpeg", "png", "webp", "gif");
    private static final Set<String> VIDEO_EXTENSIONS = Set.of("mp4", "webm", "mov", "m4v", "mkv", "avi");

    private static final Set<String> IMAGE_CONTENT_TYPES = Set.of(
            "image/jpeg", "image/jpg", "image/png", "image/webp", "image/gif"
    );
    private static final Set<String> VIDEO_CONTENT_TYPES = Set.of(
            "video/mp4", "video/webm", "video/quicktime", "video/x-m4v", "video/x-matroska", "video/x-msvideo"
    );

    private static final long MAX_IMAGE_BYTES = 10L * 1024L * 1024L;
    private static final long MAX_VIDEO_BYTES = 25L * 1024L * 1024L;

    private final Path uploadRoot;

    public FileStorageService(@Value("${app.upload.dir:uploads}") String uploadDir) {
        this.uploadRoot = Paths.get(uploadDir).toAbsolutePath().normalize();
        try {
            Files.createDirectories(this.uploadRoot.resolve("complaints"));
        } catch (IOException e) {
            throw new RuntimeException("Could not initialize upload directory", e);
        }
    }

    public boolean isVideoFile(MultipartFile file) {
        if (file == null || file.isEmpty()) return false;
        String baseType = normalizeContentType(file.getContentType());
        if (baseType != null && VIDEO_CONTENT_TYPES.contains(baseType)) return true;
        String ext = extractExtension(file.getOriginalFilename(), "");
        return VIDEO_EXTENSIONS.contains(ext);
    }

    public String storeComplaintImage(MultipartFile file) {
        return storeComplaintMedia(file);
    }

    public String storeComplaintMedia(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            return null;
        }

        String baseType = normalizeContentType(file.getContentType());
        boolean isImage = baseType != null && IMAGE_CONTENT_TYPES.contains(baseType);
        boolean isVideo = baseType != null && VIDEO_CONTENT_TYPES.contains(baseType);

        if (!isImage && !isVideo) {
            throw new RuntimeException(
                    "Invalid file type. Allowed images: JPG, PNG, WEBP, GIF. Allowed videos: MP4, WEBM, MOV.");
        }

        String defaultExt = isVideo ? ("video/mp4".equals(baseType) ? "mp4" : "webm") : "jpg";
        String ext = extractExtension(file.getOriginalFilename(), defaultExt);

        if (isImage && !IMAGE_EXTENSIONS.contains(ext)) {
            throw new RuntimeException("Unsupported image extension. Allowed: jpg, jpeg, png, webp, gif.");
        }
        if (isVideo && !VIDEO_EXTENSIONS.contains(ext)) {
            throw new RuntimeException("Unsupported video extension. Allowed: mp4, webm, mov, m4v, mkv, avi.");
        }

        long maxBytes = isVideo ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES;
        if (file.getSize() > maxBytes) {
            throw new RuntimeException(isVideo
                    ? "Video file size must be 25 MB or less."
                    : "Image file size must be 10 MB or less.");
        }

        String safeFileName = UUID.randomUUID() + "." + ext;
        Path target = this.uploadRoot.resolve("complaints").resolve(safeFileName).normalize();
        if (!target.startsWith(this.uploadRoot)) {
            throw new RuntimeException("Invalid file path.");
        }

        try {
            Files.copy(file.getInputStream(), target, StandardCopyOption.REPLACE_EXISTING);
            return "/uploads/complaints/" + safeFileName;
        } catch (IOException e) {
            throw new RuntimeException("Failed to store uploaded media", e);
        }
    }

    private String normalizeContentType(String raw) {
        if (raw == null || raw.isBlank()) return null;
        int semi = raw.indexOf(';');
        String clean = semi >= 0 ? raw.substring(0, semi) : raw;
        return clean.trim().toLowerCase(Locale.ROOT);
    }

    private String extractExtension(String originalName, String fallback) {
        if (originalName != null && originalName.contains(".")) {
            return originalName.substring(originalName.lastIndexOf('.') + 1).trim().toLowerCase(Locale.ROOT);
        }
        return fallback;
    }
}
