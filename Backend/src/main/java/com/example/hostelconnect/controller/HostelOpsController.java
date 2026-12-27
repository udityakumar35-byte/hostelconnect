package com.example.hostelconnect.controller;

import java.util.List;
import java.util.Map;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.example.hostelconnect.dto.AdminUserCreateRequest;
import com.example.hostelconnect.dto.AnnouncementCreateDto;
import com.example.hostelconnect.dto.HostelStudentDto;
import com.example.hostelconnect.dto.ServiceRequestCreateDto;
import com.example.hostelconnect.dto.UserResponse;
import com.example.hostelconnect.entity.ComplaintCategory;
import com.example.hostelconnect.entity.Hostel;
import com.example.hostelconnect.entity.Room;
import com.example.hostelconnect.service.AuthUserService;
import com.example.hostelconnect.service.HostelOpsService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api")
public class HostelOpsController {

    private final HostelOpsService hostelOpsService;
    private final AuthUserService authUserService;

    public HostelOpsController(
            HostelOpsService hostelOpsService,
            AuthUserService authUserService) {
        this.hostelOpsService = hostelOpsService;
        this.authUserService = authUserService;
    }

    // ---- Dashboard Summary & Analytics ----
    @GetMapping("/dashboard/summary")
    public Map<String, Object> getDashboardSummary() {
        return hostelOpsService.getDashboardSummary();
    }

    // ---- Categories ----
    @GetMapping("/categories")
    public List<ComplaintCategory> getCategories() {
        return hostelOpsService.getAllCategories();
    }

    @PostMapping("/categories")
    public ComplaintCategory createCategory(@Valid @RequestBody ComplaintCategory category) {
        return hostelOpsService.createCategory(category);
    }

    @DeleteMapping("/categories/{id}")
    public Map<String, String> deleteCategory(@PathVariable Long id) {
        hostelOpsService.deleteCategory(id);
        return Map.of("message", "Category deleted");
    }

    // ---- Hostels & Rooms ----
    @GetMapping("/hostels")
    public List<Hostel> getHostels() {
        return hostelOpsService.getAllHostels();
    }

    @PostMapping("/hostels")
    public Hostel createHostel(@Valid @RequestBody Hostel hostel) {
        return hostelOpsService.createHostel(hostel);
    }

    @DeleteMapping("/hostels/{id}")
    public Map<String, String> deleteHostel(@PathVariable Long id) {
        hostelOpsService.deleteHostel(id);
        return Map.of("message", "Hostel deleted");
    }

    @GetMapping("/rooms")
    public List<Room> getRooms(@RequestParam(required = false) Long hostelId) {
        return hostelOpsService.getRoomsByHostel(hostelId);
    }

    @PostMapping("/hostels/{hostelId}/rooms")
    public Room createRoom(@PathVariable Long hostelId, @RequestBody Room room) {
        return hostelOpsService.createRoom(hostelId, room);
    }

    // ---- Announcements ----
    @GetMapping("/announcements")
    public List<Map<String, Object>> getAnnouncements() {
        return hostelOpsService.getAnnouncements();
    }

    @PostMapping("/announcements")
    public Map<String, Object> createAnnouncement(@Valid @RequestBody AnnouncementCreateDto dto) {
        return hostelOpsService.createAnnouncement(dto);
    }

    @DeleteMapping("/announcements/{id}")
    public Map<String, String> deleteAnnouncement(@PathVariable Long id) {
        hostelOpsService.deleteAnnouncement(id);
        return Map.of("message", "Announcement deleted");
    }

    // ---- Hostel Service Requests ----
    @PostMapping("/service-requests")
    public Map<String, Object> createServiceRequest(@Valid @RequestBody ServiceRequestCreateDto dto) {
        return hostelOpsService.createServiceRequest(dto);
    }

    @GetMapping("/service-requests")
    public List<Map<String, Object>> getServiceRequests() {
        return hostelOpsService.getServiceRequests();
    }

    @PutMapping("/service-requests/{id}/approve")
    public Map<String, Object> approveServiceRequest(
            @PathVariable Long id,
            @RequestBody(required = false) Map<String, String> body) {
        String remarks = body != null ? body.get("remarks") : null;
        return hostelOpsService.decideServiceRequest(id, "APPROVED", remarks);
    }

    @PutMapping("/service-requests/{id}/reject")
    public Map<String, Object> rejectServiceRequest(
            @PathVariable Long id,
            @RequestBody(required = false) Map<String, String> body) {
        String remarks = body != null ? body.get("remarks") : null;
        return hostelOpsService.decideServiceRequest(id, "REJECTED", remarks);
    }

    // ---- Hostel Student Directory & Warden Registration (Warden & Admin) ----
    @GetMapping({"/warden/students", "/admin/students"})
    @PreAuthorize("hasAnyRole('WARDEN','ADMIN')")
    public List<HostelStudentDto> getAllHostelStudents(
            @RequestParam(required = false) String hostelBlock,
            @RequestParam(required = false) String search) {
        return authUserService.getAllHostelStudents(hostelBlock, search);
    }

    @PostMapping({"/warden/students", "/admin/students"})
    @PreAuthorize("hasAnyRole('WARDEN','ADMIN')")
    public HostelStudentDto registerHostelStudent(@Valid @RequestBody AdminUserCreateRequest request) {
        return authUserService.registerHostelStudent(request);
    }

    @PutMapping({"/warden/students/{id}", "/admin/students/{id}"})
    @PreAuthorize("hasAnyRole('WARDEN','ADMIN')")
    public HostelStudentDto updateHostelStudent(
            @PathVariable Long id,
            @RequestBody AdminUserCreateRequest request) {
        return authUserService.updateHostelStudent(id, request);
    }

    // ---- Staff Directory (Warden, Staff Manager & Admin) ----
    @GetMapping("/warden/staff")
    @PreAuthorize("hasAnyRole('WARDEN','ADMIN','STAFF_MANAGER')")
    public List<Map<String, Object>> getStaffForWarden() {
        return hostelOpsService.getStaffListWithWorkload();
    }

    // ---- Staff Manager Worker Roster ----
    @GetMapping("/staff-manager/workers")
    @PreAuthorize("hasAnyRole('STAFF_MANAGER','WARDEN','ADMIN')")
    public List<Map<String, Object>> getStaffRoster() {
        return hostelOpsService.getStaffListWithWorkload();
    }

    @PostMapping("/staff-manager/workers")
    @PreAuthorize("hasAnyRole('STAFF_MANAGER','WARDEN','ADMIN')")
    public Map<String, Object> createWorker(@RequestBody Map<String, String> body) {
        return hostelOpsService.createStaffWorker(body);
    }

    @PutMapping("/staff-manager/workers/{userId}/availability")
    @PreAuthorize("hasAnyRole('STAFF_MANAGER','WARDEN','ADMIN')")
    public Map<String, Object> toggleWorkerAvailability(@PathVariable Long userId) {
        return hostelOpsService.toggleWorkerAvailability(userId);
    }

    @PutMapping("/staff-manager/workers/{userId}")
    @PreAuthorize("hasAnyRole('STAFF_MANAGER','WARDEN','ADMIN')")
    public Map<String, Object> updateWorker(
            @PathVariable Long userId,
            @RequestBody Map<String, String> body) {
        return hostelOpsService.updateStaffWorker(userId, body);
    }

    // ---- Admin User & Warden Management ----
    @GetMapping("/admin/users")
    public List<UserResponse> getAdminUsers(@RequestParam(required = false) String role) {
        return authUserService.getUsersByRole(role);
    }

    @PostMapping("/admin/users")
    public UserResponse createAdminUser(@Valid @RequestBody AdminUserCreateRequest request) {
        return authUserService.adminCreateUser(request);
    }

    @GetMapping("/admin/wardens")
    public List<UserResponse> getAdminWardens() {
        return authUserService.getUsersByRole("WARDEN");
    }

    @PostMapping("/admin/wardens")
    public UserResponse createAdminWarden(@Valid @RequestBody AdminUserCreateRequest request) {
        request.setRole("WARDEN");
        return authUserService.adminCreateUser(request);
    }

    @PutMapping("/admin/users/{id}")
    public UserResponse updateAdminUser(@PathVariable Long id, @RequestBody AdminUserCreateRequest request) {
        return authUserService.adminUpdateUser(id, request);
    }

    @DeleteMapping("/admin/users/{id}")
    public Map<String, String> deleteAdminUser(@PathVariable Long id) {
        authUserService.deleteUser(id);
        return Map.of("message", "User deleted successfully");
    }
}
