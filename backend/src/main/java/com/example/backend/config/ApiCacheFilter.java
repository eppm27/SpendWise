package com.example.backend.config;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import java.io.IOException;

@Component
public class ApiCacheFilter extends OncePerRequestFilter {
    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response,
            FilterChain chain) throws ServletException, IOException {
        response.setHeader("Cache-Control", "no-store, private");
        response.setHeader("CDN-Cache-Control", "no-store");
        String path = request.getRequestURI().substring(request.getContextPath().length());
        if (!request.getMethod().equals("OPTIONS") && path.matches("/(records|wallet|goals|users|achievements|suggestions|picture)(/.*)?")) {
            var session = request.getSession(false);
            if (session == null || !(session.getAttribute("USER") instanceof com.example.backend.dto.UserDTO user)) {
                response.sendError(401);
                return;
            }
            if (path.startsWith("/picture/") && !path.matches("/picture/user_" + user.getId() + "[_.][^/]+")) {
                response.sendError(404);
                return;
            }
        }
        chain.doFilter(request, response);
    }
}
