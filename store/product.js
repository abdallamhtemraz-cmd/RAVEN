
/* =====================================
   RAVEN | PRODUCT DETAILS SYSTEM
===================================== */

async function loadProductDetails() {
    const container = document.getElementById("productDetails");

    const params = new URLSearchParams(window.location.search);
    const productId = params.get("id");

    if (!productId) {
        container.textContent = "PRODUCT NOT FOUND.";
        return;
    }

    try {
        // LOAD PRODUCT
        const { data: product, error } = await db
            .from("products")
            .select("*")
            .eq("id", productId)
            .eq("is_active", true)
            .single();

        if (error || !product) {
            throw new Error("Product not found");
        }

        // LOAD GALLERY IMAGES
        const { data: gallery, error: galleryError } = await db
            .from("product_images")
            .select("image_url")
            .eq("product_id", productId)
            .order("sort_order", { ascending: true });

        if (galleryError) {
            throw galleryError;
        }

        const images = [
            product.image_url,
            ...(gallery || []).map(item => item.image_url)
        ].filter(Boolean);

        const finalPrice = getFinalPrice(product);

        const hasDiscount =
            product.is_sale &&
            Number(product.discount_percent) > 0;

        container.innerHTML = "";

        // =====================================
        // GALLERY
        // =====================================

        const galleryContainer = document.createElement("div");
        galleryContainer.className = "product-gallery";

        const mainImage = document.createElement("img");
        mainImage.className = "main-product-image";
        mainImage.src = images[0];
        mainImage.alt = product.name;

        galleryContainer.appendChild(mainImage);

        const thumbnails = document.createElement("div");
        thumbnails.className = "gallery-thumbnails";

        images.forEach((imageUrl, index) => {
            const thumbnail = document.createElement("img");

            thumbnail.src = imageUrl;
            thumbnail.alt = `${product.name} ${index + 1}`;
            thumbnail.className = "gallery-thumb";

            if (index === 0) {
                thumbnail.classList.add("active");
            }

            thumbnail.onclick = () => {
                mainImage.src = imageUrl;

                thumbnails
                    .querySelectorAll(".gallery-thumb")
                    .forEach(img => img.classList.remove("active"));

                thumbnail.classList.add("active");
            };

            thumbnails.appendChild(thumbnail);
        });

        galleryContainer.appendChild(thumbnails);

        // =====================================
        // INFORMATION
        // =====================================

        const information = document.createElement("div");
        information.className = "product-information";

        const tag = document.createElement("p");
        tag.className = "product-tag";
        tag.textContent = "RAVEN EXCLUSIVE";

        const title = document.createElement("h1");
        title.textContent = product.name;

        const price = document.createElement("div");
        price.className = "details-price";

        if (hasDiscount) {
            const oldPrice = document.createElement("span");

            oldPrice.className = "details-old-price";
            oldPrice.textContent =
                `${Number(product.price).toFixed(2)} EGP`;

            price.appendChild(oldPrice);
        }

        const currentPrice = document.createElement("span");
        currentPrice.textContent = `${finalPrice.toFixed(2)} EGP`;

        price.appendChild(currentPrice);

        information.appendChild(tag);
        information.appendChild(title);
        information.appendChild(price);

        if (hasDiscount) {
            const discount = document.createElement("span");

            discount.className = "details-discount";
            discount.textContent =
                `-${product.discount_percent}% OFF`;

            information.appendChild(discount);
        }

        const description = document.createElement("p");

        description.className = "product-description";
        description.textContent =
            product.description || "Premium RAVEN streetwear.";

        information.appendChild(description);

        const sizeLabel = document.createElement("label");
        sizeLabel.textContent = "SELECT SIZE";
        sizeLabel.style.display = "block";
        sizeLabel.style.margin = "18px 0 8px";
        sizeLabel.style.fontWeight = "700";

        const sizeSelect = document.createElement("select");
        sizeSelect.id = "productSize";
        sizeSelect.style.width = "100%";
        sizeSelect.style.padding = "12px";
        sizeSelect.style.background = "#111";
        sizeSelect.style.color = "#fff";
        sizeSelect.style.border = "1px solid #444";
        sizeSelect.style.borderRadius = "8px";

        const placeholder = document.createElement("option");
        placeholder.value = "";
        placeholder.textContent = "Choose S / M / L";
        placeholder.selected = true;
        sizeSelect.appendChild(placeholder);

        const availableSizes = Array.isArray(product.sizes) && product.sizes.length
            ? product.sizes
            : ["S", "M", "L"];

        availableSizes.forEach(size => {
            const option = document.createElement("option");
            option.value = size;
            option.textContent = size;
            sizeSelect.appendChild(option);
        });

        information.appendChild(sizeLabel);
        information.appendChild(sizeSelect);

        const addButton = document.createElement("button");

        addButton.className = "details-add-cart";
        addButton.textContent = "ADD TO CART";

        addButton.onclick = () => {
            const selectedSize = sizeSelect.value;
            if (!selectedSize) {
                alert("Please select a size (S, M, or L).");
                sizeSelect.focus();
                return;
            }
            addToCart(product, selectedSize);
        };

        information.appendChild(addButton);

        const note = document.createElement("p");

        note.className = "product-note";
        note.textContent = "PREMIUM STREETWEAR · RAVEN";

        information.appendChild(note);

        // =====================================
        // DISPLAY
        // =====================================

        container.appendChild(galleryContainer);
        container.appendChild(information);

        document.title = `RAVEN | ${product.name}`;

    } catch (error) {
        console.error("Product details error:", error);

        container.textContent =
            "FAILED TO LOAD PRODUCT. PLEASE TRY AGAIN.";
    }
}

// INIT

document.addEventListener("DOMContentLoaded", () => {
    loadProductDetails();
});
