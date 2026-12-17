package com.example.backend.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class WebConfig implements WebMvcConfigurer {
    @org.springframework.beans.factory.annotation.Value("${spendwise.pictures:uploads/picture}")
    private java.nio.file.Path pictures;

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        String uri = pictures.toAbsolutePath().toUri().toString();
        registry.addResourceHandler("/picture/**").addResourceLocations(uri.endsWith("/") ? uri : uri + "/");
    }
}
