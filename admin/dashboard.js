// RAVEN ADMIN | DASHBOARD

const { createClient } = supabase;

const SUPABASE_URL = "https://dlujuqatdgzyqnvvafqe.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_zUfVDrmSgD98ZcPOh03AYA_SSoW8OXf";

const db = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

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

    const { data: isAdmin, error: adminError } =
        await db.rpc("is_admin");

    if (adminError || !isAdmin) {
        await db.auth.signOut();
        window.location.href = "login.html";
        return false;
    }

    return true;
}

// Load Dashboard Statistics
async function loadDashboardStats() {

    // Total Products
    const { count: productsCount } = await db
        .from("products")
        .select("*", { count: "exact", head: true });

    document.getElementById("totalProducts").textContent =
        productsCount ?? 0;

    // Total Orders
    const { count: ordersCount } = await db
        .from("orders")
        .select("*", { count: "exact", head: true });

    document.getElementById("totalOrders").textContent =
        ordersCount ?? 0;

    // Pending Orders
    const { count: pendingCount } = await db
        .from("orders")
        .select("*", { count: "exact", head: true })
        .eq("status", "pending");

    document.getElementById("pendingOrders").textContent =
        pendingCount ?? 0;

    // Total Sales
    const { data: orders, error } = await db
        .from("orders")
        .select("total_amount")
        .eq("status", "delivered");

    if (!error && orders) {
        const totalSales = orders.reduce(
            (sum, order) => sum + Number(order.total_amount || 0),
            0
        );

        document.getElementById("totalSales").textContent =
            totalSales.toLocaleString("ar-EG") + " ج.م";
    }
}

// Logout
document.getElementById("logoutBtn").addEventListener("click", async () => {
    await db.auth.signOut();
    window.location.href = "login.html";
});

// Start
(async function initDashboard() {
    const isAdmin = await checkDashboardAdmin();

    if (isAdmin) {
        await loadDashboardStats();
    }
})();
