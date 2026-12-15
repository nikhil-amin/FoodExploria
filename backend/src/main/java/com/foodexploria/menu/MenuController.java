package com.foodexploria.menu;

import java.util.List;

import com.foodexploria.menu.MenuDtos.MenuItemResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@Tag(name = "Menu", description = "Dishes from every restaurant")
public class MenuController {

    private final MenuService service;

    public MenuController(MenuService service) {
        this.service = service;
    }

    @GetMapping("/api/menu-items")
    @Operation(summary = "Every dish, for the Food Zone")
    public List<MenuItemResponse> all() {
        return service.all();
    }
}
