package com.example.hostelconnect.service;

import java.time.LocalDateTime;
import java.time.Year;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.hostelconnect.dto.AnnouncementCreateDto;
import com.example.hostelconnect.dto.ServiceRequestCreateDto;
import com.example.hostelconnect.entity.Announcement;
import com.example.hostelconnect.entity.Complaint;
import com.example.hostelconnect.entity.ComplaintCategory;
import com.example.hostelconnect.entity.Hostel;
import com.example.hostelconnect.entity.HostelServiceRequest;
import com.example.hostelconnect.entity.Room;
import com.example.hostelconnect.entity.Staff;
import com.example.hostelconnect.entity.User;
import com.example.hostelconnect.repository.AnnouncementRepository;
import com.example.hostelconnect.repository.ComplaintCategoryRepository;
import com.example.hostelconnect.repository.ComplaintRepository;
import com.example.hostelconnect.repository.HostelRepository;
import com.example.hostelconnect.repository.HostelServiceRequestRepository;
import com.example.hostelconnect.repository.LeaveApplicationRepository;
import com.example.hostelconnect.repository.RoomRepository;
import com.example.hostelconnect.repository.StaffRepository;
import com.example.hostelconnect.repository.UserRepository;
import com.example.hostelconnect.repository.VehicleRepository;
import com.example.hostelconnect.repository.VehicleRequestRepository;

@Service
public class HostelOpsService {

    private final HostelRepository hostelRepository;
    private final RoomRepository roomRepository;
    private final ComplaintCategoryRepository categoryRepository;
    private final AnnouncementRepository announcementRepository;
    private final HostelServiceRequestRepository serviceRequestRepository;
    private final ComplaintRepository complaintRepository;
    private final VehicleRepository vehicleRepository;
    private final VehicleRequestRepository vehicleRequestRepository;
    private final LeaveApplicationRepository leaveApplicationRepository;
    private final UserRepository userRepository;
    private final StaffRepository staffRepository;
    private final AuthUserService authUserService;
    private final NotificationService notificationService;

    public HostelOpsService(
            HostelRepository hostelRepository,
            RoomRepository roomRepository,
            ComplaintCategoryRepository categoryRepository,
            AnnouncementRepository announcementRepository,
            HostelServiceRequestRepository serviceRequestRepository,
            ComplaintRepository complaintRepository,
            VehicleRepository vehicleRepository,
            VehicleRequestRepository vehicleRequestRepository,
            LeaveApplicationRepository leaveApplicationRepository,
            UserRepository userRepository,
            StaffRepository staffRepository,
            AuthUserService authUserService,
            NotificationService notificationService) {
        this.hostelRepository = hostelRepository;
        this.roomRepository = roomRepository;
        this.categoryRepository = categoryRepository;
        this.announcementRepository = announcementRepository;
        this.serviceRequestRepository = serviceRequestRepository;
        this.complaintRepository = complaintRepository;
        this.vehicleRepository = vehicleRepository;
        this.vehicleRequestRepository = vehicleRequestRepository;
        this.leaveApplicationRepository = leaveApplicationRepository;
        this.userRepository = userRepository;
        this.staffRepository = staffRepository;
        this.authUserService = authUserService;
        this.notificationService = notificationService;
    }

    // ---- Categories ----
    public List<ComplaintCategory> getAllCategories() {
        return categoryRepository.findByActiveTrueOrderByNameAsc();
    }

    public ComplaintCategory createCategory(ComplaintCategory cat) {
        if (categoryRepository.findByNameIgnoreCase(cat.getName().trim()).isPresent()) {
            throw new RuntimeException("Category already exists");
        }
        cat.setName(cat.getName().trim());
        cat.setActive(true);
        return categoryRepository.save(cat);
    }

    public void deleteCategory(Long id) {
        categoryRepository.deleteById(id);
    }

    // ---- Hostels & Rooms ----
    public List<Hostel> getAllHostels() {
        return hostelRepository.findAll();
    }

    public Hostel createHostel(Hostel hostel) {
        if (hostelRepository.findByCodeIgnoreCase(hostel.getCode().trim()).isPresent()) {
            throw new RuntimeException("Hostel code already exists");
        }
        hostel.setCode(hostel.getCode().trim().toUpperCase(Locale.ROOT));
        return hostelRepository.save(hostel);
    }

    public void deleteHostel(Long id) {
        hostelRepository.deleteById(id);
    }

    public List<Room> getRoomsByHostel(Long hostelId) {
        return hostelId != null ? roomRepository.findByHostelId(hostelId) : roomRepository.findAll();
    }

    public Room createRoom(Long hostelId, Room room) {
        Hostel h = hostelRepository.findById(hostelId)
                .orElseThrow(() -> new RuntimeException("Hostel not found"));
        room.setHostel(h);
        return roomRepository.save(room);
    }

    // ---- Announcements ----
    public List<Map<String, Object>> getAnnouncements() {
        return announcementRepository.findAllByOrderByPinnedDescCreatedAtDesc().stream()
                .map(this::toAnnouncementMap)
                .toList();
    }

    @Transactional
    public Map<String, Object> createAnnouncement(AnnouncementCreateDto dto) {
        User user = authUserService.getCurrentUser();
        Announcement a = new Announcement();
        a.setTitle(dto.getTitle().trim());
        a.setContent(dto.getContent().trim());
        a.setCategory(dto.getCategory() != null ? dto.getCategory().toUpperCase(Locale.ROOT) : "GENERAL");
        a.setTargetBlock(dto.getTargetBlock() != null && !dto.getTargetBlock().isBlank() ? dto.getTargetBlock() : "ALL");
        a.setPinned(Boolean.TRUE.equals(dto.getPinned()));
        a.setAuthor(user);
        Announcement saved = announcementRepository.save(a);

        notificationService.notifyRole(
                "STUDENT",
                "Hostel Announcement",
                saved.getTitle() + " (" + saved.getCategory() + ")",
                "ANNOUNCEMENT",
                saved.getId(),
                "ANNOUNCEMENT"
        );
        return toAnnouncementMap(saved);
    }

    public void deleteAnnouncement(Long id) {
        announcementRepository.deleteById(id);
    }

    private Map<String, Object> toAnnouncementMap(Announcement a) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", a.getId());
        m.put("title", a.getTitle());
        m.put("content", a.getContent());
        m.put("category", a.getCategory());
        m.put("targetBlock", a.getTargetBlock());
        m.put("pinned", a.getPinned());
        m.put("authorName", a.getAuthor() != null ? a.getAuthor().getName() : "Hostel Office");
        m.put("authorRole", a.getAuthor() != null ? a.getAuthor().getRole() : "WARDEN");
        m.put("createdAt", a.getCreatedAt());
        return m;
    }

    // ---- Hostel Service Requests ----
    @Transactional
    public Map<String, Object> createServiceRequest(ServiceRequestCreateDto dto) {
        User user = authUserService.getCurrentUser();
        HostelServiceRequest sr = new HostelServiceRequest();
        sr.setStudent(user);
        sr.setRequestType(dto.getRequestType().trim().toUpperCase(Locale.ROOT));
        sr.setTitle(dto.getTitle().trim());
        sr.setDescription(dto.getDescription().trim());
        sr.setHostelBlock(dto.getHostelBlock() != null && !dto.getHostelBlock().isBlank()
                ? dto.getHostelBlock() : user.getHostelBlock());
        sr.setRoomNumber(dto.getRoomNumber() != null && !dto.getRoomNumber().isBlank()
                ? dto.getRoomNumber() : user.getRoomNumber());
        sr.setRequestedDate(dto.getRequestedDate());
        sr.setStatus("PENDING");
        sr.setRequestCode("SR-" + Year.now().getValue() + "-" + (System.nanoTime() % 1000000));

        HostelServiceRequest saved = serviceRequestRepository.save(sr);
        saved.setRequestCode(String.format("SR-%d-%04d", Year.now().getValue(), saved.getId()));
        saved = serviceRequestRepository.save(saved);

        notificationService.notifyRole(
                "WARDEN",
                "New Hostel Service Request",
                user.getName() + " submitted " + saved.getRequestCode() + " (" + saved.getRequestType() + ")",
                "SERVICE",
                saved.getId(),
                "SERVICE_REQUEST"
        );

        return toServiceRequestMap(saved);
    }

    public List<Map<String, Object>> getServiceRequests() {
        User user = authUserService.getCurrentUser();
        String role = authUserService.normalizedRole(user);
        List<HostelServiceRequest> list = "STUDENT".equals(role)
                ? serviceRequestRepository.findByStudentIdOrderByCreatedAtDesc(user.getId())
                : serviceRequestRepository.findAllByOrderByCreatedAtDesc();
        return list.stream().map(this::toServiceRequestMap).toList();
    }

    @Transactional
    public Map<String, Object> decideServiceRequest(Long id, String status, String remarks) {
        User user = authUserService.getCurrentUser();
        String role = authUserService.normalizedRole(user);
        if (!"WARDEN".equals(role) && !"ADMIN".equals(role)) {
            throw new AccessDeniedException("Only Wardens or Administrators can review student requests.");
        }
        HostelServiceRequest sr = serviceRequestRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Service request not found"));

        sr.setStatus(status.toUpperCase(Locale.ROOT));
        sr.setWardenRemarks(remarks);
        sr.setReviewedBy(user);
        sr.setReviewedAt(LocalDateTime.now());
        HostelServiceRequest saved = serviceRequestRepository.save(sr);

        notificationService.createNotification(
                saved.getStudent().getId(),
                "Service Request " + saved.getStatus(),
                "Your request " + saved.getRequestCode() + " (" + saved.getTitle() + ") was "
                        + saved.getStatus().toLowerCase(Locale.ROOT)
                        + (remarks != null && !remarks.isBlank() ? ". Remarks: " + remarks : ""),
                "SERVICE",
                saved.getId(),
                "SERVICE_REQUEST"
        );

        return toServiceRequestMap(saved);
    }

    private Map<String, Object> toServiceRequestMap(HostelServiceRequest sr) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", sr.getId());
        m.put("requestCode", sr.getRequestCode());
        m.put("requestType", sr.getRequestType());
        m.put("title", sr.getTitle());
        m.put("description", sr.getDescription());
        m.put("hostelBlock", sr.getHostelBlock());
        m.put("roomNumber", sr.getRoomNumber());
        m.put("requestedDate", sr.getRequestedDate());
        m.put("status", sr.getStatus());
        m.put("wardenRemarks", sr.getWardenRemarks());
        m.put("studentId", sr.getStudent() != null ? sr.getStudent().getId() : null);
        m.put("studentName", sr.getStudent() != null ? sr.getStudent().getName() : null);
        m.put("studentCode", sr.getStudent() != null ? sr.getStudent().getStudentId() : null);
        m.put("reviewedByName", sr.getReviewedBy() != null ? sr.getReviewedBy().getName() : null);
        m.put("createdAt", sr.getCreatedAt());
        m.put("reviewedAt", sr.getReviewedAt());
        return m;
    }

    // ---- Staff List with active workload ----
    public List<Map<String, Object>> getStaffListWithWorkload() {
        return userRepository.findByRoleIgnoreCase("STAFF").stream()
                .map(u -> toWorkerMap(u, staffRepository.findByUserId(u.getId()).orElse(null)))
                .toList();
    }

    @Transactional
    public Map<String, Object> createStaffWorker(Map<String, String> body) {
        User current = authUserService.getCurrentUser();
        String role = authUserService.normalizedRole(current);
        if (!List.of("STAFF_MANAGER", "WARDEN", "ADMIN").contains(role)) {
            throw new AccessDeniedException("Only Staff Manager, Warden, or Admin can add maintenance workers.");
        }
        var created = authUserService.createManagedStaffWorker(
                body.get("name"),
                body.get("specialty"),
                body.get("phone"),
                body.get("employeeId"),
                body.get("shift"),
                body.get("email")
        );
        User worker = userRepository.findById(created.getId()).orElseThrow();
        return toWorkerMap(worker, staffRepository.findByUserId(worker.getId()).orElse(null));
    }

    @Transactional
    public Map<String, Object> toggleWorkerAvailability(Long userId) {
        User current = authUserService.getCurrentUser();
        String role = authUserService.normalizedRole(current);
        if (!List.of("STAFF_MANAGER", "WARDEN", "ADMIN").contains(role)) {
            throw new AccessDeniedException("Only Staff Manager, Warden, or Admin can update worker status.");
        }
        User worker = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("Worker not found"));
        Staff staff = staffRepository.findByUserId(userId).orElseGet(() -> {
            Staff s = new Staff();
            s.setUser(worker);
            s.setEmployeeCode(worker.getEmployeeId() != null ? worker.getEmployeeId() : "STF-" + worker.getId());
            s.setSpecialty(worker.getSpecialty() != null ? worker.getSpecialty() : "General Maintenance");
            s.setAvailable(true);
            return s;
        });
        boolean next = !Boolean.TRUE.equals(staff.getAvailable());
        staff.setAvailable(next);
        staffRepository.save(staff);
        return toWorkerMap(worker, staff);
    }

    @Transactional
    public Map<String, Object> updateStaffWorker(Long userId, Map<String, String> body) {
        User current = authUserService.getCurrentUser();
        String role = authUserService.normalizedRole(current);
        if (!List.of("STAFF_MANAGER", "WARDEN", "ADMIN").contains(role)) {
            throw new AccessDeniedException("Only Staff Manager, Warden, or Admin can update worker details.");
        }
        User worker = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("Worker not found"));

        if (body.containsKey("name") && body.get("name") != null && !body.get("name").isBlank()) {
            worker.setName(body.get("name").trim());
        }
        if (body.containsKey("phone")) {
            String phone = body.get("phone") != null ? body.get("phone").trim() : "";
            worker.setPhone(phone);
        }
        if (body.containsKey("specialty") && body.get("specialty") != null && !body.get("specialty").isBlank()) {
            worker.setSpecialty(body.get("specialty").trim());
        }
        if (body.containsKey("employeeId") && body.get("employeeId") != null && !body.get("employeeId").isBlank()) {
            worker.setEmployeeId(body.get("employeeId").trim());
        }
        userRepository.save(worker);

        Staff staff = staffRepository.findByUserId(userId).orElseGet(() -> {
            Staff s = new Staff();
            s.setUser(worker);
            s.setAvailable(true);
            return s;
        });
        if (worker.getEmployeeId() != null) staff.setEmployeeCode(worker.getEmployeeId());
        if (worker.getSpecialty() != null) staff.setSpecialty(worker.getSpecialty());
        if (body.containsKey("shift") && body.get("shift") != null && !body.get("shift").isBlank()) {
            staff.setShift(body.get("shift").trim().toUpperCase(Locale.ROOT));
        }
        staffRepository.save(staff);
        return toWorkerMap(worker, staff);
    }

    private Map<String, Object> toWorkerMap(User u, Staff staff) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", u.getId());
        m.put("name", u.getName());
        m.put("email", u.getEmail());
        m.put("phone", u.getPhone());
        m.put("hasPhone", u.getPhone() != null && !u.getPhone().isBlank());
        m.put("employeeId", u.getEmployeeId());
        m.put("specialty", u.getSpecialty() != null ? u.getSpecialty() : "General");
        m.put("active", u.getActive());
        m.put("available", staff != null ? Boolean.TRUE.equals(staff.getAvailable()) : Boolean.TRUE.equals(u.getActive()));
        m.put("shift", staff != null && staff.getShift() != null ? staff.getShift() : "DAY");
        long activeTasks = complaintRepository.countByAssignedStaffIdAndStatusIn(
                u.getId(), List.of("ASSIGNED", "IN_PROGRESS"));
        m.put("activeTasks", activeTasks);
        return m;
    }

    // ---- Role-aware Dashboard Summary & Analytics ----
    public Map<String, Object> getDashboardSummary() {
        User user = authUserService.getCurrentUser();
        String role = authUserService.normalizedRole(user);

        Map<String, Object> summary = new LinkedHashMap<>();
        summary.put("role", role);
        summary.put("unreadNotifications", notificationService.getUnreadCount(user.getId()));

        if ("STUDENT".equals(role)) {
            List<Complaint> myComplaints = complaintRepository.findByStudentIdOrderByCreatedAtDesc(user.getId());
            long total = myComplaints.size();
            long pending = myComplaints.stream().filter(c -> List.of("SUBMITTED", "PENDING", "ASSIGNED", "IN_PROGRESS").contains(c.getStatus())).count();
            long resolved = myComplaints.stream().filter(c -> "RESOLVED".equalsIgnoreCase(c.getStatus())).count();

            var myVeh = vehicleRequestRepository.findByStudentIdOrderByCreatedAtDesc(user.getId());
            long activeVeh = myVeh.stream().filter(v -> !List.of("COMPLETED", "REJECTED", "CANCELLED").contains(v.getStatus())).count();

            summary.put("totalComplaints", total);
            summary.put("pendingComplaints", pending);
            summary.put("resolvedComplaints", resolved);
            summary.put("totalVehicleRequests", myVeh.size());
            summary.put("activeVehicleRequests", activeVeh);
            var myLeaves = leaveApplicationRepository.findByStudentIdOrderByCreatedAtDesc(user.getId());
            summary.put("totalLeaveApplications", myLeaves.size());
            summary.put("pendingLeaveApplications", myLeaves.stream().filter(l -> "PENDING".equalsIgnoreCase(l.getStatus())).count());
            summary.put("approvedLeaveApplications", myLeaves.stream().filter(l -> "APPROVED".equalsIgnoreCase(l.getStatus())).count());
            summary.put("announcementsCount", announcementRepository.count());
            return summary;
        }

        if ("STAFF".equals(role)) {
            List<Complaint> assigned = complaintRepository.findByAssignedStaffIdOrderByCreatedAtDesc(user.getId());
            summary.put("assignedComplaints", assigned.size());
            summary.put("pendingTasks", assigned.stream().filter(c -> "ASSIGNED".equalsIgnoreCase(c.getStatus())).count());
            summary.put("inProgressTasks", assigned.stream().filter(c -> "IN_PROGRESS".equalsIgnoreCase(c.getStatus())).count());
            summary.put("resolvedTasks", assigned.stream().filter(c -> "RESOLVED".equalsIgnoreCase(c.getStatus())).count());
            return summary;
        }

        if ("STAFF_MANAGER".equals(role)) {
            List<Complaint> allComplaints = complaintRepository.findAllByOrderByCreatedAtDesc();
            List<User> workers = userRepository.findByRoleIgnoreCase("STAFF");
            long noPhoneCount = workers.stream()
                    .filter(w -> w.getPhone() == null || w.getPhone().isBlank())
                    .count();
            long availableCount = workers.stream()
                    .filter(w -> Boolean.TRUE.equals(w.getActive()))
                    .count();

            summary.put("totalComplaints", allComplaints.size());
            summary.put("pendingComplaints", allComplaints.stream().filter(c -> List.of("SUBMITTED", "PENDING").contains(c.getStatus())).count());
            summary.put("assignedComplaints", allComplaints.stream().filter(c -> "ASSIGNED".equalsIgnoreCase(c.getStatus())).count());
            summary.put("inProgressComplaints", allComplaints.stream().filter(c -> "IN_PROGRESS".equalsIgnoreCase(c.getStatus())).count());
            summary.put("resolvedComplaints", allComplaints.stream().filter(c -> "RESOLVED".equalsIgnoreCase(c.getStatus())).count());
            summary.put("rejectedComplaints", allComplaints.stream().filter(c -> "REJECTED".equalsIgnoreCase(c.getStatus())).count());
            summary.put("totalStaff", workers.size());
            summary.put("noPhoneStaff", noPhoneCount);
            summary.put("availableStaff", availableCount);
            summary.put("announcementsCount", announcementRepository.count());
            return summary;
        }

        // WARDEN or ADMIN
        List<Complaint> allComplaints = complaintRepository.findAllByOrderByCreatedAtDesc();
        summary.put("totalComplaints", allComplaints.size());
        summary.put("pendingComplaints", allComplaints.stream().filter(c -> List.of("SUBMITTED", "PENDING").contains(c.getStatus())).count());
        summary.put("assignedComplaints", allComplaints.stream().filter(c -> "ASSIGNED".equalsIgnoreCase(c.getStatus())).count());
        summary.put("inProgressComplaints", allComplaints.stream().filter(c -> "IN_PROGRESS".equalsIgnoreCase(c.getStatus())).count());
        summary.put("resolvedComplaints", allComplaints.stream().filter(c -> "RESOLVED".equalsIgnoreCase(c.getStatus())).count());
        summary.put("rejectedComplaints", allComplaints.stream().filter(c -> "REJECTED".equalsIgnoreCase(c.getStatus())).count());

        summary.put("pendingVehicleRequests", vehicleRequestRepository.countByStatusIgnoreCase("PENDING_APPROVAL"));
        summary.put("approvedVehicleRequests", vehicleRequestRepository.countByStatusIgnoreCase("APPROVED"));
        summary.put("assignedVehicleRequests", vehicleRequestRepository.countByStatusIgnoreCase("VEHICLE_ASSIGNED"));
        summary.put("completedVehicleRequests", vehicleRequestRepository.countByStatusIgnoreCase("COMPLETED"));
        summary.put("totalVehicleRequests", vehicleRequestRepository.count());

        summary.put("pendingServiceRequests", serviceRequestRepository.countByStatusIgnoreCase("PENDING"));
        summary.put("totalLeaveApplications", leaveApplicationRepository.count());
        summary.put("pendingLeaveApplications", leaveApplicationRepository.countByStatusIgnoreCase("PENDING"));
        summary.put("approvedLeaveApplications", leaveApplicationRepository.countByStatusIgnoreCase("APPROVED"));
        summary.put("announcementsCount", announcementRepository.count());

        summary.put("totalStudents", userRepository.countByRoleIgnoreCase("STUDENT") + userRepository.countByRoleIgnoreCase("CITIZEN"));
        summary.put("totalWardens", userRepository.countByRoleIgnoreCase("WARDEN"));
        summary.put("totalStaff", userRepository.countByRoleIgnoreCase("STAFF"));
        summary.put("totalVehicles", vehicleRepository.count());
        summary.put("availableVehicles", vehicleRepository.findByStatusIgnoreCase("AVAILABLE").size());

        // Analytics breakdowns
        Map<String, Long> byCategory = allComplaints.stream()
                .collect(Collectors.groupingBy(
                        c -> c.getCategoryName() != null ? c.getCategoryName() : "Other",
                        Collectors.counting()));
        Map<String, Long> byBlock = allComplaints.stream()
                .collect(Collectors.groupingBy(
                        c -> c.getHostelBlock() != null ? c.getHostelBlock() : "Unassigned",
                        Collectors.counting()));
        Map<String, Long> byStatus = allComplaints.stream()
                .collect(Collectors.groupingBy(Complaint::getStatus, Collectors.counting()));

        summary.put("complaintsByCategory", byCategory);
        summary.put("complaintsByBlock", byBlock);
        summary.put("complaintsByStatus", byStatus);

        return summary;
    }
}
