// Demo data for one para (Adarsha Nagar Para, Mirpur); times are relative to now.
import type {
  AppState, Issue, IssueCategory, Severity, IssueStatus, User,
  StatusLog, IssueComment, ImpactLog, ImpactType,
} from './types';
import { PARA, AVATAR_COLORS, categoryById } from './constants';
import { buildComplaint } from './ai-mock';
import { formatDate } from './utils';

let NOW = Date.now();
const ago = (d = 0, h = 0, m = 0) => new Date(NOW - d * 864e5 - h * 36e5 - m * 6e4).toISOString();
const ahead = (d = 0, h = 0) => new Date(NOW + d * 864e5 + h * 36e5).toISOString();

// Deterministic coordinate jitter around the para centre (no Math.random —
// keeps server/client renders identical).
const jitter = (i: number) => ({
  lat: PARA.centerLat + (((i * 37) % 17) - 8) * 0.0009,
  lng: PARA.centerLng + (((i * 53) % 19) - 9) * 0.0011,
});


const makeUsers = (): User[] => [
  { id: 'u1', name: 'রহিম উদ্দিন', nameEn: 'Rahim Uddin', email: 'resident@demo.paraconnect', role: 'resident', paraId: PARA.id, helperPoints: 120, avatarColor: AVATAR_COLORS[0], phone: '017XX-XXXXXX', createdAt: ago(120) },
  { id: 'u2', name: 'ফারহানা আক্তার', nameEn: 'Farhana Akter', email: 'moderator@demo.paraconnect', role: 'moderator', paraId: PARA.id, helperPoints: 200, avatarColor: AVATAR_COLORS[1], phone: '018XX-XXXXXX', createdAt: ago(200) },
  { id: 'u3', name: 'তানভীর হাসান', nameEn: 'Tanvir Hasan', email: 'buddy@demo.paraconnect', role: 'resident', paraId: PARA.id, helperPoints: 85, avatarColor: AVATAR_COLORS[2], phone: '019XX-XXXXXX', createdAt: ago(90) },
  { id: 'u4', name: 'আব্দুল করিম', nameEn: 'Abdul Karim', email: 'karim@example.com', role: 'resident', paraId: PARA.id, helperPoints: 10, avatarColor: AVATAR_COLORS[3], createdAt: ago(300) },
  { id: 'u5', name: 'শিরিন বেগম', nameEn: 'Shirin Begum', email: 'shirin@example.com', role: 'resident', paraId: PARA.id, helperPoints: 5, avatarColor: AVATAR_COLORS[4], createdAt: ago(280) },
  { id: 'u6', name: 'হালিমা বিবি', nameEn: 'Halima Bibi', email: 'halima@example.com', role: 'resident', paraId: PARA.id, helperPoints: 8, avatarColor: AVATAR_COLORS[5], createdAt: ago(260) },
  { id: 'u7', name: 'নাসির আহমেদ', nameEn: 'Nasir Ahmed', email: 'nasir@example.com', role: 'resident', paraId: PARA.id, helperPoints: 60, avatarColor: AVATAR_COLORS[6], createdAt: ago(150) },
  { id: 'u8', name: 'পাপিয়া সুলতানা', nameEn: 'Papia Sultana', email: 'papia@example.com', role: 'resident', paraId: PARA.id, helperPoints: 45, avatarColor: AVATAR_COLORS[7], createdAt: ago(140) },
  { id: 'u9', name: 'কামাল হোসেন', nameEn: 'Kamal Hossain', email: 'kamal@example.com', role: 'resident', paraId: PARA.id, helperPoints: 30, avatarColor: AVATAR_COLORS[8], createdAt: ago(100) },
  { id: 'u10', name: 'রুমা খাতুন', nameEn: 'Ruma Khatun', email: 'ruma@example.com', role: 'resident', paraId: PARA.id, helperPoints: 15, avatarColor: AVATAR_COLORS[9], createdAt: ago(80) },
];

interface IssueSeed {
  reporter: string; category: IssueCategory; severity: Severity; status: IssueStatus;
  title: string; titleEn: string; desc: string; descEn: string;
  address: string; addressEn: string; daysAgo: number; photo?: string;
}

const ISSUE_SEEDS: IssueSeed[] = [
  { reporter: 'u1', category: 'road', severity: 'high', status: 'in_progress', photo: '/images/pothole.jpg',
    title: 'মূল সড়কে বড় গর্ত', titleEn: 'Large pothole on the main road',
    desc: 'মূল সড়কের মাঝখানে প্রায় ৩ ফুট চওড়া গর্ত। বৃষ্টির পানিতে ভরে গেছে, রিকশা ও মোটরসাইকেল উল্টে যাওয়ার ঝুঁকি আছে।',
    descEn: 'A pothole about 3 feet wide in the middle of the main road. It fills with rainwater; rickshaws and motorbikes risk overturning.',
    address: 'মূল সড়ক, ব্লক বি', addressEn: 'Main Road, Block B', daysAgo: 2 },
  { reporter: 'u7', category: 'drain', severity: 'high', status: 'reported', photo: '/images/drain.jpg',
    title: 'ড্রেন বন্ধ, পানি জমছে', titleEn: 'Blocked drain, water accumulating',
    desc: 'গলির ড্রেন পলিথিন ও ময়লায় বন্ধ হয়ে গেছে। পানি উপচে রাস্তায় ছড়িয়ে পড়ছে, দুর্গন্ধ হচ্ছে।',
    descEn: 'The lane drain is blocked with polythene and waste. Water is overflowing onto the road and smells bad.',
    address: '৩ নম্বর গলি, ব্লক সি', addressEn: 'Lane 3, Block C', daysAgo: 1 },
  { reporter: 'u8', category: 'waste', severity: 'medium', status: 'acknowledged', photo: '/images/waste.jpg',
    title: 'রাস্তার কোণে ময়লার স্তূপ', titleEn: 'Garbage pile at the street corner',
    desc: 'সিটি কর্পোরেশনের গাড়ি কয়েকদিন আসেনি। ময়লার স্তূপ রাস্তার কোণে জমে আছে, কাক ও কুকুর ছড়াচ্ছে।',
    descEn: 'The city corporation truck has not come for days. A garbage pile has formed at the corner; crows and dogs are scattering it.',
    address: '৫ নম্বর গলির মোড়', addressEn: 'Lane 5 corner', daysAgo: 3 },
  { reporter: 'u9', category: 'streetlight', severity: 'medium', status: 'reported', photo: '/images/streetlight.jpg',
    title: 'রাস্তার বাতি ভাঙা', titleEn: 'Broken streetlight',
    desc: 'বাতির খুঁটি হেলে গেছে এবং বাতি জ্বলছে না। রাতে গলিটা সম্পূর্ণ অন্ধকার থাকে।',
    descEn: 'The pole is leaning and the light is dead. The lane is completely dark at night.',
    address: '৭ নম্বর গলি, ব্লক এ', addressEn: 'Lane 7, Block A', daysAgo: 4 },
  { reporter: 'u3', category: 'road', severity: 'medium', status: 'resolved',
    title: 'ভাঙা ফুটপাত মেরামত হয়েছে', titleEn: 'Broken footpath repaired',
    desc: 'ফুটপাতের টাইলস ভাঙা ছিল, পথচারীদের হাঁটতে অসুবিধা হচ্ছিল। এখন মেরামত করা হয়েছে।',
    descEn: 'Footpath tiles were broken and pedestrians struggled. Now repaired.',
    address: 'মূল সড়ক, ব্লক এ', addressEn: 'Main Road, Block A', daysAgo: 12 },
  { reporter: 'u10', category: 'water', severity: 'high', status: 'in_progress',
    title: 'পানির লাইন ফেটে পানি পড়ছে', titleEn: 'Burst water pipe leaking',
    desc: 'মাটির নিচের পানির পাইপ ফেটে ক্রমাগত পানি বের হচ্ছে। রাস্তা ভিজে গেছে।',
    descEn: 'An underground water pipe has burst and water keeps flowing out. The road is flooded.',
    address: '২ নম্বর গলি, ব্লক বি', addressEn: 'Lane 2, Block B', daysAgo: 1 },
  { reporter: 'u1', category: 'electricity', severity: 'medium', status: 'reported',
    title: 'বিদ্যুতের খুঁটি ঝুঁকছে', titleEn: 'Leaning electric pole',
    desc: 'বিদ্যুতের খুঁটি একদিকে হেলে গেছে, তারগুলো ঢিলে পড়েছে। ঝড় হলে দুর্ঘটনা ঘটতে পারে।',
    descEn: 'An electric pole is leaning and wires are loose. A storm could cause an accident.',
    address: '৯ নম্বর গলি, ব্লক সি', addressEn: 'Lane 9, Block C', daysAgo: 5 },
  { reporter: 'u2', category: 'mosquito', severity: 'high', status: 'acknowledged',
    title: 'ডেঙ্গুর প্রজননস্থল: পুরনো টায়ার', titleEn: 'Dengue breeding spot: old tyres',
    desc: 'পরিত্যক্ত টায়ারে পানি জমে মশার প্রজনন হচ্ছে। আশেপাশে ইতিমধ্যে দুজন ডেঙ্গু রোগী পাওয়া গেছে।',
    descEn: 'Mosquitoes are breeding in water collected in abandoned tyres. Two dengue cases have already been found nearby.',
    address: '৫ নম্বর গলি, ব্লক বি', addressEn: 'Lane 5, Block B', daysAgo: 6 },
  { reporter: 'u7', category: 'drain', severity: 'low', status: 'resolved',
    title: 'জলাবদ্ধতা দূর হয়েছে', titleEn: 'Waterlogging cleared',
    desc: 'ড্রেন পরিষ্কার করার পর জলাবদ্ধতা দূর হয়েছে।',
    descEn: 'Waterlogging cleared after the drain was cleaned.',
    address: '৪ নম্বর গলি, ব্লক এ', addressEn: 'Lane 4, Block A', daysAgo: 15 },
  { reporter: 'u8', category: 'waste', severity: 'low', status: 'reported',
    title: 'খালের পাড়ে প্লাস্টিক জমছে', titleEn: 'Plastic piling by the canal',
    desc: 'খালের পাড়ে প্লাস্টিক বোতল ও পলিথিন জমছে। বাতাসে উড়ে পাড়ায় ছড়িয়ে পড়ছে।',
    descEn: 'Plastic bottles and polythene are piling up by the canal and blowing into the para.',
    address: 'খাল পাড়, ব্লক ডি', addressEn: 'Canal bank, Block D', daysAgo: 3 },
  { reporter: 'u9', category: 'road', severity: 'medium', status: 'reported',
    title: 'রাস্তায় ইটের খোয়া ছড়িয়ে আছে', titleEn: 'Loose bricks scattered on the road',
    desc: 'নির্মাণস্থল থেকে ইটের খোয়া রাস্তায় ছড়িয়ে পড়েছে। সাইকেল ও রিকশা চলাচলে অসুবিধা।',
    descEn: 'Brick chips from a construction site are scattered on the road, blocking cycles and rickshaws.',
    address: '৬ নম্বর গলি, ব্লক বি', addressEn: 'Lane 6, Block B', daysAgo: 2 },
  { reporter: 'u3', category: 'streetlight', severity: 'low', status: 'resolved',
    title: 'বাতি ঠিক করা হয়েছে', titleEn: 'Streetlight fixed',
    desc: 'নষ্ট বাতিটি বদলে নতুন বাতি লাগানো হয়েছে।',
    descEn: 'The dead streetlight was replaced with a new one.',
    address: '৩ নম্বর গলি, ব্লক এ', addressEn: 'Lane 3, Block A', daysAgo: 9 },
  { reporter: 'u10', category: 'water', severity: 'medium', status: 'reported',
    title: 'ট্যাংকের পানি দূষিত', titleEn: 'Contaminated tank water',
    desc: 'বাড়ির ট্যাংকের পানিতে দুর্গন্ধ ও রঙ বদলেছে। পানির মান পরীক্ষা দরকার।',
    descEn: 'The building tank water smells bad and has changed colour. It needs testing.',
    address: 'ব্লক সি, বাসা ১২', addressEn: 'Block C, House 12', daysAgo: 4 },
  { reporter: 'u1', category: 'mosquito', severity: 'medium', status: 'reported',
    title: 'মশার উপদ্রব বেড়েছে', titleEn: 'Mosquito nuisance increased',
    desc: 'সন্ধ্যার পর মশার উপদ্রব অনেক বেড়েছে। ফগিং প্রয়োজন।',
    descEn: 'Mosquitoes have increased a lot in the evening. Fogging is needed.',
    address: 'ব্লক বি, পুরো এলাকা', addressEn: 'Block B, whole area', daysAgo: 2 },
  { reporter: 'u7', category: 'electricity', severity: 'high', status: 'in_progress',
    title: 'তার ছিঁড়ে ঝুলছে', titleEn: 'Broken wire hanging loose',
    desc: 'বিদ্যুতের তার ছিঁড়ে রাস্তার উপর ঝুলছে। পথচারীদের জন্য বিপজ্জনক।',
    descEn: 'A broken electric wire is hanging over the road. Dangerous for pedestrians.',
    address: '৮ নম্বর গলির মোড়', addressEn: 'Lane 8 corner', daysAgo: 1 },
  { reporter: 'u8', category: 'drain', severity: 'medium', status: 'acknowledged',
    title: 'ড্রেনের ঢাকনা ভাঙা', titleEn: 'Broken drain cover',
    desc: 'ড্রেনের লোহার ঢাকনা ভেঙে গেছে। রাতে পথচারী পড়ে যেতে পারে।',
    descEn: 'The iron drain cover is broken. Pedestrians could fall in at night.',
    address: '১ নম্বর গলি, ব্লক এ', addressEn: 'Lane 1, Block A', daysAgo: 7 },
  { reporter: 'u9', category: 'waste', severity: 'medium', status: 'resolved',
    title: 'ময়লা পরিষ্কার হয়েছে', titleEn: 'Garbage cleared',
    desc: 'স্বেচ্ছাসেবকদের অভিযানে ময়লার স্তূপ পরিষ্কার করা হয়েছে।',
    descEn: 'The garbage pile was cleared in a volunteer drive.',
    address: '২ নম্বর গলির মোড়', addressEn: 'Lane 2 corner', daysAgo: 10 },
  { reporter: 'u10', category: 'road', severity: 'low', status: 'acknowledged',
    title: 'রাস্তার পাশে গর্ত', titleEn: 'Pothole by the roadside',
    desc: 'রাস্তার পাশে ছোট গর্ত তৈরি হয়েছে, পানি জমছে।',
    descEn: 'A small pothole has formed by the roadside and collects water.',
    address: '১০ নম্বর গলি, ব্লক ডি', addressEn: 'Lane 10, Block D', daysAgo: 8 },
  { reporter: 'u3', category: 'other', severity: 'low', status: 'reported',
    title: 'পার্কের বেঞ্চ ভাঙা', titleEn: 'Broken park bench',
    desc: 'পার্কের দুটি বেঞ্চ ভাঙা। বয়স্করা বসতে পারছেন না।',
    descEn: 'Two benches in the park are broken. Elderly people cannot sit there.',
    address: 'কেন্দ্রীয় পার্ক', addressEn: 'Central Park', daysAgo: 11 },
  { reporter: 'u7', category: 'water', severity: 'medium', status: 'resolved',
    title: 'কল ঠিক হয়েছে', titleEn: 'Tap fixed',
    desc: 'কমিউনিটি কলের লিক ঠিক করা হয়েছে।',
    descEn: 'The leaking community tap has been fixed.',
    address: 'ব্লক এ, কমিউনিটি কল', addressEn: 'Block A, community tap', daysAgo: 14 },
  { reporter: 'u1', category: 'streetlight', severity: 'high', status: 'reported',
    title: 'অন্ধকার গলি, নিরাপত্তা ঝুঁকি', titleEn: 'Dark alley, safety risk',
    desc: 'গলির সব বাতি নষ্ট। রাতে চুরি ও ছিনতাইয়ের ঝুঁকি বেড়েছে।',
    descEn: 'All lights in the alley are dead. Theft risk has increased at night.',
    address: '১১ নম্বর গলি, ব্লক ডি', addressEn: 'Lane 11, Block D', daysAgo: 3 },
  { reporter: 'u2', category: 'mosquito', severity: 'medium', status: 'in_progress',
    title: 'ফগিং প্রয়োজন', titleEn: 'Fogging needed',
    desc: 'ডেঙ্গু পরিস্থিতি বিবেচনায় পুরো পাড়ায় ফগিং প্রয়োজন।',
    descEn: 'Given the dengue situation, fogging is needed across the para.',
    address: 'পুরো পাড়া', addressEn: 'Whole para', daysAgo: 2 },
  { reporter: 'u9', category: 'drain', severity: 'high', status: 'reported',
    title: 'বৃষ্টিতে হাঁটু পানি', titleEn: 'Knee-deep water in rain',
    desc: 'সামান্য বৃষ্টিতেই গলিতে হাঁটু পানি জমে যায়। ড্রেনের ক্ষমতা কম।',
    descEn: 'Even light rain floods the lane knee-deep. The drain capacity is too low.',
    address: '৪ নম্বর গলি, ব্লক সি', addressEn: 'Lane 4, Block C', daysAgo: 1 },
  { reporter: 'u8', category: 'waste', severity: 'medium', status: 'in_progress',
    title: 'বর্জ্য ফেলার জায়গা নেই', titleEn: 'No designated waste spot',
    desc: 'পাড়ায় নির্দিষ্ট বর্জ্য ফেলার জায়গা নেই। সবাই যেখানে সেখানে ফেলছে।',
    descEn: 'There is no designated waste spot in the para. People dump waste anywhere.',
    address: 'ব্লক বি, কেন্দ্রীয় স্থান', addressEn: 'Block B, central spot', daysAgo: 6 },
  { reporter: 'u3', category: 'road', severity: 'high', status: 'resolved',
    title: 'মূল সড়ক মেরামত সম্পন্ন', titleEn: 'Main road repair completed',
    desc: 'মূল সড়কের ক্ষতিগ্রস্ত অংশ মেরামত সম্পন্ন হয়েছে।',
    descEn: 'The damaged section of the main road has been repaired.',
    address: 'মূল সড়ক, ব্লক সি', addressEn: 'Main Road, Block C', daysAgo: 18 },
  { reporter: 'u10', category: 'electricity', severity: 'low', status: 'reported',
    title: 'মিটার বক্সে পোড়া গন্ধ', titleEn: 'Burning smell from meter box',
    desc: 'বিদ্যুৎ মিটার বক্স থেকে পোড়া গন্ধ আসছে। ডেসকোকে জানানো দরকার।',
    descEn: 'A burning smell is coming from the electricity meter box. DESCO should be informed.',
    address: 'ব্লক ডি, বাসা ৭', addressEn: 'Block D, House 7', daysAgo: 2 },
  { reporter: 'u7', category: 'other', severity: 'medium', status: 'acknowledged',
    title: 'কমিউনিটি সেন্টারের দরজা ভাঙা', titleEn: 'Broken community centre door',
    desc: 'কমিউনিটি সেন্টারের প্রধান দরজার তালা ও কবজা ভাঙা।',
    descEn: 'The main door lock and hinge of the community centre are broken.',
    address: 'কমিউনিটি সেন্টার', addressEn: 'Community Centre', daysAgo: 9 },
  { reporter: 'u9', category: 'water', severity: 'low', status: 'reported',
    title: 'পানির প্রেসার কম', titleEn: 'Low water pressure',
    desc: 'সকালের দিকে পানির প্রেসার খুব কম, উপরের তলায় পানি ওঠে না।',
    descEn: 'Water pressure is very low in the morning; upper floors get no water.',
    address: 'ব্লক এ, বাসা ২০', addressEn: 'Block A, House 20', daysAgo: 5 },
];

const STATUS_ORDER: IssueStatus[] = ['reported', 'acknowledged', 'in_progress', 'resolved'];

function buildIssues(): { issues: Issue[]; statusLogs: StatusLog[]; upvotes: Record<string, string[]> } {
  const issues: Issue[] = [];
  const statusLogs: StatusLog[] = [];
  const upvotes: Record<string, string[]> = {};

  ISSUE_SEEDS.forEach((s, i) => {
    const id = `i${i + 1}`;
    const { lat, lng } = jitter(i);
    const createdAt = ago(s.daysAgo, (i * 3) % 10);
    const cat = categoryById(s.category);
    const complaint = buildComplaint({
      category: s.category, titleBn: s.title, titleEn: s.titleEn,
      descBn: s.desc, descEn: s.descEn, address: s.address, addressEn: s.addressEn,
      date: formatDate(createdAt, 'bn'), dateEn: formatDate(createdAt, 'en'),
    });
    issues.push({
      id, paraId: PARA.id, reporterId: s.reporter,
      title: s.title, titleEn: s.titleEn, description: s.desc, descriptionEn: s.descEn,
      category: s.category, severity: s.severity, status: s.status,
      lat, lng, address: s.address, addressEn: s.addressEn, photoUrl: s.photo,
      complaintBn: complaint.bn, complaintEn: complaint.en,
      authorityBn: cat.authorityBn, authorityEn: cat.authorityEn,
      createdAt,
      resolvedAt: s.status === 'resolved' ? ago(Math.max(0, s.daysAgo - 2)) : undefined,
    });

    const upto = STATUS_ORDER.indexOf(s.status);
    for (let k = 0; k <= upto; k++) {
      statusLogs.push({
        id: `sl-${id}-${k}`, issueId: id, status: STATUS_ORDER[k],
        changedBy: k === 0 ? s.reporter : 'u2',
        changedAt: ago(Math.max(0, s.daysAgo - k), (i * 2 + k) % 8),
        note: k === upto && s.status === 'resolved' ? 'কাজ সম্পন্ন হয়েছে' : undefined,
        noteEn: k === upto && s.status === 'resolved' ? 'Work completed' : undefined,
      });
    }

    const n = (i * 7) % 6;
    upvotes[id] = Array.from({ length: n }, (_, k) => `u${((i + k * 3) % 10) + 1}`).filter((u) => u !== s.reporter);
  });

  return { issues, statusLogs, upvotes };
}

const COMMENT_SEEDS: [string, string, string, string][] = [
  ['i1', 'u7', 'আমার বাইকও এখানে আটকে গিয়েছিল। দ্রুত মেরামত দরকার।', 'My bike got stuck here too. This needs a quick repair.'],
  ['i1', 'u3', 'ওয়ার্ড অফিসে জানানো হয়েছে, আশা করি শীঘ্রই কাজ শুরু হবে।', 'The ward office has been informed — hopefully work starts soon.'],
  ['i2', 'u1', 'আমিও একই সমস্যার মুখোমুখি। পানি ঘরে ঢুকে গেছে।', 'I am facing the same problem. Water has entered my house.'],
  ['i3', 'u2', 'সিটি কর্পোরেশনের গাড়ির সময়সূচি আবার ঠিক করার চেষ্টা করছি।', 'I am trying to get the city corporation truck schedule fixed again.'],
  ['i6', 'u9', 'ওয়াসাকে কল করা হয়েছে, টেকনিশিয়ান আসছে বলে জানিয়েছে।', 'WASA has been called; they said a technician is on the way.'],
  ['i8', 'u1', 'টায়ারগুলো সরিয়ে দেওয়ার ব্যবস্থা করলে ভালো হয়।', 'It would be good to arrange removal of the tyres.'],
  ['i15', 'u3', 'ডেসকোকে জানানো হয়েছে। সবাই দূরে থাকুন।', 'DESCO has been informed. Everyone please stay away.'],
  ['i21', 'u8', 'রাতে এই গলি দিয়ে হাঁটতে ভয় লাগে। বাতি জরুরি।', 'It is scary to walk down this lane at night. A light is urgent.'],
  ['i23', 'u10', 'আমার দোকানের সামনে সবসময় পানি জমে থাকে।', 'Water is always stuck in front of my shop.'],
  ['i24', 'u2', 'একটি নির্দিষ্ট বর্জ্য কেন্দ্রের প্রস্তাব পাড়া সভায় তুলব।', 'I will raise the proposal for a designated waste point at the para meeting.'],
];

function buildImpactLogs(): ImpactLog[] {
  const logs: ImpactLog[] = [];
  const types: ImpactType[] = ['waste_kg', 'trees', 'items_shared', 'cleanup'];
  for (let i = 0; i < 24; i++) {
    const type = types[i % 4];
    const value = type === 'waste_kg' ? 20 + ((i * 13) % 60)
      : type === 'trees' ? 2 + ((i * 5) % 9)
      : type === 'items_shared' ? 1 + ((i * 3) % 6)
      : 1;
    logs.push({
      id: `imp${i + 1}`, paraId: PARA.id, userId: `u${(i % 10) + 1}`,
      type, value, createdAt: ago((i * 3) % 60, i % 12),
    });
  }
  return logs;
}

export function buildInitialState(): AppState {
  NOW = Date.now();
  const { issues, statusLogs, upvotes } = buildIssues();

  const comments: IssueComment[] = COMMENT_SEEDS.map(([issueId, userId, body, bodyEn], i) => ({
    id: `c${i + 1}`, issueId, userId, body, bodyEn, createdAt: ago(1 + (i % 4), i % 9),
  }));

  return {
    userId: null,
    users: makeUsers(),
    issues,
    comments,
    statusLogs,
    upvotes,
    helpRequests: [
      { id: 'h1', paraId: PARA.id, requesterId: 'u9', type: 'blood', title: 'জরুরি রক্ত প্রয়োজন (O+)', titleEn: 'Urgent blood needed (O+)', description: 'বাবার অপারেশনের জন্য আগামীকাল সকালে O+ রক্ত লাগবে। মিরপুর জেনারেল হাসপাতাল।', descriptionEn: 'O+ blood needed tomorrow morning for father\'s surgery. Mirpur General Hospital.', urgency: 'high', status: 'open', createdAt: ago(0, 3) },
      { id: 'h2', paraId: PARA.id, requesterId: 'u4', type: 'medicine', title: 'ওষুধ কিনতে সাহায্য', titleEn: 'Help buying medicine', description: 'প্রেসক্রিপশন আছে, ফার্মেসি পর্যন্ত যেতে পারছি না। কেউ কিনে দিলে উপকৃত হব।', descriptionEn: 'I have a prescription but cannot get to the pharmacy. Would appreciate someone buying it for me.', urgency: 'medium', status: 'open', createdAt: ago(0, 6) },
      { id: 'h3', paraId: PARA.id, requesterId: 'u10', type: 'tutoring', title: 'ক্লাস ৮ এর গণিত টিউটর', titleEn: 'Class 8 math tutor', description: 'মেয়ের গণিতে দুর্বলতা আছে। সপ্তাহে ২ দিন টিউটর চাই।', descriptionEn: 'My daughter struggles with math. Looking for a tutor twice a week.', urgency: 'low', status: 'open', createdAt: ago(1) },
      { id: 'h4', paraId: PARA.id, requesterId: 'u7', type: 'repair', title: 'পানির পাম্প মেরামত', titleEn: 'Water pump repair', description: 'বাড়ির পানির পাম্প নষ্ট হয়ে গেছে। মিস্ত্রি খুঁজছি।', descriptionEn: 'The house water pump has broken. Looking for a technician.', urgency: 'medium', status: 'open', createdAt: ago(1, 4) },
      { id: 'h5', paraId: PARA.id, requesterId: 'u5', type: 'transport', title: 'হাসপাতালে যাওয়ার গাড়ি', titleEn: 'Car to the hospital', description: 'আগামীকাল সকালে হাসপাতালে যেতে হবে। গাড়ি বা রিকশা ভ্যানের ব্যবস্থা চাই।', descriptionEn: 'Need a car or van to the hospital tomorrow morning.', urgency: 'high', status: 'open', createdAt: ago(0, 8) },
      { id: 'h6', paraId: PARA.id, requesterId: 'u8', type: 'other', title: 'বাড়ি বদলাতে সাহায্য', titleEn: 'Help moving house', description: 'শনিবার বাড়ি বদলাব। দুজন সাহায্যকারী পেলে ভালো হয়।', descriptionEn: 'Moving house on Saturday. Two helpers would be great.', urgency: 'low', status: 'open', createdAt: ago(2) },
      { id: 'h7', paraId: PARA.id, requesterId: 'u1', type: 'blood', title: 'রক্তদাতা খুঁজছি (B+)', titleEn: 'Looking for a blood donor (B+)', description: 'আত্মীয়ের জন্য B+ রক্তদাতা খুঁজছি।', descriptionEn: 'Looking for a B+ donor for a relative.', urgency: 'medium', status: 'open', createdAt: ago(2, 5) },
      { id: 'h8', paraId: PARA.id, requesterId: 'u3', type: 'tutoring', title: 'ইংরেজি বলার অনুশীলন', titleEn: 'English speaking practice', description: 'চাকরির ইন্টারভিউয়ের জন্য ইংরেজি বলার অনুশীলন করতে চাই।', descriptionEn: 'Want to practise spoken English for a job interview.', urgency: 'medium', status: 'open', createdAt: ago(3) },
      { id: 'h9', paraId: PARA.id, requesterId: 'u9', type: 'repair', title: 'ছাদের চুইয়ে পড়া পানি', titleEn: 'Leaking roof', description: 'বৃষ্টি হলে ছাদ থেকে পানি চুইয়ে পড়ে। মিস্ত্রি দরকার।', descriptionEn: 'Water leaks through the roof when it rains. Need a mason.', urgency: 'low', status: 'open', createdAt: ago(4) },
      { id: 'h10', paraId: PARA.id, requesterId: 'u6', type: 'medicine', title: 'ডেঙ্গু রোগীর জন্য ওষুধ', titleEn: 'Medicine for a dengue patient', description: 'ডাক্তারের পরামর্শ অনুযায়ী ওষুধ কিনতে সাহায্য চাই।', descriptionEn: 'Need help buying doctor-prescribed medicine for a dengue patient.', urgency: 'high', status: 'fulfilled', createdAt: ago(5) },
    ],
    helpResponses: [
      { id: 'hr1', requestId: 'h1', helperId: 'u3', message: 'আমার O+ রক্ত। আমি কাল সকালে হাসপাতালে থাকব।', messageEn: 'I am O+. I can be at the hospital tomorrow morning.', createdAt: ago(0, 2) },
      { id: 'hr2', requestId: 'h3', helperId: 'u8', message: 'আমি গণিত পড়াতে পারি। সপ্তাহে ২ দিন সময় দিতে পারব।', messageEn: 'I can teach maths. I can give 2 days a week.', createdAt: ago(0, 20) },
      { id: 'hr3', requestId: 'h5', helperId: 'u7', message: 'আমার গাড়ি আছে। কাল সকাল ৮টায় এসে নিয়ে যাব।', messageEn: 'I have a car. I will pick you up at 8 AM tomorrow.', createdAt: ago(0, 5) },
      { id: 'hr4', requestId: 'h10', helperId: 'u1', message: 'ওষুধ কিনে পৌঁছে দিয়েছি। দ্রুত সুস্থতা কামনা করি।', messageEn: 'I bought the medicine and delivered it. Wishing a quick recovery.', createdAt: ago(4) },
    ],
    events: [
      { id: 'e1', paraId: PARA.id, title: 'পাড়া পরিষ্কার অভিযান', titleEn: 'Para Clean-up Drive', description: 'মূল সড়ক ও গলিগুলো পরিষ্কার করব। গ্লাভস ও ব্যাগ দেওয়া হবে। সকাল ৮টায় কেন্দ্রীয় পার্কে জড়ো হোন।', descriptionEn: 'We will clean the main road and lanes. Gloves and bags provided. Gather at the central park at 8 AM.', startsAt: ahead(7), lat: PARA.centerLat, lng: PARA.centerLng, createdBy: 'u2' },
      { id: 'e2', paraId: PARA.id, title: 'খাল পাড় পরিষ্কার', titleEn: 'Canal Bank Clean-up', description: 'খালের পাড়ে জমে থাকা প্লাস্টিক ও বর্জ্য পরিষ্কার করব।', descriptionEn: 'Cleaning plastic and waste accumulated along the canal bank.', startsAt: ahead(14), lat: PARA.centerLat + 0.01, lng: PARA.centerLng + 0.012, createdBy: 'u3' },
      { id: 'e3', paraId: PARA.id, title: 'বৃক্ষরোপণ কর্মসূচি', titleEn: 'Tree Planting Programme', description: 'পার্ক ও রাস্তার পাশে ৫০টি গাছ লাগানো হয়েছে।', descriptionEn: '50 trees were planted in the park and along roads.', startsAt: ago(7), lat: PARA.centerLat - 0.005, lng: PARA.centerLng - 0.006, createdBy: 'u2' },
    ],
    rsvps: { e1: ['u1', 'u3', 'u7', 'u8'], e2: ['u3', 'u9'], e3: ['u1', 'u2', 'u3', 'u7', 'u8', 'u9', 'u10'] },
    shareItems: [
      { id: 's1', paraId: PARA.id, ownerId: 'u8', title: 'বইয়ের সংগ্রহ (উপন্যাস)', titleEn: 'Book collection (novels)', description: '১২টি বাংলা উপন্যাস। পড়া শেষ, কেউ নিতে চাইলে নিন।', descriptionEn: '12 Bangla novels. Finished reading — take them if you want.', type: 'give', status: 'available', createdAt: ago(2) },
      { id: 's2', paraId: PARA.id, ownerId: 'u10', title: 'শীতের কাপড়', titleEn: 'Winter clothes', description: 'ভালো অবস্থায় শীতের কাপড় — যার দরকার নিন।', descriptionEn: 'Winter clothes in good condition — take if needed.', type: 'give', status: 'available', createdAt: ago(3) },
      { id: 's3', paraId: PARA.id, ownerId: 'u7', title: 'মই (ল্যাডার)', titleEn: 'Ladder', description: '৩ মিটার লম্বা মই। একদিনের জন্য ধার দিতে পারি।', descriptionEn: '3-metre ladder. Can lend for a day.', type: 'lend', status: 'available', createdAt: ago(1) },
      { id: 's4', paraId: PARA.id, ownerId: 'u9', title: 'রান্না করা খাবার (অতিরিক্ত)', titleEn: 'Extra cooked food', description: 'আজ দুপুরে অতিরিক্ত খাবার আছে। যার দরকার আসুন।', descriptionEn: 'Extra cooked food from lunch today. Come if needed.', type: 'food', status: 'claimed', createdAt: ago(0, 5) },
    ],
    notices: [
      { id: 'n1', paraId: PARA.id, authorId: 'u2', title: 'বিদ্যুৎ বিচ্ছিন্নতা: শনিবার সকাল ৯টা–১২টা', titleEn: 'Power cut: Saturday 9 AM–12 PM', body: 'ডেসকোর রক্ষণাবেক্ষণের জন্য শনিবার সকাল ৯টা থেকে দুপুর ১২টা পর্যন্ত বিদ্যুৎ থাকবে না।', bodyEn: 'Power will be out Saturday 9 AM–12 PM for DESCO maintenance.', pinned: true, createdAt: ago(1) },
      { id: 'n2', paraId: PARA.id, authorId: 'u2', title: 'মাসিক পাড়া সভা — শুক্রবার সন্ধ্যা ৭টা', titleEn: 'Monthly para meeting — Friday 7 PM', body: 'কমিউনিটি সেন্টারে মাসিক পাড়া সভা অনুষ্ঠিত হবে। সবাইকে উপস্থিত থাকার অনুরোধ।', bodyEn: 'The monthly para meeting will be held at the community centre. All are requested to attend.', pinned: false, createdAt: ago(2) },
      { id: 'n3', paraId: PARA.id, authorId: 'u2', title: 'ডেঙ্গু প্রতিরোধে সচেতনতা', titleEn: 'Dengue prevention awareness', body: 'টায়ার, টব ও পরিত্যক্ত পাত্রে জমা পানি ফেলে দিন। জ্বর হলে দ্রুত ডাক্তারের পরামর্শ নিন।', bodyEn: 'Empty water from tyres, tubs and discarded containers. See a doctor quickly if you have fever.', pinned: false, createdAt: ago(3) },
    ],
    alerts: [
      { id: 'a1', paraId: PARA.id, authorId: 'u2', type: 'waterlogging', severity: 'high', title: 'মূল সড়কে জলাবদ্ধতা', titleEn: 'Waterlogging on the main road', description: 'ভারী বৃষ্টিতে মূল সড়কে হাঁটু পানি জমেছে। রিকশা ও পথচারীরা সাবধানে চলুন।', descriptionEn: 'Heavy rain has flooded the main road knee-deep. Rickshaws and pedestrians should be careful.', lat: PARA.centerLat + 0.004, lng: PARA.centerLng + 0.002, radiusM: 300, expiresAt: ahead(10), isActive: true, createdAt: ago(0, 2) },
      { id: 'a2', paraId: PARA.id, authorId: 'u2', type: 'dengue', severity: 'medium', title: 'ডেঙ্গু হটস্পট: ৫ নম্বর গলি', titleEn: 'Dengue hotspot: Lane 5', description: '৫ নম্বর গলিতে এক সপ্তাহে ৩ জন ডেঙ্গু রোগী শনাক্ত হয়েছে। মশার প্রজননস্থল ধ্বংস করুন।', descriptionEn: '3 dengue cases detected in Lane 5 in one week. Destroy mosquito breeding spots.', lat: PARA.centerLat - 0.003, lng: PARA.centerLng + 0.005, radiusM: 200, expiresAt: ahead(14), isActive: true, createdAt: ago(1) },
    ],
    alertConfirmations: { a1: ['u1', 'u2', 'u7'], a2: ['u2'] },
    watch: [
      { userId: 'u4', needsCheckins: true, notesPrivate: 'একা থাকেন, হাঁটুতে সমস্যা। সকাল ৯টার পর খোঁজ নিন।', approximateArea: 'ব্লক সি, ৩ নম্বর গলি', approximateAreaEn: 'Block C, Lane 3', okCheckinEnabled: true, lastOkAt: ago(0, 5) },
      { userId: 'u5', needsCheckins: true, notesPrivate: 'স্বামী মারা গেছেন, একা থাকেন। ওষুধের সময় মনে করিয়ে দিন।', approximateArea: 'ব্লক বি, ৫ নম্বর গলি', approximateAreaEn: 'Block B, Lane 5', okCheckinEnabled: true, lastOkAt: ago(1, 2) },
      { userId: 'u6', needsCheckins: true, notesPrivate: 'চোখে কম দেখেন। জরুরি অবস্থায় আগে খোঁজ নিন।', approximateArea: 'ব্লক এ, ২ নম্বর গলি', approximateAreaEn: 'Block A, Lane 2', okCheckinEnabled: true, lastOkAt: ago(0, 2) },
    ],
    buddies: [
      { watchUserId: 'u4', buddyId: 'u3', priority: 1 },
      { watchUserId: 'u5', buddyId: 'u1', priority: 1 },
      { watchUserId: 'u6', buddyId: 'u3', priority: 1 },
    ],
    checkins: [
      { id: 'ck1', alertId: 'a1', watchUserId: 'u4', buddyId: 'u3', status: 'ok', note: 'বাড়িতে আছেন, ভালো আছেন।', noteEn: 'At home and doing fine.', updatedAt: ago(0, 1, 20) },
      { id: 'ck2', alertId: 'a1', watchUserId: 'u5', buddyId: 'u1', status: 'pending', updatedAt: ago(0, 0, 25) },
      { id: 'ck3', alertId: 'a1', watchUserId: 'u6', buddyId: 'u3', status: 'unreachable', note: 'ফোনে পাওয়া যাচ্ছে না, বাড়িতে যাব।', noteEn: 'Not reachable by phone — I will visit the house.', updatedAt: ago(0, 0, 40) },
    ],
    resources: [
      { id: 'r1', paraId: PARA.id, ownerId: 'u7', type: 'generator', description: '৫ কিলোওয়াট জেনারেটর, জরুরি অবস্থায় ব্যবহারযোগ্য।', descriptionEn: '5 kW generator, available in emergencies.', available: true, lat: PARA.centerLat + 0.002, lng: PARA.centerLng - 0.003 },
      { id: 'r2', paraId: PARA.id, ownerId: 'u2', type: 'boat', description: 'বন্যার জন্য ২টি নৌকা কমিউনিটি সেন্টারে রাখা আছে।', descriptionEn: '2 boats kept at the community centre for floods.', available: true, lat: PARA.centerLat, lng: PARA.centerLng },
      { id: 'r3', paraId: PARA.id, ownerId: 'u8', type: 'first_aid', description: 'প্রাথমিক চিকিৎসার বাক্স ও ORS আছে।', descriptionEn: 'First-aid box and ORS available.', available: true, lat: PARA.centerLat - 0.004, lng: PARA.centerLng + 0.004 },
      { id: 'r4', paraId: PARA.id, ownerId: 'u1', type: 'water', description: 'খাবার পানির ট্যাংক — প্রয়োজনে নিতে পারেন।', descriptionEn: 'Drinking water tank — take if needed.', available: true, lat: PARA.centerLat + 0.005, lng: PARA.centerLng + 0.006 },
      { id: 'r5', paraId: PARA.id, ownerId: 'u9', type: 'torch', description: 'বড় টর্চ ও ব্যাটারি আছে।', descriptionEn: 'Large torch and batteries available.', available: false, lat: PARA.centerLat - 0.002, lng: PARA.centerLng - 0.005 },
      { id: 'r6', paraId: PARA.id, ownerId: 'u3', type: 'charging', description: 'লোডশেডিংয়ে ফোন চার্জ দেওয়া যাবে।', descriptionEn: 'Phone charging available during load shedding.', available: true, lat: PARA.centerLat + 0.001, lng: PARA.centerLng + 0.001 },
    ],
    impactLogs: buildImpactLogs(),
    notifications: [
      { id: 'nt1', userId: 'u1', type: 'issue', title: 'আপনার রিপোর্ট স্বীকৃত হয়েছে', titleEn: 'Your report was acknowledged', body: 'মূল সড়কের গর্তের রিপোর্টটি মডারেটর স্বীকৃতি দিয়েছেন।', bodyEn: 'The moderator acknowledged your main road pothole report.', link: '/issues/i1', read: false, createdAt: ago(0, 4) },
      { id: 'nt2', userId: 'u3', type: 'checkin', title: 'চেক-ইন অনুরোধ', titleEn: 'Check-in request', body: 'জলাবদ্ধতা সতর্কতার জন্য আব্দুল করিমের খোঁজ নিন।', bodyEn: 'Please check on Abdul Karim for the waterlogging alert.', link: '/safety', read: false, createdAt: ago(0, 1) },
      { id: 'nt3', userId: 'u1', type: 'checkin', title: 'চেক-ইন অনুরোধ', titleEn: 'Check-in request', body: 'শিরিন বেগমের খোঁজ নেওয়া এখনো বাকি।', bodyEn: 'Checking on Shirin Begum is still pending.', link: '/safety', read: false, createdAt: ago(0, 0, 30) },
    ],
    schedules: [
      { id: 'sc1', paraId: PARA.id, wasteType: 'organic', weekday: 1, timeWindow: 'সকাল ৭টা–৯টা', timeWindowEn: '7–9 AM', notes: 'খাবারের অবশিষ্টাংশ সবুজ ব্যাগে দিন', notesEn: 'Put food leftovers in a green bag' },
      { id: 'sc2', paraId: PARA.id, wasteType: 'organic', weekday: 4, timeWindow: 'সকাল ৭টা–৯টা', timeWindowEn: '7–9 AM', notes: 'খাবারের অবশিষ্টাংশ সবুজ ব্যাগে দিন', notesEn: 'Put food leftovers in a green bag' },
      { id: 'sc3', paraId: PARA.id, wasteType: 'plastic', weekday: 2, timeWindow: 'সকাল ৭টা–৯টা', timeWindowEn: '7–9 AM', notes: 'বোতল ধুয়ে নীল ব্যাগে দিন', notesEn: 'Rinse bottles, use a blue bag' },
      { id: 'sc4', paraId: PARA.id, wasteType: 'plastic', weekday: 5, timeWindow: 'সকাল ৭টা–৯টা', timeWindowEn: '7–9 AM', notes: 'বোতল ধুয়ে নীল ব্যাগে দিন', notesEn: 'Rinse bottles, use a blue bag' },
      { id: 'sc5', paraId: PARA.id, wasteType: 'paper', weekday: 3, timeWindow: 'সকাল ৭টা–৯টা', timeWindowEn: '7–9 AM', notes: 'কাগজ শুকনো রাখুন', notesEn: 'Keep paper dry' },
      { id: 'sc6', paraId: PARA.id, wasteType: 'glass', weekday: 6, timeWindow: 'সকাল ৮টা–১০টা', timeWindowEn: '8–10 AM', notes: 'কাচ সাবধানে মুড়িয়ে দিন', notesEn: 'Wrap glass carefully' },
      { id: 'sc7', paraId: PARA.id, wasteType: 'ewaste', weekday: 6, timeWindow: 'সকাল ৮টা–১০টা', timeWindowEn: '8–10 AM', notes: 'মাসের প্রথম শনিবার — ব্যাটারি, চার্জার', notesEn: 'First Saturday of the month — batteries, chargers' },
      { id: 'sc8', paraId: PARA.id, wasteType: 'hazardous', weekday: 6, timeWindow: 'সকাল ৮টা–১০টা', timeWindowEn: '8–10 AM', notes: 'মাসের তৃতীয় শনিবার — ওষুধের পাতা, রাসায়নিক', notesEn: 'Third Saturday — medicine strips, chemicals' },
    ],
    lang: 'bn',
    elderly: false,
    tourDone: false,
    seededAt: NOW,
  };
}
