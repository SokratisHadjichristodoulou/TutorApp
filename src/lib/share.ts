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

export function inviteMessage(input: {
  parentName?: string | null;
  studentName: string;
  tutorName: string;
  url: string;
}): string {
  return [
    greeting(input.parentName),
    "",
    `Here is ${firstName(input.studentName)}'s lesson page. It always shows the next lesson, what we covered, homework, shared files and the balance:`,
    input.url,
    "",
    "It's a private link, so there is nothing to sign up for.",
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

export function reminderMessage(input: {
  parentName?: string | null;
  studentName: string;
  tutorName: string;
  amount: string;
  unpaidLessons: number;
  paymentNote?: string | null;
  url: string;
}): string {
  const forWhat =
    input.unpaidLessons > 0
      ? ` for ${input.unpaidLessons} ${input.unpaidLessons === 1 ? "lesson" : "lessons"}`
      : "";
  const lines = [
    greeting(input.parentName),
    "",
    `A quick reminder that ${input.amount} is outstanding${forWhat} with ${firstName(input.studentName)}.`,
  ];
  if (input.paymentNote?.trim()) lines.push("", input.paymentNote.trim());
  lines.push("", `The full statement is here: ${input.url}`, "", `Thank you, ${input.tutorName}`);
  return lines.join("\n");
}

export function whatsappUrl(phone: string | null | undefined, text: string): string {
  const digits = (phone ?? "").replace(/[^\d]/g, "");
  const base = digits.length >= 7 ? `https://wa.me/${digits}` : "https://wa.me/";
  return `${base}?text=${encodeURIComponent(text)}`;
}

export function mailtoUrl(email: string | null | undefined, subject: string, body: string): string {
  return `mailto:${encodeURIComponent(email ?? "")}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
