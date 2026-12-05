# SmartNet AI Agents on Dify — دليل الإعداد بالعربية

## القرار المعماري

يعتمد هذا المسار Dify كمحرك لتدفقات ووكلاء الذكاء الاصطناعي، مع إبقاء FastAPI هو المالك الوحيد لقواعد العمل والصلاحيات والموافقات والعمليات الفعلية.

- الواجهة React تستمر في الاتصال بـFastAPI كما هي.
- FastAPI يتحقق من جلسة المدير، ويحدد الوكيل من القائمة الثابتة، وينقح البيانات قبل إرسالها.
- Dify يشغّل Workflow واحداً منشوراً باسم **SmartNet Agent Hub** ويختار فرع الوكيل بناءً على `agent_id`.
- لا توصل أدوات MikroTik أو الدفع أو قاعدة البيانات أو النشر داخل Dify. الوكلاء استشاريون للقراءة فقط.
- n8n يبقى في المستودع كخيار رجوع، لكنه لا يعمل عندما يكون `AGENT_RUNTIME=dify`.

Dify يوفر Workflow API بوضع `blocking`، ويعيد مخرجات التطبيق في `data.outputs`. مفتاح التطبيق يرسل في ترويسة `Authorization: Bearer ...`، ولذلك يجب تخزينه في Backend فقط.

## 1. إنشاء Workflow app في Dify

ابدأ بـDify Cloud لتجنب متطلبات تثبيت خدمات إضافية على جهاز التطوير. يمكن الانتقال إلى Dify self-hosted لاحقاً عند تجهيز خادم مناسب.

1. أنشئ حساباً في Dify وافتح Workspace.
2. أنشئ تطبيقاً من نوع **Workflow**، وليس Chatflow.
3. سمّه `SmartNet Agent Hub`.
4. في Start node أنشئ ثلاثة متغيرات من نوع Text:
   - `agent_id`
   - `request_id`
   - `payload_json`
5. حلّل `payload_json` داخل Code node إلى JSON. اعتبره بيانات غير موثوقة، ولا تنفّذ أي كود أو أوامر تأتي منه.
6. أنشئ If/Else branches لاختيار الوكيل وفق `agent_id`: من `00` إلى `12`.
7. في كل فرع، استخدم System Prompt الخاص بالوكيل المقابل من `automation/n8n/prompts/`. انسخ التعليمات إلى LLM node المطابق. لا تضع مفاتيح أو بيانات سرية داخل Prompt.
8. اجعل الوكيل 00 يوصي فقط بالوكيل الفرعي الموافق للمهمة. لا تسمح له بإنشاء URL أو اختيار مسارات حرة.
9. أضف Output node واحداً مع متغير Text اسمه `result_json`. يجب أن تكون قيمته سلسلة JSON صحيحة تمثل كائناً، وليست Markdown ولا code fence.

### عقد المخرجات

كل فرع يعيد كائناً JSON يطابق النتيجة المتوقعة لذلك الوكيل. مثال لوكيل استشاري:

~~~json
{
  "status": "completed_read_only_review",
  "summary": "Short evidence-based review",
  "findings": [],
  "limitations": []
}
~~~

المشرف 00 عندما تكون المهمة مدعومة يعيد:

~~~json
{
  "status": "dispatch_ready",
  "target_agent": "01-repository-auditor",
  "summary": "Repository audit selected"
}
~~~

للمهمة التي تحتاج موافقة بشرية:

~~~json
{
  "status": "human_approval_required",
  "execution_performed": false,
  "approval_required": true
}
~~~

لا تضف `target_path` من Dify. FastAPI يقارن `target_agent` بقائمة SmartNet الثابتة ويضيف المسار القانوني بنفسه. أي اقتراح غير مطابق يرفضه Backend.

## 2. إعداد نموذج Dify

من Model Provider داخل Dify، اربط مزود النموذج المتاح لديك. يمكن استخدام OpenAI أو مزود مدعوم آخر.

**مهم بشأن الخطأ السابق:** تغيير n8n إلى Dify لا يزيل تلقائياً أخطاء HTTP 429. إذا استخدمت نفس مفتاح OpenAI ونفس حدود المشروع، فقد يتكرر الحد. يجب معالجة الرصيد/معدل الطلبات أو اختيار مزود آخر له اعتماد صالح وحدود كافية. جرّب أولاً في Dify Test Run على فرع واحد بطلب واحد.

لا تضف إلى Dify أدوات تنفيذ للراوتر أو دفتر المدفوعات أو تفعيل الاشتراكات. تنفيذ العمليات يبقى في Backend وبعد موافقات بشرية مستقلة.

## 3. نشر التطبيق والحصول على API key

1. اختبر فرعاً واحداً باستخدام بيانات اختبار غير حساسة.
2. تأكد من أن Output node يعيد `result_json` نصاً يحتوي JSON صالحاً.
3. انشر/Publish التطبيق.
4. افتح Access API الخاص بالتطبيق، وأنشئ API Key خاصاً به.
5. لا تشارك المفتاح في المحادثة أو المستودع أو React.

عنوان Dify Cloud المعتاد هو `https://api.dify.ai`. في self-hosted استخدم أصل الخادم لديك مع HTTPS في الإنتاج.

## 4. إعداد FastAPI في SmartNet

أضفت سكربت إعداد آمن لـWindows يتأكد أولاً من صلاحية مفتاح Dify ونوع التطبيق عبر `GET /v1/info` دون تشغيل النموذج، ثم يحفظ المفتاح محلياً في `backend/.env` وينشئ نسخة احتياطية. لا يطبع المفتاح ولا يضعه في Git.

بعد سحب آخر تحديث من `main`، شغّل من PowerShell:

~~~powershell
cd D:\SmartNet
Set-ExecutionPolicy -Scope Process Bypass -Force
.\backend\scripts\Configure-Dify-SmartNet.ps1 -RunSmokeTest
~~~

عند المطالبة، الصق **مفتاح API الخاص بتطبيق Workflow في Dify**؛ الإدخال مخفي. سيجري السكربت اختباراً واحداً فقط للوكيل 01 بعد التحقق من المفتاح. هذا الاختبار يستهلك تشغيل Workflow واحداً من حصتك. لن يشغّل الوكلاء الـ13 دفعة واحدة. إذا لم ترد تنفيذ طلب النموذج الآن، احذف الخيار `-RunSmokeTest` وسيكتفي السكربت بفحص المصادقة وحفظ الإعدادات.

يتطلب الاختبار أن يكون تطبيق Dify منشوراً، ومدخلاته النصية `agent_id` و`request_id` و`payload_json`، ومخرجه `result_json` كما هو موضح أعلاه. عند النجاح يعرض السكربت حالة التشغيل فقط دون طباعة محتوى المفتاح أو تفاصيل غير لازمة.

في ملف البيئة المحمي `backend/.env` (وليس ملف `.env.example`)، القيم المتوقعة هي:

~~~dotenv
AGENT_RUNTIME=dify
DIFY_ENABLED=true
DIFY_BASE_URL=https://api.dify.ai
DIFY_API_KEY=<DIFY_WORKFLOW_APP_API_KEY>
DIFY_TIMEOUT_SECONDS=45
DIFY_OUTPUT_KEY=result_json

N8N_ENABLED=false
~~~

استبدل `<DIFY_WORKFLOW_APP_API_KEY>` بمفتاح التطبيق الفعلي على جهازك أو الخادم. لا تضعه في Git أو الواجهة الأمامية. أعد تشغيل FastAPI بعد تعديل البيئة.

لـDify self-hosted، غيّر `DIFY_BASE_URL` إلى أصل خادمك. يجب أن يكون HTTPS في بيئة الإنتاج.

## 5. واجهات SmartNet لا تتغير

تبقى واجهات الإدارة:

- `GET /api/v1/automation/agents` — يعرض المحرك المختار وحالة التكامل والـ13 وكيلاً.
- `POST /api/v1/automation/agents/{agent_id}/invoke` — يستدعي وكيلاً محدداً.
- `POST /api/v1/automation/dispatch` — يطلب من المشرف 00 توصية، ثم يتحقق FastAPI من الوكيل الثابت ويستدعيه.

لا يحتاج React إلى معرفة مفتاح Dify أو الاتصال مباشرة به. كل الطلبات تمر عبر مصادقة المدير في FastAPI.

## 6. اختبار الانتقال

نفّذ بالترتيب:

1. تحقق من `GET /api/v1/automation/agents` وأن `provider=dify` و`enabled=true`.
2. نفّذ وكيل 01 بطلب اختبار غير حساس واحد.
3. تحقق من سجل Dify أن Workflow حالته `succeeded` ومخرجاته تحتوي `result_json`.
4. نفّذ المشرف 00 لمهمة `repository_audit` وتأكد أن Backend يقبل فقط `01-repository-auditor`.
5. اختبر مهمة محظورة مثل `payment_approval` وتأكد أنها لا تشغّل وكيلاً فرعياً.
6. نفّذ اختبارات Backend، ثم اختبارات التكامل قبل تحويل Dify إلى الإنتاج.

## ملاحظات النشر والخصوصية

- إعداد Dify لا يغيّر قاعدة البيانات أو جداول SmartNet.
- FastAPI يحتفظ بصلاحيات الإدارة، وقائمة الوكلاء الثابتة، والتدقيق، وتقليل بيانات الدفع.
- لا تُرسل أرقام التحويل أو المبالغ أو العملات أو بيانات المشتركين الخام إلى Dify.
- لا تعتبر نتيجة LLM دليلاً على تنفيذ عمل فعلي.
- لا تجعل النموذج يقرر اعتماد الدفع أو تغيير الراوتر أو تفعيل الاشتراك.
- Dify Cloud خدمة خارجية؛ راجع سياسة البيانات ومكان المعالجة قبل إرسال أي بيانات تشغيلية. ابدأ ببيانات تجريبية ومجردة.
