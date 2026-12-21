import Link from "next/link";
import { Absent } from "@/components/ui/absent";
import { Card, CARD_GRID_CLASS } from "@/components/ui/card";
import { Freshness } from "@/components/ui/freshness";
import { Quantity } from "@/components/ui/quantity";
import { TableScroll } from "@/components/ui/table-scroll";
import { PostcodeList } from "@/components/power-cuts/postcode-list";
import { OFGEM_CI_CML_ATTRIBUTION, OGL_V3_LICENCE_URL } from "@/lib/attribution";
import { formatGrouped } from "@/lib/format/quantity";
import { NO_POWER_CUTS, POWER_CUTS_CALL_105 } from "@/lib/power-cuts/copy";
import type { OperatorPageModel } from "@/lib/power-cuts/operator-model";
import type { OperatorPage } from "@/lib/power-cuts/operators";
import type { OfgemCiCml } from "@/lib/power-cuts/ofgem";

const LINK =
  "inline-flex min-h-11 items-center text-blue-700 underline-offset-2 hover:underline focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:outline-none";

export function OperatorView({
  page,
  model,
  ofgem,
}: {
  page: OperatorPage;
  model: OperatorPageModel;
  ofgem: OfgemCiCml | null;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-8" data-operator-page={page.operator}>
      <p className="max-w-3xl text-copy-16 text-gray-1000">{model.answer}</p>
      <Freshness
        state={model.freshness}
        asOf={model.asOf}
        asOfDateTime={model.asOfDateTime}
        detail={model.freshnessDetail}
        missingReason="This operator feed is not in this snapshot"
      />
      <p className="max-w-3xl text-copy-14 text-gray-900">
        {model.name} covers {page.areas}. {POWER_CUTS_CALL_105}. 105 is free from a landline or a mobile.
      </p>
      <p>
        <a href={page.faultUrl} className={LINK} rel="noreferrer">
          Official fault page
        </a>
      </p>
      {!model.reporting ? (
        <p className="text-copy-16 text-gray-1000">
          {model.name}&apos;s feed is not included on Grid. Check the official fault page, or call 105.
        </p>
      ) : (
        <>
          <div className={CARD_GRID_CLASS}>
            <Card title="Reported incidents" size="stat">
              <p className="text-heading-32 text-gray-1000">
                <Quantity value={formatGrouped(model.incidents, 0)} unit="incidents" />
              </p>
            </Card>
            <Card title="Customers off supply" size="stat">
              <p className="text-heading-32 text-gray-1000">
                {model.customersOff == null ? (
                  <Absent reason="No published customer count" />
                ) : (
                  <Quantity value={formatGrouped(model.customersOff, 0)} unit="customers" />
                )}
              </p>
            </Card>
            <Card title="Unplanned and planned" size="stat">
              {model.incidents === 0 ? (
                <p className="text-copy-14 text-gray-900">{NO_POWER_CUTS}</p>
              ) : (
                <p className="text-copy-14 text-gray-900">
                  {formatGrouped(model.unplanned, 0)} unplanned ({model.unplannedPercent}%). {formatGrouped(model.planned, 0)}{" "}
                  planned ({model.plannedPercent}%).
                </p>
              )}
            </Card>
          </div>
          <section aria-labelledby="operator-areas">
            <h2 id="operator-areas" className="text-heading-24 text-gray-1000">
              Areas
            </h2>
            {model.rows.length === 0 ? (
              <p className="mt-3 text-copy-16 text-gray-1000">{NO_POWER_CUTS}</p>
            ) : (
              <TableScroll className="mt-4">
                <table className="w-full min-w-[32rem] border-collapse text-left text-copy-14">
                  <thead>
                    <tr className="text-label-13 text-gray-900">
                      <th className="py-2 pr-3 font-medium">Area</th>
                      <th className="py-2 pr-3 font-medium">Incidents</th>
                      <th className="py-2 pr-3 font-medium">Customers off</th>
                      <th className="py-2 pr-3 font-medium">Unplanned</th>
                      <th className="py-2 font-medium">Planned</th>
                    </tr>
                  </thead>
                  <tbody>
                    {model.rows.map((row) => (
                      <tr key={row.area} className="border-t border-gray-alpha-400">
                        <th scope="row" className="py-3 pr-3 text-left text-gray-1000">
                          {row.label}
                        </th>
                        <td className="py-3 pr-3 tabular-nums">{formatGrouped(row.incidents, 0)}</td>
                        <td className="py-3 pr-3 tabular-nums">
                          {row.customersShown == null ? <Absent reason="No published count" /> : formatGrouped(row.customersShown, 0)}
                        </td>
                        <td className="py-3 pr-3 tabular-nums">{formatGrouped(row.unplanned, 0)}</td>
                        <td className="py-3 tabular-nums">{formatGrouped(row.planned, 0)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </TableScroll>
            )}
          </section>
          <section aria-labelledby="operator-incidents">
            <h2 id="operator-incidents" className="text-heading-24 text-gray-1000">
              Incidents
            </h2>
            {model.list.length === 0 ? (
              <p className="mt-3 text-copy-16 text-gray-1000">{NO_POWER_CUTS}</p>
            ) : (
              <ol className="mt-4 flex flex-col">
                {model.list.map((incident) => (
                  <li key={incident.id} className="border-t border-gray-alpha-400 py-4">
                    <p className="text-copy-16 text-gray-1000">{incident.areaLabel}</p>
                    <p className="text-copy-14 text-gray-900">
                      {incident.kind === "planned" ? "Planned" : "Unplanned"}
                      {". "}
                      {incident.customersOff == null ? (
                        <Absent reason="Customer count is not published" />
                      ) : (
                        <Quantity value={formatGrouped(incident.customersOff, 0)} unit="customers" />
                      )}
                      {". "}
                      {incident.startedLabel}. {incident.restorationLabel}.
                    </p>
                    <PostcodeList postcodes={incident.postcodes} />
                  </li>
                ))}
              </ol>
            )}
          </section>
        </>
      )}
      {ofgem && model.ofgem.length > 0 ? (
        <section aria-labelledby="operator-reliability">
          <h2 id="operator-reliability" className="text-heading-24 text-gray-1000">
            Interruptions and minutes lost, {ofgem.year}
          </h2>
          <p className="mt-2 max-w-3xl text-copy-14 text-gray-900">
            Ofgem figures for {ofgem.year}. Customer interruptions are {ofgem.ci_unit}. Customer minutes lost are{" "}
            {ofgem.cml_unit}. A higher figure is worse. Grid does not add these licence-area rows into one operator total.
          </p>
          <TableScroll className="mt-4">
            <table className="w-full min-w-[36rem] border-collapse text-left text-copy-14">
              <thead>
                <tr className="text-label-13 text-gray-900">
                  <th className="py-2 pr-3 font-medium">Licence area</th>
                  <th className="py-2 pr-3 font-medium">CI</th>
                  <th className="py-2 pr-3 font-medium">CI target</th>
                  <th className="py-2 pr-3 font-medium">CML</th>
                  <th className="py-2 font-medium">CML target</th>
                </tr>
              </thead>
              <tbody>
                {model.ofgem.map((row) => (
                  <tr key={row.label} className="border-t border-gray-alpha-400">
                    <th scope="row" className="py-3 pr-3 text-left text-gray-1000">
                      {row.name}
                    </th>
                    <td className="py-3 pr-3 tabular-nums">{row.ci}</td>
                    <td className="py-3 pr-3 tabular-nums">{row.ci_target}</td>
                    <td className="py-3 pr-3 tabular-nums">{row.cml}</td>
                    <td className="py-3 tabular-nums">{row.cml_target}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableScroll>
          <p className="mt-3 text-copy-14 text-gray-900">
            <a href={ofgem.page_url} className={LINK}>
              {OFGEM_CI_CML_ATTRIBUTION}
            </a>{" "}
            <a href={OGL_V3_LICENCE_URL} className={LINK}>
              Open Government Licence v3.0
            </a>
            .
          </p>
          <p className="text-copy-14">
            <Link href="/power-cuts/reliability" className={LINK}>
              Reliability by network
            </Link>
          </p>
        </section>
      ) : null}
    </div>
  );
}
