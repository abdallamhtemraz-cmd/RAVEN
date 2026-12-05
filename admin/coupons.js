
/* RAVEN ADMIN | COUPONS MANAGEMENT */

const couponForm = document.getElementById("couponForm");
const couponsContainer = document.getElementById("couponsContainer");
const couponMessage = document.getElementById("couponMessage");

const COUPON_TYPES = {
    single: "مرة واحدة لشخص واحد",
    shared: "متاح للجميع - مرة واحدة لكل شخص"
};

// حماية النصوص من HTML
function escapeCouponHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    }[char]));
}

// رسائل الصفحة
function showCouponMessage(message, success = true) {
    couponMessage.textContent = message;
    couponMessage.style.color = success ? "#9be7b1" : "#ff7777";
}

// توليد كود كوبون عشوائي مع إمكانية تعديله يدويًا بعد التوليد
const generateRandomCouponBtn = document.getElementById("generateRandomCouponBtn");

if (generateRandomCouponBtn) {
    generateRandomCouponBtn.addEventListener("click", function() {
        const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
        const randomValues = new Uint32Array(8);
        crypto.getRandomValues(randomValues);

        const randomCode = Array.from(randomValues, value =>
            alphabet[value % alphabet.length]
        ).join("");

        document.getElementById("couponCode").value = `RAVEN-${randomCode}`;
        document.getElementById("couponCode").focus();
        showCouponMessage("اتولد كود عشوائي. تقدر تعدله بنفسك قبل إنشاء الكوبون.");
    });
}

// التحقق من صلاحيات الأدمن
async function verifyCouponsAdmin() {
    const {
        data: { session },
        error
    } = await db.auth.getSession();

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

// تحميل الكوبونات
async function loadCoupons() {
    couponsContainer.innerHTML =
        '<p class="loading-message">جاري تحميل الكوبونات...</p>';

    const { data: coupons, error } = await db
        .from("coupons")
        .select("*")
        .order("created_at", { ascending: false });

    if (error) {
        console.error("Load Coupons Error:", error);

        couponsContainer.textContent =
            "حدث خطأ في تحميل الكوبونات. راجع صلاحيات Supabase.";

        return;
    }

    document.getElementById("couponsCount").textContent =
        `${coupons.length} كوبون`;

    if (!coupons.length) {
        couponsContainer.innerHTML =
            '<p class="loading-message">لا توجد كوبونات حتى الآن.</p>';

        return;
    }

    couponsContainer.innerHTML = coupons.map(coupon => {
        const active = coupon.is_active === true;

        const couponType =
            COUPON_TYPES[coupon.coupon_type] ||
            coupon.coupon_type ||
            "غير محدد";

        const expiryText = coupon.expires_at
            ? new Date(coupon.expires_at).toLocaleString("ar-EG")
            : "بدون تاريخ انتهاء";

        const usageText = coupon.coupon_type === "single"
            ? "كوبون لشخص واحد"
            : `عدد الاستخدامات: ${coupon.usage_count || 0}`;

        return `
            <article class="coupon-admin-card">

                <div class="coupon-card-top">

                    <div>
                        <h3>${escapeCouponHTML(coupon.code)}</h3>

                        <span class="coupon-type-label">
                            ${escapeCouponHTML(couponType)}
                        </span>
                    </div>

                    <span class="coupon-discount">
                        ${Number(coupon.discount_percent || 0)}%
                    </span>

                </div>

                <div class="coupon-card-details">

                    <p>
                        <strong>الحالة:</strong>
                        ${active ? "نشط" : "معطل"}
                    </p>

                    <p>
                        <strong>الاستخدام:</strong>
                        ${escapeCouponHTML(usageText)}
                    </p>

                    <p>
                        <strong>تاريخ الانتهاء:</strong>
                        ${escapeCouponHTML(expiryText)}
                    </p>

                </div>

                <div class="coupon-card-actions">

                    <button
                        class="toggle-coupon-btn"
                        data-id="${escapeCouponHTML(coupon.id)}"
                        data-active="${active}">
                        ${active ? "تعطيل الكوبون" : "تفعيل الكوبون"}
                    </button>

                    <button
                        class="delete-coupon-btn"
                        data-id="${escapeCouponHTML(coupon.id)}">
                        حذف
                    </button>

                </div>

            </article>
        `;
    }).join("");
}

// إنشاء كوبون جديد
couponForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const code = document.getElementById("couponCode")
        .value.trim().toUpperCase();

    const discountPercent = Number(
        document.getElementById("couponDiscount").value
    );

    const couponType = document.getElementById("couponType").value;

    const expiryValue = document.getElementById("couponExpiry").value;

    if (!code) {
        showCouponMessage("اكتب كود الكوبون.", false);
        return;
    }

    if (
        !Number.isFinite(discountPercent) ||
        discountPercent < 1 ||
        discountPercent > 100
    ) {
        showCouponMessage("نسبة الخصم لازم تكون من 1 إلى 100.", false);
        return;
    }

    if (!["single", "shared"].includes(couponType)) {
        showCouponMessage("نوع الكوبون غير صحيح.", false);
        return;
    }

    const couponData = {
        code,
        discount_percent: discountPercent,
        coupon_type: couponType,
        is_active: true,
        max_uses: couponType === "single" ? 1 : null,
        usage_count: 0,
        expires_at: expiryValue
            ? new Date(expiryValue).toISOString()
            : null
    };

    const submitButton = couponForm.querySelector(
        'button[type="submit"]'
    );

    submitButton.disabled = true;
    submitButton.textContent = "جاري الإنشاء...";

    const { error } = await db
        .from("coupons")
        .insert(couponData);

    submitButton.disabled = false;
    submitButton.textContent = "إنشاء الكوبون";

    if (error) {
        console.error("Create Coupon Error:", error);

        if (error.code === "23505") {
            showCouponMessage("الكود ده موجود بالفعل.", false);
        } else {
            showCouponMessage(
                "تعذر إنشاء الكوبون. راجع أعمدة جدول coupons وصلاحياته.",
                false
            );
        }

        return;
    }

    showCouponMessage("تم إنشاء الكوبون بنجاح!");

    couponForm.reset();

    await loadCoupons();
});

// تفعيل أو تعطيل أو حذف كوبون
couponsContainer.addEventListener("click", async function(event) {
    const toggleButton = event.target.closest(".toggle-coupon-btn");
    const deleteButton = event.target.closest(".delete-coupon-btn");

    // تفعيل / تعطيل
    if (toggleButton) {
        const id = toggleButton.dataset.id;
        const currentlyActive = toggleButton.dataset.active === "true";

        toggleButton.disabled = true;

        const { error } = await db
            .from("coupons")
            .update({ is_active: !currentlyActive })
            .eq("id", id);

        if (error) {
            console.error("Toggle Coupon Error:", error);

            showCouponMessage("تعذر تغيير حالة الكوبون.", false);

            toggleButton.disabled = false;

            return;
        }

        showCouponMessage("تم تحديث حالة الكوبون.");

        await loadCoupons();
    }

    // حذف
    if (deleteButton) {
        const id = deleteButton.dataset.id;

        if (!confirm("هل أنت متأكد من حذف الكوبون؟")) {
            return;
        }

        deleteButton.disabled = true;

        const { error } = await db
            .from("coupons")
            .delete()
            .eq("id", id);

        if (error) {
            console.error("Delete Coupon Error:", error);

            showCouponMessage(
                "تعذر حذف الكوبون. ممكن يكون مرتبط بطلب سابق.",
                false
            );

            deleteButton.disabled = false;

            return;
        }

        showCouponMessage("تم حذف الكوبون.");

        await loadCoupons();
    }
});

// تسجيل الخروج
document.getElementById("logoutBtn").addEventListener("click", async function() {
    await db.auth.signOut();
    window.location.href = "login.html";
});

// تشغيل الصفحة
(async function initCoupons() {
    const isAdmin = await verifyCouponsAdmin();

    if (isAdmin) {
        await loadCoupons();
    }
})();
