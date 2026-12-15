package com.foodexploria.menu;

import java.util.Collection;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface MenuItemRepository extends JpaRepository<MenuItem, Long> {

    @Query("select m from MenuItem m join fetch m.restaurant order by m.id")
    List<MenuItem> findAllWithRestaurant();

    @Query("select m from MenuItem m join fetch m.restaurant where m.restaurant.id = :restaurantId order by m.id")
    List<MenuItem> findByRestaurantId(Long restaurantId);

    @Query("select m from MenuItem m join fetch m.restaurant where m.id in :ids")
    List<MenuItem> findAllByIdWithRestaurant(Collection<Long> ids);
}
