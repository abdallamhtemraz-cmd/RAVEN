// RAVEN ADMIN | DASHBOARD
// Uses the shared Supabase client declared in admin.js.
// Do not redeclare SUPABASE_URL, SUPABASE_ANON_KEY, or db here.

// Check Admin Session
async function checkDashboardAdmin() {
    const {
        data: { session },
        error
    } = await db.auth.getSession();

    if (error || !session) {
        window.location.href = "login.html";
        return false;
    }

    const { data: isAdmin, error: adminError } = await db.rpc("is_admin");

    if (adminError || isAdmin !== true) {
        await db.auth.signOut();
        window.location.href = "login.html";
        return false;
    }

    return true;
}

function setStat(id, value) {
    const element = document.getElementById(id);
    if (element) element.textContent = value;
}

async function loadDashboardStats() {
    // Fetch all counts and delivered order totals; log errors instead of silently
    // converting permission/query failures into zero.
    const [
        productsResult,
        ordersResult,
        pendingResult,
        deliveredResult
    ] = await Promise.all([
        db.from("products").select("id", { count: "exact", head: true }),
        db.from("orders").select("id", { count: "exact", head: true }),
        db.from("orders").select("id", { count: "exact", head: true }).eq("status", "pending"),
        db.from("orders").select("total, total_amount").eq("status", "delivered")
    ]);

    if (productsResult.error) {
        console.error("Dashboard products count error:", productsResult.error);
        setStat("totalProducts", "خطأ");
    } else {
        setStat("totalProducts", productsResult.count ?? 0);
    }

    if (ordersResult.error) {
        console.error("Dashboard orders count error:", ordersResult.error);
        setStat("totalOrders", "خطأ");
    } else {
        setStat("totalOrders", ordersResult.count ?? 0);
    }

    if (pendingResult.error) {
        console.error("Dashboard pending count error:", pendingResult.error);
        setStat("pendingOrders", "خطأ");
    } else {
        setStat("pendingOrders", pendingResult.count ?? 0);
    }

    if (deliveredResult.error) {
        console.error("Dashboard delivered sales error:", deliveredResult.error);
        setStat("totalSales", "خطأ");
    } else {
        const totalSales = (deliveredResult.data || []).reduce((sum, order) => {
            // place-order Edge Function writes the amount to orders.total.
            // total_amount is included as compatibility with older records.
            return sum + Number(order.total ?? order.total_amount ?? 0);
        }, 0);

        setStat("totalSales", totalSales.toLocaleString("ar-EG") + " ج.م");
    }
}

// Logout
const dashboardLogoutButton = document.getElementById("logoutBtn");
if (dashboardLogoutButton) {
    dashboardLogoutButton.addEventListener("click", async () => {
        await db.auth.signOut();
        window.location.href = "login.html";
    });
}

// Start
(async function initDashboard() {
    const isAdmin = await checkDashboardAdmin();
    if (isAdmin) await loadDashboardStats();
})();
