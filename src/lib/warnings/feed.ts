import { ACTION_LABEL, KIND_LABEL } from "@/lib/warnings/copy";
import { formatNoticeDate, noticeAction } from "@/lib/warnings/model";
import type { WarningNotice, WarningsArchive } from "@/lib/warnings/schema";
import { SITE_ORIGIN } from "@/lib/site";

function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function entry(notice: WarningNotice, earlier: readonly WarningNotice[]): string {
  const action = ACTION_LABEL[noticeAction(notice, earlier)];
  const day = notice.period_date ? `${SITE_ORIGIN}/system/warnings/${notice.period_date}` : `${SITE_ORIGIN}/system/warnings`;
  const window =
    notice.period_from && notice.period_to && notice.period_date
      ? `${notice.period_from}–${notice.period_to} on ${formatNoticeDate(notice.period_date)}`
      : notice.period_date
        ? formatNoticeDate(notice.period_date)
        : "period not stated";
  const title = `${action}: ${KIND_LABEL[notice.kind]}, ${window}`;
  const summary = [
    window,
    notice.shortfall_mw == null ? null : `Shortfall ${notice.shortfall_mw} MW`,
    notice.constraint_excluded_mw == null ? null : `${notice.constraint_excluded_mw} MW excluded by constraints`,
  ]
    .filter((part) => part != null)
    .join(". ");
  return `<entry>
<title>${escapeXml(title)}</title>
<link rel="alternate" href="${escapeXml(day)}"/>
<id>urn:grid:syswarn:${notice.id}</id>
<updated>${escapeXml(notice.published_at)}</updated>
<summary>${escapeXml(summary)}</summary>
</entry>`;
}

export function warningsAtom(archive: WarningsArchive): string {
  const notices = [...archive.notices].sort((left, right) => right.published_at.localeCompare(left.published_at));
  const updated = notices[0]?.published_at ?? archive.fetched_at;
  const entries = notices
    .slice(0, 100)
    .map((notice) => entry(notice, archive.notices.filter((row) => row.published_at < notice.published_at)))
    .join("\n");
  return `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
<title>GB grid warnings</title>
<subtitle>Electricity Margin Notices and other adequacy warnings from Elexon BMRS.</subtitle>
<link rel="alternate" href="${SITE_ORIGIN}/system/warnings"/>
<link rel="self" href="${SITE_ORIGIN}/system/warnings/feed.xml"/>
<id>${SITE_ORIGIN}/system/warnings/feed.xml</id>
<updated>${escapeXml(updated)}</updated>
${entries}
</feed>
`;
}
