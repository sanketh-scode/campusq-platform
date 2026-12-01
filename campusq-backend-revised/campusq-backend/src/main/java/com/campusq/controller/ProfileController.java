package com.campusq.controller;

import com.campusq.dto.request.PasswordChangeRequest;
import com.campusq.dto.request.ProfileUpdateRequest;
import com.campusq.dto.response.UserProfileResponse;
import com.campusq.service.CustomUserDetailsService;
import com.campusq.service.ProfileService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/profile")
public class ProfileController {

    private final ProfileService profileService;
    private final CustomUserDetailsService userDetailsService;

    public ProfileController(ProfileService profileService, CustomUserDetailsService userDetailsService) {
        this.profileService = profileService;
        this.userDetailsService = userDetailsService;
    }

    @GetMapping
    public ResponseEntity<UserProfileResponse> getProfile(Authentication authentication) {
        return ResponseEntity.ok(profileService.getProfile(authentication.getName()));
    }

    @PutMapping
    public ResponseEntity<UserProfileResponse> updateProfile(
            @Valid @RequestBody ProfileUpdateRequest request,
            Authentication authentication) {
        return ResponseEntity.ok(profileService.updateProfile(authentication.getName(), request));
    }

    @PutMapping("/password")
    public ResponseEntity<Map<String, String>> changePassword(
            @Valid @RequestBody PasswordChangeRequest request,
            Authentication authentication) {
        profileService.changePassword(authentication.getName(), request);
        userDetailsService.evictUser(authentication.getName());
        return ResponseEntity.ok(Map.of("message", "Password updated successfully"));
    }
}
