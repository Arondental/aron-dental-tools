// Spec 03: specialty social media calendars for social_media_calendar.

type Tone = "fun" | "educational" | "warm" | "professional";
type Bank = "general" | "orthodontics" | "pediatric" | "cosmetic" | "oral surgery" | "periodontics" | "endodontics";

interface Post {
  theme: string;
  caption: string;
  visual: string;
  cta: string;
  tags: string[];
}

const PLATFORMS = [
  "Instagram & Facebook",
  "Instagram Reels / TikTok",
  "Google Business Profile",
  "Instagram & Facebook",
  "Facebook & Google Business",
  "Instagram Carousel",
  "Instagram Reels / TikTok",
  "Google Business Profile",
  "Instagram & Facebook",
  "Instagram Carousel",
  "Facebook & Instagram",
  "Google Business Profile",
];
const DAYS = ["Mon", "Wed", "Fri"];

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const SPANISH_TO_ENGLISH: Record<string, string> = {
  Enero: "January", Febrero: "February", Marzo: "March", Abril: "April", Mayo: "May", Junio: "June",
  Julio: "July", Agosto: "August", Septiembre: "September", Octubre: "October", Noviembre: "November", Diciembre: "December",
};

export function englishMonth(month: string): string {
  return SPANISH_TO_ENGLISH[month] || month;
}

export function detectBank(practiceType: string): Bank {
  const p = practiceType.toLowerCase();
  if (/ortho/.test(p)) return "orthodontics";
  if (/pediatric|paediatric|kids|children/.test(p)) return "pediatric";
  if (/cosmetic/.test(p)) return "cosmetic";
  if (/oral surg/.test(p)) return "oral surgery";
  if (/perio/.test(p)) return "periodontics";
  if (/endo/.test(p)) return "endodontics";
  return "general";
}

export function detectTone(tone: string): Tone {
  const t = tone.toLowerCase();
  if (/fun|playful/.test(t)) return "fun";
  if (/educat/.test(t)) return "educational";
  if (/warm|family/.test(t)) return "warm";
  return "professional";
}

const SPECIALTY_TAG: Record<Bank, string> = {
  general: "#Dentist",
  orthodontics: "#Orthodontist",
  pediatric: "#PediatricDentist",
  cosmetic: "#CosmeticDentistry",
  "oral surgery": "#OralSurgery",
  periodontics: "#Periodontist",
  endodontics: "#Endodontist",
};

const CITY_TAG: Record<Bank, string> = {
  general: "#[City]Dentist",
  orthodontics: "#[City]Orthodontist",
  pediatric: "#[City]PediatricDentist",
  cosmetic: "#[City]CosmeticDentist",
  "oral surgery": "#[City]OralSurgeon",
  periodontics: "#[City]Periodontist",
  endodontics: "#[City]Endodontist",
};

// Well-known monthly observances only.
const OBSERVANCES: Record<string, string> = {
  February: "Children's Dental Health Month",
  October: "National Dental Hygiene Month",
};

function tonePrefix(tone: Tone): string {
  if (tone === "fun") return "";
  if (tone === "educational") return "Good to know: ";
  if (tone === "warm") return "";
  return "";
}

function applyTone(caption: string, tone: Tone): string {
  let c = caption;
  if (tone === "professional") c = c.replace(/!/g, ".");
  if (tone === "warm") c = c + " We are always happy to help your family.";
  if (tone === "educational") c = tonePrefix(tone) + c;
  return c;
}

function banks(month: string): Record<Bank, Post[]> {
  const obs = OBSERVANCES[month];
  const seasonal = (fallbackTheme: string, fallbackCaption: string): { theme: string; caption: string } =>
    obs
      ? { theme: obs, caption: month + " is " + obs + ". It is a great time to review daily habits and schedule a visit at [Practice Name]." }
      : { theme: fallbackTheme, caption: fallbackCaption };

  const orthoSeason = month === "August"
    ? { theme: "Back-to-School Smiles", caption: "Back-to-school season is here! If braces or aligners are on your family's list, August is a great time to start with a consultation at [Practice Name]. Tag a parent who needs this reminder." }
    : seasonal("Seasonal Reminder", "A quick " + month + " reminder from [Practice Name]: if braces or aligners are on your list, book a consultation before calendars fill up.");

  return {
    orthodontics: [
      { ...orthoSeason, visual: "Team photo or a flat lay of school supplies with a toothbrush.", cta: "Book a consultation through the link in our bio.", tags: ["#BackToSchoolSmiles", "#Orthodontist", CITY_TAG.orthodontics, "#Braces"] },
      { theme: "Braces Myth vs Fact", caption: "Myth: braces are only for teens. Fact: adults choose braces and clear aligners too. Have a question about treatment options? Drop it in the comments.", visual: "Short team video answering the myth, filmed in the office.", cta: "Ask us your questions in the comments.", tags: ["#BracesMyth", "#AdultBraces", "#ClearAligners"] },
      { theme: "Consultation Availability", caption: "Planning orthodontic treatment this fall? [Practice Name] has consultation openings in [City]. Book online or call [Phone Number].", visual: "Office exterior or front desk photo.", cta: "Book online or call [Phone Number].", tags: ["#Orthodontist", CITY_TAG.orthodontics, "#Consultation"] },
      { theme: "Team Spotlight", caption: "Meet [Team Member Name], who helps patients feel welcome at every visit to [Practice Name]. Say hello at your next appointment!", visual: "Real photo of the team member in the office.", cta: "Say hello at your next visit.", tags: ["#TeamSpotlight", "#Orthodontist", CITY_TAG.orthodontics] },
      { theme: "FAQ Answer", caption: "Patients often ask how long orthodontic treatment takes. Every smile is different, so our team explains the expected timeline at your consultation.", visual: "Team member answering the question on camera.", cta: "Book a consultation to learn more.", tags: ["#OrthodonticFAQ", "#Braces", "#ClearAligners"] },
      { theme: "Review Highlight (with consent)", caption: "Thank you to our wonderful community for trusting [Practice Name] with your smiles. Read more patient stories on our Google profile.", visual: "Graphic with a review quote shared with documented consent.", cta: "Read more reviews on our Google profile.", tags: ["#PatientReviews", "#Orthodontist", CITY_TAG.orthodontics] },
      { theme: "Treatment Journey Explainer", caption: "Wondering what the orthodontic journey looks like? From consultation to retainers, here is what to expect at [Practice Name].", visual: "Short office video walking through each step.", cta: "Save this post for later.", tags: ["#BracesJourney", "#Orthodontics", "#Retainers"] },
      { theme: "Retainer Care", caption: "Finished treatment? Keep your retainer clean and wear it as directed so your smile stays in place. Questions? Ask our team.", visual: "Photo of a retainer case on a clean counter.", cta: "Ask us your retainer questions.", tags: ["#RetainerCare", "#Retainers", "#Orthodontist"] },
      { theme: "Comfort and Technology", caption: "Modern tools and a gentle approach help make orthodontic visits smoother. Ask our front desk about comfort options before your next appointment.", visual: "Photo of the treatment area, without patients.", cta: "Ask our front desk about comfort options.", tags: ["#Orthodontics", "#ComfortFirst", CITY_TAG.orthodontics] },
      { theme: "Community Connection", caption: "Proud to serve families across [City] this " + month + ". Wishing everyone a healthy weekend!", visual: "Team photo at a community event.", cta: "Follow us for more community updates.", tags: ["#Community", CITY_TAG.orthodontics, "#Orthodontist"] },
      { theme: "Seasonal Reminder", caption: "A quick " + month + " reminder from [Practice Name]: reserve your upcoming consultation before calendars fill up.", visual: "Front desk photo with a calendar.", cta: "Book online or call [Phone Number].", tags: ["#Orthodontist", "#Consultation", CITY_TAG.orthodontics] },
      { theme: "Direct Booking", caption: "Ready to schedule? Book your orthodontic consultation online in minutes at [Website URL].", visual: "Office exterior or front desk photo.", cta: "Book online at [Website URL].", tags: ["#BookOnline", "#Orthodontist", CITY_TAG.orthodontics] },
    ],
    general: [
      { ...seasonal("Patient Education", "Quick tip from our team for " + month + ": consistent daily habits and routine checkups help prevent bigger surprises later. Have a question for the doctor? Drop it in the comments."), visual: "Team photo or a toothbrush and floss flat lay.", cta: "Ask us your questions in the comments.", tags: ["#DentalTips", "#Dentist", CITY_TAG.general] },
      { theme: "Behind the Scenes", caption: "Ever wondered what happens during a visit at [Practice Name]? Take a quick tour of our office and meet the team who keeps your visits comfortable.", visual: "Short team video tour of the office.", cta: "Watch and say hello in the comments.", tags: ["#BehindTheScenes", "#Dentist", CITY_TAG.general] },
      { theme: "Appointment Availability", caption: "Looking for a dental appointment in " + month + "? [Practice Name] has new-patient and routine openings in [City]. Book online or call [Phone Number].", visual: "Office exterior or front desk photo.", cta: "Book online or call [Phone Number].", tags: ["#Dentist", CITY_TAG.general, "#BookOnline"] },
      { theme: "Team Spotlight", caption: "Meet [Team Member Name], who helps patients feel welcome every day at [Practice Name]. Say hello at your next visit!", visual: "Real photo of the team member in the office.", cta: "Say hello at your next visit.", tags: ["#TeamSpotlight", "#Dentist", CITY_TAG.general] },
      { theme: "FAQ Answer", caption: "Patients often ask how often they should schedule routine checkups. Here is how our team tailors visit intervals to each patient.", visual: "Team member answering the question on camera.", cta: "Book your next checkup.", tags: ["#DentalFAQ", "#Checkup", "#Dentist"] },
      { theme: "Review Highlight (with consent)", caption: "Thank you to our wonderful community for trusting [Practice Name] with your care. Read more patient stories on our Google profile.", visual: "Graphic with a review quote shared with documented consent.", cta: "Read more reviews on our Google profile.", tags: ["#PatientReviews", "#Dentist", CITY_TAG.general] },
      { theme: "Myth vs Fact", caption: "Myth: you only need a dentist when something hurts. Fact: regular checkups help catch small problems early. Save this post for your next visit!", visual: "Short team video answering the myth.", cta: "Save this post for your next visit.", tags: ["#DentalMyth", "#Checkup", "#Dentist"] },
      { theme: "Service Highlight", caption: "Learn how our dental services help patients in [City] stay comfortable and confident year-round.", visual: "Photo of the treatment area, without patients.", cta: "Learn more at [Website URL].", tags: ["#DentalCare", "#Dentist", CITY_TAG.general] },
      { theme: "Community Connection", caption: "Proud to serve families across [City] this " + month + ". Wishing everyone a healthy weekend!", visual: "Team photo at a community event.", cta: "Follow us for more community updates.", tags: ["#Community", CITY_TAG.general, "#Dentist"] },
      { theme: "Comfort and Technology", caption: "Modern tools and a gentle approach make visits smoother than ever. Ask our front desk about comfort options before your next appointment.", visual: "Photo of the treatment area, without patients.", cta: "Ask our front desk about comfort options.", tags: ["#ComfortFirst", "#Dentist", CITY_TAG.general] },
      { theme: "Seasonal Reminder", caption: "A quick " + month + " reminder from [Practice Name]: reserve your upcoming cleaning or consultation before calendars fill up.", visual: "Front desk photo with a calendar.", cta: "Book online or call [Phone Number].", tags: ["#Dentist", "#Cleaning", CITY_TAG.general] },
      { theme: "Direct Booking", caption: "Ready to schedule? Book your next dental visit online in minutes at [Website URL].", visual: "Office exterior or front desk photo.", cta: "Book online at [Website URL].", tags: ["#BookOnline", "#Dentist", CITY_TAG.general] },
    ],
    pediatric: [
      { ...seasonal("First Visit Tips", "Getting ready for your child's first dental visit? Bring questions, keep the mood relaxed, and let our team do the rest at [Practice Name]."), visual: "Photo of the kid-friendly waiting area.", cta: "Book a first visit through the link in our bio.", tags: ["#KidsDentist", "#PediatricDentist", CITY_TAG.pediatric] },
      { theme: "Brushing Myth vs Fact", caption: "Myth: baby teeth don't need much care. Fact: healthy baby teeth help kids eat, speak and smile with confidence. Questions? Drop them in the comments.", visual: "Short team video answering the myth.", cta: "Ask us your questions in the comments.", tags: ["#BabyTeeth", "#PediatricDentist", "#KidsDentalHealth"] },
      { theme: "Appointment Availability", caption: "Looking for a kids' dental appointment in " + month + "? [Practice Name] has openings in [City]. Book online or call [Phone Number].", visual: "Office exterior or front desk photo.", cta: "Book online or call [Phone Number].", tags: ["#PediatricDentist", CITY_TAG.pediatric, "#BookOnline"] },
      { theme: "Team Spotlight", caption: "Meet [Team Member Name], who helps little patients feel at home at [Practice Name]. Say hello at your next visit!", visual: "Real photo of the team member in the office.", cta: "Say hello at your next visit.", tags: ["#TeamSpotlight", "#PediatricDentist", CITY_TAG.pediatric] },
      { theme: "FAQ Answer", caption: "Parents often ask when a child should have a first dental visit. Our team is happy to explain what to expect.", visual: "Team member answering the question on camera.", cta: "Book a first visit to learn more.", tags: ["#FirstDentalVisit", "#PediatricDentist", "#Parents"] },
      { theme: "Review Highlight (with consent)", caption: "Thank you to the families who trust [Practice Name] with their children's care. Read more stories on our Google profile.", visual: "Graphic with a review quote shared with documented consent.", cta: "Read more reviews on our Google profile.", tags: ["#ParentReviews", "#PediatricDentist", CITY_TAG.pediatric] },
      { theme: "Sealants Explainer", caption: "Sealants are a thin protective coating placed on back teeth to help prevent cavities. Ask our team whether sealants are right for your child.", visual: "Team member explaining sealants with a model.", cta: "Ask us about sealants.", tags: ["#Sealants", "#PediatricDentist", "#KidsDentalHealth"] },
      { theme: "Comfort Options", caption: "We take extra time to help kids feel comfortable, with simple explanations and a friendly pace. Ask us about comfort options before your visit.", visual: "Photo of the treatment area, without patients.", cta: "Ask us about comfort options.", tags: ["#ComfortFirst", "#PediatricDentist", CITY_TAG.pediatric] },
      { theme: "Community Connection", caption: "Proud to care for kids and families across [City] this " + month + ". Wishing everyone a healthy weekend!", visual: "Team photo at a community or school event.", cta: "Follow us for more community updates.", tags: ["#Community", CITY_TAG.pediatric, "#PediatricDentist"] },
      { theme: "Snack Tips", caption: "Snack tip for " + month + ": choose tooth-friendly snacks and keep sugary drinks for mealtimes. Save this post for your next grocery run!", visual: "Flat lay of tooth-friendly snacks.", cta: "Save this post for later.", tags: ["#HealthySnacks", "#KidsDentalHealth", "#PediatricDentist"] },
      { theme: "Seasonal Reminder", caption: "A quick " + month + " reminder from [Practice Name]: reserve your child's upcoming checkup before calendars fill up.", visual: "Front desk photo with a calendar.", cta: "Book online or call [Phone Number].", tags: ["#PediatricDentist", "#Checkup", CITY_TAG.pediatric] },
      { theme: "Direct Booking", caption: "Ready to schedule? Book your child's next visit online in minutes at [Website URL].", visual: "Office exterior or front desk photo.", cta: "Book online at [Website URL].", tags: ["#BookOnline", "#PediatricDentist", CITY_TAG.pediatric] },
    ],
    cosmetic: [
      { ...seasonal("Smile Goals", "Thinking about a smile refresh this " + month + "? Start with a consultation at [Practice Name] to talk through your options."), visual: "Photo of the consultation room, without patients.", cta: "Book a consultation through the link in our bio.", tags: ["#CosmeticDentistry", "#SmileGoals", CITY_TAG.cosmetic] },
      { theme: "Whitening Myth vs Fact", caption: "Myth: whitening works the same for everyone. Fact: results depend on the cause of staining and your teeth. Ask our team what to expect.", visual: "Short team video answering the myth.", cta: "Ask us your questions in the comments.", tags: ["#TeethWhitening", "#CosmeticDentistry", "#SmileTips"] },
      { theme: "Consultation Availability", caption: "Planning a smile update this " + month + "? [Practice Name] has consultation openings in [City]. Book online or call [Phone Number].", visual: "Office exterior or front desk photo.", cta: "Book online or call [Phone Number].", tags: ["#CosmeticDentistry", CITY_TAG.cosmetic, "#Consultation"] },
      { theme: "Team Spotlight", caption: "Meet [Team Member Name], who helps patients feel welcome at [Practice Name]. Say hello at your next visit!", visual: "Real photo of the team member in the office.", cta: "Say hello at your next visit.", tags: ["#TeamSpotlight", "#CosmeticDentistry", CITY_TAG.cosmetic] },
      { theme: "FAQ Answer", caption: "Patients often ask how long cosmetic results last. It depends on the treatment and daily habits, and our team explains what to expect at your consultation.", visual: "Team member answering the question on camera.", cta: "Book a consultation to learn more.", tags: ["#CosmeticFAQ", "#CosmeticDentistry", "#SmileTips"] },
      { theme: "Review Highlight (with consent)", caption: "Thank you to our wonderful community for trusting [Practice Name] with your smiles. Read more patient stories on our Google profile.", visual: "Graphic with a review quote shared with documented consent.", cta: "Read more reviews on our Google profile.", tags: ["#PatientReviews", "#CosmeticDentistry", CITY_TAG.cosmetic] },
      { theme: "Treatment Journey Explainer", caption: "Curious how a smile makeover is planned? From consultation to final results, here is what to expect at [Practice Name].", visual: "Short office video walking through each step.", cta: "Save this post for later.", tags: ["#SmileMakeover", "#CosmeticDentistry", "#Veneers"] },
      { theme: "Caring for Your Results", caption: "Protect your smile with regular brushing, flossing and checkups. Ask our team about caring for cosmetic work.", visual: "Flat lay of a toothbrush and floss.", cta: "Ask us your questions.", tags: ["#SmileCare", "#CosmeticDentistry", CITY_TAG.cosmetic] },
      { theme: "Community Connection", caption: "Proud to serve patients across [City] this " + month + ". Wishing everyone a healthy weekend!", visual: "Team photo at a community event.", cta: "Follow us for more community updates.", tags: ["#Community", CITY_TAG.cosmetic, "#CosmeticDentistry"] },
      { theme: "Comfort and Technology", caption: "Modern tools and a gentle approach help make cosmetic visits comfortable. Ask our front desk about comfort options.", visual: "Photo of the treatment area, without patients.", cta: "Ask our front desk about comfort options.", tags: ["#ComfortFirst", "#CosmeticDentistry", CITY_TAG.cosmetic] },
      { theme: "Seasonal Reminder", caption: "A quick " + month + " reminder from [Practice Name]: reserve your upcoming consultation before calendars fill up.", visual: "Front desk photo with a calendar.", cta: "Book online or call [Phone Number].", tags: ["#CosmeticDentistry", "#Consultation", CITY_TAG.cosmetic] },
      { theme: "Direct Booking", caption: "Ready to schedule? Book your cosmetic consultation online in minutes at [Website URL].", visual: "Office exterior or front desk photo.", cta: "Book online at [Website URL].", tags: ["#BookOnline", "#CosmeticDentistry", CITY_TAG.cosmetic] },
    ],
    "oral surgery": [
      { ...seasonal("Consultation Tips", "Preparing for an oral surgery consultation? Write down your questions and bring your referral details to [Practice Name]."), visual: "Photo of the consultation room, without patients.", cta: "Book a consultation through the link in our bio.", tags: ["#OralSurgery", "#Consultation", CITY_TAG["oral surgery"]] },
      { theme: "Wisdom Teeth Myth vs Fact", caption: "Myth: wisdom teeth always need to be removed. Fact: it depends on how they grow and your dentist's recommendation. Questions? Drop them in the comments.", visual: "Short team video answering the myth.", cta: "Ask us your questions in the comments.", tags: ["#WisdomTeeth", "#OralSurgery", "#DentalTips"] },
      { theme: "Consultation Availability", caption: "Need an oral surgery consultation in " + month + "? [Practice Name] has openings in [City]. Book online or call [Phone Number].", visual: "Office exterior or front desk photo.", cta: "Book online or call [Phone Number].", tags: ["#OralSurgery", CITY_TAG["oral surgery"], "#Consultation"] },
      { theme: "Team Spotlight", caption: "Meet [Team Member Name], who helps patients feel comfortable at [Practice Name]. Say hello at your next visit!", visual: "Real photo of the team member in the office.", cta: "Say hello at your next visit.", tags: ["#TeamSpotlight", "#OralSurgery", CITY_TAG["oral surgery"]] },
      { theme: "FAQ Answer", caption: "Patients often ask how to prepare for a surgical visit. Our team explains what to expect before your appointment.", visual: "Team member answering the question on camera.", cta: "Ask us your questions.", tags: ["#OralSurgeryFAQ", "#OralSurgery", "#PatientTips"] },
      { theme: "Review Highlight (with consent)", caption: "Thank you to our wonderful community for trusting [Practice Name] with your care. Read more patient stories on our Google profile.", visual: "Graphic with a review quote shared with documented consent.", cta: "Read more reviews on our Google profile.", tags: ["#PatientReviews", "#OralSurgery", CITY_TAG["oral surgery"]] },
      { theme: "Implant Journey Explainer", caption: "Curious how dental implants are planned? From consultation to restoration, here is what to expect at [Practice Name].", visual: "Short office video walking through each step.", cta: "Save this post for later.", tags: ["#DentalImplants", "#OralSurgery", "#ImplantJourney"] },
      { theme: "Referral Thank You", caption: "Thank you to the dental colleagues who refer patients to [Practice Name]. We are grateful for your trust.", visual: "Team photo in the office.", cta: "Contact us with referral questions.", tags: ["#Referrals", "#OralSurgery", CITY_TAG["oral surgery"]] },
      { theme: "Community Connection", caption: "Proud to serve patients across [City] this " + month + ". Wishing everyone a healthy weekend!", visual: "Team photo at a community event.", cta: "Follow us for more community updates.", tags: ["#Community", CITY_TAG["oral surgery"], "#OralSurgery"] },
      { theme: "Comfort and Technology", caption: "Modern tools and a gentle approach help make surgical visits more comfortable. Ask our front desk about comfort options.", visual: "Photo of the treatment area, without patients.", cta: "Ask our front desk about comfort options.", tags: ["#ComfortFirst", "#OralSurgery", CITY_TAG["oral surgery"]] },
      { theme: "Seasonal Reminder", caption: "A quick " + month + " reminder from [Practice Name]: reserve your upcoming consultation before calendars fill up.", visual: "Front desk photo with a calendar.", cta: "Book online or call [Phone Number].", tags: ["#OralSurgery", "#Consultation", CITY_TAG["oral surgery"]] },
      { theme: "Direct Booking", caption: "Ready to schedule? Book your oral surgery consultation online in minutes at [Website URL].", visual: "Office exterior or front desk photo.", cta: "Book online at [Website URL].", tags: ["#BookOnline", "#OralSurgery", CITY_TAG["oral surgery"]] },
    ],
    periodontics: [
      { ...seasonal("Gum Health Tips", "Healthy gums are the foundation of a healthy smile. Schedule a gum health visit at [Practice Name] this " + month + "."), visual: "Team photo or a toothbrush and floss flat lay.", cta: "Book a visit through the link in our bio.", tags: ["#GumHealth", "#Periodontist", CITY_TAG.periodontics] },
      { theme: "Gum Myth vs Fact", caption: "Myth: bleeding gums are normal. Fact: bleeding gums can be a sign to have your gums checked. Questions? Drop them in the comments.", visual: "Short team video answering the myth.", cta: "Ask us your questions in the comments.", tags: ["#GumHealth", "#Periodontist", "#DentalTips"] },
      { theme: "Appointment Availability", caption: "Looking for a periodontal appointment in " + month + "? [Practice Name] has openings in [City]. Book online or call [Phone Number].", visual: "Office exterior or front desk photo.", cta: "Book online or call [Phone Number].", tags: ["#Periodontist", CITY_TAG.periodontics, "#BookOnline"] },
      { theme: "Team Spotlight", caption: "Meet [Team Member Name], who helps patients feel welcome at [Practice Name]. Say hello at your next visit!", visual: "Real photo of the team member in the office.", cta: "Say hello at your next visit.", tags: ["#TeamSpotlight", "#Periodontist", CITY_TAG.periodontics] },
      { theme: "FAQ Answer", caption: "Patients often ask how often periodontal maintenance visits are needed. Our team tailors the schedule to each patient.", visual: "Team member answering the question on camera.", cta: "Ask us your questions.", tags: ["#PeriodontalMaintenance", "#Periodontist", "#GumHealth"] },
      { theme: "Review Highlight (with consent)", caption: "Thank you to our wonderful community for trusting [Practice Name] with your care. Read more patient stories on our Google profile.", visual: "Graphic with a review quote shared with documented consent.", cta: "Read more reviews on our Google profile.", tags: ["#PatientReviews", "#Periodontist", CITY_TAG.periodontics] },
      { theme: "Treatment Journey Explainer", caption: "Curious what gum treatment involves? From evaluation to maintenance, here is what to expect at [Practice Name].", visual: "Short office video walking through each step.", cta: "Save this post for later.", tags: ["#GumTreatment", "#Periodontist", "#GumHealth"] },
      { theme: "Referral Thank You", caption: "Thank you to the dental colleagues who refer patients to [Practice Name]. We are grateful for your trust.", visual: "Team photo in the office.", cta: "Contact us with referral questions.", tags: ["#Referrals", "#Periodontist", CITY_TAG.periodontics] },
      { theme: "Community Connection", caption: "Proud to serve patients across [City] this " + month + ". Wishing everyone a healthy weekend!", visual: "Team photo at a community event.", cta: "Follow us for more community updates.", tags: ["#Community", CITY_TAG.periodontics, "#Periodontist"] },
      { theme: "Comfort and Technology", caption: "Modern tools and a gentle approach help make periodontal visits more comfortable. Ask our front desk about comfort options.", visual: "Photo of the treatment area, without patients.", cta: "Ask our front desk about comfort options.", tags: ["#ComfortFirst", "#Periodontist", CITY_TAG.periodontics] },
      { theme: "Seasonal Reminder", caption: "A quick " + month + " reminder from [Practice Name]: reserve your upcoming maintenance visit before calendars fill up.", visual: "Front desk photo with a calendar.", cta: "Book online or call [Phone Number].", tags: ["#Periodontist", "#GumHealth", CITY_TAG.periodontics] },
      { theme: "Direct Booking", caption: "Ready to schedule? Book your next periodontal visit online in minutes at [Website URL].", visual: "Office exterior or front desk photo.", cta: "Book online at [Website URL].", tags: ["#BookOnline", "#Periodontist", CITY_TAG.periodontics] },
    ],
    endodontics: [
      { ...seasonal("Tooth Pain Tips", "Tooth pain that lingers? Don't wait it out. Contact [Practice Name] this " + month + " to find out what is going on."), visual: "Photo of the front desk or office.", cta: "Call [Phone Number] to schedule.", tags: ["#ToothPain", "#Endodontist", CITY_TAG.endodontics] },
      { theme: "Root Canal Myth vs Fact", caption: "Myth: root canals are something to fear. Fact: modern root canal treatment is designed to relieve pain and save the tooth. Questions? Drop them in the comments.", visual: "Short team video answering the myth.", cta: "Ask us your questions in the comments.", tags: ["#RootCanal", "#Endodontist", "#DentalMyths"] },
      { theme: "Appointment Availability", caption: "Need an endodontic appointment in " + month + "? [Practice Name] has openings in [City]. Book online or call [Phone Number].", visual: "Office exterior or front desk photo.", cta: "Book online or call [Phone Number].", tags: ["#Endodontist", CITY_TAG.endodontics, "#BookOnline"] },
      { theme: "Team Spotlight", caption: "Meet [Team Member Name], who helps patients feel calm and welcome at [Practice Name]. Say hello at your next visit!", visual: "Real photo of the team member in the office.", cta: "Say hello at your next visit.", tags: ["#TeamSpotlight", "#Endodontist", CITY_TAG.endodontics] },
      { theme: "FAQ Answer", caption: "Patients often ask what happens after root canal treatment. Our team explains follow-up care and the next steps with your dentist.", visual: "Team member answering the question on camera.", cta: "Ask us your questions.", tags: ["#RootCanalFAQ", "#Endodontist", "#PatientTips"] },
      { theme: "Review Highlight (with consent)", caption: "Thank you to our wonderful community for trusting [Practice Name] with your care. Read more patient stories on our Google profile.", visual: "Graphic with a review quote shared with documented consent.", cta: "Read more reviews on our Google profile.", tags: ["#PatientReviews", "#Endodontist", CITY_TAG.endodontics] },
      { theme: "Treatment Journey Explainer", caption: "Curious what a root canal visit looks like? From evaluation to follow-up, here is what to expect at [Practice Name].", visual: "Short office video walking through each step.", cta: "Save this post for later.", tags: ["#RootCanal", "#Endodontist", "#PatientTips"] },
      { theme: "Referral Thank You", caption: "Thank you to the dental colleagues who refer patients to [Practice Name]. We are grateful for your trust.", visual: "Team photo in the office.", cta: "Contact us with referral questions.", tags: ["#Referrals", "#Endodontist", CITY_TAG.endodontics] },
      { theme: "Community Connection", caption: "Proud to serve patients across [City] this " + month + ". Wishing everyone a healthy weekend!", visual: "Team photo at a community event.", cta: "Follow us for more community updates.", tags: ["#Community", CITY_TAG.endodontics, "#Endodontist"] },
      { theme: "Comfort and Technology", caption: "Modern tools and a gentle approach help make endodontic visits more comfortable. Ask our front desk about comfort options.", visual: "Photo of the treatment area, without patients.", cta: "Ask our front desk about comfort options.", tags: ["#ComfortFirst", "#Endodontist", CITY_TAG.endodontics] },
      { theme: "Seasonal Reminder", caption: "A quick " + month + " reminder from [Practice Name]: if tooth pain is keeping you up, call us to schedule a visit.", visual: "Front desk photo with a calendar.", cta: "Book online or call [Phone Number].", tags: ["#Endodontist", "#ToothPain", CITY_TAG.endodontics] },
      { theme: "Direct Booking", caption: "Ready to schedule? Book your endodontic visit online in minutes at [Website URL].", visual: "Office exterior or front desk photo.", cta: "Book online at [Website URL].", tags: ["#BookOnline", "#Endodontist", CITY_TAG.endodontics] },
    ],
  };
}

export function renderSocialCalendar(practiceType: string, monthInput: string, weeks: number, toneInput: string): string {
  const month = englishMonth(monthInput);
  const bank = detectBank(practiceType);
  const tone = detectTone(toneInput);
  const posts = banks(month)[bank];
  const count = weeks === 1 ? 3 : weeks === 4 ? 12 : 6;
  const lines: string[] = [
    "Dental Social Media Calendar (" + month + ")",
    "Practice type: " + practiceType + " | Tone: " + toneInput + " | Length: " + weeks + (weeks === 1 ? " week" : " weeks"),
    "",
  ];
  for (let i = 0; i < count; i++) {
    const p = posts[i];
    const week = Math.floor(i / 3) + 1;
    const day = DAYS[i % 3];
    lines.push("- Week " + week + ", " + day + " (" + PLATFORMS[i] + ") [" + p.theme + "]");
    lines.push("  Caption: " + applyTone(p.caption, tone));
    lines.push("  Visual: " + p.visual);
    lines.push("  Call to action: " + p.cta);
    if (p.tags.length >= 3) lines.push("  Hashtags: " + p.tags.slice(0, 5).join(" "));
    lines.push("");
  }
  lines.push(
    "Reminder: Never post patient photos or testimonials without documented patient consent.",
    "",
    "Aron schedules dental social media posts and Google Business updates automatically: https://getaron.ai/features/social-media-for-dentists"
  );
  return lines.join("\n");
}

export const SOCIAL_MONTHS = MONTHS;
