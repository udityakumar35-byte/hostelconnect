package com.example.hostelconnect;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;

import com.example.hostelconnect.dto.AdminUserCreateRequest;
import com.example.hostelconnect.dto.AuthRegisterRequest;
import com.example.hostelconnect.dto.ChangePasswordRequest;
import com.example.hostelconnect.dto.ComplaintAssignRequest;
import com.example.hostelconnect.dto.ComplaintCreateRequest;
import com.example.hostelconnect.dto.ComplaintDto;
import com.example.hostelconnect.dto.ComplaintStatusUpdateRequest;
import com.example.hostelconnect.dto.VehicleAssignDto;
import com.example.hostelconnect.dto.VehicleDecisionDto;
import com.example.hostelconnect.dto.VehicleRequestCreateDto;
import com.example.hostelconnect.dto.VehicleRequestDto;
import com.example.hostelconnect.entity.Complaint;
import com.example.hostelconnect.entity.ComplaintCategory;
import com.example.hostelconnect.entity.Hostel;
import com.example.hostelconnect.entity.User;
import com.example.hostelconnect.entity.Vehicle;
import com.example.hostelconnect.entity.VehicleAssignment;
import com.example.hostelconnect.entity.VehicleRequest;
import com.example.hostelconnect.repository.ComplaintAssignmentRepository;
import com.example.hostelconnect.repository.ComplaintCategoryRepository;
import com.example.hostelconnect.repository.ComplaintRepository;
import com.example.hostelconnect.repository.ComplaintStatusHistoryRepository;
import com.example.hostelconnect.repository.HostelRepository;
import com.example.hostelconnect.repository.StaffRepository;
import com.example.hostelconnect.repository.StudentRepository;
import com.example.hostelconnect.repository.UserRepository;
import com.example.hostelconnect.repository.VehicleAssignmentRepository;
import com.example.hostelconnect.repository.VehicleRepository;
import com.example.hostelconnect.repository.VehicleRequestRepository;
import com.example.hostelconnect.repository.WardenRepository;
import com.example.hostelconnect.service.AuthUserService;
import com.example.hostelconnect.service.ComplaintService;
import com.example.hostelconnect.service.JwtService;
import com.example.hostelconnect.service.NotificationService;
import com.example.hostelconnect.service.VehicleRequestService;
import com.example.hostelconnect.service.VehicleService;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

@ExtendWith(MockitoExtension.class)
class HostelConnectServiceTest {

    @Mock private ComplaintRepository complaintRepository;
    @Mock private ComplaintCategoryRepository categoryRepository;
    @Mock private HostelRepository hostelRepository;
    @Mock private ComplaintAssignmentRepository assignmentRepository;
    @Mock private ComplaintStatusHistoryRepository historyRepository;
    @Mock private UserRepository userRepository;
    @Mock private AuthUserService authUserService;
    @Mock private NotificationService notificationService;

    @Mock private VehicleRequestRepository vehicleRequestRepository;
    @Mock private VehicleRepository vehicleRepository;
    @Mock private VehicleAssignmentRepository vehicleAssignmentRepository;
    @Mock private VehicleService vehicleService;

    private ComplaintService complaintService;
    private VehicleRequestService vehicleRequestService;

    private User student;
    private User warden;
    private User staff;
    private User admin;

    @BeforeEach
    void setup() {
        complaintService = new ComplaintService(
                complaintRepository, categoryRepository, hostelRepository,
                assignmentRepository, historyRepository, userRepository,
                authUserService, notificationService
        );
        vehicleRequestService = new VehicleRequestService(
                vehicleRequestRepository, vehicleRepository, vehicleAssignmentRepository,
                vehicleService, authUserService, notificationService
        );

        student = new User();
        student.setId(1L);
        student.setName("Aarav Mehta");
        student.setEmail("student@hostelconnect.edu");
        student.setRole("STUDENT");
        student.setStudentId("2026CS1042");
        student.setHostelBlock("Block A");
        student.setRoomNumber("104");

        warden = new User();
        warden.setId(2L);
        warden.setName("Dr. Rajesh Sharma");
        warden.setRole("WARDEN");

        staff = new User();
        staff.setId(3L);
        staff.setName("Ramesh Verma");
        staff.setRole("STAFF");
        staff.setSpecialty("Electricity");

        admin = new User();
        admin.setId(4L);
        admin.setName("System Admin");
        admin.setRole("ADMIN");
    }

    @Test
    void complaintLifecycle_createAssignAndResolve() {
        when(authUserService.getCurrentUser()).thenReturn(student);
        when(authUserService.normalizedRole(student)).thenReturn("STUDENT");

        ComplaintCategory cat = new ComplaintCategory("Electricity", "Electrical issues", 12);
        cat.setId(1L);
        when(categoryRepository.findByNameIgnoreCase("Electricity")).thenReturn(Optional.of(cat));
        when(hostelRepository.findByNameIgnoreCase("Block A")).thenReturn(Optional.empty());
        when(hostelRepository.findByCodeIgnoreCase("Block A")).thenReturn(Optional.empty());
        when(complaintRepository.save(any(Complaint.class))).thenAnswer(inv -> {
            Complaint c = inv.getArgument(0);
            if (c.getId() == null) c.setId(10L);
            return c;
        });

        ComplaintCreateRequest createReq = new ComplaintCreateRequest();
        createReq.setTitle("Fan not working");
        createReq.setDescription("Ceiling fan stopped spinning");
        createReq.setCategory("Electricity");
        createReq.setHostelBlock("Block A");
        createReq.setRoomNumber("104");
        createReq.setPriority("HIGH");

        ComplaintDto created = complaintService.createComplaint(createReq);
        assertEquals("PENDING", created.getStatus());
        assertEquals("Electricity", created.getCategoryName());

        // Warden assigns to staff
        when(authUserService.getCurrentUser()).thenReturn(warden);
        when(authUserService.normalizedRole(warden)).thenReturn("WARDEN");
        Complaint entity = new Complaint();
        entity.setId(10L);
        entity.setComplaintCode("CMP-2026-0010");
        entity.setTitle("Fan not working");
        entity.setStatus("PENDING");
        entity.setStudent(student);
        when(complaintRepository.findById(10L)).thenReturn(Optional.of(entity));
        when(userRepository.findById(3L)).thenReturn(Optional.of(staff));

        ComplaintAssignRequest assignReq = new ComplaintAssignRequest();
        assignReq.setStaffId(3L);
        assignReq.setRemarks("Check capacitor");
        ComplaintDto assigned = complaintService.assignStaff(10L, assignReq);
        assertEquals("ASSIGNED", assigned.getStatus());
        assertEquals("Ramesh Verma", assigned.getAssignedStaffName());

        // Staff updates to RESOLVED
        when(authUserService.getCurrentUser()).thenReturn(staff);
        when(authUserService.normalizedRole(staff)).thenReturn("STAFF");
        ComplaintStatusUpdateRequest statusReq = new ComplaintStatusUpdateRequest();
        statusReq.setStatus("RESOLVED");
        statusReq.setResolutionNotes("Replaced fan capacitor");
        ComplaintDto resolved = complaintService.updateStatus(10L, statusReq);
        assertEquals("RESOLVED", resolved.getStatus());
        assertEquals("Replaced fan capacitor", resolved.getResolutionNotes());
    }

    @Test
    void vehicleRequest_enforcesApprovalCapacityAndOverlapRules() {
        // Student submits vehicle request
        when(authUserService.getCurrentUser()).thenReturn(student);
        when(authUserService.normalizedRole(student)).thenReturn("STUDENT");
        when(vehicleRequestRepository.save(any(VehicleRequest.class))).thenAnswer(inv -> {
            VehicleRequest vr = inv.getArgument(0);
            if (vr.getId() == null) vr.setId(5L);
            return vr;
        });

        VehicleRequestCreateDto createDto = new VehicleRequestCreateDto();
        createDto.setPurpose("Hospital visit");
        createDto.setPickupLocation("Block A Gate");
        createDto.setDestination("City Hospital");
        createDto.setRequiredDate(LocalDate.of(2026, 12, 1));
        createDto.setRequiredTime(LocalTime.of(10, 0));
        createDto.setPassengerCount(8);

        VehicleRequestDto created = vehicleRequestService.createRequest(createDto);
        assertEquals("PENDING_APPROVAL", created.getStatus());
        assertEquals("Aarav Mehta", created.getStudentName());

        // Admin cannot assign before Warden approval
        VehicleRequest vrEntity = new VehicleRequest();
        vrEntity.setId(5L);
        vrEntity.setRequestCode("VR-2026-0005");
        vrEntity.setStudent(student);
        vrEntity.setStudentName("Aarav Mehta");
        vrEntity.setPurpose("Hospital visit");
        vrEntity.setRequiredDate(LocalDate.of(2026, 12, 1));
        vrEntity.setRequiredTime(LocalTime.of(10, 0));
        vrEntity.setEstimatedEndTime(LocalTime.of(12, 0));
        vrEntity.setPassengerCount(8);
        vrEntity.setStatus("PENDING_APPROVAL");

        when(authUserService.getCurrentUser()).thenReturn(admin);
        when(authUserService.normalizedRole(admin)).thenReturn("ADMIN");
        when(vehicleRequestRepository.findById(5L)).thenReturn(Optional.of(vrEntity));

        VehicleAssignDto assignDto = new VehicleAssignDto();
        assignDto.setVehicleId(1L);
        assertThrows(RuntimeException.class, () -> vehicleRequestService.assignVehicle(5L, assignDto));

        // Warden cannot assign vehicles (Admin only)
        when(authUserService.getCurrentUser()).thenReturn(warden);
        when(authUserService.normalizedRole(warden)).thenReturn("WARDEN");
        assertThrows(AccessDeniedException.class, () -> vehicleRequestService.assignVehicle(5L, assignDto));

        // Warden approves & forwards
        VehicleDecisionDto approveDto = new VehicleDecisionDto();
        approveDto.setRemarks("Approved for hospital visit");
        VehicleRequestDto approved = vehicleRequestService.approveRequest(5L, approveDto);
        assertEquals("APPROVED", approved.getStatus());

        // Admin capacity check fails for 6-seater when 8 passengers requested
        when(authUserService.getCurrentUser()).thenReturn(admin);
        when(authUserService.normalizedRole(admin)).thenReturn("ADMIN");

        Vehicle smallVan = new Vehicle();
        smallVan.setId(1L);
        smallVan.setRegistrationNumber("MH-12-HC-1010");
        smallVan.setVehicleType("VAN");
        smallVan.setSeatingCapacity(6);
        smallVan.setDriverName("Mahesh");
        smallVan.setDriverPhone("9999999999");
        smallVan.setStatus("AVAILABLE");
        when(vehicleRepository.findById(1L)).thenReturn(Optional.of(smallVan));

        assertThrows(RuntimeException.class, () -> vehicleRequestService.assignVehicle(5L, assignDto));

        // Admin overlap check fails if vehicle already booked
        Vehicle miniBus = new Vehicle();
        miniBus.setId(2L);
        miniBus.setRegistrationNumber("MH-12-HC-2020");
        miniBus.setVehicleType("MINI_BUS");
        miniBus.setSeatingCapacity(15);
        miniBus.setDriverName("Kiran");
        miniBus.setDriverPhone("8888888888");
        miniBus.setStatus("AVAILABLE");
        when(vehicleRepository.findById(2L)).thenReturn(Optional.of(miniBus));
        when(vehicleService.hasOverlappingBooking(2L, vrEntity.getRequiredDate(), vrEntity.getRequiredTime(), vrEntity.getEstimatedEndTime()))
                .thenReturn(true);

        VehicleAssignDto busAssign = new VehicleAssignDto();
        busAssign.setVehicleId(2L);
        assertThrows(RuntimeException.class, () -> vehicleRequestService.assignVehicle(5L, busAssign));

        // Admin assignment succeeds when no overlap & sufficient capacity
        when(vehicleService.hasOverlappingBooking(2L, vrEntity.getRequiredDate(), vrEntity.getRequiredTime(), vrEntity.getEstimatedEndTime()))
                .thenReturn(false);
        VehicleRequestDto assigned = vehicleRequestService.assignVehicle(5L, busAssign);
        assertEquals("VEHICLE_ASSIGNED", assigned.getStatus());
        assertEquals("MH-12-HC-2020", assigned.getAssignedVehicleRegNo());
        verify(vehicleAssignmentRepository).save(any());

        // Admin marks completed
        when(vehicleAssignmentRepository.findByVehicleRequestId(5L)).thenReturn(List.of());
        VehicleRequestDto completed = vehicleRequestService.completeRequest(5L);
        assertEquals("COMPLETED", completed.getStatus());
        verify(notificationService, org.mockito.Mockito.atLeastOnce())
                .createNotification(anyLong(), anyString(), anyString(), anyString(), anyLong(), anyString());
    }

    @Test
    void vehicleService_detectsOverlappingTimeSlots() {
        VehicleService realVehicleService = new VehicleService(vehicleRepository, vehicleAssignmentRepository);
        LocalDate date = LocalDate.of(2026, 12, 5);
        VehicleAssignment existing = new VehicleAssignment();
        existing.setTripDate(date);
        existing.setStartTime(LocalTime.of(10, 0));
        existing.setEndTime(LocalTime.of(12, 0));
        existing.setStatus("ACTIVE");

        when(vehicleAssignmentRepository.findByVehicleIdAndTripDateAndStatus(1L, date, "ACTIVE"))
                .thenReturn(List.of(existing));

        assertTrue(realVehicleService.hasOverlappingBooking(1L, date, LocalTime.of(11, 0), LocalTime.of(13, 0)));
        assertFalse(realVehicleService.hasOverlappingBooking(1L, date, LocalTime.of(12, 0), LocalTime.of(14, 0)));
    }

    @Test
    void jwtService_generatesAndValidatesToken() {
        JwtService jwtService = new JwtService();
        String token = jwtService.generateToken("student@hostelconnect.edu", "STUDENT");
        assertTrue(jwtService.isTokenValid(token));
        assertEquals("student@hostelconnect.edu", jwtService.extractEmail(token));
        assertEquals("STUDENT", jwtService.extractRole(token));
    }

    @Test
    void staffManager_assignsAndResolvesForNoPhoneStaff() {
        User staffManager = new User();
        staffManager.setId(5L);
        staffManager.setName("Vikram Chauhan");
        staffManager.setRole("STAFF_MANAGER");

        User noPhoneCleaner = new User();
        noPhoneCleaner.setId(6L);
        noPhoneCleaner.setName("Kailash Yadav");
        noPhoneCleaner.setRole("STAFF");
        noPhoneCleaner.setPhone("");
        noPhoneCleaner.setSpecialty("Cleaning & Housekeeping");

        Complaint complaint = new Complaint();
        complaint.setId(22L);
        complaint.setComplaintCode("CMP-2026-0022");
        complaint.setTitle("Corridor needs cleaning");
        complaint.setHostelBlock("Takshila Hostel");
        complaint.setRoomNumber("104");
        complaint.setStatus("PENDING");
        complaint.setStudent(student);

        when(authUserService.getCurrentUser()).thenReturn(staffManager);
        when(authUserService.normalizedRole(staffManager)).thenReturn("STAFF_MANAGER");
        when(complaintRepository.findById(22L)).thenReturn(Optional.of(complaint));
        when(userRepository.findById(6L)).thenReturn(Optional.of(noPhoneCleaner));
        when(complaintRepository.save(any(Complaint.class))).thenAnswer(inv -> inv.getArgument(0));

        ComplaintAssignRequest assignReq = new ComplaintAssignRequest();
        assignReq.setStaffId(6L);
        assignReq.setRemarks("Dispatched cleaner on duty");
        ComplaintDto assigned = complaintService.assignStaff(22L, assignReq);
        assertEquals("ASSIGNED", assigned.getStatus());
        assertEquals("Kailash Yadav", assigned.getAssignedStaffName());

        ComplaintStatusUpdateRequest statusReq = new ComplaintStatusUpdateRequest();
        statusReq.setStatus("RESOLVED");
        statusReq.setResolutionNotes("Floor cleaned and sanitized by Kailash Yadav");
        ComplaintDto resolved = complaintService.updateStatus(22L, statusReq);
        assertEquals("RESOLVED", resolved.getStatus());
        assertEquals("Floor cleaned and sanitized by Kailash Yadav", resolved.getResolutionNotes());
    }

    @Test
    void authUserService_changePasswordValidatesCurrentAndEncodesNew() {
        StudentRepository studentRepo = org.mockito.Mockito.mock(StudentRepository.class);
        WardenRepository wardenRepo = org.mockito.Mockito.mock(WardenRepository.class);
        StaffRepository staffRepo = org.mockito.Mockito.mock(StaffRepository.class);
        PasswordEncoder encoder = new BCryptPasswordEncoder();
        JwtService jwtService = new JwtService();

        AuthUserService realAuthService = new AuthUserService(
                userRepository, studentRepo, wardenRepo, staffRepo, hostelRepository, encoder, jwtService
        );

        User current = new User();
        current.setId(9L);
        current.setEmail("student@hostelconnect.edu");
        current.setPassword(encoder.encode("Student@123"));
        current.setRole("STUDENT");

        org.springframework.security.core.context.SecurityContextHolder.getContext().setAuthentication(
                new org.springframework.security.authentication.UsernamePasswordAuthenticationToken(
                        current.getEmail(), null, List.of()
                )
        );
        when(userRepository.findByEmail(current.getEmail())).thenReturn(Optional.of(current));

        ChangePasswordRequest wrongReq = new ChangePasswordRequest();
        wrongReq.setCurrentPassword("Wrong@123");
        wrongReq.setNewPassword("NewPass@123");
        assertThrows(RuntimeException.class, () -> realAuthService.changePassword(wrongReq));

        ChangePasswordRequest validReq = new ChangePasswordRequest();
        validReq.setCurrentPassword("Student@123");
        validReq.setNewPassword("NewPass@123");
        realAuthService.changePassword(validReq);

        assertTrue(encoder.matches("NewPass@123", current.getPassword()));
        verify(userRepository).save(current);
        org.springframework.security.core.context.SecurityContextHolder.clearContext();
    }

    @Test
    void authUserService_adminCreateWardenLinksHostelAndGeneratesEmployeeId() {
        StudentRepository studentRepo = org.mockito.Mockito.mock(StudentRepository.class);
        WardenRepository wardenRepo = org.mockito.Mockito.mock(WardenRepository.class);
        StaffRepository staffRepo = org.mockito.Mockito.mock(StaffRepository.class);
        PasswordEncoder encoder = new BCryptPasswordEncoder();
        JwtService jwtService = new JwtService();

        AuthUserService realAuthService = new AuthUserService(
                userRepository, studentRepo, wardenRepo, staffRepo, hostelRepository, encoder, jwtService
        );

        Hostel hostel = new Hostel();
        hostel.setId(3L);
        hostel.setName("Nalanda Hostel");

        when(userRepository.findByEmail("warden.nalanda@hostelconnect.edu")).thenReturn(Optional.empty());
        when(userRepository.save(any(User.class))).thenAnswer(inv -> {
            User u = inv.getArgument(0);
            if (u.getId() == null) u.setId(25L);
            return u;
        });
        when(wardenRepo.findByUserId(25L)).thenReturn(Optional.empty());
        when(hostelRepository.findByNameIgnoreCase("Nalanda Hostel")).thenReturn(Optional.of(hostel));

        AdminUserCreateRequest req = new AdminUserCreateRequest();
        req.setName("Dr. Kavita Joshi");
        req.setEmail("warden.nalanda@hostelconnect.edu");
        req.setPhone("9899001122");
        req.setPassword("Warden@123");
        req.setRole("WARDEN");
        req.setEmployeeId("");
        req.setHostelBlock("Nalanda Hostel");

        var created = realAuthService.adminCreateUser(req);
        assertEquals("WARDEN", created.getRole());
        assertEquals("WRD-125", created.getEmployeeId());
        assertEquals("Nalanda Hostel", created.getHostelBlock());
        verify(wardenRepo).save(any());
        verify(hostelRepository).save(hostel);
        assertEquals("Dr. Kavita Joshi", hostel.getWardenName());
    }

    @Test
    void authUserService_blocksStudentSelfSignupAndAllowsWardenRegistration() {
        StudentRepository studentRepo = org.mockito.Mockito.mock(StudentRepository.class);
        WardenRepository wardenRepo = org.mockito.Mockito.mock(WardenRepository.class);
        StaffRepository staffRepo = org.mockito.Mockito.mock(StaffRepository.class);
        PasswordEncoder encoder = new BCryptPasswordEncoder();
        JwtService jwtService = new JwtService();

        AuthUserService realAuthService = new AuthUserService(
                userRepository, studentRepo, wardenRepo, staffRepo, hostelRepository, encoder, jwtService
        );

        // Outsider / Student cannot call registerStudent
        org.springframework.security.core.context.SecurityContextHolder.getContext().setAuthentication(
                new org.springframework.security.authentication.UsernamePasswordAuthenticationToken(
                        student.getEmail(), null, List.of()
                )
        );
        when(userRepository.findByEmail(student.getEmail())).thenReturn(Optional.of(student));
        AuthRegisterRequest selfReq = new AuthRegisterRequest();
        selfReq.setName("Outsider Friend");
        selfReq.setEmail("outsider@othercollege.edu");
        selfReq.setPassword("Pass@123");
        assertThrows(AccessDeniedException.class, () -> realAuthService.registerStudent(selfReq));

        // Warden can register student for any hostel
        warden.setEmail("warden@hostelconnect.edu");
        org.springframework.security.core.context.SecurityContextHolder.getContext().setAuthentication(
                new org.springframework.security.authentication.UsernamePasswordAuthenticationToken(
                        warden.getEmail(), null, List.of()
                )
        );
        when(userRepository.findByEmail(warden.getEmail())).thenReturn(Optional.of(warden));
        when(userRepository.findByEmail("rahul.sistec@hostelconnect.edu")).thenReturn(Optional.empty());
        when(userRepository.save(any(User.class))).thenAnswer(inv -> {
            User u = inv.getArgument(0);
            if (u.getId() == null) u.setId(40L);
            return u;
        });
        when(studentRepo.findByUserId(40L)).thenReturn(Optional.empty());

        Hostel h = new Hostel();
        h.setId(1L);
        h.setName("Takshila Hostel");
        when(hostelRepository.findByNameIgnoreCase("Takshila Hostel")).thenReturn(Optional.of(h));

        AdminUserCreateRequest regReq = new AdminUserCreateRequest();
        regReq.setName("Rahul Verma");
        regReq.setEmail("rahul.sistec@hostelconnect.edu");
        regReq.setPhone("9893001122");
        regReq.setStudentId("0187CS241015");
        regReq.setHostelBlock("Takshila Hostel");
        regReq.setRoomNumber("205");
        regReq.setCourse("B.Tech CSE");
        regReq.setAcademicYear("2nd Year");
        regReq.setGuardianPhone("9893001199");

        var createdStudent = realAuthService.registerHostelStudent(regReq);
        assertEquals("Rahul Verma", createdStudent.getName());
        assertEquals("0187CS241015", createdStudent.getStudentId());
        assertEquals("Takshila Hostel", createdStudent.getHostelBlock());
        assertEquals("B.Tech CSE", createdStudent.getBranch());
        verify(studentRepo).save(any());

        // Warden & Admin can list all hostel students
        when(userRepository.findByRoleIgnoreCase("STUDENT")).thenReturn(List.of(student));
        when(userRepository.findByRoleIgnoreCase("CITIZEN")).thenReturn(List.of());
        var list = realAuthService.getAllHostelStudents("ALL", "");
        assertEquals(1, list.size());
        assertEquals("Aarav Mehta", list.get(0).getName());

        org.springframework.security.core.context.SecurityContextHolder.clearContext();
    }

    @Test
    void hostelOpsService_updatesWorkerPhoneAndSpecialty() {
        var hostelServiceRequestRepo = org.mockito.Mockito.mock(com.example.hostelconnect.repository.HostelServiceRequestRepository.class);
        var announcementRepo = org.mockito.Mockito.mock(com.example.hostelconnect.repository.AnnouncementRepository.class);
        var roomRepo = org.mockito.Mockito.mock(com.example.hostelconnect.repository.RoomRepository.class);
        var staffRepo = org.mockito.Mockito.mock(StaffRepository.class);

        var opsService = new com.example.hostelconnect.service.HostelOpsService(
                hostelRepository,
                roomRepo,
                categoryRepository,
                announcementRepo,
                hostelServiceRequestRepo,
                complaintRepository,
                vehicleRepository,
                vehicleRequestRepository,
                org.mockito.Mockito.mock(com.example.hostelconnect.repository.LeaveApplicationRepository.class),
                userRepository,
                staffRepo,
                authUserService,
                notificationService
        );

        User manager = new User();
        manager.setId(99L);
        manager.setRole("STAFF_MANAGER");
        when(authUserService.getCurrentUser()).thenReturn(manager);
        when(authUserService.normalizedRole(manager)).thenReturn("STAFF_MANAGER");

        User worker = new User();
        worker.setId(50L);
        worker.setName("Raju Nishad");
        worker.setRole("STAFF");
        worker.setSpecialty("Plumbing");
        worker.setPhone("");
        when(userRepository.findById(50L)).thenReturn(Optional.of(worker));

        var staffEntity = new com.example.hostelconnect.entity.Staff();
        staffEntity.setUser(worker);
        staffEntity.setAvailable(true);
        when(staffRepo.findByUserId(50L)).thenReturn(Optional.of(staffEntity));
        when(complaintRepository.countByAssignedStaffIdAndStatusIn(anyLong(), any())).thenReturn(0L);

        var updated = opsService.updateStaffWorker(50L, java.util.Map.of(
                "phone", "9893012345",
                "specialty", "Plumbing & Water Supply",
                "shift", "DAY"
        ));

        assertEquals("9893012345", updated.get("phone"));
        assertEquals(true, updated.get("hasPhone"));
        assertEquals("Plumbing & Water Supply", updated.get("specialty"));
        verify(userRepository).save(worker);
        verify(staffRepo).save(staffEntity);
    }
}
