# ربط MCP مع SmartNet

## ما الذي تمت إضافته؟

أضيف خادم MCP داخل Backend الحالي باستخدام بروتوكول Streamable HTTP، على المسار:

- محلياً: http://127.0.0.1:8000/mcp
- في الإنتاج: https://<SMARTNET_API_DOMAIN>/mcp

لا ينشئ هذا التكامل Backend جديداً ولا يستبدل n8n أو Dify. MCP هو واجهة موحّدة يستطيع منها عميل الذكاء الاصطناعي اكتشاف واستدعاء الأدوات التي يتيحها SmartNet. عند تشغيل مهمة استشارية، تمر عبر موزّع SmartNet الحالي، ثم عبر محرك الوكلاء المحدد في AGENT_RUNTIME.

## الأدوات المتاحة

| الأداة | الوظيفة |
|---|---|
| get_smartnet_system_status | فحص جاهزية قاعدة البيانات ومحرك الوكلاء |
| get_smartnet_network_summary | قراءة آخر مؤشرات الشبكة المجمعة، دون أسماء أو عناوين المشتركين |
| list_smartnet_agents | عرض الوكلاء والمهام المسموحة والمحظورة |
| run_smartnet_advisory_task | تشغيل مهمة استشارية من القائمة المسموحة عبر الموزّع الحالي |

لا توجد أدوات MCP لاعتماد الدفع أو تفعيل الاشتراك أو إعادة تشغيل الراوتر أو فصل مشترك أو تغيير Firewall أو استعادة قاعدة البيانات أو النشر. المهام عالية التأثير تعيد حالة تتطلب موافقة بشرية ولا يتم إرسالها إلى محرك الذكاء الاصطناعي.

## 1. تفعيل MCP محلياً

بعد سحب الفرع وتثبيت الحزم، افتح backend/.env وأضف:

~~~dotenv
MCP_ENABLED=true
MCP_ALLOWED_HOSTS=["localhost","localhost:*","127.0.0.1","127.0.0.1:*"]
MCP_ALLOWED_ORIGINS=["http://localhost:5173","http://127.0.0.1:5173","http://localhost:4173","http://127.0.0.1:4173","http://localhost:6274","http://127.0.0.1:6274"]
~~~

ثم ثبّت المتطلبات وأعد تشغيل FastAPI:

~~~powershell
cd D:\SmartNet\backend
.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
uvicorn app:app --reload --host 127.0.0.1 --port 8000
~~~

إذا كان SmartNet يستخدم requirements-dev.txt في بيئة التطوير، فإن إضافة mcp إلى requirements.txt تجعل الحزمة متاحة ضمن المتطلبات الأساسية.

## 2. المصادقة

MCP لا يستخدم مفتاحاً عاماً أو كلمة مرور مستقلة. كل طلب إلى /mcp يجب أن يحمل JWT صالحاً لمستخدم مدير نشط في SmartNet:

~~~http
Authorization: Bearer <SMARTNET_ADMIN_JWT>
~~~

يمكن الحصول على الرمز من عملية تسجيل دخول المدير الحالية في SmartNet (/auth/login). لا تستخدم رمز حساب عميل؛ خادم MCP يرفضه. الرمز يخضع لمدة الصلاحية المحددة في ACCESS_TOKEN_EXPIRE_MINUTES (القيمة الافتراضية الحالية 60 دقيقة)، لذلك يجب على عميل MCP تحديث ترويسة المصادقة عند انتهاء الرمز.

لا تضع JWT داخل Git أو ملفات عامة أو إعدادات مشتركة. خزّنه في مدير أسرار عميل MCP أو إعداد محلي محمي.

## 3. ربط عميل MCP

في أي عميل يدعم Streamable HTTP وإرسال ترويسة Authorization، استخدم عنوان MCP ورمز المدير. مثال إعداد عام؛ قد تختلف صيغة ملف الإعداد حسب العميل:

~~~json
{
  "mcpServers": {
    "smartnet": {
      "url": "https://<SMARTNET_API_DOMAIN>/mcp",
      "headers": {
        "Authorization": "Bearer <SMARTNET_ADMIN_JWT>"
      }
    }
  }
}
~~~

للتطوير المحلي استخدم http://127.0.0.1:8000/mcp بدلاً من عنوان الإنتاج.

## 4. إعداد الإنتاج خلف Caddy

تمت إضافة /mcp إلى مسارات Backend في Caddyfile. في ملف البيئة الإنتاجي المحمي، اضبط أسماء النطاقات الفعلية؛ لا تترك قيم localhost:

~~~dotenv
MCP_ENABLED=true
MCP_ALLOWED_HOSTS=["<SMARTNET_API_DOMAIN>","<SMARTNET_API_DOMAIN>:*"]
MCP_ALLOWED_ORIGINS=["https://<SMARTNET_WEB_ORIGIN>"]
~~~

استبدل القيمتين بأسماء النطاقات الفعلية دون الأقواس الزاوية. في الإنتاج يشترط HTTPS لقائمة Origins. أعد تشغيل خدمة Backend وCaddy بعد تحديث الإعدادات. لا تعطل حماية Host/Origin أو تستخدم wildcard عام.

## 5. علاقة MCP بمحرك الوكلاء

- AGENT_RUNTIME=n8n: يستخدم تكامل n8n الحالي، بشرط ضبط N8N_ENABLED والاعتماد السري.
- AGENT_RUNTIME=dify: يستخدم تكامل Dify الحالي، بشرط نشر Workflow app وضبط DIFY_ENABLED ومفتاح التطبيق server-side.
- AGENT_RUNTIME=none: تعمل أدوات الحالة وملخص الشبكة وقائمة الوكلاء، لكن تشغيل مهام الذكاء الاصطناعي يبقى غير متاح.

MCP لا يصل مباشرة إلى Dify أو n8n بمفتاح من العميل؛ FastAPI هو الوسيط الذي يتحقق من المدير ويطبق قائمة السماح وتنقيح البيانات والتدقيق.

## 6. اختبارات القبول

1. افتح GET /api/health وتأكد أن FastAPI يعمل.
2. حاول الاتصال بـ/mcp دون ترويسة Authorization؛ يجب أن يرجع HTTP 401.
3. استخدم JWT لمدير نشط؛ يجب أن يتمكن العميل من اكتشاف الأدوات الأربع.
4. شغّل get_smartnet_system_status وتأكد من ظهور قاعدة البيانات ومحرك الوكلاء.
5. شغّل get_smartnet_network_summary؛ يجب ألا تظهر أسماء أو أرقام هواتف أو عناوين IP/MAC.
6. نفّذ list_smartnet_agents، ثم مهمة backend_health بعد إعداد محرك الوكلاء.
7. جرّب مهمة محظورة مثل payment_approval؛ يجب أن تظهر human_approval_required وألا يتم استدعاء أي وكيل فرعي.

## حدود التنفيذ

هذه إضافة MCP إلى كود SmartNet وليست دليلاً على أن خادم الإنتاج أصبح متاحاً بالفعل. يلزم نشر هذا الفرع، ضبط ملف البيئة الفعلي، تحديث Caddy، وإعادة تشغيل Backend حتى يصبح /mcp متاحاً. يبقى MCP معطلاً افتراضياً حتى تضبط MCP_ENABLED=true.
