package com.example.hostelconnect.service;

import java.util.List;
import java.util.Locale;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.hostelconnect.dto.AdminUserCreateRequest;
import com.example.hostelconnect.dto.AuthLoginRequest;
import com.example.hostelconnect.dto.AuthRegisterRequest;
import com.example.hostelconnect.dto.ChangePasswordRequest;
import com.example.hostelconnect.dto.HostelStudentDto;
import com.example.hostelconnect.dto.LoginResponse;
import com.example.hostelconnect.dto.ProfileUpdateRequest;
import com.example.hostelconnect.dto.UserResponse;
import com.example.hostelconnect.entity.Hostel;
import com.example.hostelconnect.entity.Staff;
import com.example.hostelconnect.entity.Student;
import com.example.hostelconnect.entity.User;
import com.example.hostelconnect.entity.Warden;
import com.example.hostelconnect.repository.HostelRepository;
import com.example.hostelconnect.repository.StaffRepository;
import com.example.hostelconnect.repository.StudentRepository;
import com.example.hostelconnect.repository.UserRepository;
import com.example.hostelconnect.repository.WardenRepository;

@Service
public class AuthUserService {

    private static final Logger log = LoggerFactory.getLogger(AuthUserService.class);

    private final UserRepository userRepository;
    private final StudentRepository studentRepository;
    private final WardenRepository wardenRepository;
    private final StaffRepository staffRepository;
    private final HostelRepository hostelRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final EmailService emailService;

    public AuthUserService(
            UserRepository userRepository,
            StudentRepository studentRepository,
            WardenRepository wardenRepository,
            StaffRepository staffRepository,
            HostelRepository hostelRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService) {
        this(userRepository, studentRepository, wardenRepository, staffRepository,
                hostelRepository, passwordEncoder, jwtService, null);
    }

    @Autowired
    public AuthUserService(
            UserRepository userRepository,
            StudentRepository studentRepository,
            WardenRepository wardenRepository,
            StaffRepository staffRepository,
            HostelRepository hostelRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            EmailService emailService) {
        this.userRepository = userRepository;
        this.studentRepository = studentRepository;
        this.wardenRepository = wardenRepository;
        this.staffRepository = staffRepository;
        this.hostelRepository = hostelRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.emailService = emailService;
    }

    public User getCurrentUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated() || "anonymousUser".equals(auth.getPrincipal())) {
            throw new AccessDeniedException("Authentication required");
        }
        String email = auth.getName();
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new AccessDeniedException("Authenticated user not found"));
    }

    public String normalizedRole(User user) {
        if (user == null || user.getRole() == null) return "STUDENT";
        String r = user.getRole().toUpperCase(Locale.ROOT);
        return "CITIZEN".equals(r) ? "STUDENT" : r;
    }

    @Transactional
    public LoginResponse registerStudent(AuthRegisterRequest request) {
        User current = getCurrentUser();
        String actorRole = normalizedRole(current);
        if (!"WARDEN".equals(actorRole) && !"ADMIN".equals(actorRole)) {
            throw new AccessDeniedException(
                    "Public student self-registration is disabled for Sagar Institute of Science, Technology and Research (SISTec-R), Ratibad Campus. Only a Hostel Warden or Admin can register students.");
        }

        String email = request.getEmail().trim().toLowerCase(Locale.ROOT);
        if (userRepository.findByEmail(email).isPresent()) {
            throw new RuntimeException("An account with this email already exists.");
        }

        User user = new User();
        user.setName(request.getName().trim());
        user.setEmail(email);
        user.setPhone(request.getPhone() != null ? request.getPhone().trim() : "");
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setRole("STUDENT");
        user.setStudentId(request.getStudentId() != null && !request.getStudentId().isBlank()
                ? request.getStudentId().trim()
                : "STU-" + System.currentTimeMillis() % 100000);
        user.setHostelBlock(request.getHostelBlock());
        user.setRoomNumber(request.getRoomNumber());
        user.setActive(true);

        User saved = userRepository.save(user);

        Student student = new Student();
        student.setUser(saved);
        student.setStudentCode(saved.getStudentId());
        student.setStudentName(saved.getName());
        student.setHostelBlock(request.getHostelBlock());
        student.setRoomNumber(request.getRoomNumber());
        student.setCourse(request.getCourse());
        student.setAcademicYear(request.getAcademicYear());
        student.setGuardianPhone(request.getGuardianPhone());
        if (request.getHostelBlock() != null && !request.getHostelBlock().isBlank()) {
            hostelRepository.findByNameIgnoreCase(request.getHostelBlock().trim())
                    .or(() -> hostelRepository.findByCodeIgnoreCase(request.getHostelBlock().trim()))
                    .ifPresent(student::setHostel);
        }
        studentRepository.save(student);
        sendWelcomeCredentialsSafely(saved, request.getPassword(), saved.getStudentId());

        String token = jwtService.generateToken(saved.getEmail(), saved.getRole());
        return toLoginResponse(token, saved);
    }

    public LoginResponse login(AuthLoginRequest request) {
        String email = request.getEmail().trim().toLowerCase(Locale.ROOT);
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("Invalid email or password"));

        if (!Boolean.TRUE.equals(user.getActive())) {
            throw new RuntimeException("Your account is deactivated. Please contact the Hostel Administrator.");
        }

        if (!passwordEncoder.matches(request.getPassword(), user.getPassword())) {
            throw new RuntimeException("Invalid email or password");
        }

        String token = jwtService.generateToken(user.getEmail(), normalizedRole(user));
        return toLoginResponse(token, user);
    }

    public UserResponse getProfile() {
        return toUserResponse(getCurrentUser());
    }

    @Transactional
    public UserResponse updateProfile(ProfileUpdateRequest req) {
        User user = getCurrentUser();
        if (req.getName() != null && !req.getName().isBlank()) {
            user.setName(req.getName().trim());
        }
        if (req.getPhone() != null) {
            user.setPhone(req.getPhone().trim());
        }
        if (req.getStudentId() != null) {
            user.setStudentId(req.getStudentId().trim());
        }
        if (req.getHostelBlock() != null) {
            user.setHostelBlock(req.getHostelBlock().trim());
        }
        if (req.getRoomNumber() != null) {
            user.setRoomNumber(req.getRoomNumber().trim());
        }
        User saved = userRepository.save(user);

        if ("STUDENT".equals(normalizedRole(saved))) {
            Student student = studentRepository.findByUserId(saved.getId()).orElseGet(() -> {
                Student s = new Student();
                s.setUser(saved);
                return s;
            });
            student.setStudentCode(saved.getStudentId());
            student.setStudentName(saved.getName());
            student.setHostelBlock(saved.getHostelBlock());
            student.setRoomNumber(saved.getRoomNumber());
            if (req.getCourse() != null) student.setCourse(req.getCourse());
            if (req.getAcademicYear() != null) student.setAcademicYear(req.getAcademicYear());
            if (req.getGuardianPhone() != null) student.setGuardianPhone(req.getGuardianPhone());
            studentRepository.save(student);
        }

        return toUserResponse(saved);
    }

    @Transactional
    public void changePassword(ChangePasswordRequest req) {
        User user = getCurrentUser();
        if (req.getCurrentPassword() == null || !passwordEncoder.matches(req.getCurrentPassword(), user.getPassword())) {
            throw new RuntimeException("Current password is incorrect.");
        }
        if (req.getNewPassword() == null || req.getNewPassword().trim().length() < 6) {
            throw new RuntimeException("New password must be at least 6 characters.");
        }
        if (passwordEncoder.matches(req.getNewPassword(), user.getPassword())) {
            throw new RuntimeException("New password must be different from your current password.");
        }
        user.setPassword(passwordEncoder.encode(req.getNewPassword()));
        userRepository.save(user);
    }

    @Transactional
    public UserResponse adminCreateUser(AdminUserCreateRequest req) {
        String email = req.getEmail().trim().toLowerCase(Locale.ROOT);
        if (userRepository.findByEmail(email).isPresent()) {
            throw new RuntimeException("Email already registered");
        }
        if (req.getPassword() == null || req.getPassword().length() < 6) {
            throw new RuntimeException("Password must be at least 6 characters");
        }

        if (req.getRole() == null || req.getRole().isBlank()) {
            throw new RuntimeException("Role is required");
        }
        String role = req.getRole().trim().toUpperCase(Locale.ROOT);
        if (!List.of("STUDENT", "WARDEN", "STAFF", "STAFF_MANAGER", "ADMIN").contains(role)) {
            throw new RuntimeException("Invalid role: " + role);
        }

        User user = new User();
        user.setName(req.getName().trim());
        user.setEmail(email);
        user.setPhone(req.getPhone() != null ? req.getPhone().trim() : "");
        user.setPassword(passwordEncoder.encode(req.getPassword()));
        user.setRole(role);
        user.setStudentId(trimToNull(req.getStudentId()));
        user.setEmployeeId(trimToNull(req.getEmployeeId()));
        user.setHostelBlock(trimToNull(req.getHostelBlock()));
        user.setRoomNumber(trimToNull(req.getRoomNumber()));
        user.setSpecialty(trimToNull(req.getSpecialty()));
        user.setActive(req.getActive() != null ? req.getActive() : true);

        User saved = userRepository.save(user);
        if ("WARDEN".equals(role) && saved.getEmployeeId() == null) {
            saved.setEmployeeId("WRD-" + (100 + saved.getId()));
            saved = userRepository.save(saved);
        }
        syncRoleTable(saved, trimToNull(req.getOfficeRoom()));
        sendWelcomeCredentialsSafely(saved, req.getPassword(),
                saved.getStudentId() != null ? saved.getStudentId() : saved.getEmployeeId());
        return toUserResponse(saved);
    }

    @Transactional
    public UserResponse adminUpdateUser(Long id, AdminUserCreateRequest req) {
        User existing = userRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("User not found"));

        if (req.getName() != null && !req.getName().isBlank()) existing.setName(req.getName().trim());
        if (req.getPhone() != null) existing.setPhone(req.getPhone().trim());
        if (req.getRole() != null && !req.getRole().isBlank()) {
            String role = req.getRole().trim().toUpperCase(Locale.ROOT);
            if (!List.of("STUDENT", "WARDEN", "STAFF", "STAFF_MANAGER", "ADMIN").contains(role)) {
                throw new RuntimeException("Invalid role: " + role);
            }
            existing.setRole(role);
        }
        if (req.getPassword() != null && !req.getPassword().isBlank()) {
            existing.setPassword(passwordEncoder.encode(req.getPassword()));
        }
        if (req.getStudentId() != null) existing.setStudentId(trimToNull(req.getStudentId()));
        if (req.getEmployeeId() != null) existing.setEmployeeId(trimToNull(req.getEmployeeId()));
        if (req.getHostelBlock() != null) existing.setHostelBlock(trimToNull(req.getHostelBlock()));
        if (req.getRoomNumber() != null) existing.setRoomNumber(trimToNull(req.getRoomNumber()));
        if (req.getSpecialty() != null) existing.setSpecialty(trimToNull(req.getSpecialty()));
        if (req.getActive() != null) existing.setActive(req.getActive());

        User saved = userRepository.save(existing);
        syncRoleTable(saved, trimToNull(req.getOfficeRoom()));
        sendWelcomeCredentialsSafely(saved, req.getPassword(),
                saved.getStudentId() != null ? saved.getStudentId() : saved.getEmployeeId());
        return toUserResponse(saved);
    }

    @Transactional
    public UserResponse createManagedStaffWorker(
            String name,
            String specialty,
            String phone,
            String employeeId,
            String shift,
            String email) {
        if (name == null || name.isBlank()) {
            throw new RuntimeException("Worker name is required");
        }
        String cleanName = name.trim();
        String slug = cleanName.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]+", ".");
        if (slug.isBlank()) {
            slug = "worker";
        }
        String resolvedEmail = (email != null && !email.isBlank())
                ? email.trim().toLowerCase(Locale.ROOT)
                : String.format("%s.%d@no-phone.hostelconnect.edu", slug, System.currentTimeMillis() % 100000);
        if (userRepository.findByEmail(resolvedEmail).isPresent()) {
            throw new RuntimeException("A worker with this email already exists");
        }

        String resolvedEmpId = (employeeId != null && !employeeId.isBlank())
                ? employeeId.trim()
                : "STF-" + (300 + (System.currentTimeMillis() % 700));
        String resolvedSpecialty = (specialty != null && !specialty.isBlank())
                ? specialty.trim()
                : "General Maintenance";

        User worker = new User();
        worker.setName(cleanName);
        worker.setEmail(resolvedEmail);
        worker.setPhone(phone != null ? phone.trim() : "");
        worker.setPassword(passwordEncoder.encode("Staff@123"));
        worker.setRole("STAFF");
        worker.setEmployeeId(resolvedEmpId);
        worker.setSpecialty(resolvedSpecialty);
        worker.setActive(true);
        User saved = userRepository.save(worker);

        Staff staff = new Staff();
        staff.setUser(saved);
        staff.setEmployeeCode(resolvedEmpId);
        staff.setSpecialty(resolvedSpecialty);
        staff.setAvailable(true);
        staff.setShift(shift != null && !shift.isBlank() ? shift.trim().toUpperCase(Locale.ROOT) : "DAY");
        staffRepository.save(staff);

        return toUserResponse(saved);
    }

    public List<UserResponse> getUsersByRole(String role) {
        List<User> list = (role == null || role.isBlank() || "ALL".equalsIgnoreCase(role))
                ? userRepository.findAll()
                : userRepository.findByRoleIgnoreCase(role);
        return list.stream().map(this::toUserResponse).toList();
    }

    public List<HostelStudentDto> getAllHostelStudents(String hostelBlock, String search) {
        User actor = getCurrentUser();
        String actorRole = normalizedRole(actor);
        if (!"WARDEN".equals(actorRole) && !"ADMIN".equals(actorRole)) {
            throw new AccessDeniedException("Only Wardens and Admins can view the hostel student directory.");
        }

        List<User> students = new java.util.ArrayList<>();
        students.addAll(userRepository.findByRoleIgnoreCase("STUDENT"));
        students.addAll(userRepository.findByRoleIgnoreCase("CITIZEN"));

        String hostelFilter = trimToNull(hostelBlock);
        String q = trimToNull(search) != null ? search.trim().toLowerCase(Locale.ROOT) : null;

        return students.stream()
                .map(this::toHostelStudentDto)
                .filter(dto -> hostelFilter == null || "ALL".equalsIgnoreCase(hostelFilter)
                        || (dto.getHostelBlock() != null && dto.getHostelBlock().equalsIgnoreCase(hostelFilter)))
                .filter(dto -> q == null || matchesStudentSearch(dto, q))
                .sorted((a, b) -> {
                    String na = a.getName() != null ? a.getName() : "";
                    String nb = b.getName() != null ? b.getName() : "";
                    return na.compareToIgnoreCase(nb);
                })
                .toList();
    }

    @Transactional
    public HostelStudentDto registerHostelStudent(AdminUserCreateRequest req) {
        User actor = getCurrentUser();
        String actorRole = normalizedRole(actor);
        if (!"WARDEN".equals(actorRole) && !"ADMIN".equals(actorRole)) {
            throw new AccessDeniedException("Only a Hostel Warden or Admin can register hostel students.");
        }

        String email = req.getEmail().trim().toLowerCase(Locale.ROOT);
        if (userRepository.findByEmail(email).isPresent()) {
            throw new RuntimeException("An account with this email already exists.");
        }

        String rawPassword = trimToNull(req.getPassword());
        if (rawPassword == null) {
            rawPassword = "Student@123";
        } else if (rawPassword.length() < 6) {
            throw new RuntimeException("Password must be at least 6 characters.");
        }

        User user = new User();
        user.setName(req.getName().trim());
        user.setEmail(email);
        user.setPhone(req.getPhone() != null ? req.getPhone().trim() : "");
        user.setPassword(passwordEncoder.encode(rawPassword));
        user.setRole("STUDENT");
        user.setStudentId(trimToNull(req.getStudentId()));
        user.setHostelBlock(trimToNull(req.getHostelBlock()));
        user.setRoomNumber(trimToNull(req.getRoomNumber()));
        user.setActive(req.getActive() != null ? req.getActive() : true);

        User saved = userRepository.save(user);
        if (saved.getStudentId() == null) {
            saved.setStudentId("STU-" + (1000 + saved.getId()));
            saved = userRepository.save(saved);
        }
        final User finalSaved = saved;

        Student st = studentRepository.findByUserId(finalSaved.getId()).orElseGet(() -> {
            Student created = new Student();
            created.setUser(finalSaved);
            return created;
        });
        st.setStudentCode(finalSaved.getStudentId());
        st.setStudentName(finalSaved.getName());
        st.setHostelBlock(finalSaved.getHostelBlock());
        st.setRoomNumber(finalSaved.getRoomNumber());
        st.setCourse(trimToNull(req.getCourse()));
        st.setAcademicYear(trimToNull(req.getAcademicYear()));
        st.setGuardianPhone(trimToNull(req.getGuardianPhone()));
        if (finalSaved.getHostelBlock() != null) {
            hostelRepository.findByNameIgnoreCase(finalSaved.getHostelBlock())
                    .or(() -> hostelRepository.findByCodeIgnoreCase(finalSaved.getHostelBlock()))
                    .ifPresent(st::setHostel);
        }
        studentRepository.save(st);
        sendWelcomeCredentialsSafely(finalSaved, rawPassword, finalSaved.getStudentId());

        return toHostelStudentDto(finalSaved, st);
    }

    @Transactional
    public HostelStudentDto updateHostelStudent(Long id, AdminUserCreateRequest req) {
        User actor = getCurrentUser();
        String actorRole = normalizedRole(actor);
        if (!"WARDEN".equals(actorRole) && !"ADMIN".equals(actorRole)) {
            throw new AccessDeniedException("Only a Hostel Warden or Admin can update hostel student records.");
        }

        User existing = userRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Student account not found"));
        if (!"STUDENT".equals(normalizedRole(existing))) {
            throw new RuntimeException("Target user is not a student account.");
        }

        if (req.getName() != null && !req.getName().isBlank()) existing.setName(req.getName().trim());
        if (req.getPhone() != null) existing.setPhone(req.getPhone().trim());
        if (req.getStudentId() != null) existing.setStudentId(trimToNull(req.getStudentId()));
        if (req.getHostelBlock() != null) existing.setHostelBlock(trimToNull(req.getHostelBlock()));
        if (req.getRoomNumber() != null) existing.setRoomNumber(trimToNull(req.getRoomNumber()));
        if (req.getActive() != null) existing.setActive(req.getActive());
        if (req.getPassword() != null && !req.getPassword().isBlank()) {
            if (req.getPassword().trim().length() < 6) {
                throw new RuntimeException("Password must be at least 6 characters.");
            }
            existing.setPassword(passwordEncoder.encode(req.getPassword().trim()));
        }

        User saved = userRepository.save(existing);

        Student st = studentRepository.findByUserId(saved.getId()).orElseGet(() -> {
            Student created = new Student();
            created.setUser(saved);
            return created;
        });
        st.setStudentCode(saved.getStudentId() != null ? saved.getStudentId() : "STU-" + saved.getId());
        st.setStudentName(saved.getName());
        st.setHostelBlock(saved.getHostelBlock());
        st.setRoomNumber(saved.getRoomNumber());
        if (req.getCourse() != null) st.setCourse(trimToNull(req.getCourse()));
        if (req.getAcademicYear() != null) st.setAcademicYear(trimToNull(req.getAcademicYear()));
        if (req.getGuardianPhone() != null) st.setGuardianPhone(trimToNull(req.getGuardianPhone()));
        if (saved.getHostelBlock() != null) {
            hostelRepository.findByNameIgnoreCase(saved.getHostelBlock())
                    .or(() -> hostelRepository.findByCodeIgnoreCase(saved.getHostelBlock()))
                    .ifPresent(st::setHostel);
        }
        studentRepository.save(st);

        return toHostelStudentDto(saved, st);
    }

    private boolean matchesStudentSearch(HostelStudentDto dto, String q) {
        return containsLower(dto.getName(), q)
                || containsLower(dto.getStudentId(), q)
                || containsLower(dto.getEmail(), q)
                || containsLower(dto.getPhone(), q)
                || containsLower(dto.getHostelBlock(), q)
                || containsLower(dto.getRoomNumber(), q)
                || containsLower(dto.getBranch(), q);
    }

    private boolean containsLower(String value, String q) {
        return value != null && value.toLowerCase(Locale.ROOT).contains(q);
    }

    private HostelStudentDto toHostelStudentDto(User user) {
        Student st = studentRepository.findByUserId(user.getId()).orElse(null);
        return toHostelStudentDto(user, st);
    }

    private HostelStudentDto toHostelStudentDto(User user, Student st) {
        HostelStudentDto dto = new HostelStudentDto();
        dto.setId(user.getId());
        dto.setName(user.getName());
        dto.setEmail(user.getEmail());
        dto.setPhone(user.getPhone());
        dto.setStudentId(user.getStudentId() != null ? user.getStudentId() : (st != null ? st.getStudentCode() : null));
        dto.setHostelBlock(user.getHostelBlock() != null ? user.getHostelBlock() : (st != null ? st.getHostelBlock() : null));
        dto.setRoomNumber(user.getRoomNumber() != null ? user.getRoomNumber() : (st != null ? st.getRoomNumber() : null));
        dto.setBranch(st != null ? st.getCourse() : null);
        dto.setAcademicYear(st != null ? st.getAcademicYear() : null);
        dto.setGuardianPhone(st != null ? st.getGuardianPhone() : null);
        dto.setActive(user.getActive());
        dto.setCreatedAt(user.getCreatedAt());
        return dto;
    }

    @Transactional
    public void deleteUser(Long id) {
        User current = getCurrentUser();
        if (current.getId().equals(id)) {
            throw new RuntimeException("You cannot delete your own account.");
        }
        wardenRepository.findByUserId(id).ifPresent(wardenRepository::delete);
        staffRepository.findByUserId(id).ifPresent(staffRepository::delete);
        studentRepository.findByUserId(id).ifPresent(studentRepository::delete);
        userRepository.deleteById(id);
    }

    private void syncRoleTable(User user) {
        syncRoleTable(user, null);
    }

    private void syncRoleTable(User user, String officeRoom) {
        String role = normalizedRole(user);
        if ("STUDENT".equals(role)) {
            Student s = studentRepository.findByUserId(user.getId()).orElseGet(() -> {
                Student st = new Student();
                st.setUser(user);
                return st;
            });
            s.setStudentCode(user.getStudentId() != null && !user.getStudentId().isBlank() ? user.getStudentId() : "STU-" + user.getId());
            s.setStudentName(user.getName());
            s.setHostelBlock(user.getHostelBlock());
            s.setRoomNumber(user.getRoomNumber());
            studentRepository.save(s);
        } else if ("WARDEN".equals(role)) {
            Warden w = wardenRepository.findByUserId(user.getId()).orElseGet(() -> {
                Warden wd = new Warden();
                wd.setUser(user);
                return wd;
            });
            w.setEmployeeCode(user.getEmployeeId() != null && !user.getEmployeeId().isBlank()
                    ? user.getEmployeeId()
                    : "WRD-" + (100 + user.getId()));
            w.setHostelBlock(user.getHostelBlock());
            if (officeRoom != null) {
                w.setOfficeRoom(officeRoom);
            }
            if (user.getHostelBlock() != null && !user.getHostelBlock().isBlank()) {
                Hostel h = hostelRepository.findByNameIgnoreCase(user.getHostelBlock())
                        .or(() -> hostelRepository.findByCodeIgnoreCase(user.getHostelBlock()))
                        .orElse(null);
                w.setAssignedHostel(h);
                if (h != null && (h.getWardenName() == null || h.getWardenName().isBlank())) {
                    h.setWardenName(user.getName());
                    if ((h.getContactPhone() == null || h.getContactPhone().isBlank()) && user.getPhone() != null && !user.getPhone().isBlank()) {
                        h.setContactPhone(user.getPhone());
                    }
                    hostelRepository.save(h);
                }
            }
            wardenRepository.save(w);
        } else if ("STAFF".equals(role)) {
            Staff stf = staffRepository.findByUserId(user.getId()).orElseGet(() -> {
                Staff sf = new Staff();
                sf.setUser(user);
                return sf;
            });
            stf.setEmployeeCode(user.getEmployeeId() != null && !user.getEmployeeId().isBlank() ? user.getEmployeeId() : "STF-" + user.getId());
            stf.setSpecialty(user.getSpecialty() != null ? user.getSpecialty() : "General Maintenance");
            stf.setAvailable(Boolean.TRUE.equals(user.getActive()));
            staffRepository.save(stf);
        }
    }

    private void sendWelcomeCredentialsSafely(User user, String rawPassword, String codeLabel) {
        if (emailService == null || user == null || rawPassword == null || rawPassword.isBlank()) {
            return;
        }
        try {
            emailService.sendCredentialsEmail(
                    user.getEmail(),
                    user.getName(),
                    normalizedRole(user),
                    rawPassword,
                    user.getHostelBlock(),
                    user.getRoomNumber(),
                    codeLabel
            );
        } catch (Exception ex) {
            log.warn("Credential email skipped for {}: {}", user.getEmail(), ex.getMessage());
        }
    }

    private String trimToNull(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    public LoginResponse toLoginResponse(String token, User user) {
        return new LoginResponse(
                token,
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getPhone(),
                normalizedRole(user),
                user.getPoints(),
                user.getStudentId(),
                user.getEmployeeId(),
                user.getHostelBlock(),
                user.getRoomNumber(),
                user.getSpecialty()
        );
    }

    public UserResponse toUserResponse(User user) {
        return new UserResponse(
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getPhone(),
                normalizedRole(user),
                user.getPoints(),
                user.getStudentId(),
                user.getEmployeeId(),
                user.getHostelBlock(),
                user.getRoomNumber(),
                user.getSpecialty(),
                user.getActive(),
                user.getCreatedAt()
        );
    }
}
