
/* =====================================
   RAVEN ADMIN | AUTHENTICATION
===================================== */

const SUPABASE_URL = "https://dlujuqatdgzyqnvvafqe.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_zUfVDrmSgD98ZcPOh03AYA_SSoW8OXf";

const db = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY
);

// =====================================
// LOGIN
// =====================================

const loginForm = document.getElementById("loginForm");

if (loginForm) {
    loginForm.addEventListener("submit", async function(event) {
        event.preventDefault();

        const email = document
            .getElementById("email")
            .value.trim();

        const password = document
            .getElementById("password")
            .value;

        const message = document
            .getElementById("loginMessage");

        const button = document
            .getElementById("loginBtn");

        button.disabled = true;
        button.textContent = "جاري تسجيل الدخول...";

        message.textContent = "";

        try {
            const { data, error } = await db.auth.signInWithPassword({
                email: email,
                password: password
            });

            if (error) {
                throw error;
            }

            // Check admin authorization in database
            const { data: isAdmin, error: adminError } =
                await db.rpc("is_admin");

            if (adminError || isAdmin !== true) {
                await db.auth.signOut();

                throw new Error(
                    "هذا الحساب غير مصرح له بالدخول كأدمن."
                );
            }

            window.location.href = "dashboard.html";

        } catch (error) {
            console.error("Login error:", error);

            message.textContent =
                error.message || "حدث خطأ أثناء تسجيل الدخول.";

            message.style.color = "#ff6666";

            button.disabled = false;
            button.textContent = "تسجيل الدخول";
        }
    });
}

// =====================================
// SESSION CHECK
// =====================================

async function checkAdminSession() {
    const { data: { session } } = await db.auth.getSession();

    if (!session) {
        return false;
    }

    const { data: isAdmin, error } = await db.rpc("is_admin");

    if (error || isAdmin !== true) {
        await db.auth.signOut();
        return false;
    }

    return true;
}
