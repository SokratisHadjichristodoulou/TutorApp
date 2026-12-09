/**
 * The app writes the message; the tutor sends it from their own WhatsApp or email.
 * Nothing here sends anything by itself.
 */
const TITLE = /^(dr|prof|mr|mrs|ms|miss|mx|sr|sra|srta|herr|frau|mme|mlle)\.?$/i;

/**
 * The name to greet someone by: the first word that is a word. "Dr. Okafor" is kept whole
 * ("Hi Dr.," helps nobody), and a leading emoji or symbol is skipped ("🦊 Fox" is Fox).
 */
export function firstName(name: string | null | undefined): string {
  const words = (name ?? "").trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "";
  if (TITLE.test(words[0]) && words.length > 1) return words.join(" ");
  return words.find((word) => /[\p{L}\p{N}]/u.test(word)) ?? words[0];
}

function greeting(parentName: string | null | undefined): string {
  const first = firstName(parentName);
  return first ? `Hi ${first},` : "Hi,";
}

/** "Alex", "Alex and Mila", "Alex, Mila and Noa": first names, the way a person would say them. */
export function firstNames(names: string[]): string {
  const firsts = names.map((n) => firstName(n)).filter(Boolean);
  if (firsts.length <= 1) return firsts[0] ?? "";
  return `${firsts.slice(0, -1).join(", ")} and ${firsts[firsts.length - 1]}`;
}

/** Invites the parent to their page: payments and the lesson record of their children. */
export function inviteMessage(input: {
  parentName?: string | null;
  studentNames: string[];
  tutorName: string;
  url: string;
}): string {
  return [
    greeting(input.parentName),
    "",
    `Here is your page for ${firstNames(input.studentNames)}'s lessons. It shows what we covered, the lessons coming up, and what has been paid and what is due:`,
    input.url,
    "",
    "Open it and create a free parent account, or sign in if you already have one from another tutor. The page then opens only for you.",
    "",
    input.tutorName,
  ].join("\n");
}

/** Invites the student to their own page: materials and homework, and a place to send work. */
export function studentInviteMessage(input: {
  studentName: string;
  tutorName: string;
  url: string;
}): string {
  return [
    `Hi ${firstName(input.studentName)},`,
    "",
    "Here is your page for our lessons. You'll find the worksheets, notes and links I share, your homework, and a button to send me your work:",
    input.url,
    "",
    "Open it and create a free student account, or sign in if you already have one. The page then opens only for you.",
    "",
    input.tutorName,
  ].join("\n");
}

export function lessonMessage(input: {
  parentName?: string | null;
  studentName: string;
  tutorName: string;
  dateLabel: string;
  summary?: string | null;
  homework?: string | null;
  url: string;
}): string {
  const lines = [greeting(input.parentName), ""];
  lines.push(
    input.summary?.trim()
      ? `${firstName(input.studentName)}'s lesson on ${input.dateLabel}: ${input.summary.trim()}`
      : `A note on ${firstName(input.studentName)}'s lesson on ${input.dateLabel}.`,
  );
  if (input.homework?.trim()) lines.push("", `Homework: ${input.homework.trim()}`);
  lines.push("", `Everything is on the lesson page: ${input.url}`, "", input.tutorName);
  return lines.join("\n");
}

/** "2 lessons", "1 month", "1 month and 2 lessons": what an amount owed is for. Empty for neither. */
export function owedFor(lessons: number, months = 0): string {
  const parts = [
    months > 0 ? `${months} ${months === 1 ? "month" : "months"}` : null,
    lessons > 0 ? `${lessons} ${lessons === 1 ? "lesson" : "lessons"}` : null,
  ].filter(Boolean);
  return parts.join(" and ");
}

/**
 * For the group's own chat: when the next lesson is and the link to join it. One message reaches
 * every student, instead of one each. Each student's page shows the same Join button.
 */
export function groupLessonMessage(input: {
  groupName: string;
  tutorName: string;
  dateLabel: string;
  time: string;
  topic?: string | null;
  meetingUrl?: string | null;
}): string {
  const lines = ["Hi everyone,", "", `Our next ${input.groupName} lesson is on ${input.dateLabel} at ${input.time}.`];
  if (input.topic?.trim()) lines.push(`We'll cover: ${input.topic.trim()}`);
  if (input.meetingUrl) lines.push("", `Join here: ${input.meetingUrl}`);
  lines.push("", "The Join button is on your own lesson page too.", "", input.tutorName);
  return lines.join("\n");
}

/** For the group's own chat after a lesson: what was covered and the homework. */
export function groupSummaryMessage(input: {
  groupName: string;
  tutorName: string;
  dateLabel: string;
  summary?: string | null;
  homework?: string | null;
}): string {
  const lines = ["Hi everyone,", ""];
  lines.push(
    input.summary?.trim()
      ? `In ${input.groupName} on ${input.dateLabel}: ${input.summary.trim()}`
      : `A note on our ${input.groupName} lesson on ${input.dateLabel}.`,
  );
  if (input.homework?.trim()) lines.push("", `Homework: ${input.homework.trim()}`);
  lines.push("", "It's on your own lesson page too.", "", input.tutorName);
  return lines.join("\n");
}

export function reminderMessage(input: {
  parentName?: string | null;
  studentNames: string[];
  tutorName: string;
  amount: string;
  unpaidLessons: number;
  unpaidMonths?: number;
  paymentNote?: string | null;
  url: string;
}): string {
  const what = owedFor(input.unpaidLessons, input.unpaidMonths);
  const forWhat = what ? ` for ${what}` : "";
  const lines = [
    greeting(input.parentName),
    "",
    `A quick reminder that ${input.amount} is outstanding${forWhat} with ${firstNames(input.studentNames)}.`,
  ];
  if (input.paymentNote?.trim()) lines.push("", input.paymentNote.trim());
  lines.push("", `The full statement is here: ${input.url}`, "", `Thank you, ${input.tutorName}`);
  return lines.join("\n");
}

/** A first reply to a request sent from the tutor's public page. The tutor finishes it. */
export function enquiryReplyMessage(input: {
  fromName: string;
  courseTitle?: string | null;
  tutorName: string;
}): string {
  return [
    greeting(input.fromName),
    "",
    input.courseTitle
      ? `Thank you for your message about ${input.courseTitle}.`
      : "Thank you for your message.",
    "",
    "",
    input.tutorName,
  ].join("\n");
}

/** A short, kind no to a request. */
export function enquiryDeclineMessage(input: { fromName: string; tutorName: string }): string {
  return [
    greeting(input.fromName),
    "",
    "Thank you for getting in touch. I'm sorry, I can't take on new students at the moment. I hope you find the right tutor soon.",
    "",
    input.tutorName,
  ].join("\n");
}

export function whatsappUrl(phone: string | null | undefined, text: string): string {
  const digits = (phone ?? "").replace(/[^\d]/g, "");
  const base = digits.length >= 7 ? `https://wa.me/${digits}` : "https://wa.me/";
  return `${base}?text=${encodeURIComponent(text)}`;
}

export function mailtoUrl(email: string | null | undefined, subject: string, body: string): string {
  return `mailto:${encodeURIComponent(email ?? "")}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
