import { test, expect } from "@playwright/test";

const capture = async (page, name) => test.info().attach(name, {body: await page.screenshot({fullPage:true, animations:"disabled", mask:[page.locator('input[type="password"]')]}), contentType:"image/png"});

const username = "e2e-portal-customer-" + Date.now();
const customerPassword = "SmartNet-customer-password-2026!";
const png = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAAFElEQVR4nGMUqQhgwAaYsIoOWgkAsPQA7HvjDaMAAAAASUVORK5CYII=",
  "base64",
);

test("customer registration -> manual review -> activation -> portal -> chat -> card PDF", async ({ browser, page }) => {
  // Customer creates a registration and uploads proof; the receipt must not
  // activate the account or mark payment as verified.
  await page.goto("/");
  await capture(page, "02-login");
  await page.getByRole("button", { name: "إنشاء اشتراك عميل جديد" }).click();
  await capture(page, "03-registration");

  await page.getByLabel("اسم المستخدم").fill(username);
  await page.getByLabel("كلمة المرور").fill(customerPassword);
  await page.getByLabel("الباقة").selectOption("annual");
  await page.getByRole("button", { name: "إنشاء طلب الاشتراك" }).click();

  await expect(page.getByText(/رقم الطلب:/)).toBeVisible();
  await page.locator('input[type="file"]').setInputFiles({
    name: "proof.png",
    mimeType: "image/png",
    buffer: png,
  });
  await expect(page.getByText(/تم رفع الإيصال|بانتظار المراجعة/)).toBeVisible();

  // A separate administrator context checks the receipt and performs the two
  // auditable decisions: verify funds, then activate the subscription.
  const adminContext = await browser.newContext();
  const adminPage = await adminContext.newPage();
  await adminPage.goto("/");
  await adminPage.getByLabel("اسم المستخدم").fill("e2e-admin");
  await adminPage.getByLabel("كلمة المرور").fill("SmartNet-E2E-admin-password-2026!");
  await adminPage.getByRole("button", { name: "تسجيل الدخول" }).click();

  await expect(adminPage.getByRole("heading", { name: "نظرة عامة" })).toBeVisible();
  await capture(adminPage, "04-admin");
  await adminPage.getByRole("button", { name: "طلبات الاشتراك" }).click();
  const requestRow = adminPage.getByRole("row").filter({ hasText: username });
  await expect(requestRow).toBeVisible();
  await expect(requestRow.getByText("بانتظار الدفع")).toBeVisible();

  const paymentPrompts = [
    "bankref-browser-e2e-" + Date.now(),
    "100",
    "Verified against isolated statement fixture",
  ];
  adminPage.on("dialog", async dialog => {
    if (dialog.type() === "prompt") {
      await dialog.accept(paymentPrompts.shift() || "Additional verification note");
    } else {
      await dialog.accept();
    }
  });
  await requestRow.getByRole("button", { name: "تأكيد وصول المبلغ" }).click();
  await expect(requestRow.getByRole("button", { name: "اعتماد الاشتراك" })).toBeVisible();
  await capture(adminPage, "05-payment-reviewed");
  await requestRow.getByRole("button", { name: "اعتماد الاشتراك" }).click();
  await expect(requestRow.getByText("معتمد")).toBeVisible();

  // The original customer registration token can now observe activation.
  await page.getByRole("button", { name: "تحديث حالة الطلب" }).click();
  await expect(page.getByText("تم اعتماد الاشتراك. يمكنك الآن تسجيل الدخول.")).toBeVisible();
  await page.getByRole("button", { name: "العودة لتسجيل الدخول" }).click();

  // Customer signs in and sees only their permitted portal features.
  await page.getByLabel("اسم المستخدم").fill(username);
  await page.getByLabel("كلمة المرور").fill(customerPassword);
  await page.getByRole("button", { name: "تسجيل الدخول" }).click();
  await expect(page.getByRole("heading", { name: "مرحباً، " + username })).toBeVisible();
  await expect(page.getByRole("button", { name: "كروت الهوت سبوت" })).toBeVisible();
  await capture(page, "06-customer");

  // Generate credentials and download the private PDF via the normal portal UI.
  await page.getByRole("button", { name: "كروت الهوت سبوت" }).click();
  await page.getByLabel("عدد الكروت").fill("2");
  await page.locator(".generator select").selectOption({ label: "1 Day" });
  await page.getByLabel("اسم الفئة", {exact:true}).fill("500 ريال");
  await page.getByLabel("اسم الفئة في الراوتر").fill("1 Day");
  await page.getByRole("button",{name:"إضافة فئة"}).click();
  await expect(page.getByText("500 ريال — 1 Day")).toBeVisible();
  await page.getByLabel("صورة الكرت").setInputFiles({name:"art.png",mimeType:"image/png",buffer:png});
  await expect(page.getByAltText("تصميم الكرت")).toBeVisible();
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "توليد وتنزيل PDF" }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/^smartnet_batch_\d+\.pdf$/);
  await capture(page, "07-card-generation");
  await page.getByRole("button", {name:"شبكتي والراوتر"}).click();
  await expect(page.getByLabel("IP الراوتر")).toBeVisible();
  await capture(page, "11-client-router");

  // Free-text chat can explain an action, but it must not reboot the router.
  await page.getByRole("button", { name: "المساعد والدعم" }).click();
  await page.getByRole("button",{name:"كيف أطبع الكروت بتصميم خاص؟"}).click();
  await expect(page.getByPlaceholder("اكتب رسالتك هنا...")).toHaveValue("كيف أطبع الكروت بتصميم خاص؟");
  await page.getByPlaceholder("اكتب رسالتك هنا...").fill("إعادة تشغيل الراوتر");
  await page.getByRole("button", { name: "إرسال" }).click();
  await expect(page.getByText(/لا أنفذها من رسالة محادثة/)).toBeVisible();
  await capture(page, "08-chat");

  await adminPage.getByRole("button",{name:"المشتركون"}).click();
  await capture(adminPage,"12-admin-clients");
  await adminPage.getByRole("button",{name:"الراوتر والمستخدمون"}).click();
  await capture(adminPage,"13-admin-router");
  await adminPage.getByRole("button",{name:"كروت الهوت سبوت"}).click();
  await capture(adminPage,"14-admin-cards");
  await adminContext.close();
});

test("mobile registration fits a narrow viewport", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/");
  await page.getByRole("button", { name: "إنشاء اشتراك عميل جديد" }).click();
  await expect(page.getByLabel("الباقة")).toBeVisible();
  await expect(page.getByRole("button", { name: "إنشاء طلب الاشتراك" })).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});

test("ASAAS theme toggle persists on reload", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", {name:"تفعيل المظهر الداكن"}).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await capture(page, "09-dark-theme");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.getByRole("button", {name:"تفعيل المظهر الفاتح"}).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
});

test("already signed-in admin sees new registrations without reloading", async ({ browser, page }) => {
  const adminContext = await browser.newContext();
  try {
    const adminPage = await adminContext.newPage();
    await adminPage.goto("/");
    await adminPage.getByLabel("اسم المستخدم").fill("e2e-admin");
    await adminPage.getByLabel("كلمة المرور").fill("SmartNet-E2E-admin-password-2026!");
    await adminPage.getByRole("button", { name: "تسجيل الدخول" }).click();
    await expect(adminPage.getByRole("heading", { name: "نظرة عامة" })).toBeVisible();
    const badge = adminPage.getByTestId("pending-registration-count");
    await expect(badge).toHaveText(/^\d+$/);
    const baseline = Number(await badge.innerText());
    await adminPage.getByRole("button", { name: "طلبات الاشتراك" }).click();
    await expect(adminPage.getByTestId("registration-sync-status")).toContainText("آخر تحديث");
    const freshUser = "e2e-live-" + Date.now();
    await page.goto("/");
    await page.getByRole("button", {name:"إنشاء اشتراك عميل جديد"}).click();
    await page.getByLabel("اسم المستخدم").fill(freshUser);
    await page.getByLabel("كلمة المرور").fill(customerPassword);
    await page.getByRole("button", {name:"إنشاء طلب الاشتراك"}).click();
    await expect(page.getByText(/رقم الطلب:/)).toBeVisible();
    // No refresh, receipt or admin login is needed for a new unpaid request.
    const row = adminPage.getByRole("row").filter({hasText:freshUser});
    await expect(row).toBeVisible({timeout:15000});
    await expect(row.getByText("بانتظار الدفع")).toBeVisible();
    await expect(badge).toHaveText(String(baseline+1));
    await page.locator('input[type="file"]').setInputFiles({name:"proof.png",mimeType:"image/png",buffer:png});
    await expect(row.getByRole("button",{name:"عرض"})).toBeVisible({timeout:15000});
    await capture(adminPage, "10-live-registration");
  } finally {
    await adminContext.close();
  }
});

test("demo-paid customer can sign in after administrator approves", async ({ browser, page }) => {
  const customer = "demo-approval-" + Date.now();
  const adminContext = await browser.newContext();
  try {
    await page.goto("/");
    await page.getByRole("button", {name:"إنشاء اشتراك عميل جديد"}).click();
    await page.getByLabel("اسم المستخدم").fill(customer);
    await page.getByLabel("كلمة المرور").fill(customerPassword);
    await page.getByRole("button",{name:"إنشاء طلب الاشتراك"}).click();
    await page.getByRole("button",{name:/تأكيد دفع تجريبي/}).click();
    await expect(page.getByText("تم تسجيل الدفع التجريبي، والطلب بانتظار اعتماد الإدارة.")).toBeVisible();
    const admin = await adminContext.newPage();
    await admin.goto("/");
    await admin.getByLabel("اسم المستخدم").fill("e2e-admin");
    await admin.getByLabel("كلمة المرور").fill("SmartNet-E2E-admin-password-2026!");
    await admin.getByRole("button",{name:"تسجيل الدخول"}).click();
    await admin.getByRole("button",{name:"طلبات الاشتراك"}).click();
    const row = admin.getByRole("row").filter({hasText:customer});
    await expect(row.getByText("دفع تجريبي")).toBeVisible();
    admin.on("dialog", d => d.accept());
    await row.getByRole("button",{name:"اعتماد الاشتراك"}).click();
    await expect(row.getByText("معتمد")).toBeVisible();
    await page.getByRole("button",{name:"تحديث حالة الطلب"}).click();
    await page.getByRole("button",{name:"العودة لتسجيل الدخول",exact:true}).click();
    await page.getByLabel("اسم المستخدم").fill(customer);
    await page.getByLabel("كلمة المرور").fill(customerPassword);
    await page.getByRole("button",{name:"تسجيل الدخول"}).click();
    await expect(page.getByRole("heading",{name:"مرحباً، "+customer})).toBeVisible();
  } finally {
    await adminContext.close();
  }
});
