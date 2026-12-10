/* =====================================
   RAVEN STORE | SUPABASE CONNECTION
===================================== */

// Supabase
const SUPABASE_URL = "https://dlujuqatdgzyqnvvafqe.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_zUfVDrmSgD98ZcPOh03AYA_SSoW8OXf";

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
        (total, item) => total + item.quantity,
        0
    );

    const element = document.getElementById("cartCount");

    if (element) {
        element.textContent = count;
    }
}

// =====================================
// PREMIUM TOAST NOTIFICATION
// =====================================

function showCartToast(productName, toastTitle = "ADDED TO BAG") {
    let toast = document.getElementById("ravenCartToast");

    // Create toast if it doesn't exist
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
    const title = toast.querySelector(".raven-toast-content strong");
    if (title) title.textContent = toastTitle;

    message.textContent = productName;

    // Reset hide timer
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
// PRODUCT CARD
// =====================================

function createProductCard(product) {
    const finalPrice = getFinalPrice(product);

    const hasDiscount =
        product.is_sale &&
        Number(product.discount_percent) > 0;

    const card = document.createElement("div");
    card.className = "product-card";

    if (hasDiscount) {
        const badge = document.createElement("div");
        badge.className = "discount-badge";
        badge.textContent = `-${product.discount_percent}%`;

        card.appendChild(badge);
    }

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

    const info = document.createElement("div");
    info.className = "product-info";

    const name = document.createElement("h3");
    name.className = "product-name";
    name.textContent = product.name;

    info.appendChild(name);

    const price = document.createElement("div");
    price.className = "product-price";

    if (hasDiscount) {
        const oldPrice = document.createElement("span");
        oldPrice.className = "old-price";
        oldPrice.textContent = `${Number(product.price).toFixed(2)} EGP`;

        price.appendChild(oldPrice);
    }

    const currentPrice = document.createElement("span");

    currentPrice.textContent =
        `${finalPrice.toFixed(2)} EGP`;

    price.appendChild(currentPrice);
    info.appendChild(price);

    const button = document.createElement("button");

    button.className = "add-cart-btn";
    button.textContent = "ADD TO CART";

    button.onclick = () => {
        // Add immediately on the homepage and animate the product image into BAG.
        addToCart(product);
        animateProductToBag(image, product);
    };

    info.appendChild(button);

    const actions = document.createElement("div");
    actions.className = "product-card-actions";
    const quickView = document.createElement("button");
    quickView.className = "quick-view-btn";
    quickView.type = "button";
    quickView.textContent = "QUICK VIEW";
    quickView.onclick = () => openQuickView(product);
    const wishlist = document.createElement("button");
    wishlist.className = "wishlist-btn";
    wishlist.type = "button";
    wishlist.setAttribute("aria-label", "Add to wishlist");
    wishlist.textContent = isInWishlist(product.id) ? "♥" : "♡";
    wishlist.classList.toggle("is-saved", isInWishlist(product.id));
    wishlist.onclick = () => toggleWishlist(product, wishlist);
    actions.append(quickView, wishlist);
    info.appendChild(actions);

    card.appendChild(info);

    return card;
}

// =====================================
// ADD TO CART
// =====================================

function addToCart(product, size = null) {
    const cart = getCart();

    const existingItem = cart.find(
        item => item.id === product.id && (item.size || null) === (size || null)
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
            size: size || null,
            quantity: 1
        });
    }

    saveCart(cart);

    // Show elegant notification
    showCartToast(product.name);
}

// =====================================
// LOAD PRODUCTS + SEARCH / FILTER / SORT
// =====================================

let ravenProducts = [];

function renderSkeleton(grid) {
    if (!grid) return;
    grid.innerHTML = "";
    for (let i = 0; i < 4; i++) {
        const skeleton = document.createElement("div");
        skeleton.className = "product-skeleton";
        skeleton.innerHTML = '<div class="skeleton-image"></div><div class="skeleton-line"></div><div class="skeleton-line short"></div><div class="skeleton-button"></div>';
        grid.appendChild(skeleton);
    }
}

function renderCollection() {
    const grid = document.getElementById("productsGrid");
    const search = (document.getElementById("productSearch")?.value || "").trim().toLowerCase();
    const priceFilter = document.getElementById("priceFilter")?.value || "all";
    const sort = document.getElementById("productSort")?.value || "newest";
    let filtered = ravenProducts.filter(product => {
        const haystack = `${product.name || ""} ${product.description || ""}`.toLowerCase();
        const price = getFinalPrice(product);
        const matchesSearch = haystack.includes(search);
        const matchesPrice = priceFilter === "all" ||
            (priceFilter === "under1000" && price < 1000) ||
            (priceFilter === "1000to2000" && price >= 1000 && price <= 2000) ||
            (priceFilter === "over2000" && price > 2000);
        return matchesSearch && matchesPrice;
    });
    if (sort === "priceLow") filtered.sort((a,b) => getFinalPrice(a)-getFinalPrice(b));
    if (sort === "priceHigh") filtered.sort((a,b) => getFinalPrice(b)-getFinalPrice(a));
    if (sort === "name") filtered.sort((a,b) => String(a.name).localeCompare(String(b.name)));
    grid.innerHTML = "";
    if (!filtered.length) {
        grid.innerHTML = '<p class="loading collection-empty">NO PRODUCTS MATCH YOUR SEARCH.</p>';
        return;
    }
    filtered.forEach(product => grid.appendChild(createProductCard(product)));
}

async function loadProducts() {
    const productsGrid =
        document.getElementById("productsGrid");

    const saleGrid =
        document.getElementById("saleGrid");

    renderSkeleton(productsGrid);
    renderSkeleton(saleGrid);

    try {
        const { data: products, error } = await db
            .from("products")
            .select("*")
            .eq("is_active", true)
            .order("created_at", { ascending: false });

        if (error) {
            throw error;
        }

        productsGrid.innerHTML = "";
        saleGrid.innerHTML = "";
        ravenProducts = products || [];

        if (!products || products.length === 0) {
            productsGrid.innerHTML =
                '<p class="loading">NO PRODUCTS AVAILABLE YET.</p>';

            saleGrid.innerHTML =
                '<p class="loading">NO SALE PRODUCTS YET.</p>';

            return;
        }

        renderCollection();

        const saleProducts = products.filter(
            product =>
                product.is_sale &&
                Number(product.discount_percent) > 0
        );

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

    } catch (error) {
        console.error("Products loading error:", error);

        productsGrid.innerHTML =
            '<p class="loading">FAILED TO LOAD PRODUCTS.</p>';

        saleGrid.innerHTML =
            '<p class="loading">FAILED TO LOAD SALE.</p>';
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

    // Homepage only
    if (document.getElementById("productsGrid")) {
        loadProducts();
        loadHeroImage();
        ["productSearch", "priceFilter", "productSort"].forEach(id => {
            const control = document.getElementById(id);
            if (control) control.addEventListener(id === "productSearch" ? "input" : "change", renderCollection);
        });
    }
}); 
// =====================================
// RAVEN | FLY TO BAG ANIMATION
// =====================================

// =====================================
// RAVEN | FLY INTO BAG ANIMATION
// =====================================

function animateProductToBag(productImage, product) {
    const bag =
        document.querySelector(".cart-btn") ||
        document.querySelector("#cartButton") ||
        document.querySelector(".bag") ||
        document.querySelector(".nav-cart") ||
        document.querySelector(".cart-icon");

    if (!bag || !productImage) {
        console.warn("RAVEN: BAG element not found.");
        return;
    }

    const imageRect = productImage.getBoundingClientRect();
    const bagRect = bag.getBoundingClientRect();

    // Clone product image
    const flyingImage = productImage.cloneNode(true);

    // Fixed position at exact image location
    flyingImage.style.cssText = `
        position: fixed;
        left: ${imageRect.left}px;
        top: ${imageRect.top}px;
        width: ${imageRect.width}px;
        height: ${imageRect.height}px;
        object-fit: cover;
        border-radius: 8px;
        z-index: 999999;
        pointer-events: none;
        margin: 0;
        transform: translate(0, 0) scale(1);
        opacity: 1;
        will-change: transform, opacity;
    `;

    document.body.appendChild(flyingImage);

    // Exact center of BAG
    const startX = imageRect.left + imageRect.width / 2;
    const startY = imageRect.top + imageRect.height / 2;

    const endX = bagRect.left + bagRect.width / 2;
    const endY = bagRect.top + bagRect.height / 2;

    const moveX = endX - startX;
    const moveY = endY - startY;

    // Animate into BAG center
    const animation = flyingImage.animate(
        [
            {
                transform: "translate(0, 0) scale(1)",
                opacity: 1,
                borderRadius: "8px"
            },
            {
                transform: `translate(${moveX * 0.75}px, ${moveY * 0.75}px) scale(0.25)`,
                opacity: 0.8,
                borderRadius: "50%"
            },
            {
                transform: `translate(${moveX}px, ${moveY}px) scale(0.02)`,
                opacity: 0,
                borderRadius: "50%"
            }
        ],
        {
            duration: 850,
            easing: "cubic-bezier(0.45, 0, 0.2, 1)",
            fill: "forwards"
        }
    );

    animation.onfinish = () => {
        flyingImage.remove();

        // BAG pulse
        bag.animate(
            [
                { transform: "scale(1)" },
                { transform: "scale(1.18)" },
                { transform: "scale(0.96)" },
                { transform: "scale(1)" }
            ],
            {
                duration: 350,
                easing: "ease-out"
            }
        );
    };
}


// =====================================
// RAVEN ENGAGEMENT FEATURES
// =====================================
const RAVEN_SUPPORT_PHONE = "201033163148";
function readLocalList(key) { try { return JSON.parse(localStorage.getItem(key)) || []; } catch { return []; } }
function isInWishlist(productId) { return readLocalList("raven_wishlist").some(item => String(item.id) === String(productId)); }
function toggleWishlist(product, button) {
    let saved = readLocalList("raven_wishlist");
    const found = saved.some(item => String(item.id) === String(product.id));
    saved = found ? saved.filter(item => String(item.id) !== String(product.id)) : [...saved, {id:product.id,name:product.name,image_url:product.image_url,price:product.price,is_sale:product.is_sale,discount_percent:product.discount_percent}];
    localStorage.setItem("raven_wishlist", JSON.stringify(saved));
    if (button) { button.textContent = found ? "♡" : "♥"; button.classList.toggle("is-saved", !found); button.setAttribute("aria-label", found ? "Add to wishlist" : "Remove from wishlist"); }
    updateWishlistCount();
    showCartToast(found ? "Removed from your wishlist" : "Saved to your wishlist", found ? "WISHLIST UPDATED" : "SAVED TO WISHLIST");
}
function updateWishlistCount() {
    const el = document.getElementById("wishlistCount");
    if (el) el.textContent = readLocalList("raven_wishlist").length;
}
function openQuickView(product) {
    let modal = document.getElementById("ravenQuickView");
    if (!modal) {
        modal = document.createElement("div"); modal.id = "ravenQuickView"; modal.className = "raven-modal";
        modal.innerHTML = '<div class="raven-modal-panel" role="dialog" aria-modal="true" aria-label="Quick product view"><button class="raven-modal-close" type="button" aria-label="Close">×</button><div class="raven-quick-view-content"></div></div>';
        document.body.appendChild(modal);
        modal.addEventListener("click", event => { if (event.target === modal || event.target.closest(".raven-modal-close")) modal.classList.remove("is-open"); });
        document.addEventListener("keydown", event => { if (event.key === "Escape") modal.classList.remove("is-open"); });
    }
    const content = modal.querySelector(".raven-quick-view-content");
    const price = getFinalPrice(product).toFixed(2);
    content.innerHTML = "";
    const image = document.createElement("img"); image.src = product.image_url; image.alt = product.name; image.loading = "lazy";
    const info = document.createElement("div"); info.className = "quick-view-info";
    const heading = document.createElement("h2"); heading.textContent = product.name;
    const priceEl = document.createElement("p"); priceEl.className = "product-price"; priceEl.textContent = price + " EGP";
    const desc = document.createElement("p"); desc.textContent = product.description || "Premium RAVEN streetwear.";
    const add = document.createElement("button"); add.className = "add-cart-btn"; add.textContent = "ADD TO CART"; add.onclick = () => { addToCart(product); modal.classList.remove("is-open"); };
    const details = document.createElement("a"); details.href = "product.html?id=" + encodeURIComponent(product.id); details.className = "quick-view-details"; details.textContent = "VIEW FULL DETAILS";
    info.append(heading, priceEl, desc, add, details); content.append(image, info); modal.classList.add("is-open");
}
function injectWhatsAppSupport() {
    if (window.location.pathname.endsWith("track-order.html")) return;
    if (document.getElementById("ravenWhatsAppSupport")) return;
    const link = document.createElement("a"); link.id = "ravenWhatsAppSupport"; link.href = "https://wa.me/" + RAVEN_SUPPORT_PHONE + "?text=" + encodeURIComponent("Hello RAVEN, I need help with the store."); link.target = "_blank"; link.rel = "noopener noreferrer"; link.setAttribute("aria-label", "Contact RAVEN support on WhatsApp"); link.textContent = "WhatsApp Support"; document.body.appendChild(link);
}
function initNewsletter() {
    const form = document.getElementById("newsletterForm"); if (!form) return;
    form.addEventListener("submit", event => { event.preventDefault(); const email = document.getElementById("newsletterEmail").value.trim().toLowerCase(); const list = readLocalList("raven_newsletter"); if (!list.includes(email)) list.push(email); localStorage.setItem("raven_newsletter", JSON.stringify(list)); const message = document.getElementById("newsletterMessage"); message.textContent = "Thanks! Your email is saved on this device."; message.style.color = "#c5a46d"; form.reset(); });
}

function openWishlist() {
    let modal = document.getElementById("ravenWishlistModal");
    if (!modal) {
        modal = document.createElement("div"); modal.id = "ravenWishlistModal"; modal.className = "raven-modal";
        modal.innerHTML = '<div class="raven-modal-panel raven-wishlist-panel" role="dialog" aria-modal="true" aria-label="Wishlist"><button class="raven-modal-close" type="button" aria-label="Close">×</button><h2>YOUR WISHLIST</h2><div class="raven-wishlist-items"></div></div>';
        document.body.appendChild(modal);
        modal.addEventListener("click", event => { if (event.target === modal || event.target.closest(".raven-modal-close")) modal.classList.remove("is-open"); });
        document.addEventListener("keydown", event => { if (event.key === "Escape") modal.classList.remove("is-open"); });
    }
    const list = modal.querySelector(".raven-wishlist-items"); list.innerHTML = "";
    const saved = readLocalList("raven_wishlist");
    if (!saved.length) { const empty = document.createElement("p"); empty.textContent = "Your wishlist is empty. Save pieces you love with the heart button."; list.appendChild(empty); }
    saved.forEach(item => { const row = document.createElement("a"); row.className = "raven-wishlist-row"; row.href = "product.html?id=" + encodeURIComponent(item.id); const img = document.createElement("img"); img.src = item.image_url; img.alt = item.name; const title = document.createElement("span"); title.textContent = item.name; const price = document.createElement("span"); price.textContent = getFinalPrice(item).toFixed(2) + " EGP"; row.append(img,title,price); list.appendChild(row); });
    modal.classList.add("is-open");
}
document.addEventListener("DOMContentLoaded", () => { updateWishlistCount(); injectWhatsAppSupport(); initNewsletter(); const wishlistNav=document.getElementById("wishlistNav"); if(wishlistNav){wishlistNav.href="#wishlist";wishlistNav.addEventListener("click",event=>{event.preventDefault();openWishlist();});} });

