
/* RAVEN ADMIN | ORDERS MANAGEMENT */

const ordersContainer = document.getElementById("ordersContainer");
const statusFilter = document.getElementById("statusFilter");

const STATUS_LABELS = {
    pending: "قيد المراجعة",
    delivered: "تم التوصيل",
    cancelled: "ملغي"
};

function escapeOrderHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    }[char]));
}

function formatMoney(value) {
    return Number(value || 0).toLocaleString("en-US") + " ج.م";
}

function formatDate(value) {
    if (!value) return "غير متوفر";

    return new Date(value).toLocaleString("ar-EG", {
        year: "numeric",
        month: "long",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    });
}

// التأكد من صلاحية الأدمن
async function verifyOrdersAdmin() {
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

// تحميل الطلبات
async function loadOrders() {
    ordersContainer.innerHTML =
        '<p class="loading-message">جاري تحميل الطلبات...</p>';

    const { data: orders, error } = await db
        .from("orders")
        .select("*")
        .order("created_at", { ascending: false });

    if (error) {
        console.error(error);
        ordersContainer.textContent =
            "حدث خطأ في تحميل الطلبات. راجع صلاحيات Supabase.";
        return;
    }

    updateOrderStatistics(orders);

    const selectedStatus = statusFilter.value;

    const filteredOrders = selectedStatus === "all"
        ? orders
        : orders.filter(order => order.status === selectedStatus);

    if (!filteredOrders.length) {
        ordersContainer.innerHTML =
            '<p class="loading-message">لا توجد طلبات في هذه الحالة.</p>';
        return;
    }

    const renderedOrders = await Promise.all(
        filteredOrders.map(order => renderOrderCard(order))
    );

    ordersContainer.innerHTML = renderedOrders.join("");
}

// إحصائيات الطلبات
function updateOrderStatistics(orders) {
    document.getElementById("allOrdersCount").textContent =
        orders.length;

    document.getElementById("pendingOrdersCount").textContent =
        orders.filter(order => order.status === "pending").length;

    document.getElementById("deliveredOrdersCount").textContent =
        orders.filter(order => order.status === "delivered").length;

    document.getElementById("cancelledOrdersCount").textContent =
        orders.filter(order => order.status === "cancelled").length;
}

// إنشاء كارت الطلب
async function renderOrderCard(order) {
    const { data: items, error } = await db
        .from("order_items")
        .select("*")
        .eq("order_id", order.id);

    if (error) {
        console.error("Order items error:", error);
    }

    const orderItems = items || [];

    const itemsHTML = orderItems.length
        ? orderItems.map(item => {
            const itemName =
                item.product_name ||
                item.name ||
                "منتج RAVEN";

            const quantity = Number(item.quantity || 1);

            const itemPrice = Number(
                item.price ??
                item.unit_price ??
                0
            );

            return `
                <div class="order-item">
                    <span>${escapeOrderHTML(itemName)} — المقاس: ${escapeOrderHTML(item.size || "غير مسجل")}</span>
                    <span>
                        × ${quantity}
                        — ${formatMoney(itemPrice)}
                    </span>
                </div>
            `;
        }).join("")
        : '<p class="order-no-items">تفاصيل المنتجات غير متوفرة</p>';

    const customerName =
        order.customer_name ||
        order.full_name ||
        order.name ||
        "غير متوفر";

    const phone =
        order.phone ||
        order.customer_phone ||
        "غير متوفر";

    const address =
        order.address ||
        order.customer_address ||
        "غير متوفر";

    const paymentMethod =
        order.payment_method ||
        "غير محدد";

    const totalAmount =
        order.total_amount ??
        order.total ??
        0;

    const status = order.status || "pending";
    const subtotalAmount = order.subtotal ?? order.total ?? totalAmount;
    const discountAmount = order.discount_amount ?? 0;
    const discountCode = order.discount_code || "لا يوجد";

    return `
        <article class="order-card">

            <div class="order-card-header">

                <div>
                    <h3>طلب #${escapeOrderHTML(order.id)}</h3>
                    <span class="order-date">
                        ${formatDate(order.created_at)}
                    </span>
                </div>

                <span class="order-status status-${escapeOrderHTML(status)}">
                    ${escapeOrderHTML(STATUS_LABELS[status] || status)}
                </span>

            </div>

            <div class="order-customer-details">

                <div>
                    <strong>اسم العميل</strong>
                    <p>${escapeOrderHTML(customerName)}</p>
                </div>

                <div>
                    <strong>رقم الموبايل</strong>
                    <p>${escapeOrderHTML(phone)}</p>
                </div>

                <div>
                    <strong>العنوان بالتفصيل</strong>
                    <p>${escapeOrderHTML(address)}</p>
                </div>

                <div>
                    <strong>طريقة الدفع</strong>
                    <p>${escapeOrderHTML(paymentMethod)}</p>
                </div>

            </div>

            <div class="order-items-section">
                <h4>المنتجات المطلوبة</h4>
                ${itemsHTML}
            </div>

            <div class="order-card-footer">

                <div class="order-total">
                    <div>المجموع قبل الخصم: <strong>${formatMoney(subtotalAmount)}</strong></div>
                    <div>كود الخصم: <strong>${escapeOrderHTML(discountCode)}</strong></div>
                    <div>قيمة الخصم: <strong>${formatMoney(discountAmount)}</strong></div>
                    <div>الإجمالي النهائي: <strong>${formatMoney(totalAmount)}</strong></div>
                </div>

                <div class="order-status-actions">

                    <label for="status-${escapeOrderHTML(order.id)}">
                        حالة الطلب
                    </label>

                    <select
                        id="status-${escapeOrderHTML(order.id)}"
                        class="order-status-select"
                        data-order-id="${escapeOrderHTML(order.id)}">

                        <option value="pending"
                            ${status === "pending" ? "selected" : ""}>
                            قيد المراجعة
                        </option>

                        <option value="delivered"
                            ${status === "delivered" ? "selected" : ""}>
                            تم التوصيل
                        </option>

                        <option value="cancelled"
                            ${status === "cancelled" ? "selected" : ""}>
                            ملغي
                        </option>

                    </select>

                </div>

            </div>

        </article>
    `;
}

// تغيير حالة الطلب
ordersContainer.addEventListener("change", async function(event) {
    const select = event.target.closest(".order-status-select");

    if (!select) return;

    const orderId = select.dataset.orderId;
    const newStatus = select.value;

    if (!STATUS_LABELS[newStatus]) {
        alert("حالة الطلب غير صحيحة.");
        return;
    }

    select.disabled = true;

    const { error } = await db
        .from("orders")
        .update({ status: newStatus })
        .eq("id", orderId);

    select.disabled = false;

    if (error) {
        console.error(error);
        alert("تعذر تغيير حالة الطلب.");
        await loadOrders();
        return;
    }

    await loadOrders();
});

// فلترة الطلبات
statusFilter.addEventListener("change", loadOrders);

// تسجيل الخروج
document.getElementById("logoutBtn").addEventListener("click", async function() {
    await db.auth.signOut();
    window.location.href = "login.html";
});

// تشغيل الصفحة
(async function initOrders() {
    const isAdmin = await verifyOrdersAdmin();

    if (isAdmin) {
        await loadOrders();
    }
})();
