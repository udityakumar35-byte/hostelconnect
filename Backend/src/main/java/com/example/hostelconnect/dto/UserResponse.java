package com.example.hostelconnect.dto;

import java.time.LocalDateTime;

public class UserResponse {

    private Long id;
    private String name;
    private String email;
    private String phone;
    private String role;
    private int points;
    private String studentId;
    private String employeeId;
    private String hostelBlock;
    private String roomNumber;
    private String specialty;
    private Boolean active;
    private LocalDateTime createdAt;

    public UserResponse() {
    }

    public UserResponse(
            Long id,
            String name,
            String email,
            String phone,
            String role,
            int points) {
        this.id = id;
        this.name = name;
        this.email = email;
        this.phone = phone;
        this.role = role;
        this.points = points;
        this.active = true;
    }

    public UserResponse(
            Long id,
            String name,
            String email,
            String phone,
            String role,
            int points,
            String studentId,
            String employeeId,
            String hostelBlock,
            String roomNumber,
            String specialty,
            Boolean active,
            LocalDateTime createdAt) {
        this(id, name, email, phone, role, points);
        this.studentId = studentId;
        this.employeeId = employeeId;
        this.hostelBlock = hostelBlock;
        this.roomNumber = roomNumber;
        this.specialty = specialty;
        this.active = active;
        this.createdAt = createdAt;
    }

    public Long getId() { return id; }
    public String getName() { return name; }
    public String getEmail() { return email; }
    public String getPhone() { return phone; }
    public String getRole() { return role; }
    public int getPoints() { return points; }
    public String getStudentId() { return studentId; }
    public String getEmployeeId() { return employeeId; }
    public String getHostelBlock() { return hostelBlock; }
    public String getRoomNumber() { return roomNumber; }
    public String getSpecialty() { return specialty; }
    public Boolean getActive() { return active; }
    public LocalDateTime getCreatedAt() { return createdAt; }
}
