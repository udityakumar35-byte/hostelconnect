package com.example.hostelconnect.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
public class EmailService {

    private static final Logger log = LoggerFactory.getLogger(EmailService.class);

    private final ObjectProvider<JavaMailSender> mailSenderProvider;
    private final String mailUsername;
    private final String mailPassword;
    private final String mailFrom;

    public EmailService(
            ObjectProvider<JavaMailSender> mailSenderProvider,
            @Value("${spring.mail.username:}") String mailUsername,
            @Value("${spring.mail.password:}") String mailPassword,
            @Value("${app.mail.from:noreply@hostelconnect.edu}") String mailFrom) {
        this.mailSenderProvider = mailSenderProvider;
        this.mailUsername = mailUsername != null ? mailUsername.trim() : "";
        this.mailPassword = mailPassword != null ? mailPassword.trim() : "";
        this.mailFrom = mailFrom != null && !mailFrom.isBlank() ? mailFrom.trim() : "noreply@hostelconnect.edu";
    }

    public boolean isSmtpConfigured() {
        return !mailUsername.isEmpty() && !mailPassword.isEmpty() && mailSenderProvider.getIfAvailable() != null;
    }

    public boolean sendOtpEmail(String toEmail, String userName, String otp, String purpose) {
        boolean isReset = "RESET".equalsIgnoreCase(purpose);
        String subject = isReset
                ? "HostelConnect (SISTec-R) — Password Reset Code"
                : "HostelConnect (SISTec-R) — One-Time Sign-In Code";

        String greetingName = (userName != null && !userName.isBlank()) ? userName.trim() : "Hostel Resident";
        String actionText = isReset
                ? "reset your HostelConnect password"
                : "sign in to your HostelConnect portal";

        String body = "Hello " + greetingName + ",\n\n"
                + "Your 6-digit verification code to " + actionText + " is:\n\n"
                + "    " + otp + "\n\n"
                + "This code is valid for 10 minutes. Do not share it with anyone.\n"
                + "If you did not request this code, please ignore this email.\n\n"
                + "Regards,\n"
                + "HostelConnect Administration\n"
                + "Sagar Institute of Science, Technology & Research (SISTec-R), Ratibad Campus";

        return sendPlainEmail(toEmail, subject, body, "OTP(" + purpose + ") code=" + otp);
    }

    public boolean sendCredentialsEmail(
            String toEmail,
            String userName,
            String role,
            String rawPassword,
            String hostelBlock,
            String roomNumber,
            String codeLabel) {
        if (toEmail == null || toEmail.isBlank() || toEmail.endsWith("@no-phone.hostelconnect.edu")) {
            return false;
        }
        String greetingName = (userName != null && !userName.isBlank()) ? userName.trim() : "User";
        StringBuilder body = new StringBuilder();
        body.append("Hello ").append(greetingName).append(",\n\n");
        body.append("Your HostelConnect account for SISTec-R Ratibad Campus has been created.\n\n");
        body.append("Account Details:\n");
        body.append("- Role: ").append(role != null ? role : "STUDENT").append("\n");
        if (codeLabel != null && !codeLabel.isBlank()) {
            body.append("- ID / Enrollment Code: ").append(codeLabel).append("\n");
        }
        if (hostelBlock != null && !hostelBlock.isBlank()) {
            body.append("- Hostel: ").append(hostelBlock);
            if (roomNumber != null && !roomNumber.isBlank()) {
                body.append(" (Room ").append(roomNumber).append(")");
            }
            body.append("\n");
        }
        body.append("- Login Email: ").append(toEmail).append("\n");
        body.append("- Temporary Password: ").append(rawPassword).append("\n\n");
        body.append("Please sign in and change your password from My Profile -> Change Password.\n\n");
        body.append("Regards,\nHostelConnect Administration — SISTec-R, Ratibad Campus");

        return sendPlainEmail(
                toEmail,
                "Welcome to HostelConnect (SISTec-R) — Your Login Credentials",
                body.toString(),
                "Credentials email for " + toEmail
        );
    }

    private boolean sendPlainEmail(String toEmail, String subject, String body, String logHint) {
        if (!isSmtpConfigured()) {
            log.info("[MAIL-PREVIEW] To: {} | Subject: {} | {}", toEmail, subject, logHint);
            return false;
        }
        try {
            JavaMailSender sender = mailSenderProvider.getIfAvailable();
            if (sender == null) {
                log.warn("JavaMailSender bean unavailable for {}", toEmail);
                return false;
            }
            SimpleMailMessage msg = new SimpleMailMessage();
            msg.setFrom(mailFrom.isBlank() ? mailUsername : mailFrom);
            msg.setTo(toEmail);
            msg.setSubject(subject);
            msg.setText(body);
            sender.send(msg);
            log.info("Sent email '{}' to {}", subject, toEmail);
            return true;
        } catch (Exception ex) {
            log.warn("SMTP email delivery failed for {}: {}", toEmail, ex.getMessage());
            throw new RuntimeException("Could not send email via SMTP: " + ex.getMessage());
        }
    }
}
