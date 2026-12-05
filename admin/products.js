
/* =====================================
   RAVEN ADMIN | PRODUCTS MANAGEMENT
   Local Image Upload | Supabase Storage
===================================== */

const productForm = document.getElementById("productForm");
const productsContainer = document.getElementById("productsContainer");
const productMessage = document.getElementById("productMessage");

const mainImageFile = document.getElementById("productImageFile");
const mainImageUrl = document.getElementById("productImage");
const mainImagePreview = document.getElementById("productImagePreview");
const mainImagePreviewMessage = document.getElementById("productImagePreviewMessage");

const galleryFilesInput = document.getElementById("productGalleryFiles");
const galleryPreview = document.getElementById("productGalleryPreview");

let editingProduct = false;
let currentMainPreviewURL = null;

// =====================================
// STORAGE SETTINGS
// =====================================

const STORAGE_BUCKET = "raven-assets";

// =====================================
// VERIFY ADMIN
// =====================================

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

// =====================================
// HELPERS
// =====================================

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    }[char]));
}

function showProductMessage(message, success = true) {
    productMessage.textContent = message;
    productMessage.style.color = success ? "#9be7b1" : "#ff7777";
}

function splitValues(value) {
    return value
        .split(",")
        .map(item => item.trim())
        .filter(Boolean);
}

// =====================================
// UPLOAD IMAGE TO SUPABASE STORAGE
// =====================================

async function uploadImage(file, folder = "products") {

    if (!file) {
        return null;
    }

    const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/webp"
    ];

    if (!allowedTypes.includes(file.type)) {
        throw new Error("نوع الصورة غير مدعوم. استخدم JPG أو PNG أو WEBP.");
    }

    const MAX_FILE_SIZE = 5 * 1024 * 1024;

    if (file.size > MAX_FILE_SIZE) {
        throw new Error("حجم الصورة أكبر من 5MB.");
    }

    const extension = file.name.split(".").pop().toLowerCase();

    const uniqueFileName =
        `${Date.now()}-${crypto.randomUUID()}.${extension}`;

    const filePath = `${folder}/${uniqueFileName}`;

    const { data, error } = await db.storage
        .from(STORAGE_BUCKET)
        .upload(filePath, file, {
            cacheControl: "3600",
            upsert: false,
            contentType: file.type
        });

    if (error) {
        console.error("Image Upload Error:", error);
        throw new Error("فشل رفع الصورة. تأكد من إعدادات Supabase Storage.");
    }

    const { data: publicURLData } = db.storage
        .from(STORAGE_BUCKET)
        .getPublicUrl(data.path);

    return publicURLData.publicUrl;
}

// =====================================
// MAIN IMAGE PREVIEW
// =====================================

mainImageFile.addEventListener("change", function() {

    const file = this.files[0];

    if (!file) {
        return;
    }

    if (currentMainPreviewURL) {
        URL.revokeObjectURL(currentMainPreviewURL);
    }

    currentMainPreviewURL = URL.createObjectURL(file);

    mainImagePreview.src = currentMainPreviewURL;
    mainImagePreview.style.display = "block";

    mainImagePreviewMessage.textContent =
        `الصورة المختارة: ${file.name}`;
});

// =====================================
// GALLERY PREVIEW
// =====================================

galleryFilesInput.addEventListener("change", function() {

    galleryPreview.innerHTML = "";

    const files = Array.from(this.files);

    files.forEach(file => {

        const imageURL = URL.createObjectURL(file);

        const image = document.createElement("img");

        image.src = imageURL;
        image.alt = file.name;

        image.style.width = "100px";
        image.style.height = "100px";
        image.style.objectFit = "cover";
        image.style.borderRadius = "10px";
        image.style.border = "1px solid #333";

        galleryPreview.appendChild(image);
    });
});

// =====================================
// LOAD PRODUCTS
// =====================================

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

// =====================================
// ADD / EDIT PRODUCT
// =====================================

productForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    const submitButton = productForm.querySelector(
        'button[type="submit"]'
    );

    submitButton.disabled = true;
    submitButton.textContent = "جاري حفظ المنتج...";

    try {

        const productId = document.getElementById("productId").value;

        const name = document.getElementById("productName").value.trim();
        const price = Number(document.getElementById("productPrice").value);
        const discount = Number(document.getElementById("productDiscount").value);

        const sizes = splitValues(
            document.getElementById("productSizes").value
        );

        const colors = splitValues(
            document.getElementById("productColors").value
        );

        const description = document
            .getElementById("productDescription")
            .value.trim();

        // =====================================
        // MAIN IMAGE UPLOAD
        // =====================================

        let imageUrl = mainImageUrl.value.trim();

        const selectedMainImage = mainImageFile.files[0];

        if (selectedMainImage) {

            showProductMessage("جاري رفع الصورة الرئيسية...");

            imageUrl = await uploadImage(
                selectedMainImage,
                "products"
            );

            mainImageUrl.value = imageUrl;
        }

        if (!name || price <= 0 || discount < 0 || discount > 100 || !imageUrl) {
            throw new Error("راجع البيانات وتأكد من اختيار الصورة الرئيسية.");
        }

        // =====================================
        // GALLERY IMAGES UPLOAD
        // =====================================

        let galleryUrls = document
            .getElementById("productGallery")
            .value
            .split("\n")
            .map(url => url.trim())
            .filter(Boolean);

        const selectedGalleryFiles = Array.from(
            galleryFilesInput.files
        );

        if (selectedGalleryFiles.length > 0) {

            showProductMessage("جاري رفع الصور الإضافية...");

            for (const file of selectedGalleryFiles) {

                const uploadedURL = await uploadImage(
                    file,
                    "gallery"
                );

                galleryUrls.push(uploadedURL);
            }
        }

        // =====================================
        // PRODUCT DATA
        // =====================================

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

        // =====================================
        // UPDATE PRODUCT
        // =====================================

        if (editingProduct && productId) {

            const { error } = await db
                .from("products")
                .update(productData)
                .eq("id", productId);

            if (error) {
                console.error(error);
                throw new Error("فشل تعديل المنتج.");
            }

        } else {

            // =====================================
            // INSERT PRODUCT
            // =====================================

            const { data, error } = await db
                .from("products")
                .insert(productData)
                .select("id")
                .single();

            if (error) {
                console.error(error);
                throw new Error("فشل إضافة المنتج.");
            }

            savedProductId = data.id;
        }

        // =====================================
        // UPDATE GALLERY IN DATABASE
        // =====================================

        const { error: deleteImagesError } = await db
            .from("product_images")
            .delete()
            .eq("product_id", savedProductId);

        if (deleteImagesError) {
            console.error(deleteImagesError);
            throw new Error("تم حفظ المنتج لكن تعذر تحديث الصور الإضافية.");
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
                throw new Error("تم حفظ المنتج لكن حدث خطأ في الصور الإضافية.");
            }
        }

        showProductMessage(
            editingProduct
                ? "تم تعديل المنتج بنجاح!"
                : "تم إضافة المنتج بنجاح!"
        );

        resetProductForm();

        await loadProducts();

    } catch (error) {

        console.error("Product Save Error:", error);

        showProductMessage(
            error.message || "حدث خطأ أثناء حفظ المنتج.",
            false
        );

    } finally {

        submitButton.disabled = false;
        submitButton.textContent = "حفظ المنتج";
    }
});

// =====================================
// PRODUCT ACTIONS
// =====================================

productsContainer.addEventListener("click", async function(event) {

    const editButton = event.target.closest(".edit-product-btn");
    const deleteButton = event.target.closest(".delete-product-btn");
    const toggleButton = event.target.closest(".toggle-product-btn");

    // =====================================
    // EDIT PRODUCT
    // =====================================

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

        document.getElementById("productImage").value =
            product.image_url || "";

        document.getElementById("productDescription").value =
            product.description || "";

        document.getElementById("productGallery").value =
            (images || []).map(image => image.image_url).join("\n");

        // Preview existing main image
        mainImagePreview.src = product.image_url || "";
        mainImagePreview.style.display =
            product.image_url ? "block" : "none";

        mainImagePreviewMessage.textContent =
            "الصورة الحالية للمنتج. يمكنك اختيار صورة جديدة لتغييرها.";

        // Reset selected files
        mainImageFile.value = "";
        galleryFilesInput.value = "";
        galleryPreview.innerHTML = "";

        editingProduct = true;

        document.getElementById("formTitle").textContent =
            "تعديل المنتج";

        document.getElementById("cancelEditBtn").style.display =
            "inline-block";

        window.scrollTo({ top: 0, behavior: "smooth" });
    }

    // =====================================
    // DELETE PRODUCT
    // =====================================

    if (deleteButton) {

        const id = deleteButton.dataset.id;

        if (!confirm("هل أنت متأكد من حذف المنتج نهائيًا؟")) {
            return;
        }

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

    // =====================================
    // TOGGLE PRODUCT
    // =====================================

    if (toggleButton) {

        const id = toggleButton.dataset.id;

        const currentlyActive =
            toggleButton.dataset.active === "true";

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

// =====================================
// RESET FORM
// =====================================

document.getElementById("cancelEditBtn")
    .addEventListener("click", resetProductForm);

function resetProductForm() {

    productForm.reset();

    document.getElementById("productId").value = "";
    document.getElementById("productDiscount").value = "0";

    document.getElementById("formTitle").textContent =
        "إضافة منتج جديد";

    document.getElementById("cancelEditBtn").style.display =
        "none";

    mainImageUrl.value = "";

    mainImagePreview.src = "";
    mainImagePreview.style.display = "none";

    mainImagePreviewMessage.textContent =
        "لم يتم اختيار صورة بعد.";

    galleryPreview.innerHTML = "";

    if (currentMainPreviewURL) {
        URL.revokeObjectURL(currentMainPreviewURL);
        currentMainPreviewURL = null;
    }

    editingProduct = false;
}

// =====================================
// LOGOUT
// =====================================

document.getElementById("logoutBtn")
    .addEventListener("click", async function() {

        await db.auth.signOut();

        window.location.href = "login.html";
    });

// =====================================
// INIT
// =====================================

(async function initProducts() {

    const isAdmin = await verifyProductsAdmin();

    if (isAdmin) {
        await loadProducts();
    }

})();
