package com.example.hostelconnect.service;

import java.util.List;
import java.util.Optional;

import org.springframework.stereotype.Service;

import com.example.hostelconnect.entity.Department;
import com.example.hostelconnect.repository.DepartmentRepository;

@Service
public class DepartmentService {

    private final DepartmentRepository departmentRepository;

    public DepartmentService(DepartmentRepository departmentRepository) {
        this.departmentRepository = departmentRepository;
    }

    // Create Department
    public Department saveDepartment(Department department) {
        return departmentRepository.save(department);
    }

    // Get All Departments
    public List<Department> getAllDepartments() {
        return departmentRepository.findAll();
    }

    // Get Department by ID
    public Optional<Department> getDepartmentById(Long id) {
        return departmentRepository.findById(id);
    }

    // Update Department
    public Department updateDepartment(
            Long id,
            Department updatedDepartment) {

        Department existingDepartment =
                departmentRepository.findById(id).orElse(null);

        if (existingDepartment != null) {

            existingDepartment.setName(
                    updatedDepartment.getName());

            existingDepartment.setDescription(
                    updatedDepartment.getDescription());

            return departmentRepository.save(existingDepartment);
        }

        return null;
    }

    // Delete Department
    public void deleteDepartment(Long id) {
        departmentRepository.deleteById(id);
    }
}