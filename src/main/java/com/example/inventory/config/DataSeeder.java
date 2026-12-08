package com.example.inventory.config;

import com.example.inventory.entity.Category;
import com.example.inventory.entity.InventoryTransaction;
import com.example.inventory.entity.Product;
import com.example.inventory.entity.Supplier;
import com.example.inventory.entity.UserAccount;
import com.example.inventory.enums.Role;
import com.example.inventory.enums.TransactionType;
import com.example.inventory.repository.CategoryRepository;
import com.example.inventory.repository.ProductRepository;
import com.example.inventory.repository.SupplierRepository;
import com.example.inventory.repository.TransactionRepository;
import com.example.inventory.repository.UserRepository;
import java.math.BigDecimal;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** Controlled setup: creates the first Admin (no public admin registration) and demo data, only on an empty database. */
@Component
@ConditionalOnProperty(name = "app.seed.enabled", havingValue = "true", matchIfMissing = true)
public class DataSeeder implements CommandLineRunner {
    private final UserRepository users;
    private final CategoryRepository categories;
    private final SupplierRepository suppliers;
    private final ProductRepository products;
    private final TransactionRepository transactions;
    private final PasswordEncoder encoder;

    public DataSeeder(UserRepository users, CategoryRepository categories, SupplierRepository suppliers,
                      ProductRepository products, TransactionRepository transactions, PasswordEncoder encoder) {
        this.users = users;
        this.categories = categories;
        this.suppliers = suppliers;
        this.products = products;
        this.transactions = transactions;
        this.encoder = encoder;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (users.count() > 0) return;
        UserAccount admin = users.save(new UserAccount("Vladimir Putin", "admin@ims.local", encoder.encode("admin123"), Role.ADMIN));
        users.save(new UserAccount("Donald Trump", "staff@ims.local", encoder.encode("staff123"), Role.STAFF));

        Category[] cat = {
            categories.save(new Category("Stationery", "Paper, pens and desk supplies")),
            categories.save(new Category("Cleaning", "Janitorial and hygiene")),
            categories.save(new Category("Electronics", "Cables, batteries and accessories")),
            categories.save(new Category("Pantry", "Kitchen and refreshments"))};
        Supplier[] sup = {
            suppliers.save(new Supplier("Dhaka Paper House", "01711-000111", "orders@dhakapaper.example", "12 Nilkhet Road, Dhaka")),
            suppliers.save(new Supplier("Greenline Traders", "01811-000222", "sales@greenline.example", "45 Tejgaon I/A, Dhaka")),
            suppliers.save(new Supplier("Bitwave Electronics", "01911-000333", "hello@bitwave.example", "Level 3, Multiplan Center, Dhaka"))};

        // name, sku, category, supplier, price, minimum, quantity now, units issued since opening
        Object[][] rows = {
            {"A4 copy paper, 500 sheets", "PAP-A4-500", 0, 0, 520, 20, 64, 16},
            {"Ballpoint pens, blue (box of 50)", "PEN-BLU-50", 0, 0, 390, 10, 7, 23},
            {"Heavy-duty stapler", "STP-HD-01", 0, 0, 650, 5, 14, 2},
            {"Whiteboard marker set", "WBM-SET-04", 0, 0, 280, 12, 31, 9},
            {"Floor cleaner, 5 L", "CLN-FLR-5L", 1, 1, 740, 8, 19, 6},
            {"Hand wash refill, 1 L", "CLN-HW-1L", 1, 1, 320, 15, 11, 24},
            {"Garbage bags, large (roll)", "CLN-GB-L", 1, 1, 180, 20, 0, 45},
            {"USB-C cable, 1 m", "ELE-USBC-1M", 2, 2, 450, 10, 26, 4},
            {"Wireless mouse", "ELE-MSE-W1", 2, 2, 1250, 6, 5, 7},
            {"AA batteries (pack of 8)", "ELE-AA-8", 2, 2, 360, 12, 40, 10},
            {"Tea bags (100 count)", "PAN-TEA-100", 3, 1, 410, 10, 22, 8},
            {"Bottled water 500 ml (case of 24)", "PAN-WTR-24", 3, 1, 480, 10, 9, 15}};
        for (Object[] r : rows) {
            Product p = products.save(new Product((String) r[0], (String) r[1], "", cat[(int) r[2]], sup[(int) r[3]],
                    BigDecimal.valueOf((int) r[4]).setScale(2), (int) r[5]));
            int now = (int) r[6], issued = (int) r[7];
            p.increaseStock(now + issued);
            transactions.save(new InventoryTransaction(p, admin, TransactionType.STOCK_IN, now + issued, 0, now + issued, "Opening stock"));
            if (issued > 0) {
                p.decreaseStock(issued);
                transactions.save(new InventoryTransaction(p, admin, TransactionType.STOCK_OUT, issued, now + issued, now, "Issued to departments"));
            }
            products.save(p);
        }
    }
}
