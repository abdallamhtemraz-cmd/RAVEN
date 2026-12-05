/* =====================================
   RAVEN ADMIN | SETTINGS + IMAGE UPLOAD
===================================== */

const SETTINGS_ID = 1;
const STORAGE_BUCKET = "raven-assets";
const MAX_FILE_SIZE = 5 * 1024 * 1024;

const heroImageUrl = document.getElementById("heroImageUrl");
const brandLogoUrl = document.getElementById("brandLogoUrl");

const heroImageFile = document.getElementById("heroImageFile");
const brandLogoFile = document.getElementById("brandLogoFile");

const heroImagePreview = document.getElementById("heroImagePreview");
const brandLogoPreview = document.getElementById("brandLogoPreview");

const heroPreviewMessage = document.getElementById("heroPreviewMessage");
const logoPreviewMessage = document.getElementById("logoPreviewMessage");

const saveSettingsBtn = document.getElementById("saveSettingsBtn");
const settingsMessage = document.getElementById("settingsMessage");

const ALLOWED_TYPES = [
    "image/png",
    "image/jpeg",
    "image/webp"
];

/* =====================================
   SHOW IMAGE PREVIEW
===================================== */

function showImagePreview(input, preview, message, url) {
    if (!url) {
        preview.style.display = "none";
        message.textContent = "لم يتم تحديد صورة.";
        message.style.display = "block";
        return;
    }

    preview.src = url;
    preview.style.display = "block";
    message.style.display = "none";
}

function updatePreviewFromUrl(input, preview, message) {
    showImagePreview(
        input,
        preview,
        message,
        input.value.trim()
    );
}

/* =====================================
   URL INPUT PREVIEWS
===================================== */

heroImageUrl.addEventListener("input", () => {
    updatePreviewFromUrl(
        heroImageUrl,
        heroImagePreview,
        heroPreviewMessage
    );
});

brandLogoUrl.addEventListener("input", () => {
    updatePreviewFromUrl(
        brandLogoUrl,
        brandLogoPreview,
        logoPreviewMessage
    );
});

/* =====================================
   LOCAL FILE PREVIEWS
===================================== */

heroImageFile.addEventListener("change", () => {
    const file = heroImageFile.files[0];

    if (!file) return;

    if (!validateImage(file)) {
        heroImageFile.value = "";
        return;
    }

    const localUrl = URL.createObjectURL(file);

    showImagePreview(
        heroImageUrl,
        heroImagePreview,
        heroPreviewMessage,
        localUrl
    );
});

brandLogoFile.addEventListener("change", () => {
    const file = brandLogoFile.files[0];

    if (!file) return;

    if (!validateImage(file)) {
        brandLogoFile.value = "";
        return;
    }

    const localUrl = URL.createObjectURL(file);

    showImagePreview(
        brandLogoUrl,
        brandLogoPreview,
        logoPreviewMessage,
        localUrl
    );
});

/* =====================================
   VALIDATE IMAGE
===================================== */

function validateImage(file) {
    if (!ALLOWED_TYPES.includes(file.type)) {
        settingsMessage.textContent =
            "نوع الصورة غير مسموح. استخدم PNG أو JPG أو WEBP.";

        settingsMessage.style.color = "#ff4d4d";

        return false;
    }

    if (file.size > MAX_FILE_SIZE) {
        settingsMessage.textContent =
            "حجم الصورة أكبر من 5MB.";

        settingsMessage.style.color = "#ff4d4d";

        return false;
    }

    settingsMessage.textContent = "";

    return true;
}

/* =====================================
   UPLOAD IMAGE TO SUPABASE STORAGE
===================================== */

async function uploadImage(file, folder) {
    if (!file) return null;

    const extension = file.name.split(".").pop().toLowerCase();

    const fileName =
        `${folder}/${Date.now()}-${crypto.randomUUID()}.${extension}`;

    const { data, error } = await db.storage
        .from(STORAGE_BUCKET)
        .upload(fileName, file, {
            cacheControl: "3600",
            contentType: file.type,
            upsert: false
        });

    if (error) {
        throw error;
    }

    const { data: publicUrlData } = db.storage
        .from(STORAGE_BUCKET)
        .getPublicUrl(data.path);

    return publicUrlData.publicUrl;
}

/* =====================================
   CHECK ADMIN
===================================== */

async function checkSettingsAdmin() {
    const { data: sessionData, error: sessionError } =
        await db.auth.getSession();

    if (sessionError || !sessionData.session) {
        window.location.href = "login.html";
        return false;
    }

    const { data: isAdmin, error: adminError } =
        await db.rpc("is_admin");

    if (adminError || !isAdmin) {
        alert("ليس لديك صلاحية دخول صفحة الإعدادات.");

        window.location.href = "dashboard.html";

        return false;
    }

    return true;
}

/* =====================================
   LOAD SETTINGS
===================================== */

async function loadSettings() {
    const allowed = await checkSettingsAdmin();

    if (!allowed) return;

    const { data, error } = await db
        .from("site_settings")
        .select("*")
        .eq("id", SETTINGS_ID)
        .maybeSingle();

    if (error) {
        settingsMessage.textContent =
            "حدث خطأ أثناء تحميل الإعدادات.";

        settingsMessage.style.color = "#ff4d4d";

        console.error(error);

        return;
    }

    if (data) {
        heroImageUrl.value = data.hero_image_url || "";
        brandLogoUrl.value = data.brand_logo_url || "";

        updatePreviewFromUrl(
            heroImageUrl,
            heroImagePreview,
            heroPreviewMessage
        );

        updatePreviewFromUrl(
            brandLogoUrl,
            brandLogoPreview,
            logoPreviewMessage
        );
    }
}

/* =====================================
   SAVE SETTINGS + UPLOAD
===================================== */

saveSettingsBtn.addEventListener("click", async () => {
    saveSettingsBtn.disabled = true;

    settingsMessage.textContent = "جاري حفظ الإعدادات...";
    settingsMessage.style.color = "#aaa";

    try {
        const allowed = await checkSettingsAdmin();

        if (!allowed) return;

        let finalHeroImageUrl = heroImageUrl.value.trim();
        let finalBrandLogoUrl = brandLogoUrl.value.trim();

        const heroFile = heroImageFile.files[0];
        const logoFile = brandLogoFile.files[0];

        /* Upload Hero Image */

        if (heroFile) {
            if (!validateImage(heroFile)) {
                throw new Error("يرجى اختيار صورة خلفية صحيحة.");
            }

            finalHeroImageUrl = await uploadImage(
                heroFile,
                "hero"
            );

            heroImageUrl.value = finalHeroImageUrl;
        }

        /* Upload Brand Logo */

        if (logoFile) {
            if (!validateImage(logoFile)) {
                throw new Error("يرجى اختيار لوجو صحيح.");
            }

            finalBrandLogoUrl = await uploadImage(
                logoFile,
                "logo"
            );

            brandLogoUrl.value = finalBrandLogoUrl;
        }

        /* Save Database */

        const { error } = await db
            .from("site_settings")
            .upsert({
                id: SETTINGS_ID,
                hero_image_url: finalHeroImageUrl || null,
                brand_logo_url: finalBrandLogoUrl || null,
                updated_at: new Date().toISOString()
            });

        if (error) {
            throw error;
        }

        /* Update Previews */

        updatePreviewFromUrl(
            heroImageUrl,
            heroImagePreview,
            heroPreviewMessage
        );

        updatePreviewFromUrl(
            brandLogoUrl,
            brandLogoPreview,
            logoPreviewMessage
        );

        heroImageFile.value = "";
        brandLogoFile.value = "";

        settingsMessage.textContent =
            "تم حفظ إعدادات الموقع بنجاح.";

        settingsMessage.style.color = "#4ade80";

    } catch (error) {
        console.error("RAVEN Settings Error:", error);

        settingsMessage.textContent =
            error.message || "حدث خطأ أثناء حفظ الإعدادات.";

        settingsMessage.style.color = "#ff4d4d";

    } finally {
        saveSettingsBtn.disabled = false;
    }
});

/* =====================================
   INITIALIZE
===================================== */

loadSettings();
