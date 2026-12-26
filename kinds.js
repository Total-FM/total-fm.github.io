// تصنيفات الأصول والحالات. مشتركة بين الخادم والواجهة
export const CAT = {
  pump: ['مضخات ومياه', 'drop', 'sky'], power: ['كهرباء وإنارة', 'bolt', 'amber'], ac: ['تكييف وتهوية', 'snow', 'sky'], lift: ['مصاعد', 'lift', 'navy'],
  plumb: ['سباكة وصرف', 'pipe', 'teal'], fire: ['إنذار وإطفاء', 'flame', 'red'], cam: ['كاميرات واتصالات', 'cam', 'navy'], gate: ['أبواب وبوابات', 'gate', 'grey'],
  gen: ['مولدات', 'bolt', 'red'], garden: ['زراعة وري', 'leaf', 'teal'], pool: ['مسابح', 'drop', 'teal'], other: ['أخرى', 'box', 'grey'],
};
export const COND = { run: 'يعمل', warn: 'يحتاج صيانة', stop: 'متوقف' };
export const OST = { open: 'جديد', progress: 'قيد التنفيذ', closed: 'مغلق', cancelled: 'ملغى' };
