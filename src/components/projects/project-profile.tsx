import Link from "next/link";
import { Card } from "@/components/ui/card";
import {
  CONNECTION_CAPACITY,
  NO_DATE_PUBLISHED,
  RATED_POWER,
  STORAGE_ENERGY,
} from "@/lib/projects/copy";
import type { ProjectDetail, ProjectMilestone } from "@/lib/projects/detail";

function StatusGroup({ lines }: { lines: ProjectDetail["profile"]["statuses"] }) {
  if (lines.length === 0) {
    return <p className="text-copy-14 text-gray-900">Not published</p>;
  }
  return (
    <dl className="flex flex-col gap-4">
      {lines.map((status) => (
        <div key={status.label}>
          <dt className="text-label-13 text-gray-900">{status.label === "Operation" ? "Operational status" : status.label}</dt>
          <dd className="break-words text-copy-16 text-gray-1000">{status.value}</dd>
          {status.date !== NO_DATE_PUBLISHED ? (
            <dd className="mt-1 break-words text-copy-14 text-gray-900">{status.date}</dd>
          ) : null}
          {status.source !== "No source published" ? (
            <dd className="mt-1 break-words text-label-13 text-gray-900">{status.source}</dd>
          ) : null}
        </div>
      ))}
    </dl>
  );
}

function MilestoneChart({ items }: { items: ProjectMilestone[] }) {
  const times = items.map((item) => Date.parse(`${item.iso}T00:00:00Z`));
  const earliest = Math.min(...times);
  const latest = Math.max(...times);
  const span = Math.max(latest - earliest, 1);
  return (
    <div>
      <div className="relative mb-4 h-3" aria-hidden="true">
        <div className="absolute top-1/2 right-2 left-2 h-2 -translate-y-1/2 rounded-full bg-gray-alpha-400" />
        {items.map((item) => {
          const at = Date.parse(`${item.iso}T00:00:00Z`);
          const percent = items.length === 1 ? 0 : ((at - earliest) / span) * 100;
          const current = at === latest;
          return (
            <span
              key={`${item.label}-${item.iso}`}
              className={`absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full ${current ? "bg-gray-1000" : "bg-gray-900"}`}
              style={{ left: `calc(8px + (100% - 16px) * ${percent / 100})` }}
            />
          );
        })}
      </div>
      <ol className="flex flex-col gap-4 border-l border-gray-alpha-400 pl-4">
        {items.map((item) => (
          <li key={`${item.label}-${item.iso}`}>
            <p className="text-label-13 text-gray-900">{item.label}</p>
            <p className="break-words text-copy-16 text-gray-1000">
              <time dateTime={item.iso}>{item.display}</time>
            </p>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function ProjectProfileView({ detail }: { detail: ProjectDetail }) {
  const profile = detail.profile;
  const showPlace = detail.county !== null || detail.authority !== null || detail.coordinates !== null || detail.latitude !== null;
  return (
    <div className="grid grid-cols-12 gap-4">
      <div className="col-span-12">
        <p className="break-words text-copy-16 text-gray-1000">{detail.summary}</p>
        <p className="mt-3 break-words text-copy-14 text-gray-900">{detail.reviewed}</p>
        <p className="mt-2 break-words text-copy-14 text-gray-900">
          {profile.technology} · {detail.placeLabel}
        </p>
      </div>
      {detail.milestones.length > 0 ? (
        <div className="col-span-12 lg:col-span-6">
          <Card title="Milestone dates" className="h-full">
            <MilestoneChart items={detail.milestones} />
          </Card>
        </div>
      ) : null}
      {showPlace ? (
        <div className={detail.milestones.length > 0 ? "col-span-12 lg:col-span-6" : "col-span-12"}>
          <Card title="Location" className="h-full">
            {detail.latitude !== null ? (
              <div className="relative mb-4 aspect-[2/1] w-full overflow-hidden rounded-lg bg-background-200">
                {/* Raster from this page's map route. next/image would run the optimizer on a request. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`${profile.href}/map/light`}
                  alt={detail.mapAlt}
                  width={640}
                  height={320}
                  loading="lazy"
                  decoding="async"
                  className="project-map-light absolute inset-0 size-full object-cover"
                />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`${profile.href}/map/dark`}
                  alt=""
                  width={640}
                  height={320}
                  loading="lazy"
                  decoding="async"
                  aria-hidden="true"
                  className="project-map-dark absolute inset-0 size-full object-cover"
                />
              </div>
            ) : null}
            <dl className="grid gap-3">
              {detail.county ? (
                <div>
                  <dt className="text-label-13 text-gray-900">County</dt>
                  <dd className="break-words text-copy-16 text-gray-1000">{detail.county}</dd>
                </div>
              ) : null}
              {detail.authority ? (
                <div>
                  <dt className="text-label-13 text-gray-900">Local planning authority</dt>
                  <dd className="break-words text-copy-16 text-gray-1000">{detail.authority}</dd>
                </div>
              ) : null}
              {detail.coordinates ? (
                <div>
                  <dt className="text-label-13 text-gray-900">Coordinates</dt>
                  <dd className="break-words text-copy-16 text-gray-1000">{detail.coordinates}</dd>
                </div>
              ) : null}
            </dl>
            <p className="mt-3 break-words text-label-13 text-gray-900">
              British National Grid, converted to latitude and longitude. Schematic outline, not a surveyed boundary.
            </p>
          </Card>
        </div>
      ) : null}
      <div className="col-span-12 lg:col-span-6">
        <Card title="Planning" className="h-full">
          <StatusGroup
            lines={profile.statuses.filter((status) => status.label !== "Connection" && status.value !== "Unknown")}
          />
        </Card>
      </div>
      <div className="col-span-12 lg:col-span-6">
        <Card title="Connection" className="h-full">
          <StatusGroup lines={profile.statuses.filter((status) => status.label === "Connection")} />
          {profile.expectationChange ? (
            <p className="mt-3 break-words text-copy-14 text-gray-900">{profile.expectationCopy}</p>
          ) : null}
        </Card>
      </div>
      <div className="col-span-12">
        <Card title="Measures">
          <dl className="grid min-w-0 gap-3 sm:grid-cols-3">
            <div>
              <dt className="text-label-13 text-gray-900">{RATED_POWER}</dt>
              <dd className="break-words text-copy-16 text-gray-1000">{profile.power}</dd>
            </div>
            <div>
              <dt className="text-label-13 text-gray-900">{CONNECTION_CAPACITY}</dt>
              <dd className="break-words text-copy-16 text-gray-1000">{profile.connection}</dd>
            </div>
            <div>
              <dt className="text-label-13 text-gray-900">{STORAGE_ENERGY}</dt>
              <dd className="break-words text-copy-16 text-gray-1000">{profile.storage}</dd>
            </div>
          </dl>
        </Card>
      </div>
      {detail.nearby.length > 0 ? (
        <div className="col-span-12">
          <Card title="Nearby projects">
            <ul className="flex flex-col">
              {detail.nearby.map((row) => (
                <li key={row.id} className="border-b border-gray-alpha-400 last:border-b-0">
                  <Link
                    href={row.href}
                    className="flex min-h-11 flex-col gap-1 py-3 text-copy-16 text-gray-1000 hover:text-blue-700 focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:outline-none"
                  >
                    <span className="break-words text-blue-700 underline-offset-2 hover:underline">{row.name}</span>
                    <span className="break-words text-copy-14 text-gray-900">
                      {row.distance} · {row.technology} · {row.power} · {row.status}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      ) : null}
      {detail.faqs.length > 0 ? (
        <div className="col-span-12">
          <Card title="Questions this record can answer">
            <div className="flex flex-col gap-4">
              {detail.faqs.map((faq) => (
                <div key={faq.question}>
                  <h3 className="break-words text-copy-16 text-gray-1000">{faq.question}</h3>
                  <p className="mt-1 break-words text-copy-14 text-gray-900">{faq.answer}</p>
                </div>
              ))}
            </div>
          </Card>
        </div>
      ) : null}
      <div className="col-span-12">
        <Card title="Where next">
          <ul className="flex flex-col">
            {detail.next.map((link) => (
              <li key={link.href + link.label} className="border-b border-gray-alpha-400 last:border-b-0">
                <Link
                  href={link.href}
                  className="flex min-h-11 flex-col gap-1 py-3 focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:outline-none"
                >
                  <span className="break-words text-copy-16 text-blue-700 underline-offset-2 hover:underline">{link.label}</span>
                  <span className="break-words text-copy-14 text-gray-900">{link.detail}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      </div>
      <div className="col-span-12">
        <p className="break-words text-copy-14 text-gray-900">{detail.licence}</p>
      </div>
    </div>
  );
}
