package com.example.hostelconnect.service;

import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.Year;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.hostelconnect.dto.VehicleAssignDto;
import com.example.hostelconnect.dto.VehicleDecisionDto;
import com.example.hostelconnect.dto.VehicleRequestCreateDto;
import com.example.hostelconnect.dto.VehicleRequestDto;
import com.example.hostelconnect.entity.User;
import com.example.hostelconnect.entity.Vehicle;
import com.example.hostelconnect.entity.VehicleAssignment;
import com.example.hostelconnect.entity.VehicleRequest;
import com.example.hostelconnect.repository.VehicleAssignmentRepository;
import com.example.hostelconnect.repository.VehicleRepository;
import com.example.hostelconnect.repository.VehicleRequestRepository;

@Service
public class VehicleRequestService {

    private final VehicleRequestRepository vehicleRequestRepository;
    private final VehicleRepository vehicleRepository;
    private final VehicleAssignmentRepository vehicleAssignmentRepository;
    private final VehicleService vehicleService;
    private final AuthUserService authUserService;
    private final NotificationService notificationService;

    public VehicleRequestService(
            VehicleRequestRepository vehicleRequestRepository,
            VehicleRepository vehicleRepository,
            VehicleAssignmentRepository vehicleAssignmentRepository,
            VehicleService vehicleService,
            AuthUserService authUserService,
            NotificationService notificationService) {
        this.vehicleRequestRepository = vehicleRequestRepository;
        this.vehicleRepository = vehicleRepository;
        this.vehicleAssignmentRepository = vehicleAssignmentRepository;
        this.vehicleService = vehicleService;
        this.authUserService = authUserService;
        this.notificationService = notificationService;
    }

    @Transactional
    public VehicleRequestDto createRequest(VehicleRequestCreateDto req) {
        User currentUser = authUserService.getCurrentUser();
        String role = authUserService.normalizedRole(currentUser);
        if (!"STUDENT".equals(role) && !"ADMIN".equals(role)) {
            throw new AccessDeniedException("Only students can submit vehicle requests.");
        }

        VehicleRequest vr = new VehicleRequest();
        vr.setStudent(currentUser);
        vr.setStudentName(nonBlank(req.getStudentName(), currentUser.getName()));
        vr.setStudentIdNumber(nonBlank(req.getStudentIdNumber(), currentUser.getStudentId()));
        vr.setHostelBlock(nonBlank(req.getHostelBlock(), currentUser.getHostelBlock()));
        vr.setRoomNumber(nonBlank(req.getRoomNumber(), currentUser.getRoomNumber()));

        vr.setPurpose(req.getPurpose().trim());
        vr.setPurposeDetails(req.getPurposeDetails());
        vr.setPickupLocation(req.getPickupLocation().trim());
        vr.setDestination(req.getDestination().trim());
        vr.setRequiredDate(req.getRequiredDate());
        vr.setRequiredTime(req.getRequiredTime());

        LocalTime endTime = req.getEstimatedEndTime();
        if (endTime == null || !endTime.isAfter(req.getRequiredTime())) {
            endTime = req.getRequiredTime().plusHours(2);
        }
        vr.setEstimatedEndTime(endTime);
        vr.setPassengerCount(req.getPassengerCount());
        vr.setAdditionalInfo(req.getAdditionalInfo());
        vr.setStatus("PENDING_APPROVAL");
        vr.setForwardedToAdmin(false);

        vr.setRequestCode("VR-" + Year.now().getValue() + "-" + (System.nanoTime() % 1000000));
        VehicleRequest saved = vehicleRequestRepository.save(vr);
        saved.setRequestCode(String.format("VR-%d-%04d", Year.now().getValue(), saved.getId()));
        saved = vehicleRequestRepository.save(saved);

        notificationService.createNotification(
                currentUser.getId(),
                "Vehicle Request Submitted",
                "Your vehicle request " + saved.getRequestCode() + " (" + saved.getPurpose()
                        + ") is pending warden approval.",
                "VEHICLE",
                saved.getId(),
                "VEHICLE_REQUEST"
        );

        notificationService.notifyRole(
                "WARDEN",
                "New Vehicle Requirement",
                saved.getStudentName() + " requested a vehicle (" + saved.getPurpose() + ") for "
                        + saved.getRequiredDate() + " at " + saved.getRequiredTime(),
                "VEHICLE",
                saved.getId(),
                "VEHICLE_REQUEST"
        );

        return toDto(saved);
    }

    public List<VehicleRequestDto> getRequests(String status) {
        User currentUser = authUserService.getCurrentUser();
        String role = authUserService.normalizedRole(currentUser);

        List<VehicleRequest> list;
        if ("STUDENT".equals(role)) {
            list = vehicleRequestRepository.findByStudentIdOrderByCreatedAtDesc(currentUser.getId());
        } else {
            list = vehicleRequestRepository.findAllByOrderByCreatedAtDesc();
        }

        return list.stream()
                .filter(r -> status == null || status.isBlank() || "ALL".equalsIgnoreCase(status)
                        || status.equalsIgnoreCase(r.getStatus()))
                .map(this::toDto)
                .toList();
    }

    public VehicleRequestDto getRequestById(Long id) {
        User currentUser = authUserService.getCurrentUser();
        String role = authUserService.normalizedRole(currentUser);
        VehicleRequest vr = vehicleRequestRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Vehicle request not found"));
        if ("STUDENT".equals(role) && !vr.getStudent().getId().equals(currentUser.getId())) {
            throw new AccessDeniedException("You do not have access to this vehicle request.");
        }
        return toDto(vr);
    }

    @Transactional
    public VehicleRequestDto approveRequest(Long id, VehicleDecisionDto decision) {
        User currentUser = authUserService.getCurrentUser();
        String role = authUserService.normalizedRole(currentUser);
        if (!"WARDEN".equals(role) && !"ADMIN".equals(role)) {
            throw new AccessDeniedException("Only Wardens or Administrators can approve vehicle requests.");
        }

        VehicleRequest vr = vehicleRequestRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Vehicle request not found"));

        if (!"PENDING_APPROVAL".equalsIgnoreCase(vr.getStatus()) && !"SUBMITTED".equalsIgnoreCase(vr.getStatus())) {
            throw new RuntimeException("Only pending vehicle requests can be approved.");
        }

        vr.setStatus("APPROVED");
        vr.setForwardedToAdmin(decision == null || decision.getForwardToAdmin() == null ? true : decision.getForwardToAdmin());
        vr.setWardenRemarks(decision != null ? decision.getRemarks() : null);
        vr.setRejectionReason(null);
        vr.setReviewedBy(currentUser);
        vr.setReviewedAt(LocalDateTime.now());

        VehicleRequest saved = vehicleRequestRepository.save(vr);

        notificationService.createNotification(
                saved.getStudent().getId(),
                "Vehicle Request Approved",
                "Your vehicle request " + saved.getRequestCode()
                        + " was approved by " + currentUser.getName() + " and forwarded for vehicle assignment.",
                "VEHICLE",
                saved.getId(),
                "VEHICLE_REQUEST"
        );

        notificationService.notifyRole(
                "ADMIN",
                "Approved Vehicle Request Ready",
                "Request " + saved.getRequestCode() + " (" + saved.getPurpose() + ", "
                        + saved.getPassengerCount() + " passengers) approved by Warden for " + saved.getRequiredDate(),
                "VEHICLE",
                saved.getId(),
                "VEHICLE_REQUEST"
        );

        return toDto(saved);
    }

    @Transactional
    public VehicleRequestDto rejectRequest(Long id, VehicleDecisionDto decision) {
        User currentUser = authUserService.getCurrentUser();
        String role = authUserService.normalizedRole(currentUser);
        if (!"WARDEN".equals(role) && !"ADMIN".equals(role)) {
            throw new AccessDeniedException("Only Wardens or Administrators can reject vehicle requests.");
        }

        String reason = decision != null
                ? (decision.getRejectionReason() != null && !decision.getRejectionReason().isBlank()
                        ? decision.getRejectionReason()
                        : decision.getRemarks())
                : null;
        if (reason == null || reason.isBlank()) {
            throw new RuntimeException("Please provide a rejection reason.");
        }

        VehicleRequest vr = vehicleRequestRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Vehicle request not found"));

        if ("VEHICLE_ASSIGNED".equalsIgnoreCase(vr.getStatus()) || "COMPLETED".equalsIgnoreCase(vr.getStatus())) {
            throw new RuntimeException("Cannot reject a request that already has an assigned or completed trip.");
        }

        vr.setStatus("REJECTED");
        vr.setRejectionReason(reason.trim());
        vr.setWardenRemarks(decision.getRemarks());
        vr.setReviewedBy(currentUser);
        vr.setReviewedAt(LocalDateTime.now());

        VehicleRequest saved = vehicleRequestRepository.save(vr);

        notificationService.createNotification(
                saved.getStudent().getId(),
                "Vehicle Request Rejected",
                "Your vehicle request " + saved.getRequestCode() + " was rejected. Reason: " + reason.trim(),
                "VEHICLE",
                saved.getId(),
                "VEHICLE_REQUEST"
        );

        return toDto(saved);
    }

    @Transactional
    public VehicleRequestDto assignVehicle(Long id, VehicleAssignDto assignDto) {
        User currentUser = authUserService.getCurrentUser();
        String role = authUserService.normalizedRole(currentUser);
        if (!"ADMIN".equals(role)) {
            throw new AccessDeniedException("Only authorized Administrators can assign vehicles.");
        }

        VehicleRequest vr = vehicleRequestRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Vehicle request not found"));

        if (!"APPROVED".equalsIgnoreCase(vr.getStatus())) {
            throw new RuntimeException("Vehicle can only be assigned to an APPROVED request.");
        }

        Vehicle vehicle = vehicleRepository.findById(assignDto.getVehicleId())
                .orElseThrow(() -> new RuntimeException("Vehicle not found"));

        if ("MAINTENANCE".equalsIgnoreCase(vehicle.getStatus())) {
            throw new RuntimeException("Selected vehicle is currently under maintenance.");
        }

        if (vr.getPassengerCount() > vehicle.getSeatingCapacity()) {
            throw new RuntimeException("Passenger count (" + vr.getPassengerCount()
                    + ") exceeds vehicle seating capacity (" + vehicle.getSeatingCapacity() + ").");
        }

        if (vehicleService.hasOverlappingBooking(
                vehicle.getId(),
                vr.getRequiredDate(),
                vr.getRequiredTime(),
                vr.getEstimatedEndTime())) {
            throw new RuntimeException("Vehicle " + vehicle.getRegistrationNumber()
                    + " already has an overlapping booking on " + vr.getRequiredDate() + " around " + vr.getRequiredTime() + ".");
        }

        vr.setAssignedVehicle(vehicle);
        vr.setAssignedAt(LocalDateTime.now());
        vr.setStatus("VEHICLE_ASSIGNED");
        VehicleRequest saved = vehicleRequestRepository.save(vr);

        VehicleAssignment assignment = new VehicleAssignment();
        assignment.setVehicleRequest(saved);
        assignment.setVehicle(vehicle);
        assignment.setAssignedBy(currentUser);
        assignment.setDriverName(vehicle.getDriverName());
        assignment.setDriverPhone(vehicle.getDriverPhone());
        assignment.setTripDate(vr.getRequiredDate());
        assignment.setStartTime(vr.getRequiredTime());
        assignment.setEndTime(vr.getEstimatedEndTime());
        assignment.setAssignmentNotes(assignDto.getAssignmentNotes());
        assignment.setStatus("ACTIVE");
        vehicleAssignmentRepository.save(assignment);

        notificationService.createNotification(
                saved.getStudent().getId(),
                "Vehicle Assigned",
                "Vehicle " + vehicle.getRegistrationNumber() + " (" + vehicle.getVehicleType()
                        + ") with driver " + vehicle.getDriverName() + " (" + vehicle.getDriverPhone()
                        + ") assigned to your request " + saved.getRequestCode() + ".",
                "VEHICLE",
                saved.getId(),
                "VEHICLE_REQUEST"
        );

        return toDto(saved);
    }

    @Transactional
    public VehicleRequestDto completeRequest(Long id) {
        User currentUser = authUserService.getCurrentUser();
        String role = authUserService.normalizedRole(currentUser);
        if (!"ADMIN".equals(role)) {
            throw new AccessDeniedException("Only Administrators can mark trips as completed.");
        }

        VehicleRequest vr = vehicleRequestRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Vehicle request not found"));

        if (!"VEHICLE_ASSIGNED".equalsIgnoreCase(vr.getStatus())) {
            throw new RuntimeException("Only requests with an assigned vehicle can be marked completed.");
        }

        vr.setStatus("COMPLETED");
        vr.setCompletedAt(LocalDateTime.now());
        VehicleRequest saved = vehicleRequestRepository.save(vr);

        List<VehicleAssignment> assignments = vehicleAssignmentRepository.findByVehicleRequestId(saved.getId());
        for (VehicleAssignment va : assignments) {
            if ("ACTIVE".equalsIgnoreCase(va.getStatus())) {
                va.setStatus("COMPLETED");
                va.setCompletedAt(LocalDateTime.now());
                vehicleAssignmentRepository.save(va);
            }
        }

        notificationService.createNotification(
                saved.getStudent().getId(),
                "Trip Completed",
                "Your vehicle request " + saved.getRequestCode() + " has been marked COMPLETED.",
                "VEHICLE",
                saved.getId(),
                "VEHICLE_REQUEST"
        );

        return toDto(saved);
    }

    @Transactional
    public VehicleRequestDto cancelRequest(Long id) {
        User currentUser = authUserService.getCurrentUser();
        VehicleRequest vr = vehicleRequestRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Vehicle request not found"));

        if (!vr.getStudent().getId().equals(currentUser.getId())
                && !"ADMIN".equalsIgnoreCase(authUserService.normalizedRole(currentUser))) {
            throw new AccessDeniedException("You can only cancel your own vehicle requests.");
        }

        if ("VEHICLE_ASSIGNED".equalsIgnoreCase(vr.getStatus()) || "COMPLETED".equalsIgnoreCase(vr.getStatus())) {
            throw new RuntimeException("Cannot cancel a request after a vehicle is assigned or completed.");
        }

        vr.setStatus("CANCELLED");
        return toDto(vehicleRequestRepository.save(vr));
    }

    public List<Map<String, Object>> getAssignmentHistory() {
        User currentUser = authUserService.getCurrentUser();
        String role = authUserService.normalizedRole(currentUser);
        if (!"ADMIN".equals(role) && !"WARDEN".equals(role)) {
            throw new AccessDeniedException("Unauthorized");
        }

        return vehicleAssignmentRepository.findAllByOrderByAssignedAtDesc().stream()
                .map(va -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("id", va.getId());
                    m.put("requestId", va.getVehicleRequest() != null ? va.getVehicleRequest().getId() : null);
                    m.put("requestCode", va.getVehicleRequest() != null ? va.getVehicleRequest().getRequestCode() : null);
                    m.put("studentName", va.getVehicleRequest() != null ? va.getVehicleRequest().getStudentName() : null);
                    m.put("purpose", va.getVehicleRequest() != null ? va.getVehicleRequest().getPurpose() : null);
                    m.put("destination", va.getVehicleRequest() != null ? va.getVehicleRequest().getDestination() : null);
                    m.put("vehicleRegNo", va.getVehicle() != null ? va.getVehicle().getRegistrationNumber() : null);
                    m.put("vehicleType", va.getVehicle() != null ? va.getVehicle().getVehicleType() : null);
                    m.put("driverName", va.getDriverName());
                    m.put("driverPhone", va.getDriverPhone());
                    m.put("tripDate", va.getTripDate());
                    m.put("startTime", va.getStartTime());
                    m.put("endTime", va.getEndTime());
                    m.put("status", va.getStatus());
                    m.put("assignedBy", va.getAssignedBy() != null ? va.getAssignedBy().getName() : null);
                    m.put("assignedAt", va.getAssignedAt());
                    m.put("completedAt", va.getCompletedAt());
                    m.put("assignmentNotes", va.getAssignmentNotes());
                    return m;
                })
                .toList();
    }

    private String nonBlank(String candidate, String fallback) {
        if (candidate != null && !candidate.isBlank()) return candidate.trim();
        return fallback != null ? fallback : "";
    }

    private VehicleRequestDto toDto(VehicleRequest vr) {
        VehicleRequestDto dto = new VehicleRequestDto();
        dto.setId(vr.getId());
        dto.setRequestCode(vr.getRequestCode());
        if (vr.getStudent() != null) {
            dto.setStudentUserId(vr.getStudent().getId());
            dto.setStudentPhone(vr.getStudent().getPhone());
        }
        dto.setStudentName(vr.getStudentName());
        dto.setStudentIdNumber(vr.getStudentIdNumber());
        dto.setHostelBlock(vr.getHostelBlock());
        dto.setRoomNumber(vr.getRoomNumber());
        dto.setPurpose(vr.getPurpose());
        dto.setPurposeDetails(vr.getPurposeDetails());
        dto.setPickupLocation(vr.getPickupLocation());
        dto.setDestination(vr.getDestination());
        dto.setRequiredDate(vr.getRequiredDate());
        dto.setRequiredTime(vr.getRequiredTime());
        dto.setEstimatedEndTime(vr.getEstimatedEndTime());
        dto.setPassengerCount(vr.getPassengerCount());
        dto.setAdditionalInfo(vr.getAdditionalInfo());
        dto.setStatus(vr.getStatus());
        dto.setRejectionReason(vr.getRejectionReason());
        dto.setWardenRemarks(vr.getWardenRemarks());
        dto.setForwardedToAdmin(vr.getForwardedToAdmin());
        dto.setReviewedByName(vr.getReviewedBy() != null ? vr.getReviewedBy().getName() : null);
        dto.setReviewedAt(vr.getReviewedAt());

        if (vr.getAssignedVehicle() != null) {
            Vehicle v = vr.getAssignedVehicle();
            dto.setAssignedVehicleId(v.getId());
            dto.setAssignedVehicleRegNo(v.getRegistrationNumber());
            dto.setAssignedVehicleType(v.getVehicleType());
            dto.setAssignedVehicleModel(v.getModelName());
            dto.setAssignedVehicleCapacity(v.getSeatingCapacity());
            dto.setDriverName(v.getDriverName());
            dto.setDriverPhone(v.getDriverPhone());
            dto.setDriverLicense(v.getDriverLicense());
        }

        dto.setAssignedAt(vr.getAssignedAt());
        dto.setCompletedAt(vr.getCompletedAt());
        dto.setCreatedAt(vr.getCreatedAt());
        return dto;
    }
}
