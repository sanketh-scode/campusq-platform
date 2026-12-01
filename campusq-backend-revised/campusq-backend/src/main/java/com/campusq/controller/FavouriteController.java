package com.campusq.controller;

import com.campusq.dto.response.FavouriteStateResponse;
import com.campusq.service.FavouriteService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/favourites")
public class FavouriteController {

    private final FavouriteService favouriteService;

    public FavouriteController(FavouriteService favouriteService) {
        this.favouriteService = favouriteService;
    }

    @GetMapping
    public ResponseEntity<FavouriteStateResponse> getFavourites(Authentication authentication) {
        return ResponseEntity.ok(favouriteService.getFavourites(authentication.getName()));
    }

    @PostMapping("/vendors/{vendorId}")
    public ResponseEntity<Map<String, Object>> toggleVendorFavourite(
            @PathVariable Long vendorId,
            Authentication authentication) {
        return ResponseEntity.ok(favouriteService.toggleVendorFavourite(authentication.getName(), vendorId));
    }

    @PostMapping("/products/{productId}")
    public ResponseEntity<Map<String, Object>> toggleProductFavourite(
            @PathVariable Long productId,
            Authentication authentication) {
        return ResponseEntity.ok(favouriteService.toggleProductFavourite(authentication.getName(), productId));
    }
}
