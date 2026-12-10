// Keyword-based fallback used whenever no AI provider key is configured or a provider fails.
import { toBnDigits } from './utils';

import type { IssueCategory, Severity, WasteType } from './types';
import { categoryById, PARA } from './constants';

const has = (text: string, words: string[]) => {
  const t = text.toLowerCase();
  return words.some((w) => t.includes(w.toLowerCase()));
};

export interface ComplaintInput {
  category: IssueCategory;
  titleBn: string; titleEn: string;
  descBn: string; descEn: string;
  address: string; addressEn?: string;
  date: string; dateEn?: string;
  reporterName?: string; reporterNameEn?: string;
}

export function buildComplaint(input: ComplaintInput): { bn: string; en: string; authorityBn: string; authorityEn: string } {
  const cat = categoryById(input.category);
  const reporter = input.reporterName ?? 'একজন বাসিন্দা';
  const bn = [
    'বরাবর,',
    cat.authorityBn,
    `${PARA.nameBn}, ${PARA.ward}, ${PARA.cityBn}`,
    '',
    `বিষয়: ${input.titleBn} — অভিযোগ`,
    '',
    'জনাব,',
    `বিনীত নিবেদন এই যে, ${input.descBn} স্থান: ${input.address}।`,
    '',
    'অতএব, মহোদয়ের নিকট বিনীত অনুরোধ, বিষয়টি পরিদর্শন করে দ্রুত ব্যবস্থা গ্রহণে বাধ্য করবেন।',
    '',
    'নিবেদক,',
    reporter,
    `${PARA.nameBn}, ${PARA.cityBn}`,
    `তারিখ: ${input.date}`,
  ].join('\n');

  const en = [
    'To,',
    cat.authorityEn,
    `${PARA.nameEn}, ${PARA.wardEn}, ${PARA.cityEn}`,
    '',
    `Subject: Complaint regarding — ${input.titleEn}`,
    '',
    'Dear Sir/Madam,',
    `I respectfully bring to your attention that ${input.descEn} Location: ${input.addressEn ?? input.address}.`,
    '',
    'Therefore, I humbly request you to kindly inspect the matter and take prompt action.',
    '',
    'Yours faithfully,',
    input.reporterNameEn ?? input.reporterName ?? 'A resident',
    `${PARA.nameEn}, ${PARA.cityEn}`,
    `Date: ${input.dateEn ?? input.date}`,
  ].join('\n');

  return { bn, en, authorityBn: cat.authorityBn, authorityEn: cat.authorityEn };
}

// Order matters: more specific categories are checked first (e.g. "রাস্তার বাতি"
// must be a streetlight, not a road).
const CATEGORY_KEYWORDS: Record<IssueCategory, string[]> = {
  streetlight: ['বাতি', 'light', 'streetlight', 'অন্ধকার', 'dark'],
  drain: ['ড্রেন', 'drain', 'জলাবদ্ধ', 'waterlog', 'flooded drain', 'ঢাকনা'],
  electricity: ['বিদ্যুৎ', 'electric', 'তার', 'wire', 'খুঁটি', 'pole', 'মিটার', 'meter'],
  mosquito: ['মশা', 'mosquito', 'ডেঙ্গু', 'dengue', 'ফগিং', 'fogging'],
  water: ['কল', 'tap', 'পাইপ', 'pipe', 'ট্যাংক', 'tank', 'প্রেসার', 'pressure', 'সরবরাহ', 'supply', 'ওয়াসা', 'wasa'],
  waste: ['ময়লা', 'বর্জ্য', 'garbage', 'waste', 'প্লাস্টিক', 'plastic', 'স্তূপ', 'pile'],
  road: ['গর্ত', 'রাস্তা', 'pothole', 'road', 'ফুটপাত', 'footpath', 'ইট', 'brick', 'সড়ক'],
  other: [],
};

const TITLE_TEMPLATES: Record<IssueCategory, { bn: string; en: string }> = {
  road: { bn: 'সড়কে সমস্যা', en: 'Road problem' },
  drain: { bn: 'ড্রেন / জলাবদ্ধতার সমস্যা', en: 'Drain / waterlogging problem' },
  streetlight: { bn: 'রাস্তার বাতির সমস্যা', en: 'Streetlight problem' },
  waste: { bn: 'বর্জ্য / ময়লার সমস্যা', en: 'Waste / garbage problem' },
  water: { bn: 'পানির সরবরাহে সমস্যা', en: 'Water supply problem' },
  electricity: { bn: 'বিদ্যুৎ সংক্রান্ত সমস্যা', en: 'Electricity problem' },
  mosquito: { bn: 'মশা / ডেঙ্গু ঝুঁকি', en: 'Mosquito / dengue risk' },
  other: { bn: 'পাড়ার সমস্যা', en: 'Neighbourhood problem' },
};

export interface ClassifyResult {
  category: IssueCategory; severity: Severity;
  titleBn: string; titleEn: string;
}

export function classifyIssue(input: { description: string; fileName?: string }): ClassifyResult {
  const text = `${input.description} ${input.fileName ?? ''}`;
  let category: IssueCategory = 'other';
  for (const [cat, words] of Object.entries(CATEGORY_KEYWORDS) as [IssueCategory, string[]][]) {
    if (cat !== 'other' && has(text, words)) { category = cat; break; }
  }
  let severity: Severity = 'medium';
  if (has(text, ['বিপজ্জনক', 'danger', 'দুর্ঘটনা', 'accident', 'আগুন', 'fire', 'ছিঁড়ে', 'broken wire', 'হাঁটু', 'knee', 'জরুরি', 'urgent', 'বড়', 'large', 'উপচে', 'overflowing'])) severity = 'high';
  else if (has(text, ['ছোট', 'small', 'সামান্য', 'minor', 'হালকা', 'slight'])) severity = 'low';
  const t = TITLE_TEMPLATES[category];
  return { category, severity, titleBn: t.bn, titleEn: t.en };
}

export interface WasteGuideResult {
  type: WasteType | null;
  typeBn: string; typeEn: string;
  disposalBn: string; disposalEn: string;
  tipsBn: string; tipsEn: string;
}

const WASTE_KB: { type: WasteType; words: string[]; typeBn: string; typeEn: string; disposalBn: string; disposalEn: string; tipsBn: string; tipsEn: string }[] = [
  { type: 'plastic', words: ['বোতল', 'bottle', 'প্লাস্টিক', 'plastic', 'পলিথিন', 'polythene', 'প্যাকেট', 'packet', 'বালতি', 'bucket'],
    typeBn: 'প্লাস্টিক', typeEn: 'Plastic',
    disposalBn: 'ধুয়ে নীল ব্যাগে দিন। মঙ্গলবার ও শুক্রবার সকাল ৭টা–৯টায় সংগ্রহ হয়।',
    disposalEn: 'Rinse it and put it in a blue bag. Collected Tuesday & Friday, 7–9 AM.',
    tipsBn: 'বোতলগুলো কেটে ফুলের টব বা কলমদানি হিসেবে ব্যবহার করুন।',
    tipsEn: 'Cut bottles into flower pots or pen holders.' },
  { type: 'paper', words: ['কাগজ', 'paper', 'খবরের', 'newspaper', 'বই', 'book', 'কার্ডবোর্ড', 'cardboard', 'পত্রিকা', 'magazine'],
    typeBn: 'কাগজ', typeEn: 'Paper',
    disposalBn: 'শুকনো অবস্থায় হলুদ ব্যাগে দিন। বুধবার সকাল ৭টা–৯টায় সংগ্রহ হয়।',
    disposalEn: 'Keep it dry and use a yellow bag. Collected Wednesday, 7–9 AM.',
    tipsBn: 'এক পাশে লেখা কাগজের পেছনে হিসাব বা খসড়া লিখুন।',
    tipsEn: 'Use the blank side for rough notes and calculations.' },
  { type: 'glass', words: ['কাচ', 'glass', 'জার', 'jar', 'আয়না', 'mirror'],
    typeBn: 'কাচ', typeEn: 'Glass',
    disposalBn: 'কাগজে মুড়িয়ে সাবধানে দিন। শনিবার সকাল ৮টা–১০টায় সংগ্রহ হয়।',
    disposalEn: 'Wrap in paper and hand over carefully. Collected Saturday, 8–10 AM.',
    tipsBn: 'পরিষ্কার জার মসলা বা শুকনো খাবার রাখার পাত্র হিসেবে ব্যবহার করুন।',
    tipsEn: 'Reuse clean jars for spices or dry food storage.' },
  { type: 'ewaste', words: ['ফোন', 'phone', 'ব্যাটারি', 'battery', 'চার্জার', 'charger', 'কম্পিউটার', 'computer', 'টিভি', 'tv', 'ক্যাবল', 'cable', 'হেডফোন', 'headphone'],
    typeBn: 'ই-বর্জ্য', typeEn: 'E-waste',
    disposalBn: 'সাধারণ ময়লায় ফেলবেন না। মাসের প্রথম শনিবার সকাল ৮টা–১০টায় ই-বর্জ্য সংগ্রহ হয়।',
    disposalEn: 'Never bin e-waste. Collected on the first Saturday of the month, 8–10 AM.',
    tipsBn: 'চার্জার ও ক্যাবল শেয়ার কর্নারে দিলে অন্যের কাজে লাগবে।',
    tipsEn: 'Chargers and cables can be given away in the Share corner.' },
  { type: 'hazardous', words: ['ওষুধ', 'medicine', 'রাসায়নিক', 'chemical', 'পেইন্ট', 'paint', 'স্প্রে', 'spray', 'সিরিঞ্জ', 'syringe', 'ব্লিচ', 'bleach'],
    typeBn: 'বিপজ্জনক বর্জ্য', typeEn: 'Hazardous waste',
    disposalBn: 'মাসের তৃতীয় শনিবার সকাল ৮টা–১০টায় বিশেষ সংগ্রহে দিন। কখনো নালায় ফেলবেন না।',
    disposalEn: 'Hand over at the special collection on the third Saturday, 8–10 AM. Never pour into drains.',
    tipsBn: 'মেয়াদোত্তীর্ণ ওষুধ ফার্মেসিতে ফেরত দিন।',
    tipsEn: 'Return expired medicine to a pharmacy.' },
  { type: 'organic', words: ['ভাত', 'rice', 'খাবার', 'food', 'সবজি', 'vegetable', 'পচা', 'leftover', 'কলা', 'banana', 'পাতা', 'leaf', 'আপেল', 'apple', 'মাছ', 'fish'],
    typeBn: 'জৈব বর্জ্য', typeEn: 'Organic waste',
    disposalBn: 'সবুজ ব্যাগে দিন। সোমবার ও বৃহস্পতিবার সকাল ৭টা–৯টায় সংগ্রহ হয়।',
    disposalEn: 'Use a green bag. Collected Monday & Thursday, 7–9 AM.',
    tipsBn: 'সবজির খোসা দিয়ে বাড়ির গাছে কম্পোস্ট করুন।',
    tipsEn: 'Compost vegetable peels for your home plants.' },
];

export function wasteGuide(input: { text: string }): WasteGuideResult {
  const hit = WASTE_KB.find((k) => has(input.text, k.words));
  if (!hit) {
    return {
      type: null, typeBn: 'শনাক্ত করা যায়নি', typeEn: 'Could not identify',
      disposalBn: 'আরও বিস্তারিত লিখুন — যেমন উপাদান (প্লাস্টিক/কাচ/কাগজ) বা ব্যবহার।',
      disposalEn: 'Please describe it in more detail — material (plastic/glass/paper) or use.',
      tipsBn: 'সন্দেহ থাকলে মডারেটরের সাহায্য নিন।', tipsEn: 'When in doubt, ask a moderator.',
    };
  }
  return { type: hit.type, typeBn: hit.typeBn, typeEn: hit.typeEn, disposalBn: hit.disposalBn, disposalEn: hit.disposalEn, tipsBn: hit.tipsBn, tipsEn: hit.tipsEn };
}

export interface AssistantContext {
  openCount: number; criticalCount: number;
  topIssues: { title: string; titleEn: string }[];
  nextPickup: string; nextPickupEn: string;
  activeAlerts: { title: string; titleEn: string }[];
}

export function assistantReply(input: { message: string; lang: 'bn' | 'en'; context: AssistantContext }): { reply: string } {
  const m = input.message;
  const c = input.context;
  const bn = input.lang === 'bn';

  if (has(m, ['অফিস', 'office', 'কর্তৃপক্ষ', 'authority', 'কার কাছে', 'who'])) {
    return { reply: bn
      ? 'সমস্যার ধরন অনুযায়ী কর্তৃপক্ষ: সড়ক/ড্রেন/বর্জ্য/বাতি → ঢাকা উত্তর সিটি কর্পোরেশন (DNCC); পানি → ঢাকা ওয়াসা; বিদ্যুৎ → ডেসকো (DESCO); মশা/ডেঙ্গু → DNCC স্বাস্থ্য বিভাগ। রিপোর্ট করার সময় AI নিজে থেকেই সঠিক কর্তৃপক্ষসহ অভিযোগপত্র তৈরি করে দেবে।'
      : 'By issue type: road/drain/waste/streetlight → Dhaka North City Corporation (DNCC); water → Dhaka WASA; electricity → DESCO; mosquito/dengue → DNCC Health. When you report, the AI drafts the complaint addressed to the right authority automatically.' };
  }
  if (has(m, ['বর্জ্য', 'waste', 'সংগ্রহ', 'pickup', 'কখন', 'when'])) {
    return { reply: bn
      ? `পরবর্তী বর্জ্য সংগ্রহ: ${c.nextPickup}। নিয়মিত সময়সূচি: জৈব — সোম/বৃহস্পতি, প্লাস্টিক — মঙ্গল/শুক্র, কাগজ — বুধ, কাচ/ই-বর্জ্য — শনিবার। সবুজ পাড়া পেজে বিস্তারিত দেখুন।`
      : `Next waste pickup: ${c.nextPickupEn}. Regular schedule: organic — Mon/Thu, plastic — Tue/Fri, paper — Wed, glass/e-waste — Sat. See the Green Para page for details.` };
  }
  if (has(m, ['সমস্যা', 'issue', 'খোলা', 'open', 'কী আছে', 'what'])) {
    const list = c.topIssues.slice(0, 3).map((i) => `• ${bn ? i.title : i.titleEn}`).join('\n');
    return { reply: bn
      ? `পাড়ায় এখন ${c.openCount}টি খোলা সমস্যা আছে, এর মধ্যে ${c.criticalCount}টি গুরুতর। কয়েকটি:\n${list}\nসমস্যা পেজে সব দেখতে পারবেন।`
      : `There are ${c.openCount} open issues in the para, ${c.criticalCount} of them critical. A few:\n${list}\nSee all on the Issues page.` };
  }
  if (has(m, ['রিপোর্ট', 'report', 'কীভাবে', 'how'])) {
    return { reply: bn
      ? 'রিপোর্ট করতে: ১) "রিপোর্ট" বোতামে যান, ২) সমস্যার ছবি তুলুন/আপলোড করুন, ৩) AI ক্যাটাগরি, গুরুত্ব ও বাংলা/ইংরেজি অভিযোগপত্র তৈরি করবে — সম্পাদনা করে পোস্ট করুন, ৪) মানচিত্রে অবস্থান বেছে নিন।'
      : 'To report: 1) tap "Report", 2) snap or upload a photo, 3) AI suggests category, severity and a Bangla/English complaint — edit and post, 4) pick the location on the map.' };
  }
  if (has(m, ['ডেঙ্গু', 'dengue', 'মশা', 'mosquito'])) {
    return { reply: bn
      ? 'ডেঙ্গু প্রতিরোধে: টায়ার, টব ও পরিত্যক্ত পাত্রে জমা পানি ফেলে দিন, ফুলের টবের পানি বদলান, এবং জ্বর হলে দ্রুত ডাক্তারের পরামর্শ নিন। পাড়ায় ফগিংয়ের অনুরোধ সমস্যা পেজে রিপোর্ট করতে পারেন।'
      : 'To prevent dengue: empty water from tyres, tubs and discarded containers, change flower-pot water, and see a doctor quickly if you have fever. You can report a fogging request on the Issues page.' };
  }
  if (has(m, ['রক্ত', 'blood'])) {
    return { reply: bn
      ? 'রক্তের প্রয়োজনে সহায়তা বোর্ডে "রক্ত প্রয়োজন" অনুরোধ পোস্ট করুন — রক্তের গ্রুপ ও হাসপাতালের নাম লিখুন। প্রতিবেশীরা সাড়া দেবে।'
      : 'For blood needs, post a "Blood needed" request on the Help Board with the blood group and hospital name. Neighbours will respond.' };
  }
  if (has(m, ['সালাম', 'hello', 'hi', 'হাই', 'আসসালাম'])) {
    return { reply: bn
      ? 'ওয়ালাইকুম আসসালাম! আমি পাড়াবন্ধু, আপনার সহায়ক সহকারী। অভিযোগ, বর্জ্য সংগ্রহ, বা পাড়ার সমস্যা সম্পর্কে যেকোনো প্রশ্ন করুন।'
      : 'Wa alaikum assalam! I\'m ParaBondhu, your helping assistant. Ask me anything about complaints, waste pickup, or para issues.' };
  }
  if (has(m, ['সতর্ক', 'alert', 'বন্যা', 'flood', 'বিপদ', 'danger'])) {
    return { reply: bn
      ? `এই মুহূর্তে সক্রিয় সতর্কতা: ${c.activeAlerts.length ? c.activeAlerts.map((a) => a.title).join(', ') : 'কোনো সক্রিয় সতর্কতা নেই'}। নিরাপত্তা পেজে বিস্তারিত ও চেক-ইন তালিকা দেখুন।`
      : `Active alerts right now: ${c.activeAlerts.length ? c.activeAlerts.map((a) => a.titleEn).join(', ') : 'none'}. See details and the check-in list on the Safety page.` };
  }
  return { reply: bn
    ? 'আমি অভিযোগের কর্তৃপক্ষ, বর্জ্য সংগ্রহের সময়, পাড়ার খোলা সমস্যা, ডেঙ্গু প্রতিরোধ ও রক্তের সাহায্য সম্পর্কে বলতে পারি। একটু নির্দিষ্ট করে জিজ্ঞেস করুন।'
    : 'I can help with complaint authorities, waste pickup times, open para issues, dengue prevention and blood help. Could you ask a bit more specifically?' };
}

export interface DigestInput {
  resolvedCount: number; openCritical: { title: string; titleEn: string }[];
  upcomingDrives: { title: string; titleEn: string; startsAt: string }[];
  topHelpers: { name: string; nameEn: string; points: number }[];
  wasteKg: number; trees: number;
}

export function weeklyDigest(input: DigestInput, lang: 'bn' | 'en'): string {
  const out = weeklyDigestRaw(input, lang);
  return lang === 'bn' ? toBnDigits(out) : out;
}

function weeklyDigestRaw(input: DigestInput, lang: 'bn' | 'en'): string {
  const bn = lang === 'bn';
  const crit = input.openCritical.slice(0, 3).map((i) => `• ${bn ? i.title : i.titleEn}`).join('\n');
  const drives = input.upcomingDrives.slice(0, 2).map((d) => `• ${bn ? d.title : d.titleEn}`).join('\n');
  const helpers = input.topHelpers.slice(0, 3).map((h) => `• ${bn ? h.name : h.nameEn} (${h.points})`).join('\n');
  return bn
    ? [
        'সাপ্তাহিক পাড়া ডাইজেস্ট',
        '',
        `এই সপ্তাহে ${input.resolvedCount}টি সমস্যা সমাধান হয়েছে। পাড়া মোট ${input.wasteKg} কেজি বর্জ্য সরিয়েছে এবং ${input.trees}টি গাছ লাগানো হয়েছে।`,
        '',
        'এখনো গুরুতর খোলা সমস্যা:',
        crit || '• কোনো গুরুতর খোলা সমস্যা নেই',
        '',
        'আসন্ন অভিযান:',
        drives || '• এই মুহূর্তে কোনো অভিযান নির্ধারিত নেই',
        '',
        'সেরা সহায়তাকারী:',
        helpers || '• —',
        '',
        'সবাইকে ধন্যবাদ! একসাথে এগিয়ে যাই।',
      ].join('\n')
    : [
        'Weekly Para Digest',
        '',
        `${input.resolvedCount} issues were resolved this week. The para diverted ${input.wasteKg} kg of waste and planted ${input.trees} trees.`,
        '',
        'Still-open critical issues:',
        crit || '• No critical open issues',
        '',
        'Upcoming drives:',
        drives || '• No drives scheduled',
        '',
        'Top helpers:',
        helpers || '• —',
        '',
        'Thank you, everyone! Let\'s keep moving forward together.',
      ].join('\n');
}
