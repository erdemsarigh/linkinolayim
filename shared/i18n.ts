import { LANGUAGES, type Lang } from "./constants";

const en = {
  products: "Products & services",
  buy: "Buy now",
  share: "Share",
  copied: "Link copied",
  poweredBy: "Made with linkinolayim",
  back: "Back",
  email: "Email",
  name: "Name (optional)",
  emailHint: "We send your order details here.",
  checkout: "Checkout",
  orderTitle: "Your order",
  orderPaid: "Payment received. Thank you!",
  orderPending: "Your payment is not confirmed yet. Refresh this page in a moment.",
  orderCancelled: "This order was cancelled.",
  delivery: "Your delivery",
  openDelivery: "Open",
  testMode: "Test mode: no real payment is taken.",
  notFound: "Page not found",
  notFoundText: "This name is still free. Claim it now!",
  claim: "Claim it",
  physical: "Physical product",
  digital: "Digital product",
  service: "Service",
};

export type Messages = typeof en;

const MESSAGES: Record<Lang, Messages> = {
  en,
  tr: {
    products: "Ürünler ve hizmetler",
    buy: "Satın al",
    share: "Paylaş",
    copied: "Bağlantı kopyalandı",
    poweredBy: "linkinolayim ile oluşturuldu",
    back: "Geri",
    email: "E-posta",
    name: "Ad soyad (isteğe bağlı)",
    emailHint: "Sipariş bilgilerini bu adrese göndereceğiz.",
    checkout: "Ödeme",
    orderTitle: "Siparişiniz",
    orderPaid: "Ödemeniz alındı. Teşekkürler!",
    orderPending: "Ödemeniz henüz onaylanmadı. Birazdan sayfayı yenileyin.",
    orderCancelled: "Bu sipariş iptal edildi.",
    delivery: "Teslimatınız",
    openDelivery: "Aç",
    testMode: "Test modu: gerçek ödeme alınmaz.",
    notFound: "Sayfa bulunamadı",
    notFoundText: "Bu isim hâlâ boşta. Hemen sahiplen!",
    claim: "Sahiplen",
    physical: "Fiziksel ürün",
    digital: "Dijital ürün",
    service: "Hizmet",
  },
  es: {
    products: "Productos y servicios",
    buy: "Comprar",
    share: "Compartir",
    copied: "Enlace copiado",
    poweredBy: "Hecho con linkinolayim",
    back: "Volver",
    email: "Correo electrónico",
    name: "Nombre (opcional)",
    emailHint: "Te enviaremos los detalles del pedido aquí.",
    checkout: "Pago",
    orderTitle: "Tu pedido",
    orderPaid: "Pago recibido. ¡Gracias!",
    orderPending: "Tu pago aún no está confirmado. Actualiza la página en un momento.",
    orderCancelled: "Este pedido fue cancelado.",
    delivery: "Tu entrega",
    openDelivery: "Abrir",
    testMode: "Modo de prueba: no se cobra ningún pago real.",
    notFound: "Página no encontrada",
    notFoundText: "Este nombre sigue libre. ¡Reclámalo!",
    claim: "Reclamar",
    physical: "Producto físico",
    digital: "Producto digital",
    service: "Servicio",
  },
  ar: {
    products: "المنتجات والخدمات",
    buy: "اشترِ الآن",
    share: "مشاركة",
    copied: "تم نسخ الرابط",
    poweredBy: "صُنع باستخدام linkinolayim",
    back: "رجوع",
    email: "البريد الإلكتروني",
    name: "الاسم (اختياري)",
    emailHint: "سنرسل تفاصيل الطلب إلى هذا العنوان.",
    checkout: "الدفع",
    orderTitle: "طلبك",
    orderPaid: "تم استلام الدفع. شكرًا لك!",
    orderPending: "لم يتم تأكيد الدفع بعد. حدّث الصفحة بعد قليل.",
    orderCancelled: "تم إلغاء هذا الطلب.",
    delivery: "التسليم",
    openDelivery: "فتح",
    testMode: "وضع الاختبار: لا يتم تحصيل أي دفعة حقيقية.",
    notFound: "الصفحة غير موجودة",
    notFoundText: "هذا الاسم ما زال متاحًا. احجزه الآن!",
    claim: "احجزه",
    physical: "منتج مادي",
    digital: "منتج رقمي",
    service: "خدمة",
  },
};

export function messages(lang: Lang): Messages {
  return MESSAGES[lang];
}

export function isLang(value: string | null | undefined): value is Lang {
  return !!value && (LANGUAGES as readonly string[]).includes(value);
}

/** Picks the visitor's language: explicit ?lang, then Accept-Language, then the page default. */
export function resolveLang(
  available: readonly Lang[],
  fallback: Lang,
  requested: string | undefined,
  acceptLanguage: string | undefined,
): Lang {
  if (isLang(requested) && available.includes(requested)) return requested;
  for (const part of (acceptLanguage ?? "").split(",")) {
    const code = part.trim().slice(0, 2).toLowerCase();
    if (isLang(code) && available.includes(code)) return code;
  }
  return fallback;
}
