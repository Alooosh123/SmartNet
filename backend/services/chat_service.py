import os
import logging
from typing import Optional, Dict, Any
from config.settings import settings

logger = logging.getLogger(__name__)


async def generate_reply(user: str, message: str, plan: str = "monthly") -> Dict[str, Any]:
    """Generate an AI or contextual reply to client inquiries based on their subscription tier."""
    api_key = settings.OPENAI_API_KEY or os.environ.get('OPENAI_API_KEY')
    msg_clean = message.strip()

    if any(word in msg_clean for word in ["كيف أربط راوتر", "كيف اضيف الراوتر", "كيف أضيف الراوتر"]):
        return {"text":"افتح شبكتي والراوتر، وأدخل عنوان IP المخصص لحسابك وبيانات حساب RouterOS عبر API-SSL. لا ترسل كلمات المرور في المحادثة.", "model":"smartnet-guide", "meta":{}}
    if "كيف أضيف فئات" in msg_clean:
        return {"text":"افتح كروت الهوت سبوت، ثم فئات شبكتي، واحفظ اسم الفئة واسم Profile الموجود على الراوتر. استخدم جلب فئات الراوتر للتحقق من الأسماء.", "model":"smartnet-guide", "meta":{}}
    if "كيف أطبع الكروت" in msg_clean:
        return {"text":"افتح كروت الهوت سبوت، وارفع صورة التصميم، واضبط مواضع بيانات الدخول في المعاينة ثم اختر الفئة والعدد وولّد PDF.", "model":"smartnet-guide", "meta":{}}
    if not api_key:
        lower = msg_clean.lower()
        if any(k in lower for k in ['صلاحيات', 'صلاحياتي', 'مميزات باقتي', 'باقتي']):
            if plan == "annual":
                text = f"🌟 أهلاً {user}! أنت مشترك في **الباقة السنوية ($100 - VIP)**. صلاحياتك الحصرية تشمل:\n1. طلب إعادة تشغيل الراوتر عبر صفحة الحساب وبحسب موافقة الإدارة.\n2. استخدام المساعد الاستشاري دون تنفيذ أوامر من المحادثة.\n3. إدارة المستخدمين عبر المسارات المصرح بها.\n4. توليد وطباعة حتى 1000 كرت للدفعة من صفحة البطاقات."
            elif plan == "semi_annual":
                text = f"✨ أهلاً {user}! أنت مشترك في **الباقة النصف سنوية ($60)**. صلاحياتك تشمل:\n1. توليد وطباعة حتى 100 كرت للدفعة من صفحة البطاقات.\n2. طلب إجراءات الشبكة بحسب الصلاحيات.\n3. شات بوت ذكي متقدم لتشخيص مشاكل الشبكة.\n💡 ملاحظة: إعادة تشغيل الشبكة حصرية للباقة السنوية."
            else:
                text = f"ℹ️ أهلاً {user}! أنت مشترك في **الباقة الشهرية ($20)**. باقتك تشمل:\n1. استعلامات الشات بوت الأساسية والدعم الفني.\n2. متابعة حالة الاتصال والاستهلاك.\n💡 للتمتع بصلاحيات إعادة تشغيل الراوتر وفصل المستخدمين وتوليد الكروت، يمكنك الترقية إلى الباقة النصف سنوية أو السنوية."
        elif any(k in lower for k in ['فحص سرعة', 'سرعة الشبكة', 'قياس السرعة']):
            text = f"لا أملك حالياً قياساً مباشراً لسرعة اتصالك أو حالة الإشارة من الراوتر. افتح لوحة حالة الشبكة أو نفّذ اختبار سرعة من جهازك، ثم أرسل النتيجة لأساعدك في تفسيرها."
        elif any(k in lower for k in ['رصيد', 'انتهاء', 'صلاحية', 'استعلام عن الرصيد']):
            text = f"💳 لمعرفة الباقة وتاريخ انتهاء اشتراكك بدقة، افتح صفحة «حسابي» في SmartNet. لا أستطيع تخمين الرصيد أو تاريخ الانتهاء من دون قراءة بيانات حسابك."
        elif any(k in lower for k in ['شحن', 'طريقة شحن', 'كارت', 'كرت', 'كروت']):
            text = "⚡ طريقة الشحن سهلة جداً:\n1. اتصل بشبكة الواي فاي SmartNet-WiFi.\n2. افتح المتصفح وستظهر لك صفحة تسجيل الدخول تلقائياً.\n3. أدخل اسم المستخدم وكلمة المرور المكتوبة على الكرت أو امسح رمز الـ QR مباشرة بكاميرا هاتفك."
        elif any(k in lower for k in ['تجديد', 'اشتراك شهري', 'طلب تجديد']):
            text = "🔄 لتجديد الاشتراك، تواصل مع إدارة الشبكة أو قدّم طلب تجديد عند توفره. لا يتم تمديد الحساب تلقائياً؛ يجب التحقق من وصول المبلغ واعتماد التجديد من الإدارة."
        elif any(k in lower for k in ['بطيء', 'تقطيع', 'ضعيف', 'مشكلة الاتصال', 'فصل']):
            text = "⚠️ خطوات سريعة لحل مشكلة التقطيع:\n1. قم بإيقاف تشغيل الواي فاي في هاتفك ثم أعد تشغيله.\n2. اقترب من أقرب نقطة بث (Access Point).\n3. تأكد من عدم اتصال أكثر من جهاز بنفس الكرت إن كانت باقتك لجهاز واحد."
        elif any(k in lower for k in ['باقة', 'باقات', 'أسعار', 'فئات']):
            text = "📦 باقات SmartNet المتوفرة حالياً:\n• **شهري**: 20 دولار (30 يوماً) - دعم فني واستعلامات أساسية.\n• **نصف سنة**: 60 دولار (180 يوماً - وفر 50%) - توليد كروت وفصل مستخدمين وشات بوت متقدم.\n• **سنوي**: 100 دولار (365 يوماً - الخيار الأفضل VIP) - إصدار البطاقات وطلب إعادة التشغيل وفق الصلاحيات والموافقات."
        elif any(k in lower for k in ['شبكة', 'واي فاي', 'wifi', 'اتصال']):
            text = f"اسم الشبكة المسجل هو {settings.SSID}. لا أملك قراءة حية حالياً تؤكد أن الاتصال يعمل بصورة طبيعية؛ يمكن لإدارة الشبكة فحص حالة الراوتر والمستخدمين النشطين."
        elif any(k in lower for k in ['أمنية', 'تمنى', 'تمنيت', 'اقتراح']):
            text = f"شكراً لمشاركتنا اقتراحك: '{msg_clean}'. سنحرص على دراسته وتطوير النظام لتحقيق أفضل تجربة."
        else:
            text = f"مرحباً بك {user} (باقتك: {plan})، استلمنا رسالتك: '{msg_clean}'. يمكنك أيضاً استخدام الاقتراحات السريعة أعلاه للحصول على إجابة فورية!"
        
        return {'text': text, 'model': 'smartnet-assistant-v2', 'meta': {'plan': plan}}

    # Call OpenAI asynchronously when an API key is configured.
    try:
        from openai import AsyncOpenAI

        async with AsyncOpenAI(api_key=api_key, timeout=15.0, max_retries=1) as client:
            response = await client.chat.completions.create(
                model=settings.OPENAI_MODEL,
                messages=[
                    {
                        "role": "system",
                        "content": (
                            f"أنت المساعد الذكي لنظام SmartNet لإدارة شبكات الإنترنت. "
                            f"باقة الاشتراك: {plan}. "
                            "أجب بلباقة وبالعربية الواضحة والمختصرة. لا تدّعِ أنك نفذت "
                            "عمليات على الراوتر أو الدفع. أنت استشاري فقط؛ وجّه المستخدم إلى المسارات المخصصة والموافقات البشرية."
                        ),
                    },
                    {"role": "user", "content": msg_clean},
                ],
                max_tokens=250,
                temperature=0.4,
            )
        reply_content = (response.choices[0].message.content or "").strip()
        if not reply_content:
            raise RuntimeError("The configured AI model returned an empty response.")
        return {
            "text": reply_content,
            "model": settings.OPENAI_MODEL,
            "meta": {"id": response.id, "plan": plan},
        }
    except Exception:
        logger.exception("OpenAI assistant request failed")
        return {
            "text": f"مرحباً {user}، تعذر الوصول إلى المساعد الخارجي حالياً. تم استلام رسالتك ويمكنك متابعة الدعم الفني.",
            "model": "fallback",
            "meta": {"plan": plan},
        }
