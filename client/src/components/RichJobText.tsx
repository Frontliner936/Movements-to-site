import React, { type ReactNode } from "react";

const bulletPrefix = /^(?:[-*•▪‣]|\d+[.)])\s+/;
const inlineLinkPattern = /https?:\/\/[^\s<>]+|www\.[^\s<>]+|[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}|\+?\d[\d().\s/-]{5,}\d/giu;

function linkify(text: string, prefix: string, emailHref?: (email: string) => string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const pattern = new RegExp(inlineLinkPattern.source, inlineLinkPattern.flags);
  let cursor = 0;
  let match: RegExpExecArray | null;
  let index = 0;
  while ((match = pattern.exec(text))) {
    let value = match[0];
    let trailing = "";
    while (/[.,;:!?)}\]]$/.test(value)) {
      trailing = value.slice(-1) + trailing;
      value = value.slice(0, -1);
    }
    if (!value) continue;
    if (match.index > cursor) nodes.push(text.slice(cursor, match.index));
    const key = `${prefix}-link-${index++}`;
    if (/^[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}$/u.test(value)) {
      nodes.push(<a key={key} href={emailHref ? emailHref(value) : `mailto:${value}`}>{value}</a>);
    } else if (/^(?:https?:\/\/|www\.)/i.test(value)) {
      const href = value.startsWith("www.") ? `https://${value}` : value;
      nodes.push(<a key={key} href={href} target="_blank" rel="noopener noreferrer">{value}</a>);
    } else {
      const digits = value.replace(/\D/g, "");
      if (digits.length >= 7 && digits.length <= 15) {
        const international = value.trim().startsWith("+");
        nodes.push(<a key={key} href={`tel:${international ? "+" : ""}${digits}`}>{value}</a>);
      } else nodes.push(value);
    }
    if (trailing) nodes.push(trailing);
    cursor = match.index + match[0].length;
  }
  if (cursor < text.length) nodes.push(text.slice(cursor));
  return nodes;
}

type Block =
  | { kind: "paragraph"; lines: string[] }
  | { kind: "list"; ordered: boolean; items: string[] }
  | { kind: "heading"; text: string };

const explicitListPrefix = /^(\d+[.)]|[-*•▪‣])\s+(.+)$/u;
const continuationStart = /^(?:and\b|or\b|but\b|including\b|which\b|that\b|such as\b|to\b|with\b|for\b|of\b|in order to\b|as well as\b|kwa\b|ambapo\b|pamoja na\b|ikiwemo\b|na\b|au\b)/iu;
const subheadingPattern = /^(?:academic(?:\s+and\s+professional)?\s+qualifications?|academic\s+qualification|education(?:,\s*experience\s*&?\s*skills)?|education\s+and\s+experience|experience\s+and\s+skills|technical(?:\s*&| and)?\s*(?:software\s*)?skills|software\s+skills|professional\s+qualifications?|certifications?|work\s+experience|key\s+competencies|competencies|cross[- ]functional collaboration|audit\s*&?\s*controls?|internal\s+controls?|technical\s+skills|other\s+requirements|minimum\s+requirements|general\s+requirements|essential\s+requirements|desired\s+qualifications?|personal\s+attributes|languages?|application\s+procedure|application\s+instructions?)\s*:?\s*$/iu;

function isSubheading(line: string): boolean {
  const value = line.trim().replace(/^[#*]+\s*|\s*[*#]+$/g, "");
  if (!value || value.length > 90 || explicitListPrefix.test(value)) return false;
  if (subheadingPattern.test(value)) return true;
  const words = value.split(/\s+/);
  return words.length <= 7 && value.length <= 65 && !/[.!?]$/.test(value)
    && words.every(word => /^[A-Z][\p{L}\p{N}&'’()/+-]*$/u.test(word));
}

function shouldJoinContinuation(previous: string, current: string): boolean {
  const next = current.trim();
  if (!previous || !next) return false;
  if (continuationStart.test(next) || /^[,;:)]/.test(next) || /^\p{Ll}/u.test(next)) return true;
  return /[,;:]$/.test(previous.trim());
}

function parseBlocks(text: string, forceList: boolean | "ordered" = false): Block[] {
  const normalized = text.replace(/\r\n?/g, "\n").replace(/[ \t]+\n/g, "\n").trim();
  if (!normalized) return [];
  const blocks: Block[] = [];
  const flushParagraph = (lines: string[]) => {
    if (lines.length) blocks.push({ kind: "paragraph", lines: [lines.join(" ")] });
  };
  const flushList = (items: string[], ordered: boolean) => {
    if (items.length) blocks.push({ kind: "list", ordered, items });
  };
  let paragraph: string[] = [];
  let items: string[] = [];
  let listOrdered = forceList === "ordered";
  let previousListLine = "";
  const finishParagraph = () => { flushParagraph(paragraph); paragraph = []; };
  const finishList = () => { flushList(items, listOrdered); items = []; previousListLine = ""; };

  for (const rawLine of normalized.split("\n")) {
    const line = rawLine.trim();
    if (!line) { finishParagraph(); finishList(); continue; }
    const explicit = line.match(explicitListPrefix);
    if (isSubheading(line)) {
      finishParagraph();
      finishList();
      blocks.push({ kind: "heading", text: line.replace(/^#+\s*|\s*#+$/g, "").replace(/:$/, "") });
      continue;
    }
    if (forceList) {
      finishParagraph();
      if (explicit) {
        const ordered = /^\d/.test(explicit[1]);
        if (items.length && ordered !== listOrdered) finishList();
        listOrdered = ordered || forceList === "ordered";
        items.push(explicit[2].trim());
        previousListLine = explicit[2].trim();
      } else if (items.length && shouldJoinContinuation(previousListLine, line)) {
        items[items.length - 1] = items[items.length - 1] + " " + line;
        previousListLine = line;
      } else {
        items.push(line);
        previousListLine = line;
      }
      continue;
    }
    if (explicit) {
      finishParagraph();
      const ordered = /^\d/.test(explicit[1]);
      if (items.length && ordered !== listOrdered) finishList();
      listOrdered = ordered;
      items.push(explicit[2].trim());
      previousListLine = explicit[2].trim();
    } else {
      finishList();
      paragraph.push(line);
    }
  }
  finishParagraph();
  finishList();
  return blocks;
}

export default function RichJobText({ text, className = "", forceList = false, emailHref }: { text: string; className?: string; forceList?: boolean | "ordered"; emailHref?: (email: string) => string }) {
  const blocks = parseBlocks(text, forceList);
  if (!blocks.length) return null;
  return <div className={"job-rich-text " + className.trim()}>
    {blocks.map((block, blockIndex) => block.kind === "heading"
      ? <h3 className="job-rich-text-heading" key={"heading-" + blockIndex}>{block.text}</h3>
      : block.kind === "paragraph"
        ? <p key={"p-" + blockIndex}>{linkify(block.lines[0], "p-" + blockIndex, emailHref)}</p>
        : block.ordered
          ? <ol key={"ol-" + blockIndex}>{block.items.map((item, itemIndex) => <li key={"ol-" + blockIndex + "-" + itemIndex}>{linkify(item, "ol-" + blockIndex + "-" + itemIndex, emailHref)}</li>)}</ol>
          : <ul key={"ul-" + blockIndex}>{block.items.map((item, itemIndex) => <li key={"ul-" + blockIndex + "-" + itemIndex}>{linkify(item, "ul-" + blockIndex + "-" + itemIndex, emailHref)}</li>)}</ul>)}
  </div>;
}

const socialPostHeadingLabel = /^(?:job\s*details|job\s*title|position|vacancy|location|deadline|closing\s*date|employment\s*type|location\s*type|department|compensation|salary|pay|overview|about(?:\s+.+)?|position\s+overview|position\s+summary|job\s+summary|qualifications?|requirements?|who\s+we.?re\s+looking\s+for|responsibilities|duties|what\s+you.?ll\s+do|key\s+responsibilities|hiring\s+process|recruitment\s+process|how\s*to\s*apply|application(?:\s+procedure)?|mode\s+of\s+application|benefits|what\s+we\s+offer|experience|contact|work\s+schedule|schedule|important\s+note|quick\s+note\s+on\s+scammers|scam\s+warning|important\s+notice)\s*:?$/iu;
const socialPostFieldHeading = /^(?:job\s*title|position|location|deadline|closing\s*date|employment\s*type|location\s*type|department|compensation|salary|pay|qualifications?|requirements?|responsibilities|duties|how\s*to\s*apply|application(?:\s+procedure)?|mode\s+of\s+application|benefits|experience|contact|work\s+schedule)\s*:/iu;
const socialPostListPrefix = /^(\d+[.)]|[-*•▪‣])\s+(.*)$/u;

function isSocialPostHeading(line: string) {
  const value = line.trim();
  if (!value || value.length > 90 || socialPostListPrefix.test(value)) return false;
  if (socialPostHeadingLabel.test(value.replace(/\s*:\s*$/u, "")) || socialPostFieldHeading.test(value)) return true;
  const letters = value.replace(/[^\p{L}]/gu, "");
  if (letters.length >= 4 && letters.length <= 75 && value === value.toLocaleUpperCase() && !/[.!?]$/u.test(value)) return true;
  return letters.length >= 4 && letters.length <= 75 && !/[.!?]$/u.test(value) && /^(?:about\s+\S|overview|what\s+you|who\s+we|hiring\s+process|important\s+note|quick\s+note|work\s+schedule|compensation|requirements?|qualifications?)/iu.test(value);
}

type SocialSection = { key: string; heading: string; lines: string[] };

const socialMetaLabels: Record<string, string> = {
  "job title": "Job title", position: "Job title", employer: "Employer", company: "Employer",
  organisation: "Employer", organization: "Employer", "company name": "Employer",
  location: "Location", "job location": "Location", salary: "Salary", pay: "Salary",
  compensation: "Salary", "salary scale": "Salary", "employment type": "Employment type",
  "job type": "Employment type", "contract type": "Employment type", deadline: "Application deadline",
  "closing date": "Application deadline", "application deadline": "Application deadline",
};

function socialSectionKey(heading: string) {
  const value = heading.toLocaleLowerCase();
  if (/about.*(company|organisation|organization)|company overview/.test(value)) return "about";
  if (/position summary|job summary|role overview|about the (role|job)|^overview$|^introduction$/.test(value)) return "summary";
  if (/responsibilit|duties|what you.?ll do|key tasks|key accountabilities|your role|your tasks/.test(value)) return "duties";
  if (/what we offer|benefits|perks|compensation|salary|^pay$/.test(value)) return "benefits";
  if (/requirements|qualifications|what you.?ll need|eligibility|who we.?re looking for|candidate profile|about you|you should have|you will bring|skills and experience|education and experience|experience and skills|knowledge and skills/.test(value)) return "requirements";
  if (/opportunity highlights|key highlights|job highlights/.test(value)) return "highlights";
  if (/hiring process|recruitment process/.test(value)) return "process";
  if (/how to apply|application|apply now|mode of application|application procedure/.test(value)) return "application";
  if (/schedule|shift|working hours/.test(value)) return "schedule";
  if (/important notice|safety|warning|scam|important note|quick note/.test(value)) return "safety";
  return "other";
}

function splitSocialTable(lines: string[]) {
  const cells = (line: string) => line.trim().replace(/^\||\|$/g, "").split(/\s*\|\s*|\t+| {3,}/).map(cell => cell.trim()).filter(Boolean);
  const rows = lines.map(line => cells(line));
  const tables: Array<{ start: number; end: number; rows: string[][] }> = [];
  for (let i = 0; i < rows.length - 1;) {
    if (rows[i].length >= 2 && rows[i + 1].length === rows[i].length) {
      let end = i + 1;
      while (end + 1 < rows.length && rows[end + 1].length === rows[i].length) end++;
      tables.push({ start: i, end, rows: rows.slice(i, end + 1) });
      i = end + 1;
    } else i++;
  }
  return tables;
}

export function RawSocialPostText({ text, headline = "", className = "", organized = true, emailHref }: { text: string; headline?: string; className?: string; organized?: boolean; emailHref?: (email: string) => string }) {
  const lines = text.replace(/\r\n?/g, "\n").split("\n");
  const firstContentIndex = lines.findIndex(line => line.trim());
  const headlineKey = headline.trim().replace(/\s+/g, " ").toLocaleLowerCase();
  const firstLineKey = firstContentIndex >= 0 ? lines[firstContentIndex].trim().replace(/\s+/g, " ").toLocaleLowerCase() : "";
  const showLead = firstContentIndex >= 0 && firstLineKey !== headlineKey;

  if (organized) {
    const order = ["about", "summary", "benefits", "duties", "requirements", "process", "schedule", "highlights", "application", "safety", "other"];
    const labels: Record<string, string> = {
      about: "ABOUT THE EMPLOYER", summary: "POSITION OVERVIEW", duties: "KEY RESPONSIBILITIES",
      benefits: "COMPENSATION & BENEFITS", requirements: "QUALIFICATIONS & REQUIREMENTS",
      highlights: "POSITION HIGHLIGHTS", process: "RECRUITMENT PROCESS", schedule: "WORK SCHEDULE",
      application: "HOW TO APPLY", safety: "IMPORTANT NOTICE", other: "ADDITIONAL INFORMATION",
    };
    const sections: Record<string, SocialSection[]> = Object.fromEntries(order.map(key => [key, []]));
    const metadata: Array<{ label: string; value: string }> = [];
    let current: SocialSection | null = null;
    const pushCurrent = () => {
      if (current?.lines.length) sections[current.key].push(current);
      current = null;
    };
    const addLine = (value: string) => {
      const field = value.match(/^([A-Za-z][A-Za-z /()-]{1,34})\s*:\s*(.+)$/);
      if (field) {
        const metaKey = field[1].trim().toLocaleLowerCase().replace(/\s+/g, " ");
        const label = socialMetaLabels[metaKey];
        if (label) { metadata.push({ label, value: field[2].trim() }); return; }
      }
      if (!current) current = { key: "summary", heading: labels.summary, lines: [] };
      current.lines.push(value);
    };

    lines.forEach((raw, index) => {
      const value = raw.trim();
      if (!value || (index === firstContentIndex && !showLead)) return;
      if (index === firstContentIndex && showLead) { addLine(value); return; }
      const metadataField = value.match(/^([A-Za-z][A-Za-z /()-]{1,34})\s*:\s*.+$/);
      const metadataKey = metadataField?.[1].trim().toLocaleLowerCase().replace(/\s+/g, " ");
      if (metadataKey && socialMetaLabels[metadataKey]) { addLine(value); return; }
      if (isSocialPostHeading(value)) {
        pushCurrent();
        const heading = value.replace(/:\s*$/, "").trim();
        const key = socialSectionKey(heading);
        current = { key, heading: key === "other" ? heading : labels[key], lines: [] };
        return;
      }
      addLine(value);
    });
    pushCurrent();

    const renderedSections = order.flatMap(key => sections[key]);
    return <div className={"raw-social-post-text social-post-formatted " + className.trim()}>
      {metadata.length > 0 && <div className="social-post-facts" aria-label="Job details">
        {metadata.map((fact, index) => <div className="social-post-fact" key={"fact-" + index}>
          <span>{fact.label}</span><strong>{linkify(fact.value, "fact-" + index, emailHref)}</strong>
        </div>)}
      </div>}
      {renderedSections.map((section, sectionIndex) => {
        const tables = splitSocialTable(section.lines);
        const tableAt = new Map(tables.map(table => [table.start, table]));
        const skipped = new Set<number>();
        let itemNumber = 0;
        const content: ReactNode[] = [];
        for (let i = 0; i < section.lines.length; i++) {
          if (skipped.has(i)) continue;
          const table = tableAt.get(i);
          if (table) {
            for (let offset = 1; offset < table.rows.length; offset++) skipped.add(i + offset);
            content.push(<div className="social-post-table-wrap" key={"table-" + sectionIndex + "-" + i}><table className="social-post-table">
              <thead><tr>{table.rows[0].map((cell, cellIndex) => <th key={cellIndex} scope="col">{cell}</th>)}</tr></thead>
              <tbody>{table.rows.slice(1).map((row, rowIndex) => <tr key={rowIndex}>{row.map((cell, cellIndex) => <td key={cellIndex}>{linkify(cell, "table-" + sectionIndex + "-" + i + "-" + rowIndex + "-" + cellIndex, emailHref)}</td>)}</tr>)}</tbody>
            </table></div>);
            continue;
          }
          const line = section.lines[i];
          const item = line.match(socialPostListPrefix);
          if (item || section.key === "duties" || section.key === "requirements") {
            itemNumber += 1;
            content.push(<div className="social-post-list-line" key={"item-" + sectionIndex + "-" + i}><span className="social-post-list-marker" aria-hidden="true">{itemNumber}.</span><span>{linkify(item ? item[2] : line, "organized-" + sectionIndex + "-" + i, emailHref)}</span></div>);
          } else {
            itemNumber = 0;
            content.push(<p className="social-post-paragraph" key={"paragraph-" + sectionIndex + "-" + i}>{linkify(line, "organized-" + sectionIndex + "-" + i, emailHref)}</p>);
          }
        }
        return <section className="social-post-organized-section" key={"organized-" + sectionIndex}>
          <h3 className="social-post-section-heading">{section.heading}</h3>
          {content}
        </section>;
      })}
    </div>;
  }

  let listNumber = 0;
  return <div className={"raw-social-post-text " + className.trim()}>{lines.map((line, index) => {
    const value = line.trim();
    if (!value) { listNumber = 0; return <div className="social-post-space" aria-hidden="true" key={"raw-space-" + index} />; }
    if (index === firstContentIndex && !showLead) return null;
    if (index === firstContentIndex) { listNumber = 0; return <p className="social-post-lead" key={"raw-line-" + index}>{linkify(value, "raw-" + index, emailHref)}</p>; }
    if (isSocialPostHeading(value)) { listNumber = 0; return <h3 className="social-post-section-heading" key={"raw-line-" + index}>{linkify(value, "raw-" + index)}</h3>; }
    const listItem = value.match(socialPostListPrefix);
    if (listItem) { listNumber += 1; return <div className="social-post-list-line" key={"raw-line-" + index}><span className="social-post-list-marker" aria-hidden="true">{listNumber}.</span><span>{linkify(listItem[2], "raw-" + index, emailHref)}</span></div>; }
    listNumber = 0;
    return <p className="social-post-paragraph" key={"raw-line-" + index}>{linkify(value, "raw-" + index, emailHref)}</p>;
  })}</div>;
}
