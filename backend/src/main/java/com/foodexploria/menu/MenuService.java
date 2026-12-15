package com.foodexploria.menu;

import java.util.HashSet;
import java.util.List;
import java.util.Set;

import com.foodexploria.common.NotFoundException;
import com.foodexploria.menu.MenuDtos.MenuItemForm;
import com.foodexploria.menu.MenuDtos.MenuItemResponse;
import com.foodexploria.restaurant.Restaurant;
import com.foodexploria.restaurant.RestaurantService;
import com.foodexploria.storage.ImageService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.multipart.MultipartFile;

@Service
public class MenuService {

    private final MenuItemRepository menuItems;
    private final RestaurantService restaurants;
    private final ImageService images;

    public MenuService(MenuItemRepository menuItems, RestaurantService restaurants, ImageService images) {
        this.menuItems = menuItems;
        this.restaurants = restaurants;
        this.images = images;
    }

    @Transactional(readOnly = true)
    public List<MenuItemResponse> all() {
        return menuItems.findAllWithRestaurant().stream().map(MenuItemResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public List<MenuItemResponse> forManager(Long managerId) {
        Restaurant restaurant = restaurants.requireOwned(managerId);
        return menuItems.findByRestaurantId(restaurant.getId()).stream().map(MenuItemResponse::from).toList();
    }

    @Transactional
    public MenuItemResponse create(Long managerId, MenuItemForm form, MultipartFile image) {
        Restaurant restaurant = restaurants.requireOwned(managerId);
        String imageUrl = images.store(image);
        deleteImageIfRolledBack(imageUrl);
        MenuItem item = new MenuItem(restaurant, form.name().trim(), form.description().trim(), form.price(), imageUrl);
        return MenuItemResponse.from(menuItems.save(item));
    }

    @Transactional
    public MenuItemResponse update(Long managerId, Long itemId, MenuItemForm form, MultipartFile image) {
        MenuItem item = owned(managerId, itemId);
        item.update(form.name().trim(), form.description().trim(), form.price());
        if (image != null && !image.isEmpty()) {
            String oldUrl = item.getImageUrl();
            String newUrl = images.store(image);
            deleteImageIfRolledBack(newUrl);
            item.replaceImage(newUrl);
            afterCommit(() -> images.deleteQuietly(oldUrl));
        }
        return MenuItemResponse.from(item);
    }

    /** Deletes several dishes at once. If any id is not one of the manager's dishes, nothing is deleted. */
    @Transactional
    public void delete(Long managerId, List<Long> ids) {
        Restaurant restaurant = restaurants.requireOwned(managerId);
        Set<Long> wanted = new HashSet<>(ids);
        List<MenuItem> found = menuItems.findAllById(wanted);
        boolean allOwned = found.size() == wanted.size()
                && found.stream().allMatch(m -> m.getRestaurant().getId().equals(restaurant.getId()));
        if (!allOwned) {
            throw new NotFoundException("Some of the selected dishes were not found.");
        }
        List<String> imageUrls = found.stream().map(MenuItem::getImageUrl).toList();
        menuItems.deleteAll(found);
        afterCommit(() -> imageUrls.forEach(images::deleteQuietly));
    }

    private MenuItem owned(Long managerId, Long itemId) {
        Restaurant restaurant = restaurants.requireOwned(managerId);
        return menuItems.findById(itemId)
                .filter(m -> m.getRestaurant().getId().equals(restaurant.getId()))
                .orElseThrow(() -> new NotFoundException("Dish not found."));
    }

    private void deleteImageIfRolledBack(String url) {
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCompletion(int status) {
                    if (status != STATUS_COMMITTED) {
                        images.deleteQuietly(url);
                    }
                }
            });
        }
    }

    private static void afterCommit(Runnable action) {
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    action.run();
                }
            });
        } else {
            action.run();
        }
    }
}
