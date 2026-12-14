export type Doctor = {
  id: string;
  name: string;
  initials: string;
  specialty: string;
  title: string;
  photo: string;
  experience: number;
  rating: number;
  reviews: number;
  languages: string[];
  nextSlot: string;
  room: string;
  queueNow: number;
  fee: number;
};

export const DOCTORS: Doctor[] = [
  {
    id: "dr-hassan",
    name: "Dr. Hassan Al Farsi",
    initials: "HF",
    specialty: "Cardiology",
    title: "Chief of Cardiology · FACC",
    photo: "/images/doctor-hassan.jpg",
    experience: 18,
    rating: 4.9,
    reviews: 842,
    languages: ["English", "Arabic", "Urdu"],
    nextSlot: "Today · 11:30",
    room: "Cardiology Suite 2A",
    queueNow: 6,
    fee: 420,
  },
  {
    id: "dr-amelia",
    name: "Dr. Amelia Crossen",
    initials: "AC",
    specialty: "Internal Medicine",
    title: "Consultant Internist · MRCP",
    photo: "/images/doctor-amelia.jpg",
    experience: 12,
    rating: 4.8,
    reviews: 615,
    languages: ["English", "German"],
    nextSlot: "Today · 12:15",
    room: "Internal Medicine 1C",
    queueNow: 4,
    fee: 350,
  },
  {
    id: "dr-mei",
    name: "Dr. Mei Chen",
    initials: "MC",
    specialty: "Dermatology",
    title: "Consultant Dermatologist",
    photo: "/images/doctor-mei.jpg",
    experience: 10,
    rating: 4.9,
    reviews: 488,
    languages: ["English", "Mandarin"],
    nextSlot: "Today · 14:00",
    room: "Dermatology Studio 3",
    queueNow: 3,
    fee: 380,
  },
  {
    id: "dr-omar",
    name: "Dr. Omar Haddad",
    initials: "OH",
    specialty: "Orthopedics",
    title: "Orthopedic Surgeon · FRCS",
    photo: "/images/doctor-omar.jpg",
    experience: 15,
    rating: 4.7,
    reviews: 534,
    languages: ["English", "Arabic", "French"],
    nextSlot: "Today · 15:30",
    room: "Orthopedics Wing B",
    queueNow: 8,
    fee: 450,
  },
  {
    id: "dr-lena",
    name: "Dr. Lena Vogel",
    initials: "LV",
    specialty: "Pediatrics",
    title: "Pediatrician · MD",
    photo: "/images/doctor-lena.jpg",
    experience: 9,
    rating: 4.9,
    reviews: 721,
    languages: ["English", "Arabic"],
    nextSlot: "Today · 10:45",
    room: "Children's Clinic 4",
    queueNow: 5,
    fee: 330,
  },
  {
    id: "dr-kareem",
    name: "Dr. Kareem Nasser",
    initials: "KN",
    specialty: "Family Medicine",
    title: "Family Physician · MBBS",
    photo: "/images/doctor-kareem.jpg",
    experience: 14,
    rating: 4.8,
    reviews: 390,
    languages: ["English", "Arabic", "Hindi"],
    nextSlot: "Today · 13:20",
    room: "Family Medicine 5D",
    queueNow: 7,
    fee: 290,
  },
];

/* Our OWN dummy insurance app — a fictional insurer built for this demo,
   with its own API endpoint (/api/insurance). No real insurers are used. */
export const DEMO_INSURER = {
  id: "careshield",
  name: "CareShield",
  monogram: "CS",
  tagline: "Our own dummy insurance app",
  api: "/api/insurance",
};

/* ------------------------------------------------------------------ */
/* Hospital pharmacy — integrated medication pickup                     */
/* ------------------------------------------------------------------ */

export const PHARMACY = {
  counter: "Pharmacy Counter 2",
  location: "Ground Floor · East Wing",
  hours: "Open daily · 08:00 – 22:00",
  approvalMinutes: 10,
};

/* Regular (existing) prescriptions — pre-approved via CareShield and
   prepared in advance, so patients collect them right after the consult.
   Generic ingredient names only — demo data. */
export const REGULAR_MEDS = [
  { name: "Metformin", dose: "500 mg", form: "tablets · 60", for: "Type 2 diabetes" },
  { name: "Amlodipine", dose: "5 mg", form: "tablets · 30", for: "Blood pressure" },
  { name: "Atorvastatin", dose: "20 mg", form: "tablets · 30", for: "Cholesterol" },
  { name: "Levothyroxine", dose: "50 mcg", form: "tablets · 30", for: "Thyroid" },
  { name: "Salbutamol", dose: "100 mcg", form: "inhaler · 1", for: "Asthma" },
  { name: "Vitamin D3", dose: "1000 IU", form: "capsules · 30", for: "Supplement" },
];

/* New medications a doctor might add during a consultation — the app
   sends these to CareShield automatically (~10 min authorization). */
export const NEW_RX_MEDS = [
  { name: "Amoxicillin", dose: "500 mg", form: "capsules · 21" },
  { name: "Ibuprofen", dose: "400 mg", form: "tablets · 20" },
  { name: "Omeprazole", dose: "20 mg", form: "capsules · 14" },
  { name: "Cetirizine", dose: "10 mg", form: "tablets · 10" },
  { name: "Losartan", dose: "50 mg", form: "tablets · 30" },
];

/* Built-in demo patient for the pharmacy page — lets anyone open a
   full profile without booking first. */
export const PHARMACY_DEMO_PATIENT = {
  name: "Noura Al Marzooqi",
  phone: "050 245 1180",
  member: "CSH-3341",
};

/* Deterministic 2-3 regular meds per patient (stable per name) */
export function regularMedsFor(name: string) {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) % 9973;
  const count = 2 + (h % 2); // 2 or 3
  const start = h % (REGULAR_MEDS.length - count);
  return REGULAR_MEDS.slice(start, start + count);
}

export const TIME_SLOTS = [
  "09:00", "09:30", "10:00", "10:30", "11:00", "11:30",
  "12:00", "12:30", "14:00", "14:30", "15:00", "15:30",
  "16:00", "16:30", "17:00", "17:30",
];

export const VISIT_REASONS = [
  "Follow-up consultation",
  "New consultation",
  "Prescription renewal",
  "Lab results review",
  "Vaccination",
  "Routine check-up",
  "Chronic care review",
];

// Deterministic "taken" slots so the UI looks real but stable
export function slotTaken(doctorId: string, date: string, slot: string): boolean {
  const s = doctorId + date + slot;
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 997;
  return h % 4 === 0; // ~25% taken
}

export function makeBookingRef(): string {
  const abc = "ABCDEFGHJKMNPQRSTUVWXYZ0123456789";
  let s = "";
  for (let i = 0; i < 4; i++) s += abc[Math.floor(Math.random() * abc.length)];
  return `CS-26-${s}`;
}
