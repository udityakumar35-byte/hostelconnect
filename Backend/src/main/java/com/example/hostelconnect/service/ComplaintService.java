package com.example.hostelconnect.service;

import java.time.LocalDateTime;
import java.time.Year;
import java.util.List;
import java.util.Locale;

import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.hostelconnect.dto.ComplaintAssignRequest;
import com.example.hostelconnect.dto.ComplaintCreateRequest;
import com.example.hostelconnect.dto.ComplaintDto;
import com.example.hostelconnect.dto.ComplaintStatusUpdateRequest;
import com.example.hostelconnect.entity.Complaint;
import com.example.hostelconnect.entity.ComplaintAssignment;
import com.example.hostelconnect.entity.ComplaintCategory;
import com.example.hostelconnect.entity.ComplaintStatusHistory;
import com.example.hostelconnect.entity.Hostel;
import com.example.hostelconnect.entity.User;
import com.example.hostelconnect.repository.ComplaintAssignmentRepository;
import com.example.hostelconnect.repository.ComplaintCategoryRepository;
import com.example.hostelconnect.repository.ComplaintRepository;
import com.example.hostelconnect.repository.ComplaintStatusHistoryRepository;
import com.example.hostelconnect.repository.HostelRepository;
import com.example.hostelconnect.repository.UserRepository;

@Service
public class ComplaintService {

    private final ComplaintRepository complaintRepository;
    private final ComplaintCategoryRepository categoryRepository;
    private final HostelRepository hostelRepository;
    private final ComplaintAssignmentRepository assignmentRepository;
    private final ComplaintStatusHistoryRepository historyRepository;
    private final UserRepository userRepository;
    private final AuthUserService authUserService;
    private final NotificationService notificationService;

    public ComplaintService(
            ComplaintRepository complaintRepository,
            ComplaintCategoryRepository categoryRepository,
            HostelRepository hostelRepository,
            ComplaintAssignmentRepository assignmentRepository,
            ComplaintStatusHistoryRepository historyRepository,
            UserRepository userRepository,
            AuthUserService authUserService,
            NotificationService notificationService) {
        this.complaintRepository = complaintRepository;
        this.categoryRepository = categoryRepository;
        this.hostelRepository = hostelRepository;
        this.assignmentRepository = assignmentRepository;
        this.historyRepository = historyRepository;
        this.userRepository = userRepository;
        this.authUserService = authUserService;
        this.notificationService = notificationService;
    }

    @Transactional
    public ComplaintDto createComplaint(ComplaintCreateRequest req) {
        User currentUser = authUserService.getCurrentUser();
        String role = authUserService.normalizedRole(currentUser);
        if (!"STUDENT".equals(role) && !"ADMIN".equals(role)) {
            throw new AccessDeniedException("Only students can submit hostel complaints.");
        }

        Complaint complaint = new Complaint();
        complaint.setTitle(req.getTitle().trim());
        complaint.setDescription(req.getDescription().trim());
        complaint.setHostelBlock(req.getHostelBlock().trim());
        complaint.setRoomNumber(req.getRoomNumber().trim());
        complaint.setPriority(req.getPriority() != null && !req.getPriority().isBlank()
                ? req.getPriority().trim().toUpperCase(Locale.ROOT)
                : "MEDIUM");
        complaint.setImageUrl(req.getImageUrl());
        complaint.setVideoUrl(req.getVideoUrl());
        complaint.setStatus("PENDING");
        complaint.setStudent(currentUser);

        ComplaintCategory cat = categoryRepository.findByNameIgnoreCase(req.getCategory().trim()).orElse(null);
        complaint.setCategory(cat);
        complaint.setCategoryName(cat != null ? cat.getName() : req.getCategory().trim());

        Hostel hostel = hostelRepository.findByNameIgnoreCase(req.getHostelBlock().trim())
                .or(() -> hostelRepository.findByCodeIgnoreCase(req.getHostelBlock().trim()))
                .orElse(null);
        complaint.setHostel(hostel);

        // Generate temporary unique code, then finalize with DB ID
        complaint.setComplaintCode("CMP-" + Year.now().getValue() + "-" + (System.nanoTime() % 1000000));
        Complaint saved = complaintRepository.save(complaint);
        saved.setComplaintCode(String.format("CMP-%d-%04d", Year.now().getValue(), saved.getId()));
        saved = complaintRepository.save(saved);

        recordHistory(saved, "SUBMITTED", "PENDING", "Complaint registered by student", currentUser);

        notificationService.createNotification(
                currentUser.getId(),
                "Complaint Submitted",
                "Your complaint " + saved.getComplaintCode() + " (" + saved.getTitle() + ") has been submitted.",
                "COMPLAINT",
                saved.getId(),
                "COMPLAINT"
        );

        notificationService.notifyRole(
                "WARDEN",
                "New Hostel Complaint",
                "New " + saved.getCategoryName() + " complaint " + saved.getComplaintCode()
                        + " from " + saved.getHostelBlock() + " Room " + saved.getRoomNumber(),
                "COMPLAINT",
                saved.getId(),
                "COMPLAINT"
        );

        notificationService.notifyRole(
                "ADMIN",
                "New Hostel Complaint",
                "Complaint " + saved.getComplaintCode() + " logged in " + saved.getHostelBlock(),
                "COMPLAINT",
                saved.getId(),
                "COMPLAINT"
        );

        notificationService.notifyRole(
                "STAFF_MANAGER",
                "New Hostel Complaint",
                "New " + saved.getCategoryName() + " complaint " + saved.getComplaintCode()
                        + " in " + saved.getHostelBlock() + " Room " + saved.getRoomNumber(),
                "COMPLAINT",
                saved.getId(),
                "COMPLAINT"
        );

        return toDto(saved, true);
    }

    public List<ComplaintDto> getComplaints(String status, String category, String hostelBlock, String search) {
        User user = authUserService.getCurrentUser();
        String role = authUserService.normalizedRole(user);

        List<Complaint> baseList;
        if ("STUDENT".equals(role)) {
            baseList = complaintRepository.findByStudentIdOrderByCreatedAtDesc(user.getId());
        } else if ("STAFF".equals(role)) {
            baseList = complaintRepository.findByAssignedStaffIdOrderByCreatedAtDesc(user.getId());
        } else {
            baseList = complaintRepository.findAllByOrderByCreatedAtDesc();
        }

        return baseList.stream()
                .filter(c -> status == null || status.isBlank() || "ALL".equalsIgnoreCase(status)
                        || status.equalsIgnoreCase(c.getStatus()))
                .filter(c -> category == null || category.isBlank() || "ALL".equalsIgnoreCase(category)
                        || category.equalsIgnoreCase(c.getCategoryName()))
                .filter(c -> hostelBlock == null || hostelBlock.isBlank() || "ALL".equalsIgnoreCase(hostelBlock)
                        || hostelBlock.equalsIgnoreCase(c.getHostelBlock()))
                .filter(c -> {
                    if (search == null || search.isBlank()) return true;
                    String q = search.toLowerCase(Locale.ROOT);
                    return (c.getTitle() != null && c.getTitle().toLowerCase(Locale.ROOT).contains(q))
                            || (c.getComplaintCode() != null && c.getComplaintCode().toLowerCase(Locale.ROOT).contains(q))
                            || (c.getRoomNumber() != null && c.getRoomNumber().toLowerCase(Locale.ROOT).contains(q))
                            || (c.getStudent() != null && c.getStudent().getName().toLowerCase(Locale.ROOT).contains(q));
                })
                .map(c -> toDto(c, false))
                .toList();
    }

    public ComplaintDto getComplaintById(Long id) {
        User user = authUserService.getCurrentUser();
        Complaint complaint = complaintRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Complaint not found"));
        enforceReadAccess(user, complaint);
        return toDto(complaint, true);
    }

    @Transactional
    public ComplaintDto assignStaff(Long complaintId, ComplaintAssignRequest req) {
        User currentUser = authUserService.getCurrentUser();
        String role = authUserService.normalizedRole(currentUser);
        if (!"WARDEN".equals(role) && !"ADMIN".equals(role) && !"STAFF_MANAGER".equals(role)) {
            throw new AccessDeniedException("Only Wardens, Staff Managers, or Administrators can assign maintenance staff.");
        }

        Complaint complaint = complaintRepository.findById(complaintId)
                .orElseThrow(() -> new RuntimeException("Complaint not found"));

        User staff = userRepository.findById(req.getStaffId())
                .orElseThrow(() -> new RuntimeException("Staff member not found"));
        if (!"STAFF".equalsIgnoreCase(staff.getRole())) {
            throw new RuntimeException("Selected user is not a Maintenance Staff member.");
        }

        String oldStatus = complaint.getStatus();
        complaint.setAssignedStaff(staff);
        complaint.setAssignedAt(LocalDateTime.now());
        if (req.getRemarks() != null && !req.getRemarks().isBlank()) {
            complaint.setWardenRemarks(req.getRemarks().trim());
        }
        complaint.setStatus("ASSIGNED");
        Complaint saved = complaintRepository.save(complaint);

        ComplaintAssignment assignment = new ComplaintAssignment();
        assignment.setComplaint(saved);
        assignment.setStaff(staff);
        assignment.setAssignedBy(currentUser);
        assignment.setRemarks(req.getRemarks());
        assignment.setActive(true);
        assignmentRepository.save(assignment);

        String remarkText = "Assigned to " + staff.getName()
                + (req.getRemarks() != null && !req.getRemarks().isBlank() ? " — " + req.getRemarks().trim() : "");
        recordHistory(saved, oldStatus, "ASSIGNED", remarkText, currentUser);

        notificationService.createNotification(
                saved.getStudent().getId(),
                "Complaint Assigned",
                "Your complaint " + saved.getComplaintCode() + " has been assigned to " + staff.getName() + ".",
                "COMPLAINT",
                saved.getId(),
                "COMPLAINT"
        );

        notificationService.createNotification(
                staff.getId(),
                "New Task Assigned",
                "You were assigned complaint " + saved.getComplaintCode() + " (" + saved.getHostelBlock()
                        + " Room " + saved.getRoomNumber() + ").",
                "COMPLAINT",
                saved.getId(),
                "COMPLAINT"
        );

        if (!"STAFF_MANAGER".equals(role)) {
            boolean noPhone = staff.getPhone() == null || staff.getPhone().isBlank();
            notificationService.notifyRole(
                    "STAFF_MANAGER",
                    noPhone ? "Dispatch Needed (No-Phone Staff)" : "Staff Task Assigned",
                    saved.getComplaintCode() + " (" + saved.getHostelBlock() + " Room " + saved.getRoomNumber()
                            + ") assigned to " + staff.getName()
                            + (noPhone ? " — worker has no phone, please coordinate & update progress." : "."),
                    "COMPLAINT",
                    saved.getId(),
                    "COMPLAINT"
            );
        }

        return toDto(saved, true);
    }

    @Transactional
    public ComplaintDto updateStatus(Long complaintId, ComplaintStatusUpdateRequest req) {
        User currentUser = authUserService.getCurrentUser();
        String role = authUserService.normalizedRole(currentUser);

        Complaint complaint = complaintRepository.findById(complaintId)
                .orElseThrow(() -> new RuntimeException("Complaint not found"));

        if ("STUDENT".equals(role)) {
            throw new AccessDeniedException("Students cannot directly change complaint status.");
        }
        if ("STAFF".equals(role)) {
            if (complaint.getAssignedStaff() == null || !complaint.getAssignedStaff().getId().equals(currentUser.getId())) {
                throw new AccessDeniedException("You can only update complaints assigned to you.");
            }
            if (!List.of("IN_PROGRESS", "RESOLVED").contains(req.getStatus().toUpperCase(Locale.ROOT))) {
                throw new RuntimeException("Maintenance staff can only update status to IN_PROGRESS or RESOLVED.");
            }
        }

        String newStatus = req.getStatus().toUpperCase(Locale.ROOT);
        String oldStatus = complaint.getStatus();
        complaint.setStatus(newStatus);

        if ("WARDEN".equals(role) || "ADMIN".equals(role)) {
            if (req.getRemarks() != null && !req.getRemarks().isBlank()) {
                complaint.setWardenRemarks(req.getRemarks().trim());
            }
        }
        if (req.getResolutionNotes() != null && !req.getResolutionNotes().isBlank()) {
            complaint.setResolutionNotes(req.getResolutionNotes().trim());
        } else if (("STAFF".equals(role) || "STAFF_MANAGER".equals(role))
                && req.getRemarks() != null && !req.getRemarks().isBlank()) {
            complaint.setResolutionNotes(req.getRemarks().trim());
        }

        if ("RESOLVED".equals(newStatus)) {
            complaint.setResolvedAt(LocalDateTime.now());
        }

        Complaint saved = complaintRepository.save(complaint);
        String note = req.getResolutionNotes() != null && !req.getResolutionNotes().isBlank()
                ? req.getResolutionNotes()
                : req.getRemarks();
        recordHistory(saved, oldStatus, newStatus, note, currentUser);

        notificationService.createNotification(
                saved.getStudent().getId(),
                "RESOLVED".equals(newStatus) ? "Complaint Resolved" : "Complaint Status Updated",
                "Complaint " + saved.getComplaintCode() + " status is now " + newStatus.replace('_', ' ')
                        + (note != null && !note.isBlank() ? ". Note: " + note : ""),
                "COMPLAINT",
                saved.getId(),
                "COMPLAINT"
        );

        if (("STAFF".equals(role) || "STAFF_MANAGER".equals(role)) && "RESOLVED".equals(newStatus)) {
            String workerSuffix = saved.getAssignedStaff() != null && !saved.getAssignedStaff().getId().equals(currentUser.getId())
                    ? " (on behalf of " + saved.getAssignedStaff().getName() + ")"
                    : "";
            notificationService.notifyRole(
                    "WARDEN",
                    "Complaint Resolved by " + ("STAFF_MANAGER".equals(role) ? "Staff Manager" : "Staff"),
                    saved.getComplaintCode() + " was marked RESOLVED by " + currentUser.getName() + workerSuffix,
                    "COMPLAINT",
                    saved.getId(),
                    "COMPLAINT"
            );
        }

        return toDto(saved, true);
    }

    @Transactional
    public ComplaintDto rejectComplaint(Long complaintId, String reason) {
        User currentUser = authUserService.getCurrentUser();
        String role = authUserService.normalizedRole(currentUser);
        if (!"WARDEN".equals(role) && !"ADMIN".equals(role)) {
            throw new AccessDeniedException("Only Wardens or Administrators can reject complaints.");
        }
        if (reason == null || reason.isBlank()) {
            throw new RuntimeException("Please provide a rejection reason.");
        }

        Complaint complaint = complaintRepository.findById(complaintId)
                .orElseThrow(() -> new RuntimeException("Complaint not found"));

        String oldStatus = complaint.getStatus();
        complaint.setStatus("REJECTED");
        complaint.setWardenRemarks(reason.trim());
        Complaint saved = complaintRepository.save(complaint);

        recordHistory(saved, oldStatus, "REJECTED", reason.trim(), currentUser);

        notificationService.createNotification(
                saved.getStudent().getId(),
                "Complaint Rejected",
                "Your complaint " + saved.getComplaintCode() + " was rejected. Reason: " + reason.trim(),
                "COMPLAINT",
                saved.getId(),
                "COMPLAINT"
        );

        return toDto(saved, true);
    }

    private void enforceReadAccess(User user, Complaint complaint) {
        String role = authUserService.normalizedRole(user);
        if ("ADMIN".equals(role) || "WARDEN".equals(role) || "STAFF_MANAGER".equals(role)) return;
        if ("STUDENT".equals(role) && complaint.getStudent().getId().equals(user.getId())) return;
        if ("STAFF".equals(role) && complaint.getAssignedStaff() != null
                && complaint.getAssignedStaff().getId().equals(user.getId())) return;
        throw new AccessDeniedException("You do not have access to this complaint.");
    }

    private void recordHistory(Complaint complaint, String oldStatus, String newStatus, String remarks, User changedBy) {
        ComplaintStatusHistory h = new ComplaintStatusHistory();
        h.setComplaint(complaint);
        h.setOldStatus(oldStatus);
        h.setNewStatus(newStatus);
        h.setRemarks(remarks);
        h.setChangedBy(changedBy);
        historyRepository.save(h);
    }

    private ComplaintDto toDto(Complaint c, boolean includeHistory) {
        ComplaintDto dto = new ComplaintDto();
        dto.setId(c.getId());
        dto.setComplaintCode(c.getComplaintCode());
        dto.setTitle(c.getTitle());
        dto.setDescription(c.getDescription());
        dto.setCategoryId(c.getCategory() != null ? c.getCategory().getId() : null);
        dto.setCategoryName(c.getCategoryName());
        dto.setHostelBlock(c.getHostelBlock());
        dto.setRoomNumber(c.getRoomNumber());
        dto.setPriority(c.getPriority());
        dto.setImageUrl(c.getImageUrl());
        dto.setVideoUrl(c.getVideoUrl());
        dto.setStatus(c.getStatus());
        dto.setWardenRemarks(c.getWardenRemarks());
        dto.setResolutionNotes(c.getResolutionNotes());

        if (c.getStudent() != null) {
            dto.setStudentId(c.getStudent().getId());
            dto.setStudentName(c.getStudent().getName());
            dto.setStudentCode(c.getStudent().getStudentId());
            dto.setStudentPhone(c.getStudent().getPhone());
        }
        if (c.getAssignedStaff() != null) {
            dto.setAssignedStaffId(c.getAssignedStaff().getId());
            dto.setAssignedStaffName(c.getAssignedStaff().getName());
            dto.setAssignedStaffSpecialty(c.getAssignedStaff().getSpecialty());
            dto.setAssignedStaffPhone(c.getAssignedStaff().getPhone());
        }

        dto.setCreatedAt(c.getCreatedAt());
        dto.setUpdatedAt(c.getUpdatedAt());
        dto.setAssignedAt(c.getAssignedAt());
        dto.setResolvedAt(c.getResolvedAt());

        if (includeHistory) {
            List<ComplaintDto.StatusHistoryItem> items = historyRepository
                    .findByComplaintIdOrderByChangedAtAsc(c.getId())
                    .stream()
                    .map(h -> new ComplaintDto.StatusHistoryItem(
                            h.getOldStatus(),
                            h.getNewStatus(),
                            h.getRemarks(),
                            h.getChangedBy() != null ? h.getChangedBy().getName() : "System",
                            h.getChangedAt()
                    ))
                    .toList();
            dto.setHistory(items);
        }
        return dto;
    }
}
