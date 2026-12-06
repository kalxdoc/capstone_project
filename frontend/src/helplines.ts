export interface Helpline {
  id: string;
  nameEn: string;
  nameBn: string;
  descEn: string;
  descBn: string;
  phone: string;
  displayPhone: string;
  abroadPhone?: string;
  badgeEn: string;
  badgeBn: string;
}

export const VERIFIED_HELPLINES: Helpline[] = [
  {
    id: "probash-bondhu",
    nameEn: "Probash Bondhu Call Center (WEWB)",
    nameBn: "প্রবাসবন্ধু কল সেন্টার (ওয়েজ আর্নার্স কল্যাণ বোর্ড)",
    descEn: "Official migrant worker support & complaint helpline",
    descBn: "প্রবাসী কর্মীদের সরকারি সহায়তা ও অভিযোগ হেল্পলাইন",
    phone: "16135",
    displayPhone: "16135",
    abroadPhone: "+8809610102030",
    badgeEn: "Toll-Free",
    badgeBn: "টোল-ফ্রি",
  },
  {
    id: "emergency-999",
    nameEn: "National Emergency Service",
    nameBn: "জাতীয় জরুরি সেবা",
    descEn: "Police, fire, and urgent protection (24/7)",
    descBn: "পুলিশ, ফায়ার সার্ভিস ও জরুরি সহায়তা (২৪/৭)",
    phone: "999",
    displayPhone: "999",
    badgeEn: "24/7",
    badgeBn: "২৪/৭",
  },
  {
    id: "legal-aid",
    nameEn: "National Legal Aid Helpline",
    nameBn: "জাতীয় আইনগত সহায়তা হেল্পলাইন",
    descEn: "Free government legal advice for fraud victims",
    descBn: "প্রতারণার শিকার হলে বিনামূল্যে সরকারি আইনি পরামর্শ",
    phone: "16430",
    displayPhone: "16430",
    badgeEn: "Free Legal Aid",
    badgeBn: "বিনামূল্যে আইনি সহায়তা",
  },
  {
    id: "acc-106",
    nameEn: "Anti-Corruption Commission (ACC)",
    nameBn: "দুর্নীতি দমন কমিশন (দুদক)",
    descEn: "Report bribery or illegal fees (9 AM – 5 PM)",
    descBn: "ঘুষ বা অবৈধ অর্থ আদায়ের অভিযোগ (সকাল ৯টা – বিকাল ৫টা)",
    phone: "106",
    displayPhone: "106",
    badgeEn: "Toll-Free",
    badgeBn: "টোল-ফ্রি",
  },
  {
    id: "gov-333",
    nameEn: "National Info & Helpline",
    nameBn: "জাতীয় তথ্য ও সেবা কেন্দ্র",
    descEn: "Government information & district complaints",
    descBn: "সরকারি সেবার তথ্য ও জেলা পর্যায়ে অভিযোগ",
    phone: "333",
    displayPhone: "333",
    abroadPhone: "+8809666789333",
    badgeEn: "24/7",
    badgeBn: "২৪/৭",
  },
  {
    id: "bmet-hq",
    nameEn: "BMET Head Office (Dhaka)",
    nameBn: "জনশক্তি কর্মসংস্থান ও প্রশিক্ষণ ব্যুরো (BMET)",
    descEn: "Recruiting agency & overseas employment verification",
    descBn: "রিক্রুটিং এজেন্সি ও বিদেশে কর্মসংস্থান যাচাই",
    phone: "+880249357972",
    displayPhone: "+88-02-49357972",
    badgeEn: "Official",
    badgeBn: "সরকারি অফিস",
  },
  {
    id: "airport-desk",
    nameEn: "Airport Probashi Kallyan Desk (HSIA)",
    nameBn: "বিমানবন্দর প্রবাসী কল্যাণ ডেস্ক",
    descEn: "Visa verification & departure support at Dhaka Airport",
    descBn: "ঢাকা বিমানবন্দরে ভিসা যাচাই ও জরুরি সহায়তা",
    phone: "+8801404413388",
    displayPhone: "+880 1404-413388",
    badgeEn: "Airport Desk",
    badgeBn: "বিমানবন্দর ডেস্ক",
  },
];