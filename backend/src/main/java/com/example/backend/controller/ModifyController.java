package com.example.backend.controller;

import com.example.backend.dto.ModifyUserDTO;
import com.example.backend.dto.UserDTO;
import com.example.backend.model.User;
import com.example.backend.service.ModifyService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import jakarta.servlet.http.HttpSession;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.time.LocalDateTime;


@RestController
@RequestMapping("/users")
public class ModifyController {

    private final ModifyService modifyService;

    private final Path pictures;

    @org.springframework.beans.factory.annotation.Autowired
    public ModifyController(ModifyService modifyService,
            @org.springframework.beans.factory.annotation.Value("${spendwise.pictures:uploads/picture}") Path pictures) {
        this.pictures = pictures;
        this.modifyService = modifyService;
    }

    @PutMapping("/myself")
    public ResponseEntity<ModifyUserDTO> updateUser(
            HttpSession session,
            @RequestBody User updatedUser) {
        //{
        //    "id": 6,
        //    "username": "bob",
        //    "email": "bob@example.com",
        //    "phoneNumber": null,
        //    "profilePictureUrl": "http://localhost:8080/picture/user_6_275850_1.jpg",
        //    "updatedAt": "2025-09-22T15:08:21.755413"
        //}
        UserDTO userSession = (UserDTO) session.getAttribute("USER");
        Integer userId = userSession.getId();
        updatedUser.setProfile_picture_url(null);
        User user = modifyService.updateUser(userId, updatedUser);
        ModifyUserDTO userDTO = toDTO(user);
        return ResponseEntity.ok(userDTO);
    }

    private static org.springframework.web.server.ResponseStatusException invalidPicture() {
        return new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.BAD_REQUEST,
                "Choose a valid JPEG or PNG up to 1 MB and 12 megapixels");
    }

    @PostMapping("/myself/picture")
    public ResponseEntity<ModifyUserDTO> uploadAvatar(
            HttpSession session,
            @RequestParam("picture_file") MultipartFile file) throws IOException {
        //{
        //    "id": 6,
        //    "username": "bob",
        //    "email": "bob@example.com",
        //    "phoneNumber": null,
        //    "profilePictureUrl": "http://localhost:8080/picture/user_6_275850_1.jpg",
        //    "updatedAt": "2025-09-22T15:08:21.755413"
        //}

        UserDTO userSession = (UserDTO) session.getAttribute("USER");
        Integer id = userSession.getId();
        if (file.isEmpty() || file.getSize() > 1048576) throw invalidPicture();
        String fileName = "user_" + id + ".png";
        Files.createDirectories(pictures);
        try (var input = javax.imageio.ImageIO.createImageInputStream(file.getInputStream())) {
            var readers = javax.imageio.ImageIO.getImageReaders(input);
            if (!readers.hasNext()) throw invalidPicture();
            var reader = readers.next();
            try {
                reader.setInput(input);
                if (!java.util.Set.of("png","jpeg").contains(reader.getFormatName().toLowerCase(java.util.Locale.ROOT))
                        || (long) reader.getWidth(0) * reader.getHeight(0) > 12000000L) throw invalidPicture();
                var image = reader.read(0);
                var tmp = Files.createTempFile(pictures, "avatar-", ".tmp");
                try {
                    if (!javax.imageio.ImageIO.write(image, "png", tmp.toFile())) throw invalidPicture();
                    Files.move(tmp, pictures.resolve(fileName), StandardCopyOption.REPLACE_EXISTING);
                } finally {
                    Files.deleteIfExists(tmp);
                }
            } finally {
                reader.dispose();
            }
        }

        String fileUrl = "/api/picture/" + fileName;

        User updatedData = new User();
        updatedData.setProfile_picture_url(fileUrl);
        updatedData.setUpdated_at(LocalDateTime.now());

        User updatedUser = modifyService.updateUser(id, updatedData);
        ModifyUserDTO userDTO = toDTO(updatedUser);

        return ResponseEntity.ok(userDTO);
    }

    private ModifyUserDTO toDTO(User user) {
        ModifyUserDTO dto = new ModifyUserDTO();
        dto.setId(user.getUser_id());
        dto.setUsername(user.getUsername());
        dto.setDisplayName(user.getDisplayName());
        dto.setEmail(user.getEmail());
        dto.setPhoneNumber(user.getPhone_number());
        dto.setProfilePictureUrl(user.getProfile_picture_url());
        dto.setUpdatedAt(user.getUpdated_at());
        return dto;
    }
}
