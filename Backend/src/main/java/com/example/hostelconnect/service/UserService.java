package com.example.hostelconnect.service;

import java.util.List;
import java.util.Optional;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import com.example.hostelconnect.dto.LoginResponse;
import com.example.hostelconnect.dto.UserResponse;
import com.example.hostelconnect.entity.User;
import com.example.hostelconnect.repository.UserRepository;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public UserService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService) {

        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

   public UserResponse saveUser(User user) {

    // Check if email already exists
    if (userRepository.findByEmail(user.getEmail()).isPresent()) {
        throw new RuntimeException("Email already registered");
    }

    // New users are always CITIZEN
    user.setRole("CITIZEN");

    // Hash password
    String hashedPassword =
            passwordEncoder.encode(user.getPassword());

    user.setPassword(hashedPassword);

    User savedUser = userRepository.save(user);

    return convertToResponse(savedUser);
}

    public List<UserResponse> getAllUsers() {

        return userRepository.findAll()
                .stream()
                .map(this::convertToResponse)
                .toList();
    }

    public Optional<UserResponse> getUserById(Long id) {

        return userRepository.findById(id)
                .map(this::convertToResponse);
    }

    public UserResponse updateUser(Long id, User updatedUser) {

        User existingUser =
                userRepository.findById(id).orElse(null);

        if (existingUser != null) {

            existingUser.setName(updatedUser.getName());
            existingUser.setEmail(updatedUser.getEmail());
            existingUser.setPhone(updatedUser.getPhone());

            if (updatedUser.getPassword() != null
                    && !updatedUser.getPassword().isBlank()) {

                String hashedPassword =
                        passwordEncoder.encode(
                                updatedUser.getPassword()
                        );

                existingUser.setPassword(hashedPassword);
            }

            existingUser.setRole(updatedUser.getRole());
            existingUser.setPoints(updatedUser.getPoints());

            User savedUser = userRepository.save(existingUser);

            return convertToResponse(savedUser);
        }

        return null;
    }

    public LoginResponse login(String email, String password) {

        Optional<User> user =
                userRepository.findByEmail(email);

        if (user.isPresent()) {

            User existingUser = user.get();

            if (passwordEncoder.matches(
                    password,
                    existingUser.getPassword())) {

                String token = jwtService.generateToken(
                        existingUser.getEmail(),
                        existingUser.getRole()
                );

                return new LoginResponse(
                        token,
                        existingUser.getId(),
                        existingUser.getName(),
                        existingUser.getEmail(),
                        existingUser.getPhone(),
                        existingUser.getRole(),
                        existingUser.getPoints()
                );
            }
        }

        throw new RuntimeException("Invalid email or password");
    }

    public void deleteUser(Long id) {
        userRepository.deleteById(id);
    }

    // Convert User entity into safe response
    private UserResponse convertToResponse(User user) {

        return new UserResponse(
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getPhone(),
                user.getRole(),
                user.getPoints()
        );
    }
}