// تصنيفات سجل الأصول. مشتركة بين الخادم والواجهة
export const CAT = {
  pump: ['مضخات ومياه', 'drop', 'sky'], power: ['كهرباء وإنارة', 'bolt', 'amber'], ac: ['تكييف وتهوية', 'snow', 'sky'], lift: ['مصاعد', 'lift', 'navy'],
  plumb: ['سباكة وصرف', 'pipe', 'teal'], fire: ['إنذار وإطفاء', 'flame', 'red'], cam: ['كاميرات واتصالات', 'cam', 'navy'], gate: ['أبواب وبوابات', 'gate', 'grey'],
  gen: ['مولدات', 'bolt', 'red'], garden: ['زراعة وري', 'leaf', 'teal'], pool: ['مسابح', 'drop', 'teal'],
  clean: ['معدات نظافة', 'clean', 'sky'], tool: ['عدد وأدوات', 'gear', 'amber'], car: ['مركبات', 'truck', 'navy'], office: ['أجهزة وأثاث', 'desk', 'grey'], other: ['أخرى', 'box', 'grey'],
};
// الملكية: من يملك الأصل يحدد ما يُسجّل عنه
export const OWN = { contract: ['ضمن عقد صيانة', 'أصل للعميل، وتوتال تصونه', 'file'], total: ['ملك توتال', 'معدة أو جهاز تملكه الشركة', 'stamp'] };
export const CATS = { contract: ['pump', 'power', 'ac', 'lift', 'plumb', 'fire', 'cam', 'gate', 'gen', 'garden', 'pool', 'other'], total: ['clean', 'garden', 'tool', 'car', 'office', 'gen', 'pump', 'cam', 'other'] };
export const COND = { run: 'يعمل', warn: 'يحتاج صيانة', stop: 'متوقف' };
// أربع درجات أهمية كما في الدليل الوطني لإدارة الأصول والمرافق
export const CRIT = { 1: ['حرج', 'توقفه خطر على السلامة أو الصحة'], 2: ['مهم', 'توقفه يقطع خدمة أساسية'], 3: ['متوسط', 'توقفه يزعج ولا يقطع الخدمة'], 4: ['عادي', 'لا أثر يُذكر لتوقفه'] };
// دورة الحياة: لا يُحذف أصل له سجل، بل يُستبعد ويبقى محفوظًا
export const LIFE = { use: 'في الخدمة', store: 'في المستودع', gone: 'مستبعد' };
export const GONE = { contract: ['انتهى العقد', 'استبدله العميل', 'تالف لا يُصلح', 'أزاله العميل'], total: ['بيع', 'تالف لا يُصلح', 'مفقود', 'استُبدل بغيره', 'أُهدي أو نُقلت ملكيته'] };
export const PARTS = { client: 'على العميل', total: 'على توتال', case: 'حسب الحالة' };
export const OST = { open: 'جديد', progress: 'قيد التنفيذ', closed: 'مغلق', cancelled: 'ملغى' };
