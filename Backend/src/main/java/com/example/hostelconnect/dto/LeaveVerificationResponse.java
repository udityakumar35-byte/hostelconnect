package com.example.hostelconnect.dto;

public class LeaveVerificationResponse {

    private boolean valid;
    private String verificationState; // VALID_ACTIVE, UPCOMING, EXPIRED, COMPLETED, NOT_APPROVED, NOT_FOUND
    private String message;
    private LeaveApplicationDto leave;

    public boolean isValid() {
        return valid;
    }

    public void setValid(boolean valid) {
        this.valid = valid;
    }

    public String getVerificationState() {
        return verificationState;
    }

    public void setVerificationState(String verificationState) {
        this.verificationState = verificationState;
    }

    public String getMessage() {
        return message;
    }

    public void setMessage(String message) {
        this.message = message;
    }

    public LeaveApplicationDto getLeave() {
        return leave;
    }

    public void setLeave(LeaveApplicationDto leave) {
        this.leave = leave;
    }
}
