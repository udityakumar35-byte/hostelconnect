package com.example.hostelconnect;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;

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
import com.example.hostelconnect.service.AuthUserService;
import com.example.hostelconnect.service.LeaveApplicationService;
import com.example.hostelconnect.service.NotificationService;

@ExtendWith(MockitoExtension.class)
class LeaveManagementServiceTest {

    @Mock
    private LeaveApplicationRepository leaveRepository;
    @Mock
    private StudentRepository studentRepository;
    @Mock
    private AuthUserService authUserService;
    @Mock
    private NotificationService notificationService;

    private LeaveApplicationService leaveService;

    private User studentUser;
    private Student studentProfile;
    private User wardenUser;
    private User adminUser;
    private User securityStaff;

    @BeforeEach
    void setup() {
        leaveService = new LeaveApplicationService(
                leaveRepository, studentRepository, authUserService, notificationService);

        studentUser = new User();
        studentUser.setId(1L);
        studentUser.setName("Aarav Mehta");
        studentUser.setRole("STUDENT");
        studentUser.setStudentId("0187CS231042");
        studentUser.setHostelBlock("Takshila Hostel");
        studentUser.setRoomNumber("104");
        studentUser.setPhone("9822200301");

        studentProfile = new Student();
        studentProfile.setId(11L);
        studentProfile.setUser(studentUser);
        studentProfile.setStudentCode("0187CS231042");
        studentProfile.setCourse("B.Tech Computer Science");
        studentProfile.setHostelBlock("Takshila Hostel");
        studentProfile.setRoomNumber("104");
        studentProfile.setGuardianPhone("9822200399");

        wardenUser = new User();
        wardenUser.setId(2L);
        wardenUser.setName("Dr. Rajesh Sharma");
        wardenUser.setRole("WARDEN");

        adminUser = new User();
        adminUser.setId(3L);
        adminUser.setName("System Admin");
        adminUser.setRole("ADMIN");

        securityStaff = new User();
        securityStaff.setId(4L);
        securityStaff.setName("Mahesh Tiwari");
        securityStaff.setRole("STAFF");
        securityStaff.setSpecialty("Campus Gate Security");
    }

    @Test
    void studentPrefillAndSubmitRequiresDeclaration() {
        when(authUserService.getCurrentUser()).thenReturn(studentUser);
        when(authUserService.normalizedRole(studentUser)).thenReturn("STUDENT");
        when(studentRepository.findByUserId(1L)).thenReturn(Optional.of(studentProfile));

        LeavePrefillDto prefill = leaveService.getStudentPrefill();
        assertEquals("Aarav Mehta", prefill.getStudentName());
        assertEquals("0187CS231042", prefill.getEnrollmentNumber());
        assertEquals("B.Tech Computer Science", prefill.getBranch());

        LeaveApplicationCreateRequest req = validRequest();
        req.setParentInformedDeclaration(false);
        assertThrows(RuntimeException.class, () -> leaveService.submitLeave(req));

        req.setParentInformedDeclaration(true);
        when(leaveRepository.save(any(LeaveApplication.class))).thenAnswer(inv -> {
            LeaveApplication l = inv.getArgument(0);
            if (l.getId() == null) l.setId(101L);
            return l;
        });

        LeaveApplicationDto created = leaveService.submitLeave(req);
        assertEquals("PENDING", created.getStatus());
        assertEquals("Takshila Hostel", created.getHostelName());
        assertEquals("B.Tech Computer Science", created.getBranch());
        assertTrue(created.isParentInformedDeclaration());

        verify(notificationService).createNotification(
                eq(1L),
                eq("Leave Application Submitted"),
                contains("LV-"),
                eq("LEAVE_SUBMITTED"),
                eq(101L),
                eq("LEAVE_APPLICATION"));
        verify(notificationService).notifyRole(
                eq("WARDEN"),
                eq("New Hostel Leave Request"),
                contains("Aarav Mehta"),
                eq("LEAVE_PENDING"),
                eq(101L),
                eq("LEAVE_APPLICATION"));
    }

    @Test
    void onlyWardenCanApproveOrReject_AndApprovalGeneratesQrPass() {
        LeaveApplication entity = buildEntity("PENDING");
        when(leaveRepository.findById(101L)).thenReturn(Optional.of(entity));

        // Admin cannot approve
        when(authUserService.getCurrentUser()).thenReturn(adminUser);
        when(authUserService.normalizedRole(adminUser)).thenReturn("ADMIN");
        assertThrows(AccessDeniedException.class, () -> leaveService.approveLeave(101L, new LeaveDecisionRequest()));

        // Student cannot approve
        when(authUserService.getCurrentUser()).thenReturn(studentUser);
        when(authUserService.normalizedRole(studentUser)).thenReturn("STUDENT");
        assertThrows(AccessDeniedException.class, () -> leaveService.approveLeave(101L, new LeaveDecisionRequest()));

        // Warden approves -> pass + QR token + notifications generated
        when(authUserService.getCurrentUser()).thenReturn(wardenUser);
        when(authUserService.normalizedRole(wardenUser)).thenReturn("WARDEN");
        when(leaveRepository.save(any(LeaveApplication.class))).thenAnswer(inv -> inv.getArgument(0));

        LeaveDecisionRequest decision = new LeaveDecisionRequest();
        decision.setRemarks("Approved. Return on time.");
        LeaveApplicationDto approved = leaveService.approveLeave(101L, decision);

        assertEquals("APPROVED", approved.getStatus());
        assertNotNull(approved.getPassCode());
        assertTrue(approved.getQrToken().startsWith("HC-LP-"));
        assertNotNull(approved.getPassGeneratedAt());

        verify(notificationService).createNotification(
                eq(1L),
                eq("Leave Application Approved"),
                contains("Approved. Return on time."),
                eq("LEAVE_APPROVED"),
                eq(101L),
                eq("LEAVE_APPLICATION"));
        verify(notificationService).createNotification(
                eq(1L),
                eq("Digital Leave Pass Generated"),
                contains(approved.getPassCode()),
                eq("LEAVE_PASS_GENERATED"),
                eq(101L),
                eq("LEAVE_APPLICATION"));
    }

    @Test
    void wardenRejectAndStudentCancelPending() {
        LeaveApplication entity = buildEntity("PENDING");
        when(leaveRepository.findById(101L)).thenReturn(Optional.of(entity));
        when(leaveRepository.save(any(LeaveApplication.class))).thenAnswer(inv -> inv.getArgument(0));

        // Reject requires remarks
        when(authUserService.getCurrentUser()).thenReturn(wardenUser);
        when(authUserService.normalizedRole(wardenUser)).thenReturn("WARDEN");
        assertThrows(RuntimeException.class, () -> leaveService.rejectLeave(101L, new LeaveDecisionRequest()));

        LeaveDecisionRequest rejectReq = new LeaveDecisionRequest();
        rejectReq.setRemarks("Exam attendance mandatory");
        LeaveApplicationDto rejected = leaveService.rejectLeave(101L, rejectReq);
        assertEquals("REJECTED", rejected.getStatus());
        assertEquals("Exam attendance mandatory", rejected.getWardenRemarks());

        // Student can cancel PENDING, not REJECTED
        when(authUserService.getCurrentUser()).thenReturn(studentUser);
        when(authUserService.normalizedRole(studentUser)).thenReturn("STUDENT");
        assertThrows(RuntimeException.class, () -> leaveService.cancelLeave(101L));

        entity.setStatus("PENDING");
        LeaveApplicationDto cancelled = leaveService.cancelLeave(101L);
        assertEquals("CANCELLED", cancelled.getStatus());
    }

    @Test
    void securityVerificationAndApproachingReturnNotification() {
        LeaveApplication entity = buildEntity("APPROVED");
        entity.setPassCode("LP-2026-0101");
        entity.setQrToken("HC-LP-ABC123DEF456");
        entity.setDepartureDateTime(LocalDateTime.now().minusHours(1));
        entity.setExpectedReturnDateTime(LocalDateTime.now().plusHours(10));

        when(authUserService.getCurrentUser()).thenReturn(securityStaff);
        when(authUserService.normalizedRole(securityStaff)).thenReturn("STAFF");
        when(leaveRepository.findByQrToken("HC-LP-ABC123DEF456")).thenReturn(Optional.of(entity));

        LeaveVerificationResponse verifyResp = leaveService.verifyLeavePass("https://hostelconnect.edu/verify-leave?token=HC-LP-ABC123DEF456");
        assertTrue(verifyResp.isValid());
        assertEquals("VALID_ACTIVE", verifyResp.getVerificationState());

        // Pending application is not valid for exit
        entity.setStatus("PENDING");
        LeaveVerificationResponse invalidResp = leaveService.verifyLeavePass("HC-LP-ABC123DEF456");
        assertFalse(invalidResp.isValid());
        assertEquals("NOT_APPROVED", invalidResp.getVerificationState());

        // Return reminder scheduler notifies student once
        entity.setStatus("APPROVED");
        entity.setReturnReminderSent(false);
        when(leaveRepository.findByStatusIgnoreCaseAndReturnReminderSentFalseAndExpectedReturnDateTimeBetween(
                eq("APPROVED"), any(), any())).thenReturn(List.of(entity));
        when(leaveRepository.save(any(LeaveApplication.class))).thenAnswer(inv -> inv.getArgument(0));

        leaveService.sendApproachingReturnReminders();
        assertTrue(entity.isReturnReminderSent());
        verify(notificationService).createNotification(
                eq(1L),
                eq("Return Date Approaching"),
                contains("Reminder"),
                eq("LEAVE_RETURN_APPROACHING"),
                eq(101L),
                eq("LEAVE_APPLICATION"));
    }

    private LeaveApplicationCreateRequest validRequest() {
        LeaveApplicationCreateRequest req = new LeaveApplicationCreateRequest();
        req.setLeaveType("Home Visit");
        req.setReason("Family function at hometown");
        req.setDepartureDateTime(LocalDateTime.now().plusDays(1));
        req.setExpectedReturnDateTime(LocalDateTime.now().plusDays(3));
        req.setDestinationAddress("42 Civil Lines");
        req.setCity("Bhopal");
        req.setContactDuringLeave("9822200301");
        req.setParentName("Rakesh Mehta");
        req.setParentMobile("9822200399");
        req.setParentInformedDeclaration(true);
        return req;
    }

    private LeaveApplication buildEntity(String status) {
        LeaveApplication l = new LeaveApplication();
        l.setId(101L);
        l.setLeaveCode("LV-2026-0101");
        l.setStudent(studentUser);
        l.setStudentName(studentUser.getName());
        l.setEnrollmentNumber(studentUser.getStudentId());
        l.setBranch("B.Tech Computer Science");
        l.setHostelName("Takshila Hostel");
        l.setRoomNumber("104");
        l.setMobileNumber("9822200301");
        l.setLeaveType("Home Visit");
        l.setReason("Family function");
        l.setDepartureDateTime(LocalDateTime.now().plusHours(4));
        l.setExpectedReturnDateTime(LocalDateTime.now().plusDays(2));
        l.setDestinationAddress("42 Civil Lines");
        l.setCity("Bhopal");
        l.setContactDuringLeave("9822200301");
        l.setParentName("Rakesh Mehta");
        l.setParentMobile("9822200399");
        l.setParentInformedDeclaration(true);
        l.setStatus(status);
        return l;
    }
}
