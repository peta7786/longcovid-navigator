// Verified resources the bot is allowed to point people to.
// The bot is told to ONLY recommend things from this list, so every link
// and fact it gives can be traced back to an official source.
// Last checked: December 2026. Re-check before any real use.

export const LAST_CHECKED = "December 2026";

export const RESOURCES = [
  {
    id: "ei-sickness",
    name: "EI sickness benefits (federal)",
    area: "income",
    summary:
      "Up to 26 weeks of income support if you can't work for medical reasons. Pays 55% of earnings up to a weekly maximum. Usually needs a medical certificate and enough insurable work hours.",
    url: "https://www.canada.ca/en/services/benefits/ei/ei-sickness.html",
  },
  {
    id: "esa-sick-leave",
    name: "Ontario sick leave (Employment Standards Act)",
    area: "employment",
    summary:
      "Most Ontario employees get 3 unpaid, job-protected sick days per calendar year after 2 consecutive weeks with their employer.",
    url: "https://www.ontario.ca/document/your-guide-employment-standards-act-0/sick-leave",
  },
  {
    id: "esa-long-term-illness",
    name: "Ontario long-term illness leave",
    area: "employment",
    summary:
      "Up to 27 weeks of unpaid, job-protected leave in a 52-week period for a serious medical condition. You need 13 consecutive weeks with your employer and a certificate from a qualified health practitioner.",
    url: "https://www.ontario.ca/document/your-guide-employment-standards-act-0/long-term-illness-leave",
  },
  {
    id: "esa-family-caregiver",
    name: "Ontario family caregiver leave",
    area: "caregiving",
    summary:
      "Up to 8 weeks of unpaid, job-protected leave per calendar year for each family member with a serious medical condition. No minimum time on the job. Needs a certificate from a qualified health practitioner.",
    url: "https://www.ontario.ca/document/your-guide-employment-standards-act-0/family-caregiver-leave",
  },
  {
    id: "ei-caregiving",
    name: "EI caregiving benefits (federal)",
    area: "caregiving",
    summary:
      "Income support while caring for a family member. The family caregiver benefit for adults pays up to 15 weeks for someone who is critically ill or injured, certified by a doctor or nurse practitioner. Whether Long COVID qualifies depends on the person's condition.",
    url: "https://www.canada.ca/en/services/benefits/ei/caregiving.html",
  },
  {
    id: "cpp-d",
    name: "CPP disability benefit (federal)",
    area: "income",
    summary:
      "Monthly payments for people who have paid into the Canada Pension Plan and have a severe and prolonged disability that stops them from working regularly.",
    url: "https://www.canada.ca/en/services/benefits/publicpensions/cpp/cpp-disability-benefit.html",
  },
  {
    id: "odsp",
    name: "Ontario Disability Support Program (ODSP)",
    area: "income",
    summary:
      "Ontario income and employment support for people with a disability who are in financial need. Has its own medical and financial eligibility rules.",
    url: "https://www.ontario.ca/page/ontario-disability-support-program",
  },
  {
    id: "hrlsc",
    name: "Human Rights Legal Support Centre",
    area: "legal",
    summary:
      "Free legal help in Ontario if you think you've been treated unfairly because of a disability, for example an employer refusing to accommodate you.",
    url: "https://hrlsc.on.ca/",
  },
  {
    id: "legal-aid",
    name: "Legal Aid Ontario and community legal clinics",
    area: "legal",
    summary:
      "Free or low-cost legal help for people with low income, including community legal clinics that handle disability benefits, employment and income support issues.",
    url: "https://www.legalaid.on.ca/",
  },
  {
    id: "steps-to-justice",
    name: "Steps to Justice (CLEO)",
    area: "legal",
    summary:
      "Plain-language, step-by-step answers to common legal questions in Ontario, including work, income assistance and disability.",
    url: "https://stepstojustice.ca/",
  },
  {
    id: "211",
    name: "211 Ontario",
    area: "navigation",
    summary:
      "Free, confidential phone and online service that connects people to local community, social and government services. Call or text 2-1-1.",
    url: "https://211ontario.ca/",
  },
];

export function resourcesAsText() {
  return RESOURCES.map(
    (r) => `- [${r.id}] ${r.name} (${r.area}): ${r.summary} Link: ${r.url}`
  ).join("\n");
}
