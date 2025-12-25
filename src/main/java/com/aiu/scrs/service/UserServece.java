// src/main/java/com/aiu/scrs/service/UserService.java
package com.aiu.scrs.service;

import com.aiu.scrs.model.User;
import com.aiu.scrs.model.UserRole;
import com.aiu.scrs.repository.UserRepository;
import com.aiu.scrs.dto.RegisterRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class UserService {
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public User registerStudent(RegisterRequest request) {
        // Validate student ID format (AIU format)
        if (!request.getStudentId().matches("^[A-Z0-9]{8,}$")) {
            throw new RuntimeException("Invalid student ID format");
        }

        if (userRepository.existsByStudentId(request.getStudentId())) {
            throw new RuntimeException("Student ID already registered");
        }

        if (userRepository.existsByEmail(request.getEmail())) {
            throw new RuntimeException("Email already registered");
        }

        User user = new User();
        user.setStudentId(request.getStudentId());
        user.setEmail(request.getEmail());
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setFullName(request.getFullName());
        user.setRole(UserRole.STUDENT);

        return userRepository.save(user);
    }

    public List<User> getAllStaff() {
        return userRepository.findByRole(UserRole.STAFF);
    }

    public Optional<User> findByStudentId(String studentId) {
        return userRepository.findByStudentId(studentId);
    }
}