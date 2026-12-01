package com.campusq.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import java.util.List;

public class BulkProductActionRequest {

    @NotEmpty(message = "Select at least one product")
    private List<Long> productIds;

    @NotBlank(message = "Bulk action is required (ENABLE, DISABLE, RESTOCK)")
    private String action;

    private Integer stockDelta;

    public List<Long> getProductIds() {
        return productIds;
    }

    public void setProductIds(List<Long> productIds) {
        this.productIds = productIds;
    }

    public String getAction() {
        return action;
    }

    public void setAction(String action) {
        this.action = action;
    }

    public Integer getStockDelta() {
        return stockDelta;
    }

    public void setStockDelta(Integer stockDelta) {
        this.stockDelta = stockDelta;
    }
}
