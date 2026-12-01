package com.campusq.service;

import com.campusq.entity.AppUser;
import com.campusq.repository.UserRepository;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class CustomUserDetailsService implements UserDetailsService {

    private static final long CACHE_TTL_MS = 15_000L;
    private static final int MAX_CACHE_ENTRIES = 1000;

    private final UserRepository userRepository;
    private final Map<String, CachedUser> authCache = new ConcurrentHashMap<>();

    public CustomUserDetailsService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Override
    public UserDetails loadUserByUsername(String email) throws UsernameNotFoundException {
        if (email == null) {
            throw new UsernameNotFoundException("Email cannot be null");
        }
        String key = email.trim().toLowerCase(java.util.Locale.ROOT);
        long now = System.currentTimeMillis();

        CachedUser cached = authCache.get(key);
        if (cached != null && (now - cached.cachedAtMs) < CACHE_TTL_MS) {
            return cached.userDetails;
        }

        AppUser appUser = userRepository.findByEmail(key)
                .or(() -> userRepository.findByEmail(email))
                .orElseThrow(() -> new UsernameNotFoundException(
                        "User not found with email: " + email
                ));

        UserDetails details = User.builder()
                .username(appUser.getEmail())
                .password(appUser.getPassword())
                .disabled(!appUser.isActive())
                .roles(appUser.getRole().name())
                .build();

        if (authCache.size() >= MAX_CACHE_ENTRIES) {
            authCache.clear();
        }
        authCache.put(key, new CachedUser(details, now));
        return details;
    }

    public void evictUser(String email) {
        if (email != null) {
            authCache.remove(email.trim().toLowerCase(java.util.Locale.ROOT));
        }
    }

    public void evictAll() {
        authCache.clear();
    }

    private record CachedUser(UserDetails userDetails, long cachedAtMs) {
    }
}
