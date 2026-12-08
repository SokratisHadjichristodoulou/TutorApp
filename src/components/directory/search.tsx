"use client";

import { ChevronRight, Search } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import Link from "@/components/link";
import { Button, buttonClass } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/layout";
import { controlClass, Select } from "@/components/ui/field";
import {
  findTutors,
  readSearch,
  searchHref,
  type PublicTutor,
  type TutorResults,
  type TutorSearch,
} from "@/lib/data/find";
import { LANGUAGES } from "@/lib/directory";
import { courseFacts, whereWords } from "./facts";
import { Portrait } from "./portrait";

/** The search field at the head of /find. The address holds the search, so it can be shared and Back works. */
export function SearchBox() {
  const params = useSearchParams();
  // Remounted when the address changes, so the field always shows the search on screen.
  return <SearchField key={params.toString()} search={readSearch(params)} />;
}

function SearchField({ search }: { search: TutorSearch }) {
  const router = useRouter();
  const [query, setQuery] = useState(search.query);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    router.push(searchHref({ ...search, query }));
  }

  return (
    <form role="search" onSubmit={onSubmit} className="mt-5 flex gap-2">
      <label htmlFor="find-q" className="sr-only">
        What do you want to learn?
      </label>
      <div className="relative min-w-0 flex-1">
        <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-ink-2" />
        <input
          id="find-q"
          name="q"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          maxLength={120}
          autoComplete="off"
          enterKeyHint="search"
          placeholder="Maths, IB Physics, French conversation"
          className={`${controlClass} h-14 rounded-[14px] border-transparent pl-11 text-lead shadow-card hover:border-transparent`}
        />
      </div>
      <Button type="submit" size="lg" className="h-14 rounded-[14px] px-6">
        Search
      </Button>
    </form>
  );
}

/** Online, in person and where, and the language of the lessons. A change searches again at once. */
export function SearchFilters() {
  const params = useSearchParams();
  return <FilterFields key={params.toString()} search={readSearch(params)} />;
}

function FilterFields({ search }: { search: TutorSearch }) {
  const router = useRouter();
  const [city, setCity] = useState(search.city);
  const go = (next: TutorSearch) => router.push(searchHref(next));
  // Each filter is a soft chip: the box, its word and the fill are one target.
  const tick =
    "flex min-h-11 cursor-pointer items-center gap-2.5 rounded-control bg-sunken pr-3.5 pl-3 font-semibold select-none transition-[background-color] duration-150 ease-out hover:bg-sunken-2 has-[:checked]:bg-done-soft has-[:focus-visible]:transition-none sm:min-h-10";

  return (
    <form
      aria-label="Narrow the search"
      onSubmit={(event) => {
        event.preventDefault();
        go({ ...search, city });
      }}
      className="flex flex-wrap items-center gap-2"
    >
      <label className={tick}>
        <input
          type="checkbox"
          checked={search.online}
          onChange={(event) => go({ ...search, online: event.target.checked })}
          className="size-[18px] shrink-0 cursor-pointer accent-primary"
        />
        Online
      </label>
      <label className={tick}>
        <input
          type="checkbox"
          checked={search.inPerson}
          onChange={(event) => go({ ...search, inPerson: event.target.checked })}
          className="size-[18px] shrink-0 cursor-pointer accent-primary"
        />
        In person
      </label>
      {search.inPerson ? (
        <div className="flex min-w-0 flex-1 basis-56 items-center gap-2">
          <label htmlFor="find-city" className="sr-only">
            Town or area
          </label>
          <input
            id="find-city"
            value={city}
            onChange={(event) => setCity(event.target.value)}
            onBlur={() => {
              if (city.trim() !== search.city) go({ ...search, city });
            }}
            maxLength={80}
            autoComplete="off"
            enterKeyHint="search"
            placeholder="Town or area"
            className={`${controlClass} h-11 sm:h-10`}
          />
        </div>
      ) : null}
      <div className="w-full sm:ml-auto sm:w-52">
        <label htmlFor="find-lang" className="sr-only">
          Language of the lessons
        </label>
        <Select
          id="find-lang"
          value={search.language}
          onChange={(event) => go({ ...search, language: event.target.value })}
          className="border-transparent !bg-sunken font-semibold hover:border-transparent hover:!bg-sunken-2"
        >
          <option value="">Any language</option>
          {LANGUAGES.map((language) => (
            <option key={language} value={language}>
              Taught in {language}
            </option>
          ))}
        </Select>
      </div>
    </form>
  );
}

function TutorRow({ tutor }: { tutor: PublicTutor }) {
  // The courses the search found come first; three at most, so every row stays a glance.
  const courses = [...tutor.courses].sort((a, b) => Number(b.match) - Number(a.match));
  const shown = courses.slice(0, 3);
  const rest = courses.length - shown.length;
  return (
    <li className="sep [--sep-inset:4.75rem] sm:[--sep-inset-sm:5.25rem]">
      {/* A plain link: every /t/<name> is the same static page, opened as a document. */}
      <a
        href={`/t/${tutor.slug}`}
        className="flex items-start gap-3 px-4 py-4 transition-[background-color] duration-150 ease-out hover:bg-sunken active:bg-sunken sm:gap-4 sm:px-5"
      >
        <Portrait name={tutor.name} photo={tutor.photo} />
        <span className="min-w-0 flex-1">
          <span dir="auto" className="block text-left font-semibold">
            {tutor.name}
          </span>
          {tutor.headline ? (
            <span dir="auto" className="line-clamp-2 text-left text-ink-2">
              {tutor.headline}
            </span>
          ) : null}
          <span className="mt-2 block">
            {shown.map((course) => (
              <span key={course.id} dir="auto" className="block text-left">
                <span className="font-semibold">{course.title}</span>
                <span className="text-ink-2 tabular-nums"> · {courseFacts(course, tutor.currency)}</span>
              </span>
            ))}
            {rest > 0 ? (
              <span className="block text-ink-2">
                and {rest} more {rest === 1 ? "course" : "courses"}
              </span>
            ) : null}
          </span>
          <span dir="auto" className="mt-2 block text-left text-meta text-ink-2">
            {[whereWords(tutor), tutor.languages.join(", ")].filter(Boolean).join(" · ")}
          </span>
        </span>
        <ChevronRight className="mt-3 size-5 shrink-0 text-ink-3" aria-hidden="true" />
      </a>
    </li>
  );
}

/** The tutors a search found, with "Show more" for the next 20. */
export function Results({ search, first }: { search: TutorSearch; first: TutorResults }) {
  const [found, setFound] = useState({ tutors: first.tutors, more: first.more });
  const [failed, setFailed] = useState(false);
  const [pending, startTransition] = useTransition();
  const searching = search.query.trim() !== "";
  const narrowed = search.online || search.inPerson || search.language !== "";

  function showMore() {
    setFailed(false);
    startTransition(async () => {
      try {
        const next = await findTutors(search, found.tutors.length);
        setFound((now) => ({ tutors: [...now.tutors, ...next.tutors], more: next.more }));
      } catch {
        setFailed(true);
      }
    });
  }

  const count = `${found.tutors.length}${found.more ? " or more" : ""} ${found.tutors.length === 1 && !found.more ? "tutor" : "tutors"}`;
  return (
    <>
      {!searching && first.subjects.length > 0 ? (
        <nav aria-label="Popular subjects" className="flex flex-wrap gap-2">
          {first.subjects.map((subject) => (
            <Link
              key={subject}
              href={searchHref({ ...search, query: subject })}
              className={buttonClass({ variant: "secondary", size: "sm" })}
            >
              {subject}
            </Link>
          ))}
        </nav>
      ) : null}

      <section aria-labelledby="results-heading">
        <h2 id="results-heading" aria-live="polite" className="mb-2 text-lead font-[650]">
          {found.tutors.length === 0
            ? searching || narrowed
              ? "No tutors found"
              : "No tutors listed yet"
            : searching
              ? `${count} for “${search.query.trim()}”`
              : narrowed
                ? count
                : "Listed most recently"}
        </h2>
        {found.tutors.length === 0 ? (
          <div className="card">
            <EmptyState
              title={
                searching
                  ? `Nobody lists “${search.query.trim()}” yet`
                  : narrowed
                    ? "No tutor matches those choices yet"
                    : "Nobody has published a profile yet"
              }
              action={
                searching || narrowed ? (
                  <Link href="/find" className={buttonClass({ variant: "secondary" })}>
                    See every tutor
                  </Link>
                ) : undefined
              }
            >
              {searching
                ? "Check the spelling, or try the subject on its own, like Maths or French."
                : narrowed
                  ? "Try with fewer choices ticked."
                  : "Tutors appear here as soon as they publish their courses."}
            </EmptyState>
          </div>
        ) : (
          <ul className="card overflow-clip py-1">
            {found.tutors.map((tutor) => (
              <TutorRow key={tutor.slug} tutor={tutor} />
            ))}
          </ul>
        )}
        {failed ? (
          <p role="alert" className="mt-3 text-due">
            Could not load more. Check your connection and try again.
          </p>
        ) : null}
        {found.more ? (
          <Button variant="secondary" className="mt-4 w-full sm:w-auto" loading={pending} onClick={showMore}>
            Show more tutors
          </Button>
        ) : null}
      </section>
    </>
  );
}
