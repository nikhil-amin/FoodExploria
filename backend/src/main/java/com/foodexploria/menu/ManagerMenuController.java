package com.foodexploria.menu;

import java.util.List;

import com.foodexploria.auth.AppUserDetails;
import com.foodexploria.menu.MenuDtos.DeleteRequest;
import com.foodexploria.menu.MenuDtos.MenuItemForm;
import com.foodexploria.menu.MenuDtos.MenuItemResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/manager/menu-items")
@Tag(name = "Manager: menu")
public class ManagerMenuController {

    private final MenuService service;

    public ManagerMenuController(MenuService service) {
        this.service = service;
    }

    @GetMapping
    @Operation(summary = "The manager's own dishes")
    public List<MenuItemResponse> mine(@AuthenticationPrincipal AppUserDetails manager) {
        return service.forManager(manager.id());
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Add a dish with a photo")
    public MenuItemResponse create(@AuthenticationPrincipal AppUserDetails manager,
            @Valid @ModelAttribute MenuItemForm form,
            @RequestPart(name = "image", required = false) MultipartFile image) {
        return service.create(manager.id(), form, image);
    }

    @PutMapping(path = "/{id}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Operation(summary = "Edit a dish; the photo is optional")
    public MenuItemResponse update(@AuthenticationPrincipal AppUserDetails manager, @PathVariable Long id,
            @Valid @ModelAttribute MenuItemForm form,
            @RequestPart(name = "image", required = false) MultipartFile image) {
        return service.update(manager.id(), id, form, image);
    }

    @DeleteMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Delete several dishes at once")
    public void delete(@AuthenticationPrincipal AppUserDetails manager, @Valid @RequestBody DeleteRequest request) {
        service.delete(manager.id(), request.ids());
    }
}
