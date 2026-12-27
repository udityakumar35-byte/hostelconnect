package com.example.hostelconnect.service;

import java.time.LocalDateTime;
import java.time.Year;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.hostelconnect.dto.LeaveApplicationCreateRequest;
import com.example.hostelconnect.dto.LeaveApplicationDto;
import com.example.hostelconnect.dto.LeaveDecisionRequest;
import com.example.hostelconnect.dto.LeavePrefillDto;
import com.example.hostelconnect.dto.LeaveVerificationResponse;
import com.example.hostelconnect.entity.LeaveApplication;
import com.example.hostelconnect.entity.Student;
import com.example.hostelconnect.entity.User;
import com.example.hostelconnect.repository.LeaveApplicationRepository;
import com.example.hostelconnect.repository.StudentRepository;

@Service
public class LeaveApplicationService {

    private static final DateTimeFormatter FRIENDLY_DT = DateTimeFormatter.ofPattern("dd MMM yyyy, hh:mm a");
    private static final DateTimeFormatter FRIENDLY_DATE = DateTimeFormatter.ofPattern("dd MMM yyyy");

    private final LeaveApplicationRepository leaveRepository;
    private final StudentRepository studentRepository;
    private final AuthUserService authUserService;
    private final NotificationService notificationService;

    public LeaveApplicationService(
            LeaveApplicationRepository leaveRepository,
            StudentRepository studentRepository,
            AuthUserService authUserService,
            NotificationService notificationService) {
        this.leaveRepository = leaveRepository;
        this.studentRepository = studentRepository;
        this.authUserService = authUserService;
        this.notificationService = notificationService;
    }

    @Transactional(readOnly = true)
    public LeavePrefillDto getStudentPrefill() {
        User user = authUserService.getCurrentUser();
        Student profile = studentRepository.findByUserId(user.getId()).orElse(null);

        LeavePrefillDto dto = new LeavePrefillDto();
        dto.setStudentName(user.getName());
        dto.setEnrollmentNumber(firstNonBlank(user.getStudentId(), profile != null ? profile.getStudentCode() : null));
        dto.setBranch(profile != null ? profile.getCourse() : null);
        dto.setHostelName(firstNonBlank(user.getHostelBlock(), profile != null ? profile.getHostelBlock() : null));
        dto.setRoomNumber(firstNonBlank(user.getRoomNumber(), profile != null ? profile.getRoomNumber() : null));
        dto.setMobileNumber(user.getPhone());
        dto.setParentMobile(profile != null ? profile.getGuardianPhone() : null);
        dto.setAcademicYear(profile != null ? profile.getAcademicYear() : null);
        return dto;
    }

    @Transactional
    public LeaveApplicationDto submitLeave(LeaveApplicationCreateRequest req) {
        User user = authUserService.getCurrentUser();
        String role = authUserService.normalizedRole(user);
        if (!"STUDENT".equals(role)) {
            throw new AccessDeniedException("Only students can submit hostel leave applications.");
        }

        if (!req.isParentInformedDeclaration()) {
            throw new RuntimeException("You must confirm the declaration that your parent/guardian has been informed about this leave.");
        }
        if (req.getDepartureDateTime() == null || req.getExpectedReturnDateTime() == null) {
            throw new RuntimeException("Departure and expected return dates and times are required.");
        }
        if (!req.getExpectedReturnDateTime().isAfter(req.getDepartureDateTime())) {
            throw new RuntimeException("Expected return date and time must be after departure date and time.");
        }

        Student profile = studentRepository.findByUserId(user.getId()).orElse(null);
        String resolvedBranch = firstNonBlank(
                profile != null ? profile.getCourse() : null,
                req.getBranch(),
                "Not Specified"
        );
        if (profile != null && isBlank(profile.getCourse()) && !isBlank(req.getBranch())) {
            profile.setCourse(req.getBranch().trim());
            studentRepository.save(profile);
        }

        String enrollment = firstNonBlank(
                user.getStudentId(),
                profile != null ? profile.getStudentCode() : null,
                "N/A"
        );

        LeaveApplication leave = new LeaveApplication();
        leave.setLeaveCode(generateUniqueLeaveCode());
        leave.setStudent(user);
        leave.setStudentName(user.getName());
        leave.setEnrollmentNumber(enrollment);
        leave.setBranch(resolvedBranch);
        leave.setHostelName(firstNonBlank(user.getHostelBlock(), profile != null ? profile.getHostelBlock() : null, "Not Assigned"));
        leave.setRoomNumber(firstNonBlank(user.getRoomNumber(), profile != null ? profile.getRoomNumber() : null, "N/A"));
        leave.setMobileNumber(firstNonBlank(user.getPhone(), "N/A"));

        leave.setLeaveType(req.getLeaveType().trim());
        leave.setReason(req.getReason().trim());
        leave.setDepartureDateTime(req.getDepartureDateTime());
        leave.setExpectedReturnDateTime(req.getExpectedReturnDateTime());
        leave.setDestinationAddress(req.getDestinationAddress().trim());
        leave.setCity(req.getCity().trim());
        leave.setContactDuringLeave(req.getContactDuringLeave().trim());

        // Parent details stored strictly for record purposes (no verification/OTP/approval sent)
        leave.setParentName(req.getParentName().trim());
        leave.setParentMobile(req.getParentMobile().trim());
        leave.setParentInformedDeclaration(true);

        leave.setStatus("PENDING");
        leave.setCreatedAt(LocalDateTime.now());
        leave.setUpdatedAt(LocalDateTime.now());

        LeaveApplication saved = leaveRepository.save(leave);

        notificationService.createNotification(
                user.getId(),
                "Leave Application Submitted",
                "Your leave application " + saved.getLeaveCode() + " (" + saved.getLeaveType()
                        + ") from " + saved.getDepartureDateTime().format(FRIENDLY_DATE)
                        + " has been submitted and is awaiting Warden approval.",
                "LEAVE_SUBMITTED",
                saved.getId(),
                "LEAVE_APPLICATION"
        );

        notificationService.notifyRole(
                "WARDEN",
                "New Hostel Leave Request",
                saved.getStudentName() + " (" + saved.getEnrollmentNumber() + ") applied for "
                        + saved.getLeaveType() + " leave (" + saved.getLeaveCode() + ").",
                "LEAVE_PENDING",
                saved.getId(),
                "LEAVE_APPLICATION"
        );

        return toDto(saved);
    }

    @Transactional
    public List<LeaveApplicationDto> listLeaveApplications(String status, String search) {
        sendApproachingReturnReminders();

        User user = authUserService.getCurrentUser();
        String role = authUserService.normalizedRole(user);

        List<LeaveApplication> baseList;
        if ("STUDENT".equals(role)) {
            baseList = leaveRepository.findByStudentIdOrderByCreatedAtDesc(user.getId());
        } else if (List.of("WARDEN", "ADMIN").contains(role)) {
            if (!isBlank(status) && !"ALL".equalsIgnoreCase(status.trim())) {
                baseList = leaveRepository.findByStatusIgnoreCaseOrderByCreatedAtDesc(status.trim().toUpperCase(Locale.ROOT));
            } else {
                baseList = leaveRepository.findAllByOrderByCreatedAtDesc();
            }
        } else {
            throw new AccessDeniedException("You do not have permission to view hostel leave applications.");
        }

        String statusFilter = isBlank(status) || "ALL".equalsIgnoreCase(status.trim()) ? null : status.trim();
        String q = isBlank(search) ? null : search.trim().toLowerCase(Locale.ROOT);

        return baseList.stream()
                .filter(l -> statusFilter == null || statusFilter.equalsIgnoreCase(l.getStatus()))
                .filter(l -> q == null || matchesSearch(l, q))
                .map(this::toDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public LeaveApplicationDto getLeaveById(Long id) {
        User user = authUserService.getCurrentUser();
        String role = authUserService.normalizedRole(user);
        LeaveApplication leave = leaveRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Leave application not found"));

        boolean isOwner = leave.getStudent() != null && leave.getStudent().getId().equals(user.getId());
        if (!isOwner && !List.of("WARDEN", "ADMIN", "STAFF", "STAFF_MANAGER").contains(role)) {
            throw new AccessDeniedException("Not authorized to view this leave application.");
        }
        return toDto(leave);
    }

    @Transactional
    public LeaveApplicationDto approveLeave(Long id, LeaveDecisionRequest decision) {
        User warden = authUserService.getCurrentUser();
        String role = authUserService.normalizedRole(warden);
        if (!"WARDEN".equals(role)) {
            throw new AccessDeniedException("Only an authorized Hostel Warden can approve leave applications.");
        }

        LeaveApplication leave = leaveRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Leave application not found"));

        if (!"PENDING".equalsIgnoreCase(leave.getStatus())) {
            throw new RuntimeException("Only pending leave applications can be approved.");
        }

        String remarks = decision != null && !isBlank(decision.getRemarks())
                ? decision.getRemarks().trim()
                : "Approved by Warden";

        LocalDateTime now = LocalDateTime.now();
        leave.setStatus("APPROVED");
        leave.setWardenRemarks(remarks);
        leave.setReviewedBy(warden);
        leave.setReviewedAt(now);
        leave.setUpdatedAt(now);

        // Automatically generate Digital Leave Pass & unique QR token
        leave.setPassCode(generatePassCode(leave.getId()));
        leave.setQrToken("HC-LP-" + UUID.randomUUID().toString().replace("-", "").substring(0, 16).toUpperCase(Locale.ROOT));
        leave.setPassGeneratedAt(now);

        LeaveApplication saved = leaveRepository.save(leave);

        if (saved.getStudent() != null) {
            notificationService.createNotification(
                    saved.getStudent().getId(),
                    "Leave Application Approved",
                    "Your leave application " + saved.getLeaveCode() + " has been approved by "
                            + warden.getName() + ". Remarks: " + saved.getWardenRemarks(),
                    "LEAVE_APPROVED",
                    saved.getId(),
                    "LEAVE_APPLICATION"
            );

            notificationService.createNotification(
                    saved.getStudent().getId(),
                    "Digital Leave Pass Generated",
                    "Digital Leave Pass " + saved.getPassCode() + " with QR verification is ready for download.",
                    "LEAVE_PASS_GENERATED",
                    saved.getId(),
                    "LEAVE_APPLICATION"
            );
        }

        return toDto(saved);
    }

    @Transactional
    public LeaveApplicationDto rejectLeave(Long id, LeaveDecisionRequest decision) {
        User warden = authUserService.getCurrentUser();
        String role = authUserService.normalizedRole(warden);
        if (!"WARDEN".equals(role)) {
            throw new AccessDeniedException("Only an authorized Hostel Warden can reject leave applications.");
        }

        LeaveApplication leave = leaveRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Leave application not found"));

        if (!"PENDING".equalsIgnoreCase(leave.getStatus())) {
            throw new RuntimeException("Only pending leave applications can be rejected.");
        }

        String remarks = decision != null ? decision.getRemarks() : null;
        if (isBlank(remarks)) {
            throw new RuntimeException("Please enter rejection remarks before rejecting a leave application.");
        }

        LocalDateTime now = LocalDateTime.now();
        leave.setStatus("REJECTED");
        leave.setWardenRemarks(remarks.trim());
        leave.setReviewedBy(warden);
        leave.setReviewedAt(now);
        leave.setUpdatedAt(now);

        LeaveApplication saved = leaveRepository.save(leave);

        if (saved.getStudent() != null) {
            notificationService.createNotification(
                    saved.getStudent().getId(),
                    "Leave Application Rejected",
                    "Your leave application " + saved.getLeaveCode() + " was rejected by "
                            + warden.getName() + ". Remarks: " + saved.getWardenRemarks(),
                    "LEAVE_REJECTED",
                    saved.getId(),
                    "LEAVE_APPLICATION"
            );
        }

        return toDto(saved);
    }

    @Transactional
    public LeaveApplicationDto cancelLeave(Long id) {
        User student = authUserService.getCurrentUser();
        String role = authUserService.normalizedRole(student);
        if (!"STUDENT".equals(role)) {
            throw new AccessDeniedException("Only students can cancel their own pending leave applications.");
        }

        LeaveApplication leave = leaveRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Leave application not found"));

        if (leave.getStudent() == null || !leave.getStudent().getId().equals(student.getId())) {
            throw new AccessDeniedException("You can only cancel your own leave application.");
        }

        if (!"PENDING".equalsIgnoreCase(leave.getStatus())) {
            throw new RuntimeException("Only pending leave applications can be cancelled.");
        }

        leave.setStatus("CANCELLED");
        leave.setUpdatedAt(LocalDateTime.now());
        LeaveApplication saved = leaveRepository.save(leave);

        notificationService.createNotification(
                student.getId(),
                "Leave Application Cancelled",
                "Your pending leave application " + saved.getLeaveCode() + " has been cancelled.",
                "LEAVE_CANCELLED",
                saved.getId(),
                "LEAVE_APPLICATION"
        );

        return toDto(saved);
    }

    @Transactional(readOnly = true)
    public LeaveVerificationResponse verifyLeavePass(String codeOrToken) {
        User verifier = authUserService.getCurrentUser();
        String role = authUserService.normalizedRole(verifier);
        if (!List.of("STAFF", "STAFF_MANAGER", "WARDEN", "ADMIN").contains(role)) {
            throw new AccessDeniedException("Only security staff or hostel officials can verify digital leave passes.");
        }

        String normalizedToken = extractTokenValue(codeOrToken);
        LeaveVerificationResponse response = new LeaveVerificationResponse();
        if (isBlank(normalizedToken)) {
            response.setValid(false);
            response.setVerificationState("NOT_FOUND");
            response.setMessage("Please scan a QR code or enter a Leave Pass Code / QR Token.");
            return response;
        }

        LeaveApplication leave = leaveRepository.findByQrToken(normalizedToken)
                .or(() -> leaveRepository.findByPassCodeIgnoreCase(normalizedToken))
                .or(() -> leaveRepository.findByLeaveCodeIgnoreCase(normalizedToken))
                .orElse(null);

        if (leave == null) {
            response.setValid(false);
            response.setVerificationState("NOT_FOUND");
            response.setMessage("Invalid QR code or pass code. No matching leave pass found.");
            return response;
        }

        response.setLeave(toDto(leave));

        if (!"APPROVED".equalsIgnoreCase(leave.getStatus())) {
            response.setValid(false);
            response.setVerificationState("NOT_APPROVED");
            response.setMessage("Leave application " + leave.getLeaveCode() + " has status " + leave.getStatus() + " and is not valid for hostel exit.");
            return response;
        }

        if (leave.getReturnedAt() != null) {
            response.setValid(false);
            response.setVerificationState("COMPLETED");
            response.setMessage("Student already checked back into hostel on " + leave.getReturnedAt().format(FRIENDLY_DT) + ".");
            return response;
        }

        LocalDateTime now = LocalDateTime.now();
        if (now.isAfter(leave.getExpectedReturnDateTime())) {
            response.setValid(false);
            response.setVerificationState("EXPIRED");
            response.setMessage("Leave pass expired on " + leave.getExpectedReturnDateTime().format(FRIENDLY_DATE) + ". Contact Hostel Warden.");
            return response;
        }

        if (now.isBefore(leave.getDepartureDateTime().minusHours(2))) {
            response.setValid(true);
            response.setVerificationState("UPCOMING");
            response.setMessage("Approved Leave Pass — scheduled departure date is " + leave.getDepartureDateTime().format(FRIENDLY_DATE) + ".");
            return response;
        }

        response.setValid(true);
        response.setVerificationState("VALID_ACTIVE");
        response.setMessage("Verified Active Digital Leave Pass (" + leave.getPassCode() + ") approved by Warden.");
        return response;
    }

    @Transactional
    public LeaveApplicationDto recordGateMovement(Long id, String action) {
        User verifier = authUserService.getCurrentUser();
        String role = authUserService.normalizedRole(verifier);
        if (!List.of("STAFF", "STAFF_MANAGER", "WARDEN", "ADMIN").contains(role)) {
            throw new AccessDeniedException("Only security staff or hostel officials can record gate verification.");
        }

        LeaveApplication leave = leaveRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Leave application not found"));

        if (!"APPROVED".equalsIgnoreCase(leave.getStatus())) {
            throw new RuntimeException("Only approved leave passes can be verified at the gate.");
        }

        LocalDateTime now = LocalDateTime.now();
        String normalizedAction = action == null ? "" : action.trim().toUpperCase(Locale.ROOT);
        if ("CHECK_OUT".equals(normalizedAction)) {
            if (leave.getCheckedOutAt() == null) {
                leave.setCheckedOutAt(now);
            }
            leave.setGateVerifiedBy(verifier.getName());
            leave.setUpdatedAt(now);
            LeaveApplication saved = leaveRepository.save(leave);
            if (saved.getStudent() != null) {
                notificationService.createNotification(
                        saved.getStudent().getId(),
                        "Gate Exit Verified",
                        "Your Digital Leave Pass " + saved.getPassCode() + " was verified at the hostel gate by " + verifier.getName() + ".",
                        "LEAVE_GATE_EXIT",
                        saved.getId(),
                        "LEAVE_APPLICATION"
                );
            }
            return toDto(saved);
        } else if ("CHECK_IN".equals(normalizedAction)) {
            if (leave.getCheckedOutAt() == null) {
                leave.setCheckedOutAt(now);
            }
            leave.setReturnedAt(now);
            leave.setGateVerifiedBy(verifier.getName());
            leave.setUpdatedAt(now);
            LeaveApplication saved = leaveRepository.save(leave);
            if (saved.getStudent() != null) {
                notificationService.createNotification(
                        saved.getStudent().getId(),
                        "Hostel Return Recorded",
                        "Welcome back! Your hostel return for leave pass " + saved.getPassCode() + " has been recorded.",
                        "LEAVE_GATE_RETURN",
                        saved.getId(),
                        "LEAVE_APPLICATION"
                );
            }
            return toDto(saved);
        } else {
            throw new RuntimeException("Unsupported gate action. Use CHECK_OUT or CHECK_IN.");
        }
    }

    @Scheduled(fixedRate = 900000)
    @Transactional
    public void sendApproachingReturnReminders() {
        LocalDateTime now = LocalDateTime.now();
        LocalDateTime within24Hours = now.plusHours(24);
        List<LeaveApplication> upcomingReturns = leaveRepository
                .findByStatusIgnoreCaseAndReturnReminderSentFalseAndExpectedReturnDateTimeBetween(
                        "APPROVED", now, within24Hours);

        for (LeaveApplication leave : upcomingReturns) {
            if (leave.getStudent() != null && leave.getReturnedAt() == null) {
                notificationService.createNotification(
                        leave.getStudent().getId(),
                        "Return Date Approaching",
                        "Reminder: Your approved hostel leave (" + leave.getLeaveCode()
                                + ") ends on " + leave.getExpectedReturnDateTime().format(FRIENDLY_DATE)
                                + ". Please return to " + leave.getHostelName() + " on time.",
                        "LEAVE_RETURN_APPROACHING",
                        leave.getId(),
                        "LEAVE_APPLICATION"
                );
                leave.setReturnReminderSent(true);
                leave.setUpdatedAt(now);
                leaveRepository.save(leave);
            }
        }
    }

    private boolean matchesSearch(LeaveApplication l, String q) {
        return containsIgnoreCase(l.getStudentName(), q)
                || containsIgnoreCase(l.getEnrollmentNumber(), q)
                || containsIgnoreCase(l.getLeaveCode(), q)
                || containsIgnoreCase(l.getPassCode(), q)
                || containsIgnoreCase(l.getCity(), q);
    }

    private boolean containsIgnoreCase(String value, String q) {
        return value != null && value.toLowerCase(Locale.ROOT).contains(q);
    }

    private String generateUniqueLeaveCode() {
        int year = Year.now().getValue();
        long count = leaveRepository.count() + 1;
        String candidate = String.format("LV-%d-%04d", year, count);
        while (leaveRepository.findByLeaveCodeIgnoreCase(candidate).isPresent()) {
            count++;
            candidate = String.format("LV-%d-%04d", year, count);
        }
        return candidate;
    }

    private String generatePassCode(Long leaveId) {
        int year = Year.now().getValue();
        long seq = leaveId != null ? leaveId : (leaveRepository.count() + 1);
        return String.format("LP-%d-%04d", year, seq);
    }

    private String extractTokenValue(String raw) {
        if (raw == null) {
            return null;
        }
        String trimmed = raw.trim();
        int idx = trimmed.indexOf("token=");
        if (idx >= 0) {
            String after = trimmed.substring(idx + 6);
            int amp = after.indexOf('&');
            return (amp >= 0 ? after.substring(0, amp) : after).trim();
        }
        return trimmed;
    }

    private LeaveApplicationDto toDto(LeaveApplication l) {
        LeaveApplicationDto dto = new LeaveApplicationDto();
        dto.setId(l.getId());
        dto.setLeaveCode(l.getLeaveCode());
        dto.setStudentId(l.getStudent() != null ? l.getStudent().getId() : null);
        dto.setStudentName(l.getStudentName());
        dto.setEnrollmentNumber(l.getEnrollmentNumber());
        dto.setBranch(l.getBranch());
        dto.setHostelName(l.getHostelName());
        dto.setRoomNumber(l.getRoomNumber());
        dto.setMobileNumber(l.getMobileNumber());
        dto.setLeaveType(l.getLeaveType());
        dto.setReason(l.getReason());
        dto.setDepartureDateTime(l.getDepartureDateTime());
        dto.setExpectedReturnDateTime(l.getExpectedReturnDateTime());
        dto.setDestinationAddress(l.getDestinationAddress());
        dto.setCity(l.getCity());
        dto.setContactDuringLeave(l.getContactDuringLeave());
        dto.setParentName(l.getParentName());
        dto.setParentMobile(l.getParentMobile());
        dto.setParentInformedDeclaration(l.isParentInformedDeclaration());
        dto.setStatus(l.getStatus());
        dto.setWardenRemarks(l.getWardenRemarks());
        dto.setReviewedById(l.getReviewedBy() != null ? l.getReviewedBy().getId() : null);
        dto.setReviewedByName(l.getReviewedBy() != null ? l.getReviewedBy().getName() : null);
        dto.setReviewedAt(l.getReviewedAt());
        dto.setPassCode(l.getPassCode());
        dto.setQrToken(l.getQrToken());
        dto.setPassGeneratedAt(l.getPassGeneratedAt());
        dto.setCheckedOutAt(l.getCheckedOutAt());
        dto.setReturnedAt(l.getReturnedAt());
        dto.setGateVerifiedBy(l.getGateVerifiedBy());
        dto.setCreatedAt(l.getCreatedAt());
        dto.setUpdatedAt(l.getUpdatedAt());
        return dto;
    }

    private static String firstNonBlank(String... values) {
        if (values == null) return null;
        for (String v : values) {
            if (v != null && !v.isBlank()) {
                return v.trim();
            }
        }
        return null;
    }

    private static boolean isBlank(String value) {
        return value == null || value.isBlank();
    }
}
