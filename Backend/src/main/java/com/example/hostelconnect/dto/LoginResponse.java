package com.example.hostelconnect.dto;

public class LoginResponse {

    private String token;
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

    public LoginResponse() {
    }

    public LoginResponse(
            String token,
            Long id,
            String name,
            String email,
            String phone,
            String role,
            int points) {
        this.token = token;
        this.id = id;
        this.name = name;
        this.email = email;
        this.phone = phone;
        this.role = role;
        this.points = points;
    }

    public LoginResponse(
            String token,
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
            String specialty) {
        this(token, id, name, email, phone, role, points);
        this.studentId = studentId;
        this.employeeId = employeeId;
        this.hostelBlock = hostelBlock;
        this.roomNumber = roomNumber;
        this.specialty = specialty;
    }

    public String getToken() { return token; }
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
}
