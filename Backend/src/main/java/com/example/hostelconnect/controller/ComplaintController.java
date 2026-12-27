package com.example.hostelconnect.controller;

import java.util.List;
import java.util.Map;

import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.example.hostelconnect.dto.ComplaintAssignRequest;
import com.example.hostelconnect.dto.ComplaintCreateRequest;
import com.example.hostelconnect.dto.ComplaintDto;
import com.example.hostelconnect.dto.ComplaintStatusUpdateRequest;
import com.example.hostelconnect.service.ComplaintService;
import com.example.hostelconnect.service.FileStorageService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/complaints")
public class ComplaintController {

    private final ComplaintService complaintService;
    private final FileStorageService fileStorageService;

    public ComplaintController(
            ComplaintService complaintService,
            FileStorageService fileStorageService) {
        this.complaintService = complaintService;
        this.fileStorageService = fileStorageService;
    }

    @PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE)
    public ComplaintDto createComplaintJson(@Valid @RequestBody ComplaintCreateRequest request) {
        return complaintService.createComplaint(request);
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ComplaintDto createComplaintMultipart(
            @RequestParam("title") String title,
            @RequestParam("description") String description,
            @RequestParam("category") String category,
            @RequestParam("hostelBlock") String hostelBlock,
            @RequestParam("roomNumber") String roomNumber,
            @RequestParam(value = "priority", required = false, defaultValue = "MEDIUM") String priority,
            @RequestPart(value = "image", required = false) MultipartFile image,
            @RequestPart(value = "video", required = false) MultipartFile video) {

        ComplaintCreateRequest req = new ComplaintCreateRequest();
        req.setTitle(title);
        req.setDescription(description);
        req.setCategory(category);
        req.setHostelBlock(hostelBlock);
        req.setRoomNumber(roomNumber);
        req.setPriority(priority);
        if (image != null && !image.isEmpty()) {
            String storedUrl = fileStorageService.storeComplaintMedia(image);
            if (fileStorageService.isVideoFile(image)) {
                req.setVideoUrl(storedUrl);
            } else {
                req.setImageUrl(storedUrl);
            }
        }
        if (video != null && !video.isEmpty()) {
            req.setVideoUrl(fileStorageService.storeComplaintMedia(video));
        }
        return complaintService.createComplaint(req);
    }

    @GetMapping
    public List<ComplaintDto> getComplaints(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String hostelBlock,
            @RequestParam(required = false) String search) {
        return complaintService.getComplaints(status, category, hostelBlock, search);
    }

    @GetMapping("/{id}")
    public ComplaintDto getComplaintById(@PathVariable Long id) {
        return complaintService.getComplaintById(id);
    }

    @PutMapping("/{id}/assign")
    public ComplaintDto assignComplaint(
            @PathVariable Long id,
            @Valid @RequestBody ComplaintAssignRequest request) {
        return complaintService.assignStaff(id, request);
    }

    @PutMapping("/{id}/status")
    public ComplaintDto updateStatus(
            @PathVariable Long id,
            @Valid @RequestBody ComplaintStatusUpdateRequest request) {
        return complaintService.updateStatus(id, request);
    }

    @PutMapping("/{id}/reject")
    public ComplaintDto rejectComplaint(
            @PathVariable Long id,
            @RequestBody Map<String, String> body) {
        return complaintService.rejectComplaint(id, body.get("reason"));
    }
}
