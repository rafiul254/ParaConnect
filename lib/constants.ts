import {
  Route, Droplets, Lightbulb, Trash2, GlassWater, Zap, Bug, HelpCircle,
  Phone, Flame, ShieldAlert, HeartPulse, Pill, GraduationCap, Wrench, Car,
  Waves, CircleAlert, Thermometer, CloudRain, Worm, Siren, 
  Cross, BatteryCharging, Flashlight, Sailboat, Package, type LucideIcon,
} from 'lucide-react';
import type {
  IssueCategory, IssueStatus, HelpType, AlertType,
  WasteType, ResourceType, Urgency,
} from './types';

export const PARA = {
  id: 'para-1',
  nameBn: 'আদর্শ নগর পাড়া',
  nameEn: 'Adarsha Nagar Para',
  ward: 'ওয়ার্ড ৫',
  wardEn: 'Ward 5',
  cityBn: 'মিরপুর, ঢাকা',
  cityEn: 'Mirpur, Dhaka',
  centerLat: 23.8223,
  centerLng: 90.3654,
  inviteCode: 'ADARSHA2026',
};

export interface CategoryDef {
  id: IssueCategory;
  bn: string; en: string;
  icon: LucideIcon;
  authorityBn: string; authorityEn: string;
}

export const CATEGORIES: CategoryDef[] = [
  { id: 'road', bn: 'সড়ক', en: 'Road', icon: Route,
    authorityBn: 'ঢাকা উত্তর সিটি কর্পোরেশন', authorityEn: 'Dhaka North City Corporation (DNCC)' },
  { id: 'drain', bn: 'ড্রেন / জলাবদ্ধতা', en: 'Drain / Waterlogging', icon: Droplets,
    authorityBn: 'ঢাকা উত্তর সিটি কর্পোরেশন', authorityEn: 'Dhaka North City Corporation (DNCC)' },
  { id: 'streetlight', bn: 'রাস্তার বাতি', en: 'Streetlight', icon: Lightbulb,
    authorityBn: 'ঢাকা উত্তর সিটি কর্পোরেশন / ডেসকো', authorityEn: 'DNCC / DESCO' },
  { id: 'waste', bn: 'বর্জ্য / ময়লা', en: 'Waste', icon: Trash2,
    authorityBn: 'ঢাকা উত্তর সিটি কর্পোরেশন', authorityEn: 'Dhaka North City Corporation (DNCC)' },
  { id: 'water', bn: 'পানির সরবরাহ', en: 'Water supply', icon: GlassWater,
    authorityBn: 'ঢাকা ওয়াসা', authorityEn: 'Dhaka WASA' },
  { id: 'electricity', bn: 'বিদ্যুৎ', en: 'Electricity', icon: Zap,
    authorityBn: 'ডেসকো (DESCO)', authorityEn: 'DESCO' },
  { id: 'mosquito', bn: 'মশা / ডেঙ্গু', en: 'Mosquito / Dengue', icon: Bug,
    authorityBn: 'ঢাকা উত্তর সিটি কর্পোরেশন — স্বাস্থ্য বিভাগ', authorityEn: 'DNCC Health Department' },
  { id: 'other', bn: 'অন্যান্য', en: 'Other', icon: HelpCircle,
    authorityBn: 'ওয়ার্ড অফিস', authorityEn: 'Ward Office' },
];

export const categoryById = (id: IssueCategory): CategoryDef =>
  CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[CATEGORIES.length - 1];

export function statusById(id: IssueStatus): { id: IssueStatus; bn: string; en: string } {
  return STATUSES.find((x) => x.id === id) ?? STATUSES[0];
}

export const STATUSES: { id: IssueStatus; bn: string; en: string }[] = [
  { id: 'reported', bn: 'রিপোর্ট হয়েছে', en: 'Reported' },
  { id: 'acknowledged', bn: 'স্বীকৃত হয়েছে', en: 'Acknowledged' },
  { id: 'in_progress', bn: 'কাজ চলছে', en: 'In Progress' },
  { id: 'resolved', bn: 'সমাধান হয়েছে', en: 'Resolved' },
];

export const HELP_TYPES: { id: HelpType; bn: string; en: string; icon: LucideIcon }[] = [
  { id: 'blood', bn: 'রক্ত প্রয়োজন', en: 'Blood needed', icon: HeartPulse },
  { id: 'medicine', bn: 'ওষুধ / প্রয়োজনীয় জিনিস', en: 'Medicine / essentials', icon: Pill },
  { id: 'tutoring', bn: 'টিউটরিং / দক্ষতা', en: 'Tutoring / skill help', icon: GraduationCap },
  { id: 'repair', bn: 'মেরামত / টুল ধার', en: 'Repair / tool borrow', icon: Wrench },
  { id: 'transport', bn: 'পরিবহন', en: 'Transport', icon: Car },
  { id: 'other', bn: 'অন্যান্য', en: 'Other', icon: HelpCircle },
];

export const URGENCIES: { id: Urgency; bn: string; en: string }[] = [
  { id: 'low', bn: 'সাধারণ', en: 'Normal' },
  { id: 'medium', bn: 'জরুরি', en: 'Urgent' },
  { id: 'high', bn: 'খুব জরুরি', en: 'Very urgent' },
];

export const ALERT_TYPES: { id: AlertType; bn: string; en: string; icon: LucideIcon }[] = [
  { id: 'waterlogging', bn: 'জলাবদ্ধতা', en: 'Waterlogging', icon: Waves },
  { id: 'flood', bn: 'বন্যা', en: 'Flood', icon: CloudRain },
  { id: 'manhole', bn: 'খোলা ম্যানহোল', en: 'Open manhole', icon: CircleAlert },
  { id: 'fire', bn: 'আগুন', en: 'Fire', icon: Flame },
  { id: 'dengue', bn: 'ডেঙ্গু হটস্পট', en: 'Dengue hotspot', icon: Bug },
  { id: 'snake', bn: 'সাপ', en: 'Snake', icon: Worm },
  { id: 'crime', bn: 'অপরাধ / সন্দেহজনক', en: 'Crime / suspicious', icon: ShieldAlert },
  { id: 'heatwave', bn: 'তাপপ্রবাহ', en: 'Heatwave', icon: Thermometer },
  { id: 'other', bn: 'অন্যান্য', en: 'Other', icon: Siren },
];

export const WASTE_TYPES: { id: WasteType; bn: string; en: string }[] = [
  { id: 'organic', bn: 'জৈব বর্জ্য', en: 'Organic' },
  { id: 'plastic', bn: 'প্লাস্টিক', en: 'Plastic' },
  { id: 'paper', bn: 'কাগজ', en: 'Paper' },
  { id: 'glass', bn: 'কাচ', en: 'Glass' },
  { id: 'ewaste', bn: 'ই-বর্জ্য', en: 'E-waste' },
  { id: 'hazardous', bn: 'বিপজ্জনক বর্জ্য', en: 'Hazardous' },
];

export const RESOURCE_TYPES: { id: ResourceType; bn: string; en: string; icon: LucideIcon }[] = [
  { id: 'first_aid', bn: 'প্রাথমিক চিকিৎসা', en: 'First-aid kit', icon: Cross },
  { id: 'generator', bn: 'জেনারেটর', en: 'Generator', icon: Zap },
  { id: 'boat', bn: 'নৌকা', en: 'Boat', icon: Sailboat },
  { id: 'torch', bn: 'টর্চ', en: 'Torch', icon: Flashlight },
  { id: 'water', bn: 'খাবার পানি', en: 'Drinking water', icon: GlassWater },
  { id: 'charging', bn: 'ফোন চার্জিং', en: 'Phone charging', icon: BatteryCharging },
  { id: 'other', bn: 'অন্যান্য', en: 'Other', icon: Package },
];

export const EMERGENCY_CONTACTS = [
  { bn: 'জাতীয় জরুরি সেবা', en: 'National Emergency', number: '999', icon: Phone },
  { bn: 'ফায়ার সার্ভিস', en: 'Fire Service', number: '16163', icon: Flame },
  { bn: 'পুলিশ (মিরপুর থানা)', en: 'Police (Mirpur Thana)', number: '999', icon: ShieldAlert },
];

export const AVATAR_COLORS = [
  'bg-brand-600', 'bg-amber-600', 'bg-emerald-600', 'bg-sky-600',
  'bg-rose-600', 'bg-violet-600', 'bg-orange-600', 'bg-teal-600',
  'bg-indigo-600', 'bg-lime-600',
];

export const DEMO_ACCOUNTS = [
  { key: 'resident', email: 'resident@demo.paraconnect', password: 'ParaConnect#2026', userId: 'u1' },
  { key: 'moderator', email: 'moderator@demo.paraconnect', password: 'ParaConnect#2026', userId: 'u2' },
  { key: 'buddy', email: 'buddy@demo.paraconnect', password: 'ParaConnect#2026', userId: 'u3' },
];

export const SAMPLE_PHOTOS = [
  { url: '/images/pothole.jpg', bn: 'সড়কের গর্ত', en: 'Road pothole' },
  { url: '/images/drain.jpg', bn: 'বন্ধ ড্রেন', en: 'Blocked drain' },
  { url: '/images/waste.jpg', bn: 'ময়লার স্তূপ', en: 'Garbage pile' },
  { url: '/images/streetlight.jpg', bn: 'ভাঙা বাতি', en: 'Broken streetlight' },
];

export const WEEKDAYS_BN = ['রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার', 'শুক্রবার', 'শনিবার'];
export const WEEKDAYS_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
