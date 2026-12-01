package com.campusq.service;

import com.campusq.dto.response.FavouriteStateResponse;
import com.campusq.dto.response.ProductResponse;
import com.campusq.dto.response.VendorSummaryResponse;
import com.campusq.entity.AppUser;
import com.campusq.entity.Product;
import com.campusq.entity.StudentFavourite;
import com.campusq.entity.Vendor;
import com.campusq.enums.Role;
import com.campusq.enums.VendorStatus;
import com.campusq.exception.BadRequestException;
import com.campusq.exception.ForbiddenException;
import com.campusq.exception.ResourceNotFoundException;
import com.campusq.repository.ProductRepository;
import com.campusq.repository.StudentFavouriteRepository;
import com.campusq.repository.UserRepository;
import com.campusq.repository.VendorCategoryMappingRepository;
import com.campusq.repository.VendorRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@Service
public class FavouriteService {

    private final StudentFavouriteRepository favouriteRepository;
    private final UserRepository userRepository;
    private final VendorRepository vendorRepository;
    private final ProductRepository productRepository;
    private final VendorCategoryMappingRepository mappingRepository;
    private final ReviewService reviewService;

    public FavouriteService(
            StudentFavouriteRepository favouriteRepository,
            UserRepository userRepository,
            VendorRepository vendorRepository,
            ProductRepository productRepository,
            VendorCategoryMappingRepository mappingRepository,
            ReviewService reviewService) {

        this.favouriteRepository = favouriteRepository;
        this.userRepository = userRepository;
        this.vendorRepository = vendorRepository;
        this.productRepository = productRepository;
        this.mappingRepository = mappingRepository;
        this.reviewService = reviewService;
    }

    @Transactional(readOnly = true)
    public FavouriteStateResponse getFavourites(String studentEmail) {
        AppUser student = getStudentOrStaff(studentEmail);
        List<StudentFavourite> entries = favouriteRepository.findByStudentEmailOrderByCreatedAtDesc(student.getEmail());

        List<Long> vendorIds = new ArrayList<>();
        List<Long> productIds = new ArrayList<>();
        List<VendorSummaryResponse> vendors = new ArrayList<>();
        List<ProductResponse> products = new ArrayList<>();

        for (StudentFavourite fav : entries) {
            if (fav.getVendor() != null) {
                Vendor v = fav.getVendor();
                vendorIds.add(v.getId());
                if (v.getApprovalStatus() == VendorStatus.APPROVED) {
                    vendors.add(mapVendorSummary(v));
                }
            }
            if (fav.getProduct() != null) {
                Product p = fav.getProduct();
                productIds.add(p.getId());
                if (!p.isDeleted() && p.getVendor().getApprovalStatus() == VendorStatus.APPROVED) {
                    products.add(mapProductResponse(p));
                }
            }
        }

        FavouriteStateResponse response = new FavouriteStateResponse();
        response.setVendorIds(vendorIds);
        response.setProductIds(productIds);
        response.setVendors(reviewService.enrichVendorSummaries(vendors));
        response.setProducts(products);
        return response;
    }

    @Transactional
    public Map<String, Object> toggleVendorFavourite(String studentEmail, Long vendorId) {
        AppUser student = getStudentOrStaff(studentEmail);
        Vendor vendor = vendorRepository.findById(vendorId)
                .orElseThrow(() -> new ResourceNotFoundException("Vendor not found"));

        if (vendor.getUser().getCollege() == null
                || !vendor.getUser().getCollege().getId().equals(student.getCollege().getId())) {
            throw new ForbiddenException("You can only favourite vendors from your college");
        }

        var existing = favouriteRepository.findByStudentIdAndVendorId(student.getId(), vendorId);
        if (existing.isPresent()) {
            favouriteRepository.delete(existing.get());
            return Map.of("favourited", false, "vendorId", vendorId);
        }

        StudentFavourite fav = new StudentFavourite();
        fav.setStudent(student);
        fav.setVendor(vendor);
        favouriteRepository.save(fav);
        return Map.of("favourited", true, "vendorId", vendorId);
    }

    @Transactional
    public Map<String, Object> toggleProductFavourite(String studentEmail, Long productId) {
        AppUser student = getStudentOrStaff(studentEmail);
        Product product = productRepository.findByIdAndDeletedFalse(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found"));

        if (product.getVendor().getUser().getCollege() == null
                || !product.getVendor().getUser().getCollege().getId().equals(student.getCollege().getId())) {
            throw new ForbiddenException("You can only favourite products from your college");
        }

        var existing = favouriteRepository.findByStudentIdAndProductId(student.getId(), productId);
        if (existing.isPresent()) {
            favouriteRepository.delete(existing.get());
            return Map.of("favourited", false, "productId", productId);
        }

        StudentFavourite fav = new StudentFavourite();
        fav.setStudent(student);
        fav.setProduct(product);
        favouriteRepository.save(fav);
        return Map.of("favourited", true, "productId", productId);
    }

    private AppUser getStudentOrStaff(String studentEmail) {
        AppUser student = userRepository.findByEmail(studentEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Account not found"));

        if (student.getRole() != Role.STUDENT && student.getRole() != Role.STAFF) {
            throw new ForbiddenException("Only students or staff can manage favourites");
        }
        if (student.getCollege() == null) {
            throw new BadRequestException("Account is not assigned to a college");
        }
        return student;
    }

    private VendorSummaryResponse mapVendorSummary(Vendor vendor) {
        VendorSummaryResponse response = new VendorSummaryResponse();
        response.setVendorId(vendor.getId());
        response.setShopName(vendor.getShopName());
        response.setDescription(vendor.getDescription());
        response.setLocation(vendor.getLocation());
        response.setApprovalStatus(vendor.getApprovalStatus());
        response.setAvailable(vendor.isAvailable());
        response.setCategories(
                mappingRepository.findByVendorId(vendor.getId()).stream()
                        .map(m -> m.getCategory().getName())
                        .toList()
        );
        response.setCustomCategory(vendor.getCustomCategory());
        response.setQrCodeImage(vendor.getQrCodeImage());
        response.setShopImage(vendor.getShopImage());
        response.setCollegeCode(
                vendor.getUser() != null && vendor.getUser().getCollege() != null
                        ? vendor.getUser().getCollege().getCollegeCode()
                        : null
        );
        return response;
    }

    private ProductResponse mapProductResponse(Product product) {
        ProductResponse response = new ProductResponse();
        response.setId(product.getId());
        response.setName(product.getName());
        response.setDescription(product.getDescription());
        response.setPrice(product.getPrice());
        response.setImageUrl(product.getImageUrl());
        response.setStockQuantity(product.getStockQuantity());
        response.setAvailable(product.isAvailable());
        response.setVendorId(product.getVendor().getId());
        response.setVendorName(product.getVendor().getShopName());
        response.setCreatedAt(product.getCreatedAt());
        response.setUpdatedAt(product.getUpdatedAt());
        return response;
    }
}
