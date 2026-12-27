package com.example.hostelconnect.dto;

public class AiImageClassifyRequest {
    private String photoUrl;
    private String imageBase64;
    private String context;
    private Double latitude;
    private Double longitude;

    public AiImageClassifyRequest() {}

    public String getPhotoUrl() { return photoUrl; }
    public void setPhotoUrl(String photoUrl) { this.photoUrl = photoUrl; }

    public String getImageBase64() { return imageBase64; }
    public void setImageBase64(String imageBase64) { this.imageBase64 = imageBase64; }

    public String getContext() { return context; }
    public void setContext(String context) { this.context = context; }

    public Double getLatitude() { return latitude; }
    public void setLatitude(Double latitude) { this.latitude = latitude; }

    public Double getLongitude() { return longitude; }
    public void setLongitude(Double longitude) { this.longitude = longitude; }
}
