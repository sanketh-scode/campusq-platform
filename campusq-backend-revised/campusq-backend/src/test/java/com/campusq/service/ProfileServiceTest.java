package com.campusq.service;

import com.campusq.dto.request.PasswordChangeRequest;
import com.campusq.dto.request.ProfileUpdateRequest;
import com.campusq.dto.response.UserProfileResponse;
import com.campusq.entity.AppUser;
import com.campusq.enums.Role;
import com.campusq.exception.BadRequestException;
import com.campusq.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ProfileServiceTest {

    @Mock
    private UserRepository userRepository;
    @Mock
    private PasswordEncoder passwordEncoder;

    @InjectMocks
    private ProfileService profileService;

    @Test
    void updateProfile_shouldTrimAndPersistName() {
        AppUser user = new AppUser();
        user.setFullName("Old Name");
        user.setEmail("user@mvit.edu");
        user.setRole(Role.STUDENT);

        ProfileUpdateRequest req = new ProfileUpdateRequest();
        req.setFullName("  Aarav Sharma  ");

        when(userRepository.findByEmail("user@mvit.edu")).thenReturn(Optional.of(user));
        when(userRepository.save(any(AppUser.class))).thenAnswer(inv -> inv.getArgument(0));

        UserProfileResponse res = profileService.updateProfile("user@mvit.edu", req);
        assertEquals("Aarav Sharma", res.getFullName());
    }

    @Test
    void changePassword_shouldValidateCurrentPassword() {
        AppUser user = new AppUser();
        user.setEmail("user@mvit.edu");
        user.setPassword("encodedOld");

        PasswordChangeRequest req = new PasswordChangeRequest();
        req.setCurrentPassword("wrongPass");
        req.setNewPassword("NewPassword@123");

        when(userRepository.findByEmail("user@mvit.edu")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("wrongPass", "encodedOld")).thenReturn(false);

        assertThrows(BadRequestException.class, () -> profileService.changePassword("user@mvit.edu", req));

        req.setCurrentPassword("correctOld");
        when(passwordEncoder.matches("correctOld", "encodedOld")).thenReturn(true);
        when(passwordEncoder.matches("NewPassword@123", "encodedOld")).thenReturn(false);
        when(passwordEncoder.encode("NewPassword@123")).thenReturn("encodedNew");

        profileService.changePassword("user@mvit.edu", req);
        verify(userRepository).save(user);
        assertEquals("encodedNew", user.getPassword());
    }
}
