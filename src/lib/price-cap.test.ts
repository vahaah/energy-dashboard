import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { priceCapJsonLd } from "@/lib/jsonld";
import {
  CURRENT_PRICE_CAP,
  JANUARY_2027_PRICE_CAP,
  OFGEM_JAN_2027_ANNOUNCEMENT_LABEL,
  PRICE_CAP_ELECTRICITY_KWH,
  PRICE_CAP_FAQS,
  PRICE_CAP_GAS_KWH,
  PUBLISHED_PRICE_CAPS,
  estimatePriceCapBill,
  priceCapAnswerFirst,
  priceCapDescription,
  priceCapInForce,
  priceCapLlmsLine,
  priceCapTitle,
  priceCapOgImagePath,
  priceCapPresentation,
  priceCapWindow,
  ukDateLabel,
} from "@/lib/price-cap";
import {
  PRICE_CAP_REGIONS_JAN_2027,
  PRICE_CAP_REGION_SOURCE,
} from "@/lib/price-cap-regions";
import { priceCapPageMetadata } from "@/lib/page-metadata";
import { DESCRIPTION_MAX_CHARS, pageDescriptionLength, pageTitleLength, TITLE_MAX_CHARS } from "@/lib/site";

const BEFORE_CHANGEOVER = new Date("2026-12-31T23:59:00.000Z");
const BEFORE_CHANGEOVER_LAST_SECOND = new Date("2026-12-31T23:59:59.000Z");
const AFTER_CHANGEOVER = new Date("2027-01-01T00:00:00.000Z");

describe("published price caps", () => {
  it("lists only Ofgem figures already published, with source and date", () => {
    expect(PUBLISHED_PRICE_CAPS.map((cap) => cap.typicalDualFuelDirectDebitGbp)).toEqual([
      1758, 1641, 1663, 1723,
    ]);
    expect(CURRENT_PRICE_CAP.typicalDualFuelDirectDebitGbp).toBe(1723);
    for (const cap of PUBLISHED_PRICE_CAPS) {
      expect(cap.sourceUrl).toContain("ofgem.gov.uk");
      expect(cap.announcedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(cap.periodTo < "2027-01-01").toBe(true);
    }
  });

  it("publishes the Ofgem January 2027 cap and reconciles the rates", () => {
    expect(JANUARY_2027_PRICE_CAP).toMatchObject({
      typicalDualFuelDirectDebitGbp: 2166,
      announcedOn: "2026-11-25",
      ofgemRisePercent: 26,
      electricity: { unitPencePerKwh: 32.69, standingChargePencePerDay: 54.77 },
      gas: { unitPencePerKwh: 10.96, standingChargePencePerDay: 29.65 },
      previousElectricity: { unitPencePerKwh: 26.32, standingChargePencePerDay: 54.83 },
      previousGas: { unitPencePerKwh: 7.97, standingChargePencePerDay: 29.68 },
    });
    expect(JANUARY_2027_PRICE_CAP?.sourceUrl).toBe(
      "https://www.ofgem.gov.uk/press-release/energy-price-cap-rise-26-january-2027",
    );
    const sentence = priceCapAnswerFirst(BEFORE_CHANGEOVER);
    expect(sentence).toContain("£2,166");
    expect(sentence).toContain("£443");
    expect(sentence).toContain("26%");
    expect(sentence).toContain("£1,723");
    expect(sentence).toContain(OFGEM_JAN_2027_ANNOUNCEMENT_LABEL);
    expect(sentence).toContain("Source: Ofgem.");
    expect(sentence).not.toMatch(/pending/i);
    expect(sentence).not.toMatch(/does not show/i);
    expect(sentence).not.toMatch(/we will update/i);
    expect(sentence).not.toMatch(/within the hour/i);

    const card = priceCapPresentation(JANUARY_2027_PRICE_CAP, BEFORE_CHANGEOVER);
    expect(card.h1).toBe("Yes. The January 2027 price cap is £2,166.");
    expect(card.revision).toBe("2026-11-25-2166");
    expect(card.unpublishedParagraph).toBeNull();
    expect(card.home).toEqual({
      figure: "£2,166 a year",
      detail:
        "£443 more than the £1,723 cap in force until 31 December 2026. Ofgem calls this a 26% rise.",
    });
    expect(card.og.metrics).toEqual([
      { label: "Jan–Mar 2027", value: "£2,166" },
      { label: "In force", value: "£1,723" },
    ]);
    expect(priceCapOgImagePath(BEFORE_CHANGEOVER)).toBe("/og?page=price-cap&v=2026-11-25-2166-2026-10-01");
    expect(priceCapOgImagePath(AFTER_CHANGEOVER)).toBe("/og?page=price-cap&v=2026-11-25-2166-2027-01-01");
    expect(priceCapOgImagePath(BEFORE_CHANGEOVER)).not.toContain("pending");
    expect(priceCapLlmsLine()).toContain("£2,166");
    expect(priceCapLlmsLine()).toContain("£443");

    const rates = card.rates;
    expect(rates).not.toBeNull();
    if (!rates) {
      return;
    }
    expect(rates.periods[0]?.electricity).toMatchObject({
      unit: "26.32p/kWh",
      standing: "54.83p/day",
      annualGbp: 858,
    });
    expect(rates.periods[0]?.gas).toMatchObject({ unit: "7.97p/kWh", standing: "29.68p/day", annualGbp: 865 });
    expect(rates.periods[0]?.electricity.annualGbp + rates.periods[0].gas.annualGbp).toBe(1723);
    expect(rates.periods[0]?.totalGbp).toBe(1723);
    expect(rates.periods[1]?.electricity).toMatchObject({
      unit: "32.69p/kWh",
      standing: "54.77p/day",
      annualGbp: 1017,
    });
    expect(rates.periods[1]?.gas).toMatchObject({ unit: "10.96p/kWh", standing: "29.65p/day", annualGbp: 1149 });
    expect(rates.periods[1]?.electricity.annualGbp + rates.periods[1].gas.annualGbp).toBe(2166);
    expect(rates.periods[1]?.totalGbp).toBe(2166);
    expect(rates.changeGbp).toBe(443);
    expect(rates.totalGbp - rates.previousTotalGbp).toBe(rates.changeGbp);
    expect(rates.changeGbp / CURRENT_PRICE_CAP.typicalDualFuelDirectDebitGbp).not.toBe(0.26);
    expect(rates.vatNote).toContain("There is no VAT on electricity from 1 October 2026 to 30 June 2027.");
    expect(rates.context).toContain("the Middle East conflict is pushing up gas prices");
    expect(rates.context).toContain("the cap covers about 20 million households on SVTs");
    expect(rates.context).toContain("the Government is giving about 20 million households £100 from January");
    const faq = card.faqs.map((item) => `${item.question} ${item.answer}`).join("\n");
    expect(faq).toContain("32.69p/kWh");
    expect(faq).toContain("54.77p/day");
    expect(faq).toContain("10.96p/kWh");
    expect(faq).toContain("29.65p/day");
    expect(faq).toContain("£1,017");
    expect(faq).toContain("£1,149");
    expect(faq).not.toMatch(/pending/i);
    const jsonLd = JSON.stringify(priceCapJsonLd({ faqs: PRICE_CAP_FAQS }));
    expect(jsonLd).toContain("£2,166");
    expect(jsonLd).toContain("32.69p/kWh");
    expect(jsonLd).not.toMatch(/pending/i);

    const today = readFileSync(resolve(process.cwd(), "src/app/today/page.tsx"), "utf8");
    const home = readFileSync(resolve(process.cwd(), "src/components/dashboard.tsx"), "utf8");
    expect(today).toContain("priceCapHomeCardCopy");
    expect(home).toContain("PriceCapHomeCard");
    expect(pageTitleLength(card.title)).toBeLessThanOrEqual(TITLE_MAX_CHARS);
    expect(pageDescriptionLength(card.description)).toBeLessThanOrEqual(DESCRIPTION_MAX_CHARS);
  });

  it("keeps an unpublished January card free of a guessed figure", () => {
    expect(ukDateLabel("2026-11-25", "short")).toBe("25 Nov 2026");
    expect(ukDateLabel("2026-11-25", "long")).toBe("25 November 2026");
    const card = priceCapPresentation(null);
    expect(card.og.metrics.map((metric) => metric.value)).toEqual(["£1,723", "25 Nov 2026"]);
    expect(card.revision).toBe("unpublished");
    expect(card.unpublishedParagraph).toContain(OFGEM_JAN_2027_ANNOUNCEMENT_LABEL);
    expect(card.rates).toBeNull();
  });

  it("flows a published January 2027 figure into copy, FAQ and the Open Graph card", () => {
    const published = priceCapPresentation(
      {
        typicalDualFuelDirectDebitGbp: 1800,
        announcedOn: "2026-11-25",
        sourceUrl: "https://www.ofgem.gov.uk/press-release/example-january-2027",
      },
      BEFORE_CHANGEOVER,
    );
    expect(published.h1).toBe("Yes. The January 2027 price cap is £1,800.");
    expect(published.answer).toContain("£1,800");
    expect(published.answer).toContain("£1,723");
    expect(published.answer).toContain("25 November 2026");
    expect(published.answer).toContain("Source: Ofgem.");
    expect(published.faqs.find((faq) => faq.question.startsWith("What is the January"))?.answer).toContain(
      "£1,800",
    );
    expect(published.og.metrics).toEqual([
      { label: "Jan–Mar 2027", value: "£1,800" },
      { label: "In force", value: "£1,723" },
    ]);
    expect(published.revision).toBe("2026-11-25-1800");
    expect(published.caps.at(-1)?.sourceUrl).toContain("ofgem.gov.uk");
    expect(published.unpublishedParagraph).toBeNull();
    expect(pageTitleLength(published.title)).toBeLessThanOrEqual(TITLE_MAX_CHARS);
    expect(pageDescriptionLength(published.description)).toBeLessThanOrEqual(DESCRIPTION_MAX_CHARS);
    expect(published.title).toContain("£1,800");

    const lower = priceCapPresentation(
      {
        typicalDualFuelDirectDebitGbp: 1600,
        announcedOn: "2026-11-25",
        sourceUrl: "https://www.ofgem.gov.uk/press-release/example-january-2027",
      },
      BEFORE_CHANGEOVER,
    );
    expect(lower.h1.startsWith("No.")).toBe(true);
    const same = priceCapPresentation(
      {
        typicalDualFuelDirectDebitGbp: CURRENT_PRICE_CAP.typicalDualFuelDirectDebitGbp,
        announcedOn: "2026-11-25",
        sourceUrl: "https://www.ofgem.gov.uk/press-release/example-january-2027",
      },
      BEFORE_CHANGEOVER,
    );
    expect(same.h1).toContain("unchanged");
  });

  it("flips the current cap at midnight London on 1 January 2027", () => {
    const before = priceCapWindow(BEFORE_CHANGEOVER);
    expect(before.londonDate).toBe("2026-12-31");
    expect(before.current.typicalDualFuelDirectDebitGbp).toBe(1723);
    expect(before.current.periodLabel).toBe("1 October to 31 December 2026");
    expect(before.upcoming?.typicalDualFuelDirectDebitGbp).toBe(2166);
    expect(priceCapInForce(BEFORE_CHANGEOVER).typicalDualFuelDirectDebitGbp).toBe(1723);

    const after = priceCapWindow(AFTER_CHANGEOVER);
    expect(after.londonDate).toBe("2027-01-01");
    expect(after.current.typicalDualFuelDirectDebitGbp).toBe(2166);
    expect(after.current.periodLabel).toBe("1 January to 31 March 2027");
    expect(after.previous?.typicalDualFuelDirectDebitGbp).toBe(1723);
    expect(after.upcoming).toBeNull();
    expect(priceCapInForce(AFTER_CHANGEOVER).typicalDualFuelDirectDebitGbp).toBe(2166);

    const beforeFaqs = priceCapPresentation(JANUARY_2027_PRICE_CAP, BEFORE_CHANGEOVER).faqs;
    expect(beforeFaqs[0]?.answer).toContain("£1,723");
    expect(beforeFaqs[0]?.answer).toContain("1 October to 31 December 2026");
    const afterCard = priceCapPresentation(JANUARY_2027_PRICE_CAP, AFTER_CHANGEOVER);
    expect(afterCard.faqs[0]?.question).toBe("How much is the price cap now?");
    expect(afterCard.faqs[0]?.answer).toContain("£2,166");
    expect(afterCard.faqs[0]?.answer).toContain("1 January to 31 March 2027");
    expect(afterCard.faqs[0]?.answer).not.toContain("£1,723");
    expect(afterCard.answer).toContain("now in force");
    expect(afterCard.answer).toContain("£2,166");
    expect(afterCard.title).toBe("January 2027 energy price cap: £2,166 | Grid");
    expect(priceCapPresentation(JANUARY_2027_PRICE_CAP, BEFORE_CHANGEOVER).title).toBe(afterCard.title);
    const jsonLd = JSON.stringify(priceCapJsonLd({ faqs: afterCard.faqs, now: AFTER_CHANGEOVER }));
    expect(jsonLd).toContain("£2,166");
    expect(jsonLd).toContain("32.69p/kWh");
    expect(jsonLd).toContain("That cap is now in force.");
    expect(jsonLd).not.toContain("The cap in force until 31 December 2026 is £1,723.");
  });

  it("updates the HTML and Open Graph description at the London changeover", () => {
    const december = "Ofgem set the January–March 2027 cap at £2,166 a year. The cap in force until 31 December 2026 is £1,723. Typical dual-fuel Direct Debit.";
    const january = "Ofgem set the January–March 2027 cap at £2,166 a year. That cap is now in force. The previous cap was £1,723. Typical dual-fuel Direct Debit.";
    expect(priceCapDescription(BEFORE_CHANGEOVER_LAST_SECOND)).toBe(december);
    expect(priceCapDescription(AFTER_CHANGEOVER)).toBe(january);
    expect(priceCapTitle()).toBe("January 2027 energy price cap: £2,166 | Grid");

    const beforeMeta = priceCapPageMetadata(BEFORE_CHANGEOVER_LAST_SECOND);
    expect(beforeMeta.title).toBe("January 2027 energy price cap: £2,166 | Grid");
    expect(beforeMeta.description).toBe(december);
    expect(beforeMeta.alternates?.canonical).toBe("/explained/price-cap");
    expect(beforeMeta.openGraph).toMatchObject({
      title: "January 2027 energy price cap: £2,166 | Grid",
      description: december,
    });

    const afterMeta = priceCapPageMetadata(AFTER_CHANGEOVER);
    expect(afterMeta.title).toBe("January 2027 energy price cap: £2,166 | Grid");
    expect(afterMeta.description).toBe(january);
    expect(afterMeta.alternates?.canonical).toBe("/explained/price-cap");
    expect(afterMeta.openGraph).toMatchObject({
      title: "January 2027 energy price cap: £2,166 | Grid",
      description: january,
    });
    expect(pageDescriptionLength(december)).toBeLessThanOrEqual(DESCRIPTION_MAX_CHARS);
    expect(pageDescriptionLength(january)).toBeLessThanOrEqual(DESCRIPTION_MAX_CHARS);
  });

  it("reconciles the default Direct Debit bill to the published typical cap", () => {
    const january = PRICE_CAP_REGIONS_JAN_2027.regions[0]!;
    expect(january.id).toBe("gb-average");
    const dual = estimatePriceCapBill({
      electricity: january.electricity,
      gas: january.gas,
      electricityKwh: PRICE_CAP_ELECTRICITY_KWH,
      gasKwh: PRICE_CAP_GAS_KWH,
      fuel: "dual",
    });
    expect(dual.electricityGbp).toBe(1017);
    expect(dual.gasGbp).toBe(1149);
    expect(dual.electricityGbp + dual.gasGbp).toBe(dual.annualGbp);
    expect(dual.annualGbp).toBe(2166);
    expect(dual.monthlyGbp).toBe(180.5);

    const october = estimatePriceCapBill({
      electricity: { unitPencePerKwh: 26.32, standingChargePencePerDay: 54.83 },
      gas: { unitPencePerKwh: 7.97, standingChargePencePerDay: 29.68 },
      electricityKwh: PRICE_CAP_ELECTRICITY_KWH,
      gasKwh: PRICE_CAP_GAS_KWH,
      fuel: "dual",
    });
    expect(october.annualGbp).toBe(1723);

    const electricityOnly = estimatePriceCapBill({
      electricity: january.electricity,
      gas: january.gas,
      electricityKwh: PRICE_CAP_ELECTRICITY_KWH,
      gasKwh: PRICE_CAP_GAS_KWH,
      fuel: "electricity",
    });
    expect(electricityOnly.annualGbp).toBe(1017);
    expect(electricityOnly.gasGbp).toBe(0);
  });

  it("stores every verified January 2027 Direct Debit regional rate", () => {
    expect(PRICE_CAP_REGION_SOURCE.url).toContain("ofgem.gov.uk");
    expect(PRICE_CAP_REGIONS_JAN_2027.regions).toHaveLength(15);
    const gb = PRICE_CAP_REGIONS_JAN_2027.regions.find((row) => row.id === "gb-average");
    expect(gb?.electricity).toEqual(JANUARY_2027_PRICE_CAP?.electricity);
    expect(gb?.gas).toEqual(JANUARY_2027_PRICE_CAP?.gas);
    const london = PRICE_CAP_REGIONS_JAN_2027.regions.find((row) => row.id === "london");
    expect(london?.electricity).toEqual({ unitPencePerKwh: 33.08, standingChargePencePerDay: 42.88 });
    expect(london?.gas).toEqual({ unitPencePerKwh: 11.14, standingChargePencePerDay: 30.19 });
    const merseyside = PRICE_CAP_REGIONS_JAN_2027.regions.find(
      (row) => row.id === "merseyside-and-northern-wales",
    );
    expect(merseyside?.electricity.standingChargePencePerDay).toBe(67.59);
    expect(merseyside?.electricity.unitPencePerKwh).toBe(34.44);
  });
});
