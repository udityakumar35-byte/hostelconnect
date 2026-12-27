package com.example.hostelconnect.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.example.hostelconnect.entity.Department;

public interface DepartmentRepository extends JpaRepository<Department, Long> {
}