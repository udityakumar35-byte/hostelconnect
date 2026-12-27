package com.example.hostelconnect.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.example.hostelconnect.entity.Hostel;

public interface HostelRepository extends JpaRepository<Hostel, Long> {
    Optional<Hostel> findByCodeIgnoreCase(String code);
    Optional<Hostel> findByNameIgnoreCase(String name);
}
