package com.campusq.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class ReviewReplyRequest {

    @NotBlank(message = "Reply cannot be blank")
    @Size(max = 600, message = "Reply cannot exceed 600 characters")
    private String reply;

    public String getReply() {
        return reply;
    }

    public void setReply(String reply) {
        this.reply = reply;
    }
}
