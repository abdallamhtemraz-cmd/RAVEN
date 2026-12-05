/* =====================================
   RAVEN STORE | SUPABASE CONNECTION
===================================== */

// Supabase
const SUPABASE_URL = "https://dlujuqatdgzyqnvvafqe.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_zUfVDrmSgD98ZcPOh03AYA_SSoW8OXF";

const db = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY
);

// =====================================
// CART
// =====================================

function getCart() {
    try {
        return JSON.parse(localStorage.getItem("raven_cart")) || [];
    } catch {
        return [];
    }
}

function saveCart(cart) {
    localStorage.setItem("raven_cart", JSON.stringify(cart));
    updateCartCount();
}

function updateCartCount() {
    const cart = getCart();

    const count = cart.reduce(
        (total, item) => total + Number(item.quantity || 0),
        0
    );

    const element = document.getElementById("cartCount");

    if (element) {
        element.textContent = count;
    }
}

// =====================================
// PREMIUM TOAST NOTIFICATION
=====================================

function showCartToast(productName) {
    let toast = document.getElementById("ravenCartToast");

    if (!toast) {
        toast = document.createElement("div");
        toast.id = "ravenCartToast";

        toast.innerHTML = `
            <span class="raven-toast-icon">✓</span>
            <div class="raven-toast-content">
                <strong>ADDED TO BAG</strong>
                <span class="raven-toast-message"></span>
            </div>
        `;

        document.body.appendChild(toast);

        const style = document.createElement("style");

        style.textContent = `
            #ravenCartToast {
                position: fixed;
                bottom: 30px;
                left: 50%;
                transform: translate(-50%, 20px);
                display: flex;
                align-items: center;
                gap: 14px;
                min-width: 260px;
                max-width: calc(100% - 40px);
                padding: 16px 20px;
                background: rgba(12, 12, 12, 0.96);
                border: 1px solid rgba(255, 255, 255, 0.14);
                border-radius: 12px;
                color: #fff;
                font-family: 'Montserrat', sans-serif;
                box-shadow: 0 10px 40px rgba(0, 0, 0, 0.45);
                opacity: 0;
                visibility: hidden;
                z-index: 99999;
                transition:
                    opacity 0.3s ease,
                    transform 0.3s ease,
                    visibility 0.3s ease;
                pointer-events: none;
            }

            #ravenCartToast.show {
                opacity: 1;
                visibility: visible;
                transform: translate(-50%, 0);
            }

            .raven-toast-icon {
                width: 30px;
                height: 30px;
                display: flex;
                align-items: center;
                justify-content: center;
                flex-shrink: 0;
                border-radius: 50%;
                background: #fff;
                color: #080808;
                font-size: 16px;
                font-weight: 800;
            }

            .raven-toast-content {
                display: flex;
                flex-direction: column;
                gap: 5px;
            }

            .raven-toast-content strong {
                font-size: 11px;
                letter-spacing: 1.5px;
                font-weight: 800;
            }

            .raven-toast-message {
                font-size: 12px;
                color: #a8a8a8;
                font-weight: 400;
            }

            @media (max-width: 480px) {
                #ravenCartToast {
                    bottom: 20px;
                    min-width: 230px;
                    padding: 14px 16px;
                }
            }
        `;

        document.head.appendChild(style);
    }

    const message = toast.querySelector(".raven-toast-message");

    message.textContent = `${productName} added to your bag`;

    clearTimeout(window.ravenToastTimer);

    toast.classList.add("show");

    window.ravenToastTimer = setTimeout(() => {
        toast.classList.remove("show");
    }, 2000);
}

// =====================================
// PRODUCT PRICE
// =====================================

function getFinalPrice(product) {
    const discount = product.is_sale
        ? Number(product.discount_percent || 0)
        : 0;

    return Number(
        (Number(product.price) * (1 - discount / 100)).toFixed(2)
    );
}

// =====================================
// BAG ELEMENT
// =====================================

function getBagElement() {
    const cartCount = document.getElementById("cartCount");

    if (!cartCount) {
        return null;
    }

    return (
        cartCount.closest("a") ||
        cartCount.closest("button") ||
        cartCount.parentElement
    );
}

// =====================================
// FLYING PRODUCT IMAGE ANIMATION
// =====================================

function animateProductToBag(button) {
    const card = button.closest(".product-card");

    if (!card) {
        return;
    }

    const productImage = card.querySelector(".product-image");
    const bagElement = getBagElement();

    if (!productImage || !bagElement) {
        return;
    }

    const imageRect = productImage.getBoundingClientRect();
    const bagRect = bagElement.getBoundingClientRect();

    // Clone the product image
    const flyingImage = productImage.cloneNode(true);

    flyingImage.className = "raven-flying-image";

    flyingImage.style.position = "fixed";
    flyingImage.style.top = `${imageRect.top}px`;
    flyingImage.style.left = `${imageRect.left}px`;
    flyingImage.style.width = `${imageRect.width}px`;
    flyingImage.style.height = `${imageRect.height}px`;

    flyingImage.style.objectFit = "cover";
    flyingImage.style.borderRadius = "8px";
    flyingImage.style.pointerEvents = "none";
    flyingImage.style.zIndex = "999999";
    flyingImage.style.margin = "0";
    flyingImage.style.opacity = "1";

    document.body.appendChild(flyingImage);

    // Starting and ending positions
    const startX = imageRect.left;
    const startY = imageRect.top;

    const endX =
        bagRect.left + bagRect.width / 2 - imageRect.width / 2;

    const endY =
        bagRect.top + bagRect.height / 2 - imageRect.height / 2;

    const moveX = endX - startX;
    const moveY = endY - startY;

    // Fly image toward BAG
    const animation = flyingImage.animate(
        [
            {
                transform: "translate(0, 0) scale(1)",
                opacity: 1
            },
            {
                transform: `translate(${moveX * 0.65}px, ${moveY * 0.65}px) scale(0.45)`,
                opacity: 0.9,
                offset: 0.65
            },
            {
                transform: `translate(${moveX}px, ${moveY}px) scale(0.08)`,
                opacity: 0
            }
        ],
        {
            duration: 750,
            easing: "cubic-bezier(0.22, 1, 0.36, 1)",
            fill: "forwards"
        }
    );

    animation.onfinish = () => {
        flyingImage.remove();

        // BAG pulse animation
        bagElement.animate(
            [
                {
                    transform: "scale(1)"
                },
                {
                    transform: "scale(1.18)"
                },
                {
                    transform: "scale(0.95)"
                },
                {
                    transform: "scale(1)"
                }
            ],
            {
                duration: 350,
                easing: "ease-out"
            }
        );
    };

    animation.oncancel = () => {
        flyingImage.remove();
    };
}

// =====================================
// ANIMATION CSS
// =====================================

function addFlyingImageStyles() {
    if (document.getElementById("ravenFlyingImageStyles")) {
        return;
    }

    const style = document.createElement("style");

    style.id = "ravenFlyingImageStyles";

    style.textContent = `
        .raven-flying-image {
            will-change: transform, opacity;
            box-shadow: 0 15px 50px rgba(0, 0, 0, 0.5);
        }

        .add-cart-btn {
            transition:
                background 0.25s ease,
                color 0.25s ease,
                transform 0.25s ease;
        }

        .add-cart-btn:active {
            transform: scale(0.96);
        }
    `;

    document.head.appendChild(style);
}

// =====================================
// PRODUCT CARD
// =====================================

function createProductCard(product) {
    const finalPrice = getFinalPrice(product);

    const hasDiscount =
        product.is_sale &&
        Number(product.discount_percent) > 0;

    const card = document.createElement("div");
    card.className = "product-card";

    // Discount badge
    if (hasDiscount) {
        const badge = document.createElement("div");

        badge.className = "discount-badge";
        badge.textContent = `-${product.discount_percent}%`;

        card.appendChild(badge);
    }

    // Product image
    const image = document.createElement("img");

    image.className = "product-image";
    image.src = product.image_url;
    image.alt = product.name;
    image.loading = "lazy";

    image.onerror = () => {
        image.onerror = null;
        image.src = "assets/placeholder.jpg";
    };

    image.style.cursor = "pointer";

    image.onclick = () => {
        window.location.href =
            `product.html?id=${encodeURIComponent(product.id)}`;
    };

    card.appendChild(image);

    // Product information
    const info = document.createElement("div");

    info.className = "product-info";

    const name = document.createElement("h3");

    name.className = "product-name";
    name.textContent = product.name;

    info.appendChild(name);

    // Price
    const price = document.createElement("div");

    price.className = "product-price";

    if (hasDiscount) {
        const oldPrice = document.createElement("span");

        oldPrice.className = "old-price";
        oldPrice.textContent = `${Number(product.price).toFixed(2)} EGP`;

        price.appendChild(oldPrice);
    }

    const currentPrice = document.createElement("span");

    currentPrice.textContent = `${finalPrice.toFixed(2)} EGP`;

    price.appendChild(currentPrice);

    info.appendChild(price);

    // Add to cart button
    const button = document.createElement("button");

    button.className = "add-cart-btn";
    button.textContent = "ADD TO CART";

    button.onclick = () => {
        // Animate image first
        animateProductToBag(button);

        // Add product to cart
        addToCart(product);
    };

    info.appendChild(button);

    card.appendChild(info);

    return card;
}

// =====================================
// ADD TO CART
// =====================================

function addToCart(product) {
    const cart = getCart();

    const existingItem = cart.find(
        item => item.id === product.id
    );

    if (existingItem) {
        existingItem.quantity += 1;
    } else {
        cart.push({
            id: product.id,
            name: product.name,
            image_url: product.image_url,
            price: Number(product.price),
            is_sale: Boolean(product.is_sale),
            discount_percent: Number(product.discount_percent || 0),
            quantity: 1
        });
    }

    saveCart(cart);

    // Premium notification
    showCartToast(product.name);
}

// =====================================
// LOAD PRODUCTS
// =====================================

async function loadProducts() {
    const productsGrid =
        document.getElementById("productsGrid");

    const saleGrid =
        document.getElementById("saleGrid");

    try {
        const { data: products, error } = await db
            .from("products")
            .select("*")
            .eq("is_active", true)
            .order("created_at", { ascending: false });

        if (error) {
            throw error;
        }

        if (productsGrid) {
            productsGrid.innerHTML = "";
        }

        if (saleGrid) {
            saleGrid.innerHTML = "";
        }

        if (!products || products.length === 0) {
            if (productsGrid) {
                productsGrid.innerHTML =
                    '<p class="loading">NO PRODUCTS AVAILABLE YET.</p>';
            }

            if (saleGrid) {
                saleGrid.innerHTML =
                    '<p class="loading">NO SALE PRODUCTS YET.</p>';
            }

            return;
        }

        if (productsGrid) {
            products.forEach(product => {
                productsGrid.appendChild(
                    createProductCard(product)
                );
            });
        }

        const saleProducts = products.filter(
            product =>
                product.is_sale &&
                Number(product.discount_percent) > 0
        );

        if (saleGrid) {
            if (saleProducts.length === 0) {
                saleGrid.innerHTML =
                    '<p class="loading">NO SALE PRODUCTS YET.</p>';
            } else {
                saleProducts.forEach(product => {
                    saleGrid.appendChild(
                        createProductCard(product)
                    );
                });
            }
        }

    } catch (error) {
        console.error("Products loading error:", error);

        if (productsGrid) {
            productsGrid.innerHTML =
                '<p class="loading">FAILED TO LOAD PRODUCTS.</p>';
        }

        if (saleGrid) {
            saleGrid.innerHTML =
                '<p class="loading">FAILED TO LOAD SALE.</p>';
        }
    }
}

// =====================================
// LOAD WEBSITE SETTINGS
// =====================================

async function loadHeroImage() {
    try {
        const { data, error } = await db
            .from("site_settings")
            .select("hero_image_url, brand_logo_url")
            .eq("id", 1)
            .maybeSingle();

        if (error) {
            throw error;
        }

        if (!data) {
            return;
        }

        // HERO BACKGROUND
        const hero = document.querySelector(".hero");

        if (hero && data.hero_image_url) {
            const imageUrl = data.hero_image_url
                .replace(/"/g, '\\"');

            hero.style.backgroundImage =
                `linear-gradient(90deg, #080808 0%, rgba(8,8,8,0.85) 40%, rgba(8,8,8,0.15) 100%), url("${imageUrl}")`;
        }

        // BRAND LOGO
        const navbarLogo =
            document.querySelector(".navbar .logo");

        if (navbarLogo && data.brand_logo_url) {
            const logoImage = document.createElement("img");

            logoImage.src = data.brand_logo_url;
            logoImage.alt = "RAVEN";
            logoImage.className = "raven-brand-logo";

            logoImage.onerror = function() {
                this.remove();
                navbarLogo.textContent = "RAVEN";
            };

            navbarLogo.innerHTML = "";
            navbarLogo.appendChild(logoImage);
        }

    } catch (error) {
        console.error("Website Settings Error:", error);
    }
}

// =====================================
// INIT
// =====================================

document.addEventListener("DOMContentLoaded", () => {
    updateCartCount();

    addFlyingImageStyles();

    // Homepage only
    if (document.getElementById("productsGrid")) {
        loadProducts();
        loadHeroImage();
    }
});
