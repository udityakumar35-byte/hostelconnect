package com.example.hostelconnect.config;

import java.util.List;
import java.util.Map;

import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import com.example.hostelconnect.entity.Announcement;
import com.example.hostelconnect.entity.Complaint;
import com.example.hostelconnect.entity.ComplaintCategory;
import com.example.hostelconnect.entity.Hostel;
import com.example.hostelconnect.entity.Room;
import com.example.hostelconnect.entity.Staff;
import com.example.hostelconnect.entity.Student;
import com.example.hostelconnect.entity.User;
import com.example.hostelconnect.entity.Vehicle;
import com.example.hostelconnect.entity.VehicleAssignment;
import com.example.hostelconnect.entity.VehicleRequest;
import com.example.hostelconnect.entity.Warden;
import com.example.hostelconnect.repository.AnnouncementRepository;
import com.example.hostelconnect.repository.ComplaintCategoryRepository;
import com.example.hostelconnect.repository.ComplaintRepository;
import com.example.hostelconnect.repository.HostelRepository;
import com.example.hostelconnect.repository.RoomRepository;
import com.example.hostelconnect.repository.StaffRepository;
import com.example.hostelconnect.repository.StudentRepository;
import com.example.hostelconnect.repository.UserRepository;
import com.example.hostelconnect.repository.VehicleAssignmentRepository;
import com.example.hostelconnect.repository.VehicleRepository;
import com.example.hostelconnect.repository.VehicleRequestRepository;
import com.example.hostelconnect.repository.WardenRepository;

@Component
public class HostelDataSeeder implements CommandLineRunner {

    private final ComplaintCategoryRepository categoryRepository;
    private final HostelRepository hostelRepository;
    private final RoomRepository roomRepository;
    private final UserRepository userRepository;
    private final StudentRepository studentRepository;
    private final WardenRepository wardenRepository;
    private final StaffRepository staffRepository;
    private final ComplaintRepository complaintRepository;
    private final VehicleRepository vehicleRepository;
    private final VehicleRequestRepository vehicleRequestRepository;
    private final VehicleAssignmentRepository vehicleAssignmentRepository;
    private final AnnouncementRepository announcementRepository;
    private final PasswordEncoder passwordEncoder;

    public HostelDataSeeder(
            ComplaintCategoryRepository categoryRepository,
            HostelRepository hostelRepository,
            RoomRepository roomRepository,
            UserRepository userRepository,
            StudentRepository studentRepository,
            WardenRepository wardenRepository,
            StaffRepository staffRepository,
            ComplaintRepository complaintRepository,
            VehicleRepository vehicleRepository,
            VehicleRequestRepository vehicleRequestRepository,
            VehicleAssignmentRepository vehicleAssignmentRepository,
            AnnouncementRepository announcementRepository,
            PasswordEncoder passwordEncoder) {
        this.categoryRepository = categoryRepository;
        this.hostelRepository = hostelRepository;
        this.roomRepository = roomRepository;
        this.userRepository = userRepository;
        this.studentRepository = studentRepository;
        this.wardenRepository = wardenRepository;
        this.staffRepository = staffRepository;
        this.complaintRepository = complaintRepository;
        this.vehicleRepository = vehicleRepository;
        this.vehicleRequestRepository = vehicleRequestRepository;
        this.vehicleAssignmentRepository = vehicleAssignmentRepository;
        this.announcementRepository = announcementRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        seedCategories();
        seedHostelsAndRooms();
        seedDefaultAccounts();
        seedDefaultVehicles();
        seedInitialAnnouncement();
    }

    private void seedCategories() {
        List<ComplaintCategory> defaults = List.of(
                new ComplaintCategory("Electricity", "Power outages, fans, lights, sockets, MCB issues", 12),
                new ComplaintCategory("Water Supply", "Drinking water, tank supply, low pressure, purifier", 12),
                new ComplaintCategory("Plumbing", "Taps, showers, leaks, drainage, washroom fittings", 24),
                new ComplaintCategory("Cleaning", "Room, corridor, washroom sanitization, waste disposal", 24),
                new ComplaintCategory("Wi-Fi", "Router connectivity, slow network, LAN port issues", 24),
                new ComplaintCategory("Furniture", "Bed, study table, chair, cupboard, door/window locks", 48),
                new ComplaintCategory("Security", "Gate security, CCTV, lighting, unauthorized entry", 6),
                new ComplaintCategory("Room Maintenance", "Painting, plaster, window glass, ceiling seepage", 72),
                new ComplaintCategory("Mess", "Dining hall hygiene, food quality, seating, water", 24),
                new ComplaintCategory("Other", "General hostel grievances or miscellaneous issues", 48)
        );
        for (ComplaintCategory cat : defaults) {
            if (categoryRepository.findByNameIgnoreCase(cat.getName()).isEmpty()) {
                categoryRepository.save(cat);
            }
        }
    }

    private void seedHostelsAndRooms() {
        // 1. Takshila Hostel (Boys): 3 floors (1, 2, 3), 14 rooms each (101..114, 201..214, 301..314), Left & Right 2 washrooms per floor
        Hostel takshila = ensureHostel(
                "Takshila Hostel",
                "TAKSHILA",
                "BOYS",
                3,
                42,
                2,
                "Left & Right Wing: 2 Washrooms per floor",
                "Floor 1: 101-114 (14 rooms) | Floor 2: 201-214 (14 rooms) | Floor 3: 301-314 (14 rooms)",
                "Dr. Rajesh Sharma",
                "9876500101"
        );
        ensureRooms(takshila, 1, 14);
        ensureRooms(takshila, 2, 14);
        ensureRooms(takshila, 3, 14);

        // 2. Tejaswini Hostel (Girls): 2 floors (Floor 2 & Floor 3), Floor 2 has 7 rooms (201..207), Floor 3 has 14 rooms (301..314)
        Hostel tejaswini = ensureHostel(
                "Tejaswini Hostel",
                "TEJASWINI",
                "GIRLS",
                2,
                21,
                2,
                "Left & Right Wing: 2 Washrooms per floor",
                "Floor 2: 201-207 (7 rooms) | Floor 3: 301-314 (14 rooms)",
                "Dr. Meera Kulkarni",
                "9876500102"
        );
        ensureRooms(tejaswini, 2, 7);
        ensureRooms(tejaswini, 3, 14);

        // 3. Nalanda Hostel (Boys): 2 floors (1, 2), 7 rooms each (101..107, 201..207)
        Hostel nalanda = ensureHostel(
                "Nalanda Hostel",
                "NALANDA",
                "BOYS",
                2,
                14,
                2,
                "Left & Right Wing: 2 Washrooms per floor",
                "Floor 1: 101-107 (7 rooms) | Floor 2: 201-207 (7 rooms)",
                "Prof. Vikram Nair",
                "9876500103"
        );
        ensureRooms(nalanda, 1, 7);
        ensureRooms(nalanda, 2, 7);

        // Safely migrate any references from legacy placeholder hostels before deleting them
        Map<String, Hostel> legacyMapping = Map.of(
                "BLK-A", takshila,
                "BLK-B", nalanda,
                "BLK-C", tejaswini
        );
        for (Map.Entry<String, Hostel> entry : legacyMapping.entrySet()) {
            hostelRepository.findByCodeIgnoreCase(entry.getKey()).ifPresent(legacy -> {
                Hostel target = entry.getValue();
                for (Student st : studentRepository.findAll()) {
                    if (st.getHostel() != null && st.getHostel().getId().equals(legacy.getId())) {
                        st.setHostel(target);
                        st.setHostelBlock(target.getName());
                        st.setRoom(null);
                        studentRepository.save(st);
                    }
                }
                for (Warden w : wardenRepository.findAll()) {
                    if (w.getAssignedHostel() != null && w.getAssignedHostel().getId().equals(legacy.getId())) {
                        w.setAssignedHostel(target);
                        w.setHostelBlock(target.getName());
                        wardenRepository.save(w);
                    }
                }
                for (Complaint c : complaintRepository.findAll()) {
                    if (c.getHostel() != null && c.getHostel().getId().equals(legacy.getId())) {
                        c.setHostel(target);
                        c.setHostelBlock(target.getName());
                        complaintRepository.save(c);
                    }
                }
                for (User u : userRepository.findAll()) {
                    if (legacy.getName().equalsIgnoreCase(u.getHostelBlock())) {
                        u.setHostelBlock(target.getName());
                        userRepository.save(u);
                    }
                }
                List<Room> oldRooms = roomRepository.findByHostelId(legacy.getId());
                if (!oldRooms.isEmpty()) {
                    roomRepository.deleteAll(oldRooms);
                }
                hostelRepository.delete(legacy);
            });
        }
    }

    private Hostel ensureHostel(
            String name,
            String code,
            String type,
            int totalFloors,
            int totalRooms,
            int washroomsPerFloor,
            String facilities,
            String floorSummary,
            String wardenName,
            String contactPhone) {
        Hostel h = hostelRepository.findByCodeIgnoreCase(code).orElseGet(Hostel::new);
        h.setName(name);
        h.setCode(code);
        h.setType(type);
        h.setTotalFloors(totalFloors);
        h.setTotalRooms(totalRooms);
        h.setWashroomsPerFloor(washroomsPerFloor);
        h.setFacilities(facilities);
        h.setFloorSummary(floorSummary);
        h.setWardenName(wardenName);
        h.setContactPhone(contactPhone);
        h.setAddress("Main Campus Hostel Zone");
        return hostelRepository.save(h);
    }

    private void ensureRooms(Hostel hostel, int floor, int roomCount) {
        for (int num = 1; num <= roomCount; num++) {
            String roomNum = String.format("%d%02d", floor, num);
            if (roomRepository.findByHostelIdAndRoomNumber(hostel.getId(), roomNum).isEmpty()) {
                Room r = new Room();
                r.setHostel(hostel);
                r.setFloor(floor);
                r.setRoomNumber(roomNum);
                r.setCapacity(2);
                r.setOccupiedCount(0);
                r.setStatus("AVAILABLE");
                roomRepository.save(r);
            }
        }
    }

    private void seedDefaultAccounts() {
        if (userRepository.findByEmail("admin@hostelconnect.edu").isEmpty()) {
            User admin = new User();
            admin.setName("System Administrator");
            admin.setEmail("admin@hostelconnect.edu");
            admin.setPhone("9800000001");
            admin.setPassword(passwordEncoder.encode("Admin@123"));
            admin.setRole("ADMIN");
            admin.setEmployeeId("ADM-001");
            admin.setActive(true);
            userRepository.save(admin);
        }

        Hostel takshila = hostelRepository.findByCodeIgnoreCase("TAKSHILA").orElse(null);

        User wardenUser = userRepository.findByEmail("warden@hostelconnect.edu").orElse(null);
        if (wardenUser == null) {
            wardenUser = new User();
            wardenUser.setName("Dr. Rajesh Sharma");
            wardenUser.setEmail("warden@hostelconnect.edu");
            wardenUser.setPhone("9876500101");
            wardenUser.setPassword(passwordEncoder.encode("Warden@123"));
            wardenUser.setRole("WARDEN");
            wardenUser.setEmployeeId("WRD-101");
            wardenUser.setHostelBlock("Takshila Hostel");
            wardenUser.setActive(true);
            wardenUser = userRepository.save(wardenUser);
        } else if ("Block A - Aryabhatta".equalsIgnoreCase(wardenUser.getHostelBlock())) {
            wardenUser.setHostelBlock("Takshila Hostel");
            wardenUser = userRepository.save(wardenUser);
        }
        final User finalWarden = wardenUser;
        if (wardenRepository.findByUserId(finalWarden.getId()).isEmpty()) {
            Warden w = new Warden();
            w.setUser(finalWarden);
            w.setEmployeeCode("WRD-101");
            w.setHostelBlock("Takshila Hostel");
            w.setOfficeRoom("G-01");
            w.setAssignedHostel(takshila);
            wardenRepository.save(w);
        }

        if (userRepository.findByEmail("staffmanager@hostelconnect.edu").isEmpty()) {
            User manager = new User();
            manager.setName("Vikram Chauhan");
            manager.setEmail("staffmanager@hostelconnect.edu");
            manager.setPhone("9811100200");
            manager.setPassword(passwordEncoder.encode("Manager@123"));
            manager.setRole("STAFF_MANAGER");
            manager.setEmployeeId("STM-101");
            manager.setSpecialty("Maintenance Team Supervisor");
            manager.setActive(true);
            userRepository.save(manager);
        }

        User stuUser = userRepository.findByEmail("student@hostelconnect.edu").orElse(null);
        if (stuUser == null) {
            stuUser = new User();
            stuUser.setName("Aarav Mehta");
            stuUser.setEmail("student@hostelconnect.edu");
            stuUser.setPhone("9822200301");
            stuUser.setPassword(passwordEncoder.encode("Student@123"));
            stuUser.setRole("STUDENT");
            stuUser.setStudentId("2026CS1042");
            stuUser.setHostelBlock("Takshila Hostel");
            stuUser.setRoomNumber("104");
            stuUser.setActive(true);
            stuUser = userRepository.save(stuUser);
        } else if ("Block A - Aryabhatta".equalsIgnoreCase(stuUser.getHostelBlock())) {
            stuUser.setHostelBlock("Takshila Hostel");
            stuUser = userRepository.save(stuUser);
        }
        final User finalStu = stuUser;
        if (studentRepository.findByUserId(finalStu.getId()).isEmpty()) {
            Student st = new Student();
            st.setUser(finalStu);
            st.setStudentCode("2026CS1042");
            st.setStudentName(finalStu.getName());
            st.setHostelBlock("Takshila Hostel");
            st.setRoomNumber("104");
            st.setCourse("B.Tech Computer Science");
            st.setAcademicYear("3rd Year");
            st.setGuardianPhone("9822200399");
            st.setHostel(takshila);
            studentRepository.save(st);
        }

        for (Student st : studentRepository.findAll()) {
            if (st.getUser() != null && st.getUser().getName() != null) {
                String expectedName = st.getUser().getName().trim();
                if (!expectedName.equals(st.getStudentName())) {
                    st.setStudentName(expectedName);
                    studentRepository.save(st);
                }
            }
        }
    }

    private void seedDefaultVehicles() {
        // College owns 4 vehicles: 1 Scorpio, 2 Bolero Neo, 1 Mahindra Bolero
        Vehicle scorpio = ensureVehicle(
                "CG-04-HC-1001",
                "SUV",
                "Mahindra Scorpio",
                7,
                "Mahesh Patil",
                "9890011001",
                "DL-20190045",
                "College Scorpio — Medical emergencies, official & campus transport"
        );
        Vehicle boleroNeo1 = ensureVehicle(
                "CG-04-HC-1002",
                "SUV",
                "Mahindra Bolero Neo (Unit 1)",
                7,
                "Kiran Deshmukh",
                "9890011002",
                "DL-20180112",
                "College Bolero Neo #1 — Hospital visits & student official trips"
        );
        Vehicle boleroNeo2 = ensureVehicle(
                "CG-04-HC-1003",
                "SUV",
                "Mahindra Bolero Neo (Unit 2)",
                7,
                "Sanjay Jadhav",
                "9890011003",
                "DL-20200231",
                "College Bolero Neo #2 — College events & educational trips"
        );
        ensureVehicle(
                "CG-04-HC-1004",
                "SUV",
                "Mahindra Bolero",
                9,
                "Raju Yadav",
                "9890011004",
                "DL-20210388",
                "College Mahindra Bolero — Group student transport & hostel logistics"
        );

        // Migrate any existing references from legacy placeholder vehicles and delete legacy rows
        Map<String, Vehicle> legacyVehicles = Map.of(
                "MH-12-HC-1010", scorpio,
                "MH-12-HC-2020", boleroNeo1,
                "MH-12-HC-3030", boleroNeo2
        );
        for (Map.Entry<String, Vehicle> entry : legacyVehicles.entrySet()) {
            vehicleRepository.findByRegistrationNumberIgnoreCase(entry.getKey()).ifPresent(oldV -> {
                Vehicle replacement = entry.getValue();
                for (VehicleRequest vr : vehicleRequestRepository.findAll()) {
                    if (vr.getAssignedVehicle() != null && vr.getAssignedVehicle().getId().equals(oldV.getId())) {
                        vr.setAssignedVehicle(replacement);
                        vehicleRequestRepository.save(vr);
                    }
                }
                for (VehicleAssignment va : vehicleAssignmentRepository.findAll()) {
                    if (va.getVehicle() != null && va.getVehicle().getId().equals(oldV.getId())) {
                        va.setVehicle(replacement);
                        vehicleAssignmentRepository.save(va);
                    }
                }
                vehicleRepository.delete(oldV);
            });
        }
    }

    private Vehicle ensureVehicle(
            String regNo,
            String type,
            String modelName,
            int capacity,
            String driverName,
            String driverPhone,
            String driverLicense,
            String notes) {
        return vehicleRepository.findByRegistrationNumberIgnoreCase(regNo).orElseGet(() -> {
            Vehicle v = new Vehicle();
            v.setRegistrationNumber(regNo);
            v.setVehicleType(type);
            v.setModelName(modelName);
            v.setSeatingCapacity(capacity);
            v.setDriverName(driverName);
            v.setDriverPhone(driverPhone);
            v.setDriverLicense(driverLicense);
            v.setStatus("AVAILABLE");
            v.setNotes(notes);
            return vehicleRepository.save(v);
        });
    }

    private void seedInitialAnnouncement() {
        if (announcementRepository.count() == 0) {
            User warden = userRepository.findByEmail("warden@hostelconnect.edu").orElse(null);
            Announcement a = new Announcement();
            a.setTitle("Welcome to HostelConnect Portal");
            a.setContent("Takshila Hostel (Boys), Tejaswini Hostel (Girls), and Nalanda Hostel (Boys) maintenance complaints, service requests, and college transport (Scorpio, 2x Bolero Neo, Mahindra Bolero) are managed centrally here.");
            a.setCategory("GENERAL");
            a.setTargetBlock("ALL");
            a.setPinned(true);
            a.setAuthor(warden);
            announcementRepository.save(a);
        }
    }
}
