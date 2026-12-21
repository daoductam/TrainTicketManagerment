package com.example.tickets_service.config;

import lombok.AllArgsConstructor;
import lombok.Data;

@Data
@AllArgsConstructor
public class JwtUserPrincipal {
    private String username;
    private Integer userId;
    private String role;
}
