package com.aiu.scrs.controller;

import com.aiu.scrs.dto.LoginRequest;
import com.aiu.scrs.dto.RegisterRequest;
import com.aiu.scrs.dto.ApiResponse;
import com.aiu.scrs.model.User;
import com.aiu.scrs.service.AuthService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import javax.validation.Valid;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
@Slf4j
@CrossOrigin(origins = "*")
public class AuthController {

    private final AuthService authService;

    @PostMapping("/login")
    public ResponseEntity<?> authenticateUser(@Valid @RequestBody LoginRequest loginRequest) {
        log.info("Login attempt for student ID: {}", loginRequest.getStudentId());
        try {
            String token = authService.authenticate(loginRequest);
            User user = authService.getUserByStudentId(loginRequest.getStudentId());

            return ResponseEntity.ok(new ApiResponse(true, "Login successful",
                    new LoginResponse(token, user)));
        } catch (Exception e) {
            log.error("Login failed: {}", e.getMessage());
            return ResponseEntity.badRequest()
                    .body(new ApiResponse(false, "Login failed: " + e.getMessage(), null));
        }
    }

    @PostMapping("/register")
    public ResponseEntity<?> registerUser(@Valid @RequestBody RegisterRequest registerRequest) {
        log.info("Registration attempt for student ID: {}", registerRequest.getStudentId());
        try {
            User user = authService.register(registerRequest);
            return ResponseEntity.ok(new ApiResponse(true, "Registration successful", user));
        } catch (Exception e) {
            log.error("Registration failed: {}", e.getMessage());
            return ResponseEntity.badRequest()
                    .body(new ApiResponse(false, "Registration failed: " + e.getMessage(), null));
        }
    }

    // Helper class for login response
    private static class LoginResponse {
        private String token;
        private User user;

        public LoginResponse(String token, User user) {
            this.token = token;
            this.user = user;
        }

        // Getters
        public String getToken() { return token; }
        public User getUser() { return user; }
    }
}