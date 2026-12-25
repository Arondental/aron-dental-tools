// Spec 03: patient message variants for patient_message_writer.

type Tone = "warm" | "professional" | "friendly" | "concise";

interface SmsSet {
  a: string;
  b: string;
  c: string;
  followup: string;
  followupLabel: string;
  when: string[];
}

const STOP = " Reply STOP to opt out.";

const SMS: Record<string, Record<Tone, SmsSet>> = {
  recall: {
    warm: {
      a: "Hi [Patient First Name], it's time for your routine checkup at [Practice Name]. Book here: [Booking Link] or call [Phone Number].",
      b: "Hi [Patient First Name], [Practice Name] here. You're due for your next checkup and cleaning. Reply BOOK or call [Phone Number] and we'll find a time that works.",
      c: "[Patient First Name], your next visit at [Practice Name] is due. We have openings on [Day 1] and [Day 2]. Reply with the day you prefer, or book at [Booking Link].",
      followup: "Hi [Patient First Name], just a friendly reminder from [Practice Name] that it's time for your next visit. Book anytime: [Booking Link].",
      followupLabel: "Follow-up if there is no reply after [7] days",
      when: [
        "Send the first recall message when the patient becomes due, during office hours.",
        "Send one follow-up if there is no reply. Stop after that unless the patient responds.",
      ],
    },
    professional: {
      a: "Hello [Patient First Name], your routine checkup at [Practice Name] is due. Schedule online: [Booking Link] or call [Phone Number].",
      b: "Hello [Patient First Name], this is [Practice Name]. Our records show you are due for your next checkup and cleaning. Reply BOOK or call [Phone Number] to schedule.",
      c: "Hello [Patient First Name], you are due for your next visit at [Practice Name]. We have openings on [Day 1] and [Day 2]. Please reply with the day you prefer.",
      followup: "Hello [Patient First Name], this is a reminder from [Practice Name] that you are due for your next visit. Schedule online: [Booking Link].",
      followupLabel: "Follow-up if there is no reply after [7] days",
      when: [
        "Send the first recall message when the patient becomes due, during office hours.",
        "Send one follow-up if there is no reply. Stop after that unless the patient responds.",
      ],
    },
    friendly: {
      a: "Hi [Patient First Name]! Time for your checkup at [Practice Name]. Book here: [Booking Link] or call [Phone Number].",
      b: "Hi [Patient First Name]! It's [Practice Name]. You're due for your next checkup and cleaning. Reply BOOK or call [Phone Number] and we'll find a time that works for you.",
      c: "Hi [Patient First Name]! Your next visit at [Practice Name] is coming due. We have openings on [Day 1] and [Day 2]. Reply with the day you prefer!",
      followup: "Hi [Patient First Name]! A friendly reminder from [Practice Name]: it's time for your next visit. Book anytime: [Booking Link].",
      followupLabel: "Follow-up if there is no reply after [7] days",
      when: [
        "Send the first recall message when the patient becomes due, during office hours.",
        "Send one follow-up if there is no reply. Stop after that unless the patient responds.",
      ],
    },
    concise: {
      a: "Hi [Patient First Name], you're due for a checkup at [Practice Name]. Book: [Booking Link] or call [Phone Number].",
      b: "Hi [Patient First Name], [Practice Name] here. You're due for your next visit. Reply BOOK or call [Phone Number].",
      c: "[Patient First Name], you're due at [Practice Name]. Openings: [Day 1] or [Day 2]. Reply with the day you prefer.",
      followup: "Hi [Patient First Name], reminder from [Practice Name]: you're due for your next visit. Book: [Booking Link].",
      followupLabel: "Follow-up if there is no reply after [7] days",
      when: [
        "Send the first recall message when the patient becomes due, during office hours.",
        "Send one follow-up if there is no reply. Stop after that unless the patient responds.",
      ],
    },
  },
  no_show: {
    warm: {
      a: "Hi [Patient First Name], we missed you at [Practice Name] today and hope all is well. Call [Phone Number] when ready to reschedule.",
      b: "Hi [Patient First Name], we missed you at [Practice Name] today and hope everything is okay. Reply RESCHEDULE and we'll find a new time that works for you.",
      c: "Hi [Patient First Name], we missed you at [Practice Name] today. We have openings on [Day 1] and [Day 2]. Reply with the day you prefer, or book at [Booking Link].",
      followup: "Hi [Patient First Name], just checking in from [Practice Name]. Whenever you're ready to reschedule, book here: [Booking Link] or call [Phone Number].",
      followupLabel: "Follow-up if there is no reply after [2 to 3] days",
      when: [
        "Send the first message on the day of the missed visit, during office hours.",
        "Send one follow-up after 2 to 3 days if there is no reply. Stop after that unless the patient responds.",
      ],
    },
    professional: {
      a: "Hello [Patient First Name], we missed you at [Practice Name] today and hope all is well. Please call [Phone Number] to reschedule.",
      b: "Hello [Patient First Name], we missed you at your appointment at [Practice Name] today. Reply RESCHEDULE and we will arrange a new time.",
      c: "Hello [Patient First Name], we missed you at [Practice Name] today. We have openings on [Day 1] and [Day 2]. Please reply with the day you prefer.",
      followup: "Hello [Patient First Name], this is [Practice Name] following up on your missed appointment. To reschedule, visit [Booking Link] or call [Phone Number].",
      followupLabel: "Follow-up if there is no reply after [2 to 3] days",
      when: [
        "Send the first message on the day of the missed visit, during office hours.",
        "Send one follow-up after 2 to 3 days if there is no reply. Stop after that unless the patient responds.",
      ],
    },
    friendly: {
      a: "Hi [Patient First Name]! We missed you at [Practice Name] today and hope all is well. Call [Phone Number] to pick a new time.",
      b: "Hi [Patient First Name]! We missed you at [Practice Name] today. Reply RESCHEDULE and we'll find a new time that works for you!",
      c: "Hi [Patient First Name]! We missed you at [Practice Name] today. We have openings on [Day 1] and [Day 2]. Reply with the day you prefer!",
      followup: "Hi [Patient First Name]! Checking in from [Practice Name]. Ready to pick a new time? Book here: [Booking Link] or call [Phone Number].",
      followupLabel: "Follow-up if there is no reply after [2 to 3] days",
      when: [
        "Send the first message on the day of the missed visit, during office hours.",
        "Send one follow-up after 2 to 3 days if there is no reply. Stop after that unless the patient responds.",
      ],
    },
    concise: {
      a: "Hi [Patient First Name], we missed you at [Practice Name] today. Hope all is well. Call [Phone Number] to reschedule.",
      b: "Hi [Patient First Name], we missed you at [Practice Name] today. Reply RESCHEDULE to pick a new time.",
      c: "Hi [Patient First Name], we missed you at [Practice Name]. Openings: [Day 1] or [Day 2]. Reply with the day you prefer.",
      followup: "Hi [Patient First Name], following up from [Practice Name]. Ready to reschedule? Book: [Booking Link].",
      followupLabel: "Follow-up if there is no reply after [2 to 3] days",
      when: [
        "Send the first message on the day of the missed visit, during office hours.",
        "Send one follow-up after 2 to 3 days if there is no reply. Stop after that unless the patient responds.",
      ],
    },
  },
  reactivation: {
    warm: {
      a: "Hi [Patient First Name], it's been a while since your last visit to [Practice Name]. We'd love to see you. Call [Phone Number].",
      b: "Hi [Patient First Name], it's been a while! [Practice Name] would love to welcome you back. Booking online is easy: [Booking Link], or call [Phone Number].",
      c: "Hi [Patient First Name], it's been a while since we saw you at [Practice Name]. We have openings on [Day 1] and [Day 2]. Reply with the day you prefer.",
      followup: "Hi [Patient First Name], a friendly note from [Practice Name]: we'd love to welcome you back whenever you're ready. Book anytime: [Booking Link].",
      followupLabel: "Follow-up if there is no reply after [7 to 14] days",
      when: [
        "Send the first message when the patient is well past due, during office hours.",
        "Send one follow-up after 7 to 14 days if there is no reply. Stop after that unless the patient responds.",
      ],
    },
    professional: {
      a: "Hello [Patient First Name], it has been a while since your last visit to [Practice Name]. Please call [Phone Number] to schedule.",
      b: "Hello [Patient First Name], this is [Practice Name]. It has been a while since your last visit. You can book online at [Booking Link] or call [Phone Number].",
      c: "Hello [Patient First Name], it has been a while since your last visit to [Practice Name]. We have openings on [Day 1] and [Day 2]. Please reply with the day you prefer.",
      followup: "Hello [Patient First Name], this is [Practice Name] following up. We would be glad to welcome you back. Schedule online: [Booking Link].",
      followupLabel: "Follow-up if there is no reply after [7 to 14] days",
      when: [
        "Send the first message when the patient is well past due, during office hours.",
        "Send one follow-up after 7 to 14 days if there is no reply. Stop after that unless the patient responds.",
      ],
    },
    friendly: {
      a: "Hi [Patient First Name]! It's been a while since we saw you at [Practice Name]. We'd love to see you again! Call [Phone Number].",
      b: "Hi [Patient First Name]! It's been a while! We'd love to welcome you back to [Practice Name]. Booking online is quick and easy: [Booking Link].",
      c: "Hi [Patient First Name]! It's been a while! We have openings at [Practice Name] on [Day 1] and [Day 2]. Reply with the day you prefer!",
      followup: "Hi [Patient First Name]! Just checking in from [Practice Name]. We'd love to see you again! Book anytime: [Booking Link].",
      followupLabel: "Follow-up if there is no reply after [7 to 14] days",
      when: [
        "Send the first message when the patient is well past due, during office hours.",
        "Send one follow-up after 7 to 14 days if there is no reply. Stop after that unless the patient responds.",
      ],
    },
    concise: {
      a: "Hi [Patient First Name], it's been a while since your last visit to [Practice Name]. Call [Phone Number] to schedule.",
      b: "Hi [Patient First Name], it's been a while. Book your return to [Practice Name] online: [Booking Link].",
      c: "Hi [Patient First Name], it's been a while. [Practice Name] openings: [Day 1] or [Day 2]. Reply with the day you prefer.",
      followup: "Hi [Patient First Name], following up from [Practice Name]. Ready to come back? Book: [Booking Link].",
      followupLabel: "Follow-up if there is no reply after [7 to 14] days",
      when: [
        "Send the first message when the patient is well past due, during office hours.",
        "Send one follow-up after 7 to 14 days if there is no reply. Stop after that unless the patient responds.",
      ],
    },
  },
  review_request: {
    warm: {
      a: "Hi [Patient First Name], thank you for visiting [Practice Name]! A quick review helps others find us: [Google Review Link].",
      b: "Hi [Patient First Name], thank you for visiting [Practice Name]. If you have 30 seconds, we'd be grateful for a quick review: [Google Review Link].",
      c: "Hi [Patient First Name], thank you for visiting [Practice Name]! How was your visit? Reply with any feedback, or leave a review here: [Google Review Link].",
      followup: "Hi [Patient First Name], thank you again for visiting [Practice Name]. If you'd like to share your experience, here is the link: [Google Review Link].",
      followupLabel: "Follow-up if there is no reply after [3] days",
      when: [
        "Send the review request after the visit, during office hours.",
        "Send the request to every patient the same way. Never ask only patients expected to leave a positive review, and never offer anything in exchange for a review.",
        "Send at most one follow-up if there is no reply.",
      ],
    },
    professional: {
      a: "Hello [Patient First Name], thank you for visiting [Practice Name]. If you have a moment, we welcome your review: [Google Review Link].",
      b: "Hello [Patient First Name], thank you for choosing [Practice Name]. If you have 30 seconds, we would appreciate your review: [Google Review Link].",
      c: "Hello [Patient First Name], thank you for visiting [Practice Name]. Reply with any feedback about your visit, or leave a review: [Google Review Link].",
      followup: "Hello [Patient First Name], thank you again for visiting [Practice Name]. If you wish to share your experience, the link is here: [Google Review Link].",
      followupLabel: "Follow-up if there is no reply after [3] days",
      when: [
        "Send the review request after the visit, during office hours.",
        "Send the request to every patient the same way. Never ask only patients expected to leave a positive review, and never offer anything in exchange for a review.",
        "Send at most one follow-up if there is no reply.",
      ],
    },
    friendly: {
      a: "Hi [Patient First Name]! Thanks for visiting [Practice Name]! A quick review helps others find us: [Google Review Link].",
      b: "Hi [Patient First Name]! Thanks for visiting [Practice Name]! Got 30 seconds? We'd love a quick review: [Google Review Link].",
      c: "Hi [Patient First Name]! Thanks for visiting [Practice Name]! How did it go? Reply with any feedback, or leave a review: [Google Review Link].",
      followup: "Hi [Patient First Name]! Thanks again for visiting [Practice Name]! Want to share your experience? Here's the link: [Google Review Link].",
      followupLabel: "Follow-up if there is no reply after [3] days",
      when: [
        "Send the review request after the visit, during office hours.",
        "Send the request to every patient the same way. Never ask only patients expected to leave a positive review, and never offer anything in exchange for a review.",
        "Send at most one follow-up if there is no reply.",
      ],
    },
    concise: {
      a: "Hi [Patient First Name], thanks for visiting [Practice Name]. A quick review helps others find us: [Google Review Link].",
      b: "Hi [Patient First Name], thanks for visiting [Practice Name]. 30 seconds for a quick review? [Google Review Link].",
      c: "Hi [Patient First Name], thanks for visiting [Practice Name]. Reply with feedback, or review us: [Google Review Link].",
      followup: "Hi [Patient First Name], thanks again from [Practice Name]. Review link: [Google Review Link].",
      followupLabel: "Follow-up if there is no reply after [3] days",
      when: [
        "Send the review request after the visit, during office hours.",
        "Send the request to every patient the same way. Never ask only patients expected to leave a positive review, and never offer anything in exchange for a review.",
        "Send at most one follow-up if there is no reply.",
      ],
    },
  },
  appointment_reminder: {
    warm: {
      a: "Hi [Patient First Name], reminder: your visit at [Practice Name] is [Appointment Date] at [Appointment Time]. Reply C to confirm.",
      b: "Hi [Patient First Name], we're looking forward to seeing you at [Practice Name] on [Appointment Date] at [Appointment Time]. We're located at [Practice Address]. Reply C to confirm.",
      c: "Hi [Patient First Name], a reminder from [Practice Name]: your visit is tomorrow, [Appointment Date] at [Appointment Time]. Reply C to confirm or call [Phone Number].",
      followup: "Hi [Patient First Name], a reminder from [Practice Name] about your visit today at [Appointment Time]. Reply C to confirm or call [Phone Number].",
      followupLabel: "Follow-up on the morning of the visit if not confirmed",
      when: [
        "Send the first reminder a few days before the visit, during office hours.",
        "Send the day-before reminder the day before the visit.",
        "Send one follow-up on the morning of the visit if the appointment is not confirmed.",
      ],
    },
    professional: {
      a: "Hello [Patient First Name], reminder: your appointment at [Practice Name] is [Appointment Date], [Appointment Time]. Reply C to confirm.",
      b: "Hello [Patient First Name], this is a reminder of your appointment at [Practice Name] on [Appointment Date] at [Appointment Time]. Our office is located at [Practice Address]. Reply C to confirm.",
      c: "Hello [Patient First Name], this is a reminder from [Practice Name] that your appointment is tomorrow, [Appointment Date] at [Appointment Time]. Reply C to confirm.",
      followup: "Hello [Patient First Name], this is a reminder from [Practice Name] of your appointment today at [Appointment Time]. Reply C to confirm or call [Phone Number].",
      followupLabel: "Follow-up on the morning of the visit if not confirmed",
      when: [
        "Send the first reminder a few days before the visit, during office hours.",
        "Send the day-before reminder the day before the visit.",
        "Send one follow-up on the morning of the visit if the appointment is not confirmed.",
      ],
    },
    friendly: {
      a: "Hi [Patient First Name]! Reminder: we'll see you at [Practice Name] on [Appointment Date] at [Appointment Time]. Reply C to confirm!",
      b: "Hi [Patient First Name]! We're looking forward to seeing you at [Practice Name] on [Appointment Date] at [Appointment Time]. You'll find us at [Practice Address]. Reply C to confirm!",
      c: "Hi [Patient First Name]! See you tomorrow at [Practice Name], [Appointment Date] at [Appointment Time]. Reply C to confirm!",
      followup: "Hi [Patient First Name]! See you today at [Practice Name] at [Appointment Time]. Reply C to confirm or call [Phone Number].",
      followupLabel: "Follow-up on the morning of the visit if not confirmed",
      when: [
        "Send the first reminder a few days before the visit, during office hours.",
        "Send the day-before reminder the day before the visit.",
        "Send one follow-up on the morning of the visit if the appointment is not confirmed.",
      ],
    },
    concise: {
      a: "Hi [Patient First Name], reminder: [Practice Name] on [Appointment Date] at [Appointment Time]. Reply C to confirm.",
      b: "Hi [Patient First Name], reminder: [Appointment Date] at [Appointment Time] at [Practice Name], [Practice Address]. Reply C to confirm.",
      c: "Hi [Patient First Name], reminder: your visit at [Practice Name] is tomorrow at [Appointment Time]. Reply C to confirm.",
      followup: "Hi [Patient First Name], reminder: your visit at [Practice Name] is today at [Appointment Time]. Reply C to confirm.",
      followupLabel: "Follow-up on the morning of the visit if not confirmed",
      when: [
        "Send the first reminder a few days before the visit, during office hours.",
        "Send the day-before reminder the day before the visit.",
        "Send one follow-up on the morning of the visit if the appointment is not confirmed.",
      ],
    },
  },
};

interface EmailVariant {
  subjects: [string, string];
  preview: string;
  body: string[];
}

const EMAIL_TOPIC: Record<string, { noun: string; followupDays: string; when: string[] }> = {
  recall: { noun: "recall", followupDays: "[7] days", when: SMS.recall.warm.when },
  no_show: { noun: "missed visit", followupDays: "[2 to 3] days", when: SMS.no_show.warm.when },
  reactivation: { noun: "return visit", followupDays: "[7 to 14] days", when: SMS.reactivation.warm.when },
  review_request: { noun: "review", followupDays: "[3] days", when: SMS.review_request.warm.when },
  appointment_reminder: { noun: "appointment", followupDays: "the morning of the visit", when: SMS.appointment_reminder.warm.when },
};

function greetingFor(tone: Tone): string {
  return tone === "professional" ? "Hello [Patient First Name]," : "Hi [Patient First Name],";
}

function emailVariants(type: string, tone: Tone): { standard: EmailVariant; short: EmailVariant; followup: string[] } {
  const g = greetingFor(tone);
  const sign = tone === "professional" ? "Sincerely," : tone === "concise" ? "Thank you," : "Warm regards,";
  const warmLine = tone === "friendly" ? " We hope to see you soon!" : "";
  const bodies: Record<string, { standard: EmailVariant; short: EmailVariant; followup: string[] }> = {
    recall: {
      standard: {
        subjects: ["Time for your routine visit at [Practice Name]", "Your next checkup at [Practice Name] is due"],
        preview: "Book your next visit online or call our front desk.",
        body: [g, "", "It is time for your routine dental checkup and cleaning at [Practice Name]. Keeping up with regular visits helps keep your smile healthy." + warmLine, "", "Reserve your next visit online anytime: [Booking Link]", "Or call our front desk at [Phone Number] and we will be happy to find a time that fits your schedule.", "", sign, "The [Practice Name] Team"],
      },
      short: {
        subjects: ["You're due for a checkup", "Time for your next visit"],
        preview: "Pick a time that works for you.",
        body: [g, "", "You are due for your next visit at [Practice Name]. Book here: [Booking Link] or call [Phone Number].", "", sign, "The [Practice Name] Team"],
      },
      followup: [g, "", "Just a friendly reminder from [Practice Name] that it is time for your next visit. Book anytime: [Booking Link].", "", sign, "The [Practice Name] Team"],
    },
    no_show: {
      standard: {
        subjects: ["We missed you today at [Practice Name]", "Let's find a new time for your visit"],
        preview: "We hope all is well. Pick a new time whenever you are ready.",
        body: [g, "", "We missed seeing you at [Practice Name] today and hope all is well. We know schedules can change unexpectedly.", "", "Whenever you are ready, you can choose a new appointment time here: [Booking Link], or call our office at [Phone Number].", "", sign, "The [Practice Name] Team"],
      },
      short: {
        subjects: ["We missed you today", "Ready to reschedule?"],
        preview: "Choose a new time whenever you are ready.",
        body: [g, "", "We missed you at [Practice Name] today and hope all is well. Reschedule here: [Booking Link] or call [Phone Number].", "", sign, "The [Practice Name] Team"],
      },
      followup: [g, "", "Just checking in from [Practice Name]. Whenever you are ready to reschedule, book here: [Booking Link] or call [Phone Number].", "", sign, "The [Practice Name] Team"],
    },
    reactivation: {
      standard: {
        subjects: ["We would love to welcome you back to [Practice Name]", "It's been a while, [Patient First Name]"],
        preview: "Booking your next visit online is quick and easy.",
        body: [g, "", "It has been a while since we last saw you at [Practice Name], and we would love to welcome you back." + warmLine, "", "Routine checkups are quick and easy to schedule. Pick a time that works for you online at [Booking Link], or call our team at [Phone Number].", "", sign, "The [Practice Name] Team"],
      },
      short: {
        subjects: ["We'd love to see you again", "It's been a while"],
        preview: "Book online anytime.",
        body: [g, "", "It has been a while since your last visit to [Practice Name]. Book online: [Booking Link] or call [Phone Number].", "", sign, "The [Practice Name] Team"],
      },
      followup: [g, "", "A friendly note from [Practice Name]: we would love to welcome you back whenever you are ready. Book anytime: [Booking Link].", "", sign, "The [Practice Name] Team"],
    },
    review_request: {
      standard: {
        subjects: ["Thank you for visiting [Practice Name]", "How was your visit to [Practice Name]?"],
        preview: "If you have a moment, we would appreciate your feedback.",
        body: [g, "", "Thank you for trusting [Practice Name] with your care. Feedback from patients like you helps our team keep improving and helps neighbors find a dental office they can feel comfortable with.", "", "If you have 30 seconds, we would truly appreciate a quick review: [Google Review Link]", "", "Thank you again,", "The [Practice Name] Team"],
      },
      short: {
        subjects: ["Thank you for visiting", "A quick favor"],
        preview: "A quick review helps others find us.",
        body: [g, "", "Thank you for visiting [Practice Name]. If you have 30 seconds, a quick review helps others find us: [Google Review Link]", "", "Thank you,", "The [Practice Name] Team"],
      },
      followup: [g, "", "Thank you again for visiting [Practice Name]. If you would like to share your experience, here is the link: [Google Review Link]", "", "Thank you,", "The [Practice Name] Team"],
    },
    appointment_reminder: {
      standard: {
        subjects: ["Upcoming appointment reminder from [Practice Name]", "Your visit to [Practice Name] is coming up"],
        preview: "Reply or call us if you need to change your time.",
        body: [g, "", "This is a friendly reminder of your upcoming visit at [Practice Name] on [Appointment Date] at [Appointment Time].", "", "Location: [Practice Address]", "Need to adjust your time? Call us at [Phone Number] or use [Booking Link].", "", sign, "The [Practice Name] Team"],
      },
      short: {
        subjects: ["Appointment reminder", "See you on [Appointment Date]"],
        preview: "Your upcoming visit details.",
        body: [g, "", "Reminder: your visit at [Practice Name] is on [Appointment Date] at [Appointment Time]. Call [Phone Number] if you need to reschedule.", "", sign, "The [Practice Name] Team"],
      },
      followup: [g, "", "A reminder from [Practice Name] about your visit today at [Appointment Time]. Location: [Practice Address]. Call [Phone Number] if you need to reach us.", "", sign, "The [Practice Name] Team"],
    },
  };
  return bodies[type];
}

function placeholdersIn(text: string): string[] {
  return [...new Set([...text.matchAll(/\[[^\]\n]+\]/g)].map((m) => m[0]))];
}

export function renderMessages(type: string, channel: string, tone: string): string {
  const t = (["warm", "professional", "friendly", "concise"].includes(tone) ? tone : "warm") as Tone;
  const out: string[] = ["Dental Patient Message Templates (" + type + ", " + channel.toUpperCase() + ", " + t + " tone)", ""];
  let all = "";
  if (channel === "email") {
    const v = emailVariants(type, t);
    const topic = EMAIL_TOPIC[type];
    const block = (label: string, e: EmailVariant) => [
      label,
      "Subject option 1: " + e.subjects[0],
      "Subject option 2: " + e.subjects[1],
      "Preview text: " + e.preview,
      "",
      ...e.body,
    ];
    out.push(...block("Variant A, standard", v.standard), "", ...block("Variant B, short", v.short), "");
    out.push("Follow-up if there is no reply after " + topic.followupDays, ...v.followup, "");
    out.push("When to send", ...topic.when.map((w) => "- " + w), "");
    all = [...v.standard.body, ...v.short.body, ...v.followup, ...v.standard.subjects, ...v.short.subjects].join("\n");
  } else {
    const s = SMS[type][t];
    const a = s.a + STOP;
    const b = s.b + STOP;
    const c = s.c + STOP;
    const f = s.followup + STOP;
    out.push(
      "Variant A, short (" + a.length + " characters)",
      a,
      "",
      "Variant B, warm (" + b.length + " characters)",
      b,
      "",
      "Variant C, two options (" + c.length + " characters)",
      c,
      "",
      s.followupLabel,
      f,
      "",
      "When to send",
      ...s.when.map((w) => "- " + w),
      "- Character counts are as written with placeholders. Real names and links change the length, and messages over 160 characters may be sent as two segments.",
      ""
    );
    all = [a, b, c, f].join("\n");
  }
  out.push("Placeholders: " + placeholdersIn(all).join(", ") + ". Replace them inside your messaging system.");
  out.push("");
  out.push("Privacy note: Keep messages free of clinical diagnoses or specific procedures, and replace placeholders inside your HIPAA-compliant practice messaging system.");
  out.push("");
  out.push("Aron automates two-way patient texting, reminders, recall, and review requests: https://getaron.ai/features/two-way-texting-for-dentists");
  return out.join("\n");
}
