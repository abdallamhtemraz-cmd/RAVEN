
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
        const viewed = (() => { try { return JSON.parse(localStorage.getItem("raven_recently_viewed")) || []; } catch { return []; } })();
        const entry = {id:product.id,name:product.name,image_url:product.image_url,price:product.price,is_sale:product.is_sale,discount_percent:product.discount_percent};
        localStorage.setItem("raven_recently_viewed", JSON.stringify([entry, ...viewed.filter(item => String(item.id) !== String(product.id))].slice(0, 8)));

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

        const sizeGuide = document.createElement("button"); sizeGuide.type = "button"; sizeGuide.className = "size-guide-trigger"; sizeGuide.textContent = "SIZE GUIDE"; sizeGuide.onclick = openRavenSizeGuide; information.appendChild(sizeGuide);
        const stock = document.createElement("p"); stock.className = "product-stock-status";
        if (product.stock_quantity !== undefined && product.stock_quantity !== null) { const amount = Number(product.stock_quantity); stock.textContent = amount <= 0 ? "OUT OF STOCK" : amount <= 5 ? "LOW STOCK — " + amount + " LEFT" : "IN STOCK"; stock.classList.add(amount <= 0 ? "out-of-stock" : amount <= 5 ? "low-stock" : "in-stock");  } else { stock.textContent = "AVAILABLE TO ORDER"; stock.classList.add("in-stock"); }
        information.appendChild(stock);

        const addButton = document.createElement("button");

        addButton.className = "details-add-cart";
        addButton.textContent = "ADD TO CART";
        if (stock.classList.contains("out-of-stock")) addButton.disabled = true;

        addButton.onclick = () => {
            addToCart(product);
            animateProductToBag(mainImage, product);
        };

        information.appendChild(addButton);

        const note = document.createElement("p");

        note.className = "product-note";
        note.textContent = "PREMIUM STREETWEAR · RAVEN";

        information.appendChild(note);

        const reviews = document.createElement("section"); reviews.className = "raven-reviews"; reviews.innerHTML = "<h2>Customer Reviews</h2><p class=\"reviews-note\">Reviews are saved locally on this browser.</p><form class=\"raven-review-form\"><label>Rating <select required name=\"rating\"><option value=\"5\">5 — Excellent</option><option value=\"4\">4 — Great</option><option value=\"3\">3 — Good</option><option value=\"2\">2 — Fair</option><option value=\"1\">1 — Poor</option></select></label><label>Your review <textarea name=\"review\" required minlength=\"8\" placeholder=\"Share your experience...\"></textarea></label><button type=\"submit\">SUBMIT REVIEW</button></form><div class=\"raven-review-list\"></div>";
        const reviewKey = "raven_reviews_" + product.id; const reviewList = reviews.querySelector(".raven-review-list"); let savedReviews = []; try { savedReviews = JSON.parse(localStorage.getItem(reviewKey)) || []; } catch {}
        const renderReviews = () => { reviewList.innerHTML = ""; if (!savedReviews.length) { const empty = document.createElement("p"); empty.textContent = "No reviews yet. Be the first to review."; reviewList.appendChild(empty); } savedReviews.forEach(item => { const article = document.createElement("article"); const rating = document.createElement("strong"); rating.textContent = "★".repeat(item.rating) + "☆".repeat(5-item.rating); const text = document.createElement("p"); text.textContent = item.text; article.append(rating,text); reviewList.appendChild(article); }); };
        reviews.querySelector("form").addEventListener("submit", event => { event.preventDefault(); const form = event.currentTarget; savedReviews.unshift({rating:Number(form.rating.value),text:form.review.value.trim(),date:new Date().toISOString()}); savedReviews = savedReviews.slice(0,20); localStorage.setItem(reviewKey, JSON.stringify(savedReviews)); form.reset(); renderReviews(); }); renderReviews();

        // =====================================
        // DISPLAY
        // =====================================

        container.appendChild(galleryContainer);
        container.appendChild(information);
        container.appendChild(reviews);
        const recent = (() => { try { return JSON.parse(localStorage.getItem("raven_recently_viewed")) || []; } catch { return []; } })().filter(item => String(item.id) !== String(product.id)).slice(0,4);
        if (recent.length) { const section = document.createElement("section"); section.className = "recently-viewed"; const heading = document.createElement("h2"); heading.textContent = "Recently Viewed"; const grid = document.createElement("div"); grid.className = "recently-viewed-grid"; recent.forEach(item => { const link = document.createElement("a"); link.href = "product.html?id=" + encodeURIComponent(item.id); const img = document.createElement("img"); img.src = item.image_url; img.alt = item.name; img.loading = "lazy"; const title = document.createElement("span"); title.textContent = item.name; link.append(img,title); grid.appendChild(link); }); section.append(heading,grid); container.appendChild(section); }

        document.title = "RAVEN | " + product.name + " | Premium Hoodie";
        const seoDescription = (product.description || ("Shop " + product.name + " from RAVEN Egypt premium streetwear.")).replace(/\s+/g, " ").slice(0, 155);
        let descriptionMeta = document.querySelector('meta[name="description"]'); if (!descriptionMeta) { descriptionMeta=document.createElement("meta"); descriptionMeta.name="description"; document.head.appendChild(descriptionMeta); } descriptionMeta.content=seoDescription;
        let ogTitle = document.querySelector('meta[property="og:title"]'); if (!ogTitle) { ogTitle=document.createElement("meta"); ogTitle.setAttribute("property","og:title"); document.head.appendChild(ogTitle); } ogTitle.content=document.title;
        let ogDescription = document.querySelector('meta[property="og:description"]'); if (!ogDescription) { ogDescription=document.createElement("meta"); ogDescription.setAttribute("property","og:description"); document.head.appendChild(ogDescription); } ogDescription.content=seoDescription;
        const productSchema = document.getElementById("ravenProductSchema") || document.createElement("script");
        productSchema.id = "ravenProductSchema"; productSchema.type = "application/ld+json";
        productSchema.textContent = JSON.stringify({"@context":"https://schema.org","@type":"Product","name":product.name,"description":seoDescription,"image":images,"brand":{"@type":"Brand","name":"RAVEN"},"offers":{"@type":"Offer","price":finalPrice.toFixed(2),"priceCurrency":"EGP","availability":product.stock_quantity !== undefined && Number(product.stock_quantity) <= 0 ? "https://schema.org/OutOfStock" : "https://schema.org/InStock","url":window.location.href}});
        document.head.appendChild(productSchema);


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

function openRavenSizeGuide() {
 let modal=document.getElementById("ravenSizeGuide"); if(!modal){modal=document.createElement("div");modal.id="ravenSizeGuide";modal.className="raven-modal";modal.innerHTML='<div class="raven-modal-panel raven-size-panel" role="dialog" aria-modal="true" aria-label="Size guide"><button class="raven-modal-close" type="button" aria-label="Close">×</button><h2>RAVEN SIZE GUIDE</h2><p>Indicative measurements only; actual garment measurements may vary. Contact support to confirm your fit.</p><table><thead><tr><th>Size</th><th>Chest width, flat (cm)</th><th>Length (cm)</th></tr></thead><tbody><tr><td>S</td><td>52</td><td>66</td></tr><tr><td>M</td><td>55</td><td>69</td></tr><tr><td>L</td><td>58</td><td>72</td></tr></tbody></table></div>';document.body.appendChild(modal);modal.addEventListener("click",event=>{if(event.target===modal||event.target.closest(".raven-modal-close"))modal.classList.remove("is-open")});document.addEventListener("keydown",event=>{if(event.key==="Escape")modal.classList.remove("is-open")});} modal.classList.add("is-open");
}
