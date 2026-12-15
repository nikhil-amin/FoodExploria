package com.foodexploria.order;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface OrderRepository extends JpaRepository<CustomerOrder, Long> {

    @Query("""
            select distinct o from CustomerOrder o
            join fetch o.restaurant join fetch o.customer left join fetch o.items
            where o.customer.id = :customerId and o.checkoutKey = :checkoutKey
            order by o.id""")
    List<CustomerOrder> findByCheckout(Long customerId, UUID checkoutKey);

    @Query("""
            select o from CustomerOrder o
            join fetch o.restaurant join fetch o.customer left join fetch o.items
            where o.orderNumber = :orderNumber and o.customer.id = :customerId""")
    Optional<CustomerOrder> findOwned(String orderNumber, Long customerId);

    @Query("""
            select distinct o from CustomerOrder o
            join fetch o.customer left join fetch o.items join fetch o.restaurant
            where o.restaurant.id = :restaurantId
            order by o.createdAt desc, o.id desc""")
    List<CustomerOrder> findForRestaurant(Long restaurantId);

    boolean existsByOrderNumber(String orderNumber);
}
