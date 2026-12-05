
/* RAVEN ADMIN | COUPONS MANAGEMENT */

const couponForm = document.getElementById("couponForm");
const couponsContainer = document.getElementById("couponsContainer");
const couponMessage = document.getElementById("couponMessage");

const COUPON_TYPES = {
    single: "مرة واحدة لشخص واحد",
    reusable: "متاح للجميع - مرة واحدة لكل شخص"
};

function escapeCouponHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    }[char]));
}

function showCouponMessage(message, success = true) {
    couponMessage.textContent = message;
    couponMessage.style.color = success ? "#9be7b1" : "#ff7777";
}

// التحقق من صلاحية الأدمن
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
        console.error(error);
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
        const active = coupon.is_active !== false;

        return `
            <article class="coupon-admin-card">

                <div class="coupon-card-top">

                    <div>
                        <h3>${escapeCouponHTML(coupon.code)}</h3>

                        <span class="coupon-type-label">
                            ${escapeCouponHTML(
                                COUPON_TYPES[coupon.type] || coupon.type
                            )}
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
                        <strong>تاريخ الانتهاء:</strong>
                        ${
                            coupon.expires_at
                            ? escapeCouponHTML(
                                new Date(coupon.expires_at)
                                .toLocaleString("ar-EG")
                              )
                            : "بدون تاريخ انتهاء"
                        }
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

// إنشاء كوبون
couponForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const code = document.getElementById("couponCode")
        .value.trim().toUpperCase();

    const discountPercent = Number(
        document.getElementById("couponDiscount").value
    );

    const type = document.getElementById("couponType").value;

    const expiryValue = document.getElementById("couponExpiry").value;

    if (!code || discountPercent < 1 || discountPercent > 100) {
        showCouponMessage("راجع كود الكوبون ونسبة الخصم.", false);
        return;
    }

    const couponData = {
        code,
        discount_percent: discountPercent,
        type,
        is_active: true,
        expires_at: expiryValue
            ? new Date(expiryValue).toISOString()
            : null
    };

    const { error } = await db
        .from("coupons")
        .insert(couponData);

    if (error) {
        console.error(error);

        if (error.code === "23505") {
            showCouponMessage("الكود ده موجود بالفعل.", false);
        } else {
            showCouponMessage("تعذر إنشاء الكوبون.", false);
        }

        return;
    }

    showCouponMessage("تم إنشاء الكوبون بنجاح!");

    couponForm.reset();

    await loadCoupons();
});

// تفعيل / تعطيل / حذف
couponsContainer.addEventListener("click", async function(event) {
    const toggleButton = event.target.closest(".toggle-coupon-btn");
    const deleteButton = event.target.closest(".delete-coupon-btn");

    if (toggleButton) {
        const id = toggleButton.dataset.id;
        const currentlyActive = toggleButton.dataset.active === "true";

        const { error } = await db
            .from("coupons")
            .update({ is_active: !currentlyActive })
            .eq("id", id);

        if (error) {
            console.error(error);
            showCouponMessage("تعذر تغيير حالة الكوبون.", false);
            return;
        }

        showCouponMessage("تم تحديث حالة الكوبون.");
        await loadCoupons();
    }

    if (deleteButton) {
        const id = deleteButton.dataset.id;

        if (!confirm("هل أنت متأكد من حذف الكوبون؟")) return;

        const { error } = await db
            .from("coupons")
            .delete()
            .eq("id", id);

        if (error) {
            console.error(error);
            showCouponMessage("تعذر حذف الكوبون.", false);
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
