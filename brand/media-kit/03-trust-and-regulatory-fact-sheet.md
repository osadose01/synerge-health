# Synerge Health — Trust, Clinical Governance & Security Fact Sheet

> **Africa's healthtech venture studio**  
> Architecture, clinical governance, financial integrity, and data protection standards across Synerge Health and portfolio ventures (`Metis POS`, `Mercure Supplier OS`).

---

## 1. Clinical & Regulatory Alignment (African Markets & Nigeria)

Every venture co-built at Synerge Health begins with local care workflows, regulatory accountability, and counter/depot ergonomics rather than generic software assumptions.

| Domain | Standard / Regulatory Authority | How Synerge Health Ventures Enforce It |
| :--- | :--- | :--- |
| **Dispensing & Premises Compliance** | Pharmacists Council of Nigeria (**PCN**) | Pharmacy counter profiles and thermal dispense receipts carry verified Superintendent Pharmacist and PCN premises licence headers, paired with role-based access control separating pharmacist, manager, and cashier capabilities. |
| **Batch & Lot Authentication** | National Agency for Food and Drug Administration and Control (**NAFDAC**) | Product catalogues, inventory audits, and wholesale manifests track NAFDAC registration numbers, manufacturer details, lot numbers, and standard barcode identifiers for end-to-end recall traceability. |
| **Expiry & First-Expired, First-Out (FEFO)** | Clinical dispensary safety | Automated FEFO lot picking prioritises the shortest-dated usable batch at checkout and blocks expired stock dispensing with immutable movement ledgers. |
| **Good Distribution Practice (GDP)** | Cold-chain storage & cargo integrity | Wholesale cold-chain distribution tracks temperature-controlled biopharma telemetry with automated excursion alerts, tamper-evident dispatch verification, and GPS Proof-of-Delivery. |
| **Health Privacy & Form Hygiene** | Nigeria Data Protection Act (**NDPA**) | Public studio forms strictly prohibit submission of patient-identifying or sensitive clinical data. Operational clinical records apply tenant/branch scoping and encryption at rest. |

---

## 2. Financial & Nigerian Tax Integrity

- **Nigerian Naira (`₦`) Double-Entry Ledgers:** Retail POS transactions and B2B wholesale invoices maintain balanced, replay-safe accounting entries across sales, cost of goods sold, Net 30 revolving credit lines, disputes, and repayments.
- **Nigerian VAT & Exempt Pharmaceutical Schedule:** Line-item tax logic separates statutory Nigerian Value Added Tax on standard over-the-counter items from VAT-exempt essential medicines across counter receipts and financial statements.
- **Verified Nigerian Payment Rails:** Supports cash, instant bank transfers, verified digital settlements, HMO/insurer split-billing, and closed-period till reconciliation.

---

## 3. Infrastructure Security, Offline Resilience & Data Protection

- **Web & Edge Security:** The studio web platform (`synergehealth.com`) enforces strict Content Security Policy headers, abuse rate limiting, and encrypted data storage with defined retention policies.
- **Zero-Latency Offline Continuity:** Retail dispensaries run offline-first with encrypted local persistence, keeping counter sales, barcode lookup, and receipt printing active through power switchovers and network outages, with reliable background synchronisation when connectivity returns.
- **Tenant, Branch & Depot Isolation:** Every query and mutation enforces scoped authentication across tenant organisations, pharmacy branches, wholesale depots, and staff terminal sessions.
- **Transport & Storage Encryption:** Modern TLS encryption in transit across all web and API routes, paired with encrypted database backups and encryption at rest.

---

## 4. Claims & Clinical Communication Standard

- Studio documentation and venture materials describe **clinical workflows and operational oversight** clearly without making medical diagnoses or unverified outcome claims.
- Statistics, case examples, and testimonials require verified source documentation and explicit written approval prior to external publication.
