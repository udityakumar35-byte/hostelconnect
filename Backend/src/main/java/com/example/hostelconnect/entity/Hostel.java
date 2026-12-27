package com.example.hostelconnect.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.validation.constraints.NotBlank;

@Entity
@Table(name = "hostels")
public class Hostel {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank(message = "Hostel name is required")
    @Column(unique = true, nullable = false)
    private String name;

    @NotBlank(message = "Hostel code is required")
    @Column(unique = true, nullable = false)
    private String code;

    private String type; // BOYS, GIRLS, CO_ED
    private Integer totalFloors = 3;
    private Integer totalRooms = 42;
    private Integer washroomsPerFloor = 2;
    private String facilities;
    private String floorSummary;
    private String wardenName;
    private String contactPhone;
    private String address;

    public Hostel() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getCode() { return code; }
    public void setCode(String code) { this.code = code; }

    public String getType() { return type; }
    public void setType(String type) { this.type = type; }

    public Integer getTotalFloors() { return totalFloors; }
    public void setTotalFloors(Integer totalFloors) { this.totalFloors = totalFloors; }

    public Integer getTotalRooms() { return totalRooms; }
    public void setTotalRooms(Integer totalRooms) { this.totalRooms = totalRooms; }

    public Integer getWashroomsPerFloor() { return washroomsPerFloor; }
    public void setWashroomsPerFloor(Integer washroomsPerFloor) { this.washroomsPerFloor = washroomsPerFloor; }

    public String getFacilities() { return facilities; }
    public void setFacilities(String facilities) { this.facilities = facilities; }

    public String getFloorSummary() { return floorSummary; }
    public void setFloorSummary(String floorSummary) { this.floorSummary = floorSummary; }

    public String getWardenName() { return wardenName; }
    public void setWardenName(String wardenName) { this.wardenName = wardenName; }

    public String getContactPhone() { return contactPhone; }
    public void setContactPhone(String contactPhone) { this.contactPhone = contactPhone; }

    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }
}
