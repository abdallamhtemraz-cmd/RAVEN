
/* RAVEN ADMIN | PRODUCTS MANAGEMENT */

const productForm = document.getElementById("productForm");
const productsContainer = document.getElementById("productsContainer");
const productMessage = document.getElementById("productMessage");

let editingProduct = false;

// حماية صفحة المنتجات والتأكد أن المستخدم Admin
async function verifyProductsAdmin() {
    const { data: { session }, error } = await db.auth.getSession();

    if (error || !session) {
        window.location.href = "login.html";
        return false;
    }

    const { data: isAdmin, error: adminError } =
        await db.rpc("is_admin");

    if (adminError || !isAdmin) {
        await db.auth.signOut();
        window.location.href = "login.html";
        return false;
    }

    return true;
}

// حماية النصوص عند عرضها في HTML
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    }[char]));
}

// رسالة الحالة
function showProductMessage(message, success = true) {
    productMessage.textContent = message;
    productMessage.style.color = success ? "#9be7b1" : "#ff7777";
}

// تحميل المنتجات
async function loadProducts() {
    productsContainer.innerHTML =
        '<p class="loading-message">جاري تحميل المنتجات...</p>';

    const { data: products, error } = await db
        .from("products")
        .select("*")
        .order("created_at", { ascending: false });

    if (error) {
        productsContainer.textContent = "حدث خطأ في تحميل المنتجات.";
        console.error(error);
        return;
    }

    document.getElementById("productsCount").textContent =
        `${products.length} منتج`;

    if (!products.length) {
        productsContainer.innerHTML =
            '<p class="loading-message">لا توجد منتجات حتى الآن.</p>';
        return;
    }

    productsContainer.innerHTML = products.map(product => {
        const price = Number(product.price || 0);
        const discount = Number(product.discount_percent || 0);
        const finalPrice = price * (1 - discount / 100);

        return `
            <div class="product-admin-card">

                <img
                    class="product-admin-image"
                    src="${escapeHTML(product.image_url)}"
                    alt="${escapeHTML(product.name)}"
                    onerror="this.src='../store/assets/placeholder.jpg'"
                >

                <div class="product-admin-info">

                    <h3>${escapeHTML(product.name)}</h3>

                    <p>
                        السعر:
                        ${price.toLocaleString("en-US")} ج.م
                    </p>

                    ${
                        discount > 0
                        ? `<p class="discount-info">
                            خصم ${discount}% — السعر بعد الخصم:
                            ${finalPrice.toLocaleString("en-US")} ج.م
                           </p>`
                        : ""
                    }

                    <p>
                        المقاسات:
                        ${escapeHTML((product.sizes || []).join(", "))}
                    </p>

                    <p>
                        الألوان:
                        ${escapeHTML((product.colors || []).join(", "))}
                    </p>

                    <p>
                        الحالة:
                        ${product.is_active ? "نشط" : "غير نشط"}
                    </p>

                    <div class="product-admin-actions">

                        <button
                            class="edit-product-btn"
                            data-id="${escapeHTML(product.id)}">
                            تعديل
                        </button>

                        <button
                            class="toggle-product-btn"
                            data-id="${escapeHTML(product.id)}"
                            data-active="${product.is_active}">
                            ${product.is_active ? "إخفاء" : "إظهار"}
                        </button>

                        <button
                            class="delete-product-btn"
                            data-id="${escapeHTML(product.id)}">
                            حذف
                        </button>

                    </div>

                </div>
            </div>
        `;
    }).join("");
}

// تحويل نص المقاسات والألوان إلى Arrays
function splitValues(value) {
    return value
        .split(",")
        .map(item => item.trim())
        .filter(Boolean);
}

// إضافة / تعديل منتج
productForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const productId = document.getElementById("productId").value;

    const name = document.getElementById("productName").value.trim();
    const price = Number(document.getElementById("productPrice").value);
    const discount = Number(document.getElementById("productDiscount").value);
    const sizes = splitValues(document.getElementById("productSizes").value);
    const colors = splitValues(document.getElementById("productColors").value);
    const imageUrl = document.getElementById("productImage").value.trim();
    const description = document.getElementById("productDescription").value.trim();

    const galleryUrls = document.getElementById("productGallery").value
        .split("\n")
        .map(url => url.trim())
        .filter(Boolean);

    if (!name || price <= 0 || discount < 0 || discount > 100 || !imageUrl) {
        showProductMessage("راجع البيانات المدخلة.", false);
        return;
    }

    const productData = {
        name,
        price,
        discount_percent: discount,
        sizes,
        colors,
        image_url: imageUrl,
        description,
        is_active: true,
        is_sale: discount > 0
    };

    let savedProductId = productId;

    if (editingProduct && productId) {
        const { error } = await db
            .from("products")
            .update(productData)
            .eq("id", productId);

        if (error) {
            console.error(error);
            showProductMessage("فشل تعديل المنتج.", false);
            return;
        }

    } else {
        const { data, error } = await db
            .from("products")
            .insert(productData)
            .select("id")
            .single();

        if (error) {
            console.error(error);
            showProductMessage("فشل إضافة المنتج.", false);
            return;
        }

        savedProductId = data.id;
    }

    // تحديث صور المنتج الإضافية
    const { error: deleteImagesError } = await db
        .from("product_images")
        .delete()
        .eq("product_id", savedProductId);

    if (deleteImagesError) {
        console.error(deleteImagesError);
        showProductMessage("تم حفظ المنتج لكن تعذر تحديث الصور الإضافية.", false);
        return;
    }

    if (galleryUrls.length > 0) {
        const galleryData = galleryUrls.map((url, index) => ({
            product_id: savedProductId,
            image_url: url,
            sort_order: index
        }));

        const { error: galleryError } = await db
            .from("product_images")
            .insert(galleryData);

        if (galleryError) {
            console.error(galleryError);
            showProductMessage("تم حفظ المنتج لكن حدث خطأ في الصور الإضافية.", false);
            return;
        }
    }

    showProductMessage(
        editingProduct ? "تم تعديل المنتج بنجاح!" : "تم إضافة المنتج بنجاح!"
    );

    resetProductForm();
    await loadProducts();
});

// تعديل منتج
productsContainer.addEventListener("click", async function(event) {
    const editButton = event.target.closest(".edit-product-btn");
    const deleteButton = event.target.closest(".delete-product-btn");
    const toggleButton = event.target.closest(".toggle-product-btn");

    if (editButton) {
        const id = editButton.dataset.id;

        const { data: product, error } = await db
            .from("products")
            .select("*")
            .eq("id", id)
            .single();

        if (error || !product) {
            showProductMessage("تعذر تحميل المنتج.", false);
            return;
        }

        const { data: images } = await db
            .from("product_images")
            .select("image_url")
            .eq("product_id", id)
            .order("sort_order", { ascending: true });

        document.getElementById("productId").value = product.id;
        document.getElementById("productName").value = product.name;
        document.getElementById("productPrice").value = product.price;
        document.getElementById("productDiscount").value =
            product.discount_percent || 0;
        document.getElementById("productSizes").value =
            (product.sizes || []).join(", ");
        document.getElementById("productColors").value =
            (product.colors || []).join(", ");
        document.getElementById("productImage").value = product.image_url;
        document.getElementById("productDescription").value =
            product.description || "";

        document.getElementById("productGallery").value =
            (images || []).map(image => image.image_url).join("\n");

        editingProduct = true;

        document.getElementById("formTitle").textContent = "تعديل المنتج";
        document.getElementById("cancelEditBtn").style.display = "inline-block";

        window.scrollTo({ top: 0, behavior: "smooth" });
    }

    // حذف منتج
    if (deleteButton) {
        const id = deleteButton.dataset.id;

        if (!confirm("هل أنت متأكد من حذف المنتج نهائيًا؟")) return;

        const { error } = await db
            .from("products")
            .delete()
            .eq("id", id);

        if (error) {
            console.error(error);
            showProductMessage("فشل حذف المنتج.", false);
            return;
        }

        showProductMessage("تم حذف المنتج بنجاح.");
        await loadProducts();
    }

    // إظهار / إخفاء منتج
    if (toggleButton) {
        const id = toggleButton.dataset.id;
        const currentlyActive = toggleButton.dataset.active === "true";

        const { error } = await db
            .from("products")
            .update({ is_active: !currentlyActive })
            .eq("id", id);

        if (error) {
            console.error(error);
            showProductMessage("فشل تغيير حالة المنتج.", false);
            return;
        }

        showProductMessage("تم تحديث حالة المنتج.");
        await loadProducts();
    }
});

// إلغاء التعديل
document.getElementById("cancelEditBtn").addEventListener("click", resetProductForm);

function resetProductForm() {
    productForm.reset();

    document.getElementById("productId").value = "";
    document.getElementById("productDiscount").value = "0";
    document.getElementById("formTitle").textContent = "إضافة منتج جديد";
    document.getElementById("cancelEditBtn").style.display = "none";

    editingProduct = false;
}

// تسجيل الخروج
document.getElementById("logoutBtn").addEventListener("click", async function() {
    await db.auth.signOut();
    window.location.href = "login.html";
});

// تشغيل الصفحة
(async function initProducts() {
    const isAdmin = await verifyProductsAdmin();

    if (isAdmin) {
        await loadProducts();
    }
})();
