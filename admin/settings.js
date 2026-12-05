
/* RAVEN ADMIN | WEBSITE SETTINGS */

const heroImageUrl = document.getElementById("heroImageUrl");
const brandLogoUrl = document.getElementById("brandLogoUrl");

const heroImagePreview = document.getElementById("heroImagePreview");
const brandLogoPreview = document.getElementById("brandLogoPreview");

const heroPreviewMessage = document.getElementById("heroPreviewMessage");
const logoPreviewMessage = document.getElementById("logoPreviewMessage");

const saveSettingsBtn = document.getElementById("saveSettingsBtn");
const settingsMessage = document.getElementById("settingsMessage");

const SETTINGS_ID = 1;

// عرض رسالة
function showSettingsMessage(message, success = true) {
    settingsMessage.textContent = message;
    settingsMessage.style.color = success ? "#9be7b1" : "#ff7777";
}

// معاينة صورة الخلفية
function previewHeroImage(url) {
    const imageUrl = url.trim();

    if (!imageUrl) {
        heroImagePreview.style.display = "none";
        heroPreviewMessage.textContent = "لم يتم تحديد صورة.";
        return;
    }

    heroImagePreview.style.display = "block";
    heroPreviewMessage.textContent = "جاري تحميل الصورة...";

    heroImagePreview.onload = function() {
        heroPreviewMessage.textContent = "تم تحميل الصورة بنجاح.";
    };

    heroImagePreview.onerror = function() {
        heroImagePreview.style.display = "none";
        heroPreviewMessage.textContent = "تعذر تحميل الصورة. تأكد من الرابط.";
    };

    heroImagePreview.src = imageUrl;
}

// معاينة اللوجو
function previewBrandLogo(url) {
    const imageUrl = url.trim();

    if (!imageUrl) {
        brandLogoPreview.style.display = "none";
        logoPreviewMessage.textContent = "لم يتم تحديد لوجو.";
        return;
    }

    brandLogoPreview.style.display = "block";
    logoPreviewMessage.textContent = "جاري تحميل اللوجو...";

    brandLogoPreview.onload = function() {
        logoPreviewMessage.textContent = "تم تحميل اللوجو بنجاح.";
    };

    brandLogoPreview.onerror = function() {
        brandLogoPreview.style.display = "none";
        logoPreviewMessage.textContent = "تعذر تحميل اللوجو. تأكد من الرابط.";
    };

    brandLogoPreview.src = imageUrl;
}

// التحقق من صلاحيات الأدمن
async function verifySettingsAdmin() {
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

// تحميل الإعدادات الحالية
async function loadWebsiteSettings() {
    showSettingsMessage("جاري تحميل الإعدادات...");

    const { data, error } = await db
        .from("site_settings")
        .select("hero_image_url, brand_logo_url")
        .eq("id", SETTINGS_ID)
        .maybeSingle();

    if (error) {
        console.error("Load Settings Error:", error);

        showSettingsMessage("تعذر تحميل إعدادات الموقع.", false);
        return;
    }

    if (data) {
        heroImageUrl.value = data.hero_image_url || "";
        brandLogoUrl.value = data.brand_logo_url || "";

        previewHeroImage(heroImageUrl.value);
        previewBrandLogo(brandLogoUrl.value);
    }

    showSettingsMessage("تم تحميل إعدادات الموقع.");
}

// التحقق من روابط الصور
function isValidImageUrl(value) {
    if (!value.trim()) return true;

    try {
        const url = new URL(value);

        return url.protocol === "https:" || url.protocol === "http:";
    } catch {
        return false;
    }
}

// حفظ الإعدادات
async function saveWebsiteSettings() {
    const heroUrl = heroImageUrl.value.trim();
    const logoUrl = brandLogoUrl.value.trim();

    if (!isValidImageUrl(heroUrl)) {
        showSettingsMessage("رابط صورة الخلفية غير صحيح.", false);
        return;
    }

    if (!isValidImageUrl(logoUrl)) {
        showSettingsMessage("رابط اللوجو غير صحيح.", false);
        return;
    }

    saveSettingsBtn.disabled = true;
    saveSettingsBtn.textContent = "جاري الحفظ...";

    const settingsData = {
        id: SETTINGS_ID,
        hero_image_url: heroUrl,
        brand_logo_url: logoUrl,
        updated_at: new Date().toISOString()
    };

    const { error } = await db
        .from("site_settings")
        .upsert(settingsData, { onConflict: "id" });

    saveSettingsBtn.disabled = false;
    saveSettingsBtn.textContent = "حفظ إعدادات الموقع";

    if (error) {
        console.error("Save Settings Error:", error);

        showSettingsMessage(
            "تعذر حفظ الإعدادات. راجع صلاحيات Supabase.",
            false
        );

        return;
    }

    showSettingsMessage("تم حفظ إعدادات الموقع بنجاح!");
}

// معاينة مباشرة عند كتابة الرابط
heroImageUrl.addEventListener("input", function() {
    previewHeroImage(this.value);
});

brandLogoUrl.addEventListener("input", function() {
    previewBrandLogo(this.value);
});

// زر الحفظ
saveSettingsBtn.addEventListener("click", saveWebsiteSettings);

// تسجيل الخروج
document.getElementById("logoutBtn").addEventListener("click", async function() {
    await db.auth.signOut();
    window.location.href = "login.html";
});

// تشغيل الصفحة
(async function initSettings() {
    const isAdmin = await verifySettingsAdmin();

    if (isAdmin) {
        await loadWebsiteSettings();
    }
})();
