package com.campusq.dto.response;

import java.util.List;

public class FavouriteStateResponse {

    private List<Long> vendorIds;
    private List<Long> productIds;
    private List<VendorSummaryResponse> vendors;
    private List<ProductResponse> products;

    public List<Long> getVendorIds() {
        return vendorIds;
    }

    public void setVendorIds(List<Long> vendorIds) {
        this.vendorIds = vendorIds;
    }

    public List<Long> getProductIds() {
        return productIds;
    }

    public void setProductIds(List<Long> productIds) {
        this.productIds = productIds;
    }

    public List<VendorSummaryResponse> getVendors() {
        return vendors;
    }

    public void setVendors(List<VendorSummaryResponse> vendors) {
        this.vendors = vendors;
    }

    public List<ProductResponse> getProducts() {
        return products;
    }

    public void setProducts(List<ProductResponse> products) {
        this.products = products;
    }
}
