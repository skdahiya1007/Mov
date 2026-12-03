/**
 * Development seed. Creates one login per role plus realistic, clearly fictional CRM records.
 * Public content is limited to general, verifiable process information with links to official sources.
 * Company facts, team profiles, credentials, statistics and success stories are NOT invented:
 * they are left empty (or as unpublished drafts) to be completed with verified information in Administration.
 *
 * Run against a development database only:  npx tsx scripts/seed.ts
 */
import { createClient } from '@supabase/supabase-js';
import fs from 'node:fs';

for (const line of fs.readFileSync('.env.local', 'utf8').split('\n')) {
  const m = line.match(/^([A-Z_]+)=(.*)$/);
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
}
const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
if (!/localhost|127\.0\.0\.1/.test(url) && process.env.ALLOW_REMOTE_SEED !== 'yes') {
  console.error('Refusing to seed a non-local database. Set ALLOW_REMOTE_SEED=yes for a staging project.');
  process.exit(1);
}
const db = createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
const ins = (t: string, rows: unknown) => db.from(t).insert(rows as never, { defaultToNull: false });
const PASSWORD = 'MovesEdu-dev-2026';
const U = (id: string) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1600&q=70`;

async function must<T>(p: PromiseLike<{ data: T; error: unknown }>, label: string): Promise<NonNullable<T>> {
  const { data, error } = await p;
  if (error) { console.error(label, error); process.exit(1); }
  return data as NonNullable<T>;
}

const staff = [
  { key: 'super', email: 'superadmin@example.com', name: 'Dev Super Admin', role: 'super_admin', title: 'Platform owner' },
  { key: 'admin', email: 'admin@example.com', name: 'Dev Company Admin', role: 'company_admin', title: 'Operations' },
  { key: 'c1', email: 'consultant@example.com', name: 'Aisha Rahman (dev)', role: 'consultant', title: 'Immigration Consultant' },
  { key: 'c2', email: 'consultant2@example.com', name: 'Daniel Okafor (dev)', role: 'consultant', title: 'Immigration Consultant' },
  { key: 'cm', email: 'casemanager@example.com', name: 'Priya Nair (dev)', role: 'case_manager', title: 'Case Manager' },
  { key: 'content', email: 'content@example.com', name: 'Leo Martins (dev)', role: 'content_manager', title: 'Content Manager' },
  { key: 'support', email: 'support@example.com', name: 'Sara Haddad (dev)', role: 'support', title: 'Client Support' },
  { key: 'client', email: 'client@example.com', name: 'Ravi Menon (dev client)', role: 'client', title: null },
] as const;

async function main() {
  const ids: Record<string, string> = {};
  for (const s of staff) {
    const { data, error } = await db.auth.admin.createUser({ email: s.email, password: PASSWORD, email_confirm: true, user_metadata: { full_name: s.name } });
    if (error) { console.error(s.email, error.message); process.exit(1); }
    ids[s.key] = data.user!.id;
    await must(db.from('profiles').update({ role: s.role, title: s.title, full_name: s.name }).eq('id', data.user!.id), 'profile');
  }

  await must(ins('company_settings', {
    company_name: 'MovesEdu Immigration',
    tagline: 'Guidance for skilled migration, study and family pathways.',
    about: null, mission: null, email: null, phone: null, whatsapp: null, address: null, website: null,
    logo_url: '/brand/movesedu-logo.jpg', brand_primary: '#2b2622', brand_accent: '#a8754a',
    hero: {
      eyebrow: 'Australia · Canada · Germany',
      title: 'Plan your move with clarity and care.',
      subtitle: 'Start with a free, no-obligation profile assessment. A consultant reviews your details and explains the pathways worth exploring.',
      image: U('1506973035872-a4ec16b8e8d9'),
    },
  }), 'company');

  await must(ins('countries', [
    { code: 'AU', name: 'Australia', flag: '🇦🇺', featured: true, sort: 1 },
    { code: 'CA', name: 'Canada', flag: '🇨🇦', featured: true, sort: 2 },
    { code: 'DE', name: 'Germany', flag: '🇩🇪', featured: true, sort: 3 },
    { code: 'NZ', name: 'New Zealand', flag: '🇳🇿', sort: 4 },
    { code: 'GB', name: 'United Kingdom', flag: '🇬🇧', sort: 5 },
    { code: 'IE', name: 'Ireland', flag: '🇮🇪', sort: 6 },
  ]), 'countries');

  await must(ins('visa_categories', [
    { slug: 'permanent_residency', name: 'Permanent residency', sort: 1 },
    { slug: 'skilled_migration', name: 'Skilled migration', sort: 2 },
    { slug: 'job_seeker', name: 'Job seeker / work', sort: 3 },
    { slug: 'partner_spouse', name: 'Partner / spouse', sort: 4 },
    { slug: 'study', name: 'Study', sort: 5 },
    { slug: 'visitor', name: 'Visitor', sort: 6 },
    { slug: 'family', name: 'Family & parent', sort: 7 },
    { slug: 'other', name: 'Other', sort: 8 },
  ]), 'visa');

  const occ = (country: string, cls: string, list: [string, string][]) => list.map(([code, title]) => ({ code, title, country_code: country, classification: cls }));
  await must(ins('occupations', [
    ...occ('AU', 'ANZSCO', [['261313', 'Software Engineer'], ['261312', 'Developer Programmer'], ['261111', 'ICT Business Analyst'], ['221111', 'Accountant (General)'], ['233211', 'Civil Engineer'], ['233512', 'Mechanical Engineer'], ['233311', 'Electrical Engineer'], ['254499', 'Registered Nurses nec'], ['254412', 'Registered Nurse (Aged Care)'], ['241111', 'Early Childhood (Pre-primary School) Teacher'], ['241411', 'Secondary School Teacher'], ['351311', 'Chef'], ['321211', 'Motor Mechanic (General)'], ['341111', 'Electrician (General)'], ['272511', 'Social Worker']]),
    ...occ('CA', 'NOC 2021', [['21231', 'Software engineers and designers'], ['21232', 'Software developers and programmers'], ['31301', 'Registered nurses and registered psychiatric nurses'], ['11100', 'Financial auditors and accountants'], ['21300', 'Civil engineers'], ['21301', 'Mechanical engineers'], ['21310', 'Electrical and electronics engineers'], ['72200', 'Electricians (except industrial and power system)'], ['63200', 'Cooks'], ['42202', 'Early childhood educators and assistants']]),
    ...occ('DE', 'Profession', [['', 'IT specialist / software developer'], ['', 'Nurse (Pflegefachkraft)'], ['', 'Engineer (mechanical / electrical / civil)'], ['', 'Electrician'], ['', 'Doctor (Arzt / Ärztin)']]),
  ]), 'occupations');

  const services = await must(ins('services', [
    {
      slug: 'australia-pr', title: 'Australia PR', country_code: 'AU', visa_category: 'permanent_residency', icon: 'landmark', featured: true, sort: 1,
      summary: 'Points-tested skilled visas through SkillSelect, including independent, state-nominated and regional pathways.',
      hero_image: U('1506973035872-a4ec16b8e8d9'),
      overview: 'Australia’s permanent skilled visas are points-tested. Applicants usually need a positive skills assessment in an eligible occupation, competent English or better, and an Expression of Interest (EOI) in SkillSelect. Invitations are issued in rounds and depend on the occupation, points score and program settings at the time.',
      highlights: ['Skills assessment guidance for your nominated occupation', 'Points calculation and EOI strategy', 'State and territory nomination options', 'Document checklist and lodgement support'],
      eligibility: ['Occupation on a relevant skilled occupation list', 'Positive skills assessment from the assessing authority', 'Meets the age requirement at the time of invitation', 'Competent English or higher', 'Meets the pass mark on the points test'],
      steps: [{ title: 'Profile review', body: 'We review your occupation, qualifications, experience and English results.' }, { title: 'Skills assessment', body: 'We help you prepare the application to the relevant assessing authority.' }, { title: 'Expression of Interest', body: 'Lodge an EOI in SkillSelect and, where relevant, apply for state nomination.' }, { title: 'Visa application', body: 'After an invitation, prepare and lodge the visa application with supporting evidence.' }],
      documents: ['Passport', 'Skills assessment outcome', 'English test results', 'Qualification certificates and transcripts', 'Employment references and payslips', 'Police certificates and health examinations (when requested)'],
      faqs: [{ q: 'Is a points score a guarantee of an invitation?', a: 'No. Invitations depend on program settings and competition in each round. We explain your options based on current information.' }],
    },
    {
      slug: 'canada-pr', title: 'Canada PR', country_code: 'CA', visa_category: 'permanent_residency', icon: 'leaf', featured: true, sort: 2,
      summary: 'Express Entry and Provincial Nominee Program pathways for skilled workers and graduates.',
      hero_image: U('1517090504586-fde19ea6066f'),
      overview: 'Most skilled applicants apply for Canadian permanent residence through Express Entry, which manages the Federal Skilled Worker, Federal Skilled Trades and Canadian Experience Class programs. Candidates are ranked using the Comprehensive Ranking System (CRS). Provincial Nominee Programs offer additional routes.',
      highlights: ['Program eligibility review (FSW, CEC, FST)', 'Language test and Educational Credential Assessment guidance', 'Express Entry profile preparation', 'Provincial nomination research'],
      eligibility: ['Qualifying skilled work experience', 'Approved language test results', 'Educational Credential Assessment for foreign education (where needed)', 'Proof of funds (where required)'],
      steps: [{ title: 'Eligibility check', body: 'Confirm which Express Entry program or PNP stream fits your profile.' }, { title: 'Tests & ECA', body: 'Complete language tests and educational credential assessment.' }, { title: 'Express Entry profile', body: 'Create your profile and enter the pool.' }, { title: 'ITA & application', body: 'If invited, submit a complete application for permanent residence.' }],
      documents: ['Passport', 'Language test results', 'Educational Credential Assessment', 'Reference letters', 'Proof of funds', 'Police certificates (when requested)'],
      faqs: [{ q: 'What is a CRS score?', a: 'It is the ranking score used in the Express Entry pool. Draw cut-offs change from round to round.' }],
    },
    {
      slug: 'germany-opportunities', title: 'Germany Opportunities', country_code: 'DE', visa_category: 'job_seeker', icon: 'briefcase', featured: true, sort: 3,
      summary: 'Opportunity Card (Chancenkarte), EU Blue Card and skilled worker routes for qualified professionals.',
      hero_image: U('1560969184-10fe8719e047'),
      overview: 'Germany offers several routes for qualified professionals. The Opportunity Card (Chancenkarte), introduced in June 2024, lets eligible applicants come to Germany to look for work. Applicants with a recognised qualification and a qualifying job offer may use the EU Blue Card or the skilled worker residence permit.',
      highlights: ['Qualification recognition guidance', 'Opportunity Card points review', 'EU Blue Card and skilled worker eligibility', 'Job-search and relocation planning'],
      eligibility: ['A university degree or vocational qualification recognised in the country where it was obtained', 'Language skills (German and/or English, depending on the route)', 'Proof of sufficient funds or a qualifying job offer'],
      steps: [{ title: 'Qualification check', body: 'Review recognition of your degree or vocational training.' }, { title: 'Route selection', body: 'Compare the Opportunity Card, EU Blue Card and skilled worker permits.' }, { title: 'Documentation', body: 'Prepare evidence of qualifications, language skills and funds.' }, { title: 'Visa appointment', body: 'Apply through the responsible German mission.' }],
      documents: ['Passport', 'Degree or vocational certificates', 'Recognition documents (where applicable)', 'Language certificates', 'Proof of funds or job offer', 'CV'],
      faqs: [{ q: 'Do I need to speak German?', a: 'It depends on the route. Some routes accept English; German skills can add points or be required.' }],
    },
    {
      slug: 'skilled-migration', title: 'Skilled Migration', visa_category: 'skilled_migration', icon: 'badge-check', sort: 4,
      summary: 'Employer-sponsored and independent skilled visas across our destination countries.',
      hero_image: U('1600880292203-757bb62b4baf'),
      overview: 'Skilled migration programs let qualified workers live and work abroad, either independently or with an employer’s sponsorship. We compare programs across countries against your occupation and experience.',
      highlights: ['Cross-country pathway comparison', 'Employer sponsorship guidance', 'Skills assessment preparation'],
      eligibility: ['Relevant qualifications and experience', 'Language test results', 'Occupation in demand in the destination country'],
      steps: [{ title: 'Assessment', body: 'Review your profile against current programs.' }, { title: 'Strategy', body: 'Choose the route that best fits your goals.' }, { title: 'Application', body: 'Prepare and lodge with full documentation.' }],
      documents: ['Passport', 'CV', 'Qualifications', 'Employment evidence', 'English or other language results'],
    },
    {
      slug: 'spouse-visa', title: 'Spouse & Partner Visa', visa_category: 'partner_spouse', icon: 'heart', sort: 5,
      summary: 'Partner, spouse and dependant visas to keep families together.',
      hero_image: U('1511895426328-dc8714191300'),
      overview: 'Partner and spouse visas depend heavily on evidence of a genuine and continuing relationship. We help you understand the requirements and organise your evidence clearly.',
      highlights: ['Relationship evidence planning', 'Sponsor eligibility review', 'Dependant children inclusion'],
      eligibility: ['A genuine and continuing relationship', 'An eligible sponsor', 'Health and character requirements'],
      steps: [{ title: 'Consultation', body: 'Discuss your relationship history and sponsor details.' }, { title: 'Evidence', body: 'Organise financial, household, social and commitment evidence.' }, { title: 'Lodgement', body: 'Prepare and lodge the application.' }],
      documents: ['Passports', 'Marriage or relationship registration certificate', 'Joint financial records', 'Evidence of shared residence', 'Statements from both partners'],
    },
    {
      slug: 'study-pathways', title: 'Study Pathways', visa_category: 'study', icon: 'graduation-cap', sort: 6,
      summary: 'Course and institution guidance with student visa support.',
      hero_image: U('1523050854058-8df90110c9f1'),
      overview: 'Studying abroad can be a strong first step. We help you choose courses aligned with your career goals and prepare a complete student visa application.',
      highlights: ['Course and institution shortlisting', 'Admission application support', 'Student visa documentation', 'Post-study work options explained'],
      eligibility: ['Offer or confirmation of enrolment', 'Evidence of funds', 'English test results (where required)', 'Genuine student requirements'],
      steps: [{ title: 'Counselling', body: 'Clarify goals, budget and preferred destinations.' }, { title: 'Admissions', body: 'Apply to shortlisted institutions.' }, { title: 'Visa', body: 'Prepare the student visa application.' }],
      documents: ['Passport', 'Academic transcripts', 'English test results', 'Financial documents', 'Statement of purpose'],
    },
    {
      slug: 'visitor-visa', title: 'Visitor Visa', visa_category: 'visitor', icon: 'plane', sort: 7,
      summary: 'Tourist, family visit and business visitor applications.',
      hero_image: U('1436491865332-7a61a109cc05'),
      overview: 'Visitor visas require a clear purpose of visit, ties to your home country and enough funds for the trip. We help you present a complete and consistent application.',
      highlights: ['Purpose-of-visit documentation', 'Invitation letters and itinerary', 'Financial evidence review'],
      eligibility: ['A genuine temporary stay', 'Sufficient funds', 'Health and character requirements'],
      steps: [{ title: 'Review', body: 'Confirm visa type and requirements.' }, { title: 'Documents', body: 'Compile evidence and forms.' }, { title: 'Submission', body: 'Lodge the application and track progress.' }],
      documents: ['Passport', 'Bank statements', 'Employment or study letter', 'Invitation letter (if visiting family)', 'Travel itinerary'],
    },
    {
      slug: 'other-services', title: 'Other Immigration Services', visa_category: 'other', icon: 'compass', sort: 8,
      summary: 'Family, parent, appeals guidance, document reviews and more.',
      hero_image: U('1488646953014-85cb44e25828'),
      overview: 'Not every situation fits a standard category. Tell us about your circumstances and we will explain the options worth exploring, or refer you to an appropriate professional.',
      highlights: ['Parent and family visas', 'Document review', 'Citizenship guidance'],
      eligibility: ['Depends on the specific pathway'],
      steps: [{ title: 'Tell us your situation', body: 'Submit an enquiry or book a consultation.' }, { title: 'Options', body: 'We outline possible routes and next steps.' }],
      documents: ['Passport', 'Any previous visa or refusal letters'],
    },
  ]).select('id, slug'), 'services');
  const svc = Object.fromEntries(services.map((s) => [s.slug, s.id]));

  await must(ins('news_posts', [
    { slug: 'germany-opportunity-card-explained', title: 'Germany’s Opportunity Card, explained', category: 'Explainer', country_code: 'DE', image: U('1560969184-10fe8719e047'), published: true, published_at: '2026-11-18', source_url: 'https://www.make-it-in-germany.com/en/visa-residence/types/job-search-opportunity-card',
      excerpt: 'A points-based job-search permit for qualified professionals, available since June 2024.',
      body: 'The Opportunity Card (Chancenkarte) allows eligible applicants to come to Germany to look for work. Applicants with fully recognised qualifications may qualify directly; others need a recognised degree or vocational qualification from their home country, basic language skills and enough points under the selection criteria.\n\nPoints can be awarded for factors such as partial recognition, work experience, language skills, age, previous stays in Germany and a qualification in a shortage occupation. Applicants must also show they can support themselves during the job search.\n\nCriteria can change. Always confirm the current rules on the official Make it in Germany portal or with the German mission responsible for your place of residence.' },
    { slug: 'how-express-entry-works', title: 'How Canada’s Express Entry system works', category: 'Explainer', country_code: 'CA', image: U('1517090504586-fde19ea6066f'), published: true, published_at: '2026-11-10', source_url: 'https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry.html',
      excerpt: 'Profiles, the CRS ranking and invitation rounds in plain language.',
      body: 'Express Entry is the online system Canada uses to manage applications for three federal economic programs. Eligible candidates create a profile and are ranked using the Comprehensive Ranking System (CRS).\n\nImmigration, Refugees and Citizenship Canada holds regular rounds of invitations. Some rounds are general; others target specific programs or categories. Cut-off scores vary by round.\n\nCheck the official Government of Canada website for the latest rounds and criteria.' },
    { slug: 'skillselect-eoi-guide', title: 'Australia’s SkillSelect and your Expression of Interest', category: 'Explainer', country_code: 'AU', image: U('1506973035872-a4ec16b8e8d9'), published: true, published_at: '2026-11-03', source_url: 'https://immi.homeaffairs.gov.au/visas/working-in-australia/skillselect',
      excerpt: 'What happens after you submit an EOI, and why your points claim must be accurate.',
      body: 'SkillSelect is the online system used by the Australian Government to manage skilled migration. Applicants submit an Expression of Interest (EOI) and may be invited to apply for a visa.\n\nPoints claimed in an EOI must be accurate and supported by evidence when you apply. State and territory governments can also nominate candidates through SkillSelect.\n\nRefer to the Department of Home Affairs website for current invitation information.' },
    { slug: 'organising-partner-visa-evidence', title: 'Organising evidence for a partner visa', category: 'Guide', image: U('1511895426328-dc8714191300'), published: true, published_at: '2026-10-27',
      excerpt: 'A practical way to structure financial, household, social and commitment evidence.',
      body: 'Partner and spouse visa decisions rely on evidence of a genuine relationship. Many applicants find it helpful to organise documents into four groups: financial aspects, the nature of the household, social context and commitment to each other.\n\nLabel files clearly, keep translations with originals and write a short index. Your consultant will review requirements for your destination country.' },
    { slug: 'choosing-an-english-test', title: 'Choosing an English test for migration', category: 'Guide', image: U('1454165804606-c3d57bc86b40'), published: true, published_at: '2026-10-20',
      excerpt: 'Accepted tests differ by country and visa. Check before you book.',
      body: 'Each country publishes the language tests it accepts for each visa type, and the scores required can differ by program. Before booking a test, confirm it is accepted for your intended pathway and note how long results remain valid.' },
  ]), 'news');

  await must(ins('opportunities', [
    { kind: 'pathway', title: 'Skilled Independent visa (subclass 189)', country_code: 'AU', visa_category: 'permanent_residency', category: 'Points-tested', summary: 'Permanent visa for invited skilled workers who are not sponsored by an employer, state or family member.', source_url: 'https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/skilled-independent-189' },
    { kind: 'pathway', title: 'Skilled Nominated visa (subclass 190)', country_code: 'AU', visa_category: 'permanent_residency', category: 'State nominated', summary: 'Permanent visa for skilled workers nominated by an Australian state or territory government.', source_url: 'https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/skilled-nominated-190' },
    { kind: 'pathway', title: 'Skilled Work Regional (Provisional) visa (subclass 491)', country_code: 'AU', visa_category: 'skilled_migration', category: 'Regional', summary: 'Provisional visa for skilled workers who want to live and work in regional Australia.', source_url: 'https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/skilled-work-regional-provisional-491' },
    { kind: 'pathway', title: 'Express Entry: Federal Skilled Worker Program', country_code: 'CA', visa_category: 'permanent_residency', category: 'Express Entry', summary: 'For skilled workers with foreign work experience who meet the program’s selection factors.', source_url: 'https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry/who-can-apply/federal-skilled-workers.html' },
    { kind: 'pathway', title: 'Express Entry: Canadian Experience Class', country_code: 'CA', visa_category: 'permanent_residency', category: 'Express Entry', summary: 'For skilled workers with recent Canadian work experience.', source_url: 'https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry/who-can-apply/canadian-experience-class.html' },
    { kind: 'pathway', title: 'Provincial Nominee Program', country_code: 'CA', visa_category: 'permanent_residency', category: 'Provincial', summary: 'Provinces and territories nominate people who want to settle there and contribute to the local economy.', source_url: 'https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/provincial-nominees.html' },
    { kind: 'pathway', title: 'Opportunity Card (Chancenkarte)', country_code: 'DE', visa_category: 'job_seeker', category: 'Job search', summary: 'Points-based permit to look for work in Germany for qualified professionals.', source_url: 'https://www.make-it-in-germany.com/en/visa-residence/types/job-search-opportunity-card' },
    { kind: 'pathway', title: 'EU Blue Card (Germany)', country_code: 'DE', visa_category: 'skilled_migration', category: 'Employment', summary: 'Residence permit for university graduates with a qualifying job offer in Germany.', source_url: 'https://www.make-it-in-germany.com/en/visa-residence/types/eu-blue-card' },
    { kind: 'occupation', title: 'Software Engineer', occupation_code: 'ANZSCO 261313', country_code: 'AU', category: 'ICT', summary: 'Occupation profile. Check current skilled occupation lists and assessing authority requirements before applying.' },
    { kind: 'occupation', title: 'Registered nurses', occupation_code: 'NOC 31301', country_code: 'CA', category: 'Healthcare', summary: 'Occupation profile. Provincial licensing is required to practise; check current Express Entry category-based rounds.' },
    { kind: 'occupation', title: 'Civil Engineer', occupation_code: 'ANZSCO 233211', country_code: 'AU', category: 'Engineering', summary: 'Occupation profile. Skills assessment is typically through the relevant engineering assessing authority.' },
    { kind: 'occupation', title: 'Nursing professional (Pflegefachkraft)', country_code: 'DE', category: 'Healthcare', summary: 'Occupation profile. Professional recognition is required to work as a nurse in Germany.' },
    { kind: 'update', title: 'Check the latest Express Entry rounds', country_code: 'CA', category: 'Invitation rounds', summary: 'Round results and cut-off scores are published by IRCC after each draw.', source_url: 'https://www.canada.ca/en/immigration-refugees-citizenship/corporate/mandate/policies-operational-instructions-agreements/ministerial-instructions/express-entry-rounds.html' },
    { kind: 'update', title: 'SkillSelect invitation rounds', country_code: 'AU', category: 'Invitation rounds', summary: 'The Department of Home Affairs publishes invitation round information on its website.', source_url: 'https://immi.homeaffairs.gov.au/visas/working-in-australia/skillselect/invitation-rounds' },
  ]), 'opportunities');

  await must(ins('faqs', [
    { category: 'Assessment', sort: 1, question: 'Is the free assessment a guarantee that I am eligible?', answer: 'No. The free assessment gives a preliminary, indicative view based on the information you provide. It is not legal advice or a guarantee of eligibility. A consultant reviews every submission and contacts you to discuss next steps.' },
    { category: 'Assessment', sort: 2, question: 'How long does it take to hear back after an assessment?', answer: 'A member of our team reviews your submission and contacts you using your preferred contact method. Response times depend on volume.' },
    { category: 'General', sort: 3, question: 'Which countries do you help with?', answer: 'Our main focus is Australia, Canada and Germany, and we also advise on other destinations listed on our Services page.' },
    { category: 'Documents', sort: 4, question: 'How are my documents protected?', answer: 'Documents are stored in private, access-controlled storage. Only you and authorised staff working on your case can open them, and every access-related change is logged.' },
    { category: 'Documents', sort: 5, question: 'How do I upload documents?', answer: 'Sign in to the client portal, open your case and upload each requested document from the Documents section. Accepted formats are PDF, JPG, PNG, WEBP and DOCX up to 25 MB.' },
    { category: 'Fees', sort: 6, question: 'What are your fees?', answer: 'Fees depend on the service and your circumstances. They are confirmed in writing before any paid work starts. Government fees are separate.' },
    { category: 'General', sort: 7, question: 'Can you lodge my application for me?', answer: 'We can prepare and manage your application as described in your service agreement. Requirements for representation differ between countries.' },
  ]), 'faqs');

  await must(ins('help_articles', [
    { slug: 'completing-the-free-assessment', kind: 'guide', category: 'Getting started', title: 'Completing the free assessment', summary: 'What information to have ready and what happens next.', body: 'Have your passport details, highest qualification, work history dates and any language test results to hand.\n\n1. Choose your destination country and visa category.\n2. Search for your occupation and select the closest match.\n3. Enter your education, experience, age and language scores.\n4. Add your contact details and submit.\n\nYou will see an indicative summary. A consultant then reviews your details and contacts you.' },
    { slug: 'using-the-client-portal', kind: 'tutorial', category: 'Client portal', title: 'Using the client portal', summary: 'Track your application, upload documents and message your consultant.', body: 'After signing in you will see your case status, the documents requested from you and messages from your consultant.\n\nTo upload a document, open the Documents list and choose Upload next to the requested item. You will be notified when it is reviewed.' },
    { slug: 'preparing-documents', kind: 'guide', category: 'Documents', title: 'Preparing clear, complete documents', summary: 'Scanning, naming and translating documents.', body: 'Scan each document in colour at a readable resolution. Combine multi-page documents into one PDF. Name files clearly, for example passport-bio-page.pdf. Include certified translations for documents not in English.' },
    { slug: 'application-board-for-staff', kind: 'tutorial', category: 'Staff', audience: 'staff', title: 'Working with the Application Board', summary: 'Moving cases between stages and keeping history accurate.', body: 'Drag a case card to a new column to move its stage. You can add a note explaining the change; every move is recorded in the case timeline and the audit log. Only roles with the “Move stage” permission can move cards.' },
    { slug: 'messages-inbox-for-staff', kind: 'tutorial', category: 'Staff', audience: 'staff', title: 'Handling client conversations', summary: 'Assignments, internal notes and follow-up reminders.', body: 'Assign each conversation to a consultant. Use internal notes for context that the client must not see. Add a follow-up reminder to be notified when it is due.' },
  ]), 'help');

  // Drafts only: these must be replaced with verified information before publishing.
  await must(ins('success_stories', [
    { client_display_name: 'SAMPLE – replace', country_code: 'CA', visa_category: 'permanent_residency', headline: 'Draft story for workflow testing', story: 'Development sample. Do not publish. Replace with a verified client story and record consent before publishing.', verified: false, consent_on_file: false, published: false },
    { client_display_name: 'SAMPLE – replace', country_code: 'AU', visa_category: 'skilled_migration', headline: 'Draft story awaiting verification', story: 'Development sample. Do not publish.', verified: false, consent_on_file: false, published: false },
  ]), 'stories');
  await must(ins('videos', [
    { title: 'SAMPLE – Company introduction (replace URL)', category: 'company', description: 'Draft entry. Add your company introduction video URL and publish.', video_url: 'https://www.youtube.com/watch?v=REPLACE_ME', published: false },
    { title: 'SAMPLE – How the free assessment works (replace URL)', category: 'educational', description: 'Draft entry.', video_url: 'https://www.youtube.com/watch?v=REPLACE_ME', published: false },
  ]), 'videos');
  await must(ins('team_members', [
    { name: 'Draft profile – replace', role_title: 'Immigration Consultant', bio: 'Add verified name, credentials and photo before publishing.', is_consultant: true, published: false },
  ]), 'team');

  // ---------------- CRM development data (fictional people) ----------------
  const clientRows = [
    ['Ravi Menon (dev client)', 'client@example.com', 'India', 'Software Engineer'],
    ['Meera Shah', 'meera.shah@example.com', 'India', 'Registered Nurse'],
    ['Tomasz Nowak', 'tomasz.nowak@example.com', 'Poland', 'Civil Engineer'],
    ['Fatima Al-Sayed', 'fatima.alsayed@example.com', 'UAE', 'Accountant'],
    ['Joseph Mwangi', 'joseph.mwangi@example.com', 'Kenya', 'Electrician'],
    ['Ana Souza', 'ana.souza@example.com', 'Brazil', 'Mechanical Engineer'],
    ['Nikhil Varma', 'nikhil.varma@example.com', 'India', 'Student'],
    ['Grace Lim', 'grace.lim@example.com', 'Malaysia', 'Early Childhood Teacher'],
    ['Omar Haddad', 'omar.haddad@example.com', 'Jordan', 'IT Business Analyst'],
    ['Chen Wei', 'chen.wei@example.com', 'China', 'Chef'],
    ['Lucia Romero', 'lucia.romero@example.com', 'Mexico', 'Social Worker'],
    ['Arjun Pillai', 'arjun.pillai@example.com', 'India', 'Developer Programmer'],
  ];
  const clients = await must(ins('clients', clientRows.map(([full_name, email, nationality, profession], i) => ({
    full_name, email, nationality, profession, phone: `+10000000${String(i).padStart(3, '0')}`, whatsapp: `+10000000${String(i).padStart(3, '0')}`,
    user_id: i === 0 ? ids.client : null,
  }))).select('id, full_name'), 'clients');

  const stages = ['new_enquiry', 'initial_assessment', 'documents_pending', 'under_review', 'consultation_scheduled', 'application_preparation', 'submitted', 'decision_received', 'closed'];
  const caseDefs = [
    [0, 'australia-pr', 'AU', 'permanent_residency', 'Skilled Nominated (190) – Software Engineer', 'documents_pending', 'c1', 'high'],
    [1, 'canada-pr', 'CA', 'permanent_residency', 'Express Entry – Registered nurse', 'under_review', 'c1', 'normal'],
    [2, 'germany-opportunities', 'DE', 'job_seeker', 'Opportunity Card – Civil engineer', 'initial_assessment', 'c2', 'normal'],
    [3, 'australia-pr', 'AU', 'permanent_residency', 'Skilled Independent (189) – Accountant', 'consultation_scheduled', 'c2', 'normal'],
    [4, 'canada-pr', 'CA', 'permanent_residency', 'Federal Skilled Trades – Electrician', 'application_preparation', 'c1', 'urgent'],
    [5, 'germany-opportunities', 'DE', 'skilled_migration', 'EU Blue Card – Mechanical engineer', 'submitted', 'c2', 'normal'],
    [6, 'study-pathways', 'CA', 'study', 'Study permit – Postgraduate diploma', 'new_enquiry', null, 'low'],
    [7, 'australia-pr', 'AU', 'skilled_migration', 'Skilled Work Regional (491) – ECT', 'decision_received', 'c1', 'normal'],
    [8, 'canada-pr', 'CA', 'permanent_residency', 'Provincial Nominee – IT business analyst', 'new_enquiry', 'c2', 'normal'],
    [9, 'visitor-visa', 'AU', 'visitor', 'Visitor visa – family visit', 'closed', 'c1', 'low'],
    [10, 'spouse-visa', 'CA', 'partner_spouse', 'Spousal sponsorship', 'documents_pending', 'c2', 'high'],
    [11, 'australia-pr', 'AU', 'permanent_residency', 'Skilled Independent (189) – Developer programmer', 'closed', 'c1', 'normal'],
  ] as const;
  const cases = await must(ins('cases', caseDefs.map(([ci, s, cc, vc, title, stage, cons, pr], i) => ({
    client_id: clients[ci].id, service_id: svc[s], country_code: cc, visa_category: vc, title, stage, priority: pr,
    assigned_consultant: cons ? ids[cons] : null, case_manager: ids.cm, board_position: i * 1000,
    summary: 'Development record for testing workflows.', target_date: new Date(Date.now() + (30 + i * 9) * 864e5).toISOString().slice(0, 10),
    status: i === 11 ? 'archived' : 'active', archived_reason: i === 11 ? 'Closed – development sample' : null,
  }))).select('id, reference, stage, client_id'), 'cases');

  // Stage history for realism: walk each case through prior stages
  const hist = cases.flatMap((c, i) => stages.slice(1, stages.indexOf(c.stage) + 1).map((st, j) => ({
    case_id: c.id, from_stage: stages[j], to_stage: st, changed_by: ids.cm, note: j === 0 ? 'Initial review completed' : null,
    created_at: new Date(Date.now() - (stages.indexOf(c.stage) - j) * 6 * 864e5 - i * 3600e3).toISOString(),
  })));
  if (hist.length) await must(ins('case_stage_history', hist), 'history');

  const docs = cases.slice(0, 8).flatMap((c, i) => [
    { case_id: c.id, name: 'Passport bio page', doc_type: 'identity', status: i % 3 === 0 ? 'requested' : 'verified' },
    { case_id: c.id, name: 'English test results', doc_type: 'language', status: i % 2 === 0 ? 'requested' : 'received' },
    { case_id: c.id, name: 'Employment reference letter', doc_type: 'employment', status: 'requested' },
  ]);
  await must(ins('case_documents', docs), 'docs');

  await must(ins('case_notes', cases.slice(0, 8).flatMap((c) => [
    { case_id: c.id, author_id: ids.cm, body: 'Client prefers WhatsApp for quick updates. Check employment dates against references.', is_internal: true },
    { case_id: c.id, author_id: ids.c1, body: 'We have received your initial details and will request remaining documents shortly.', is_internal: false },
  ])), 'notes');

  await must(ins('case_followups', cases.slice(0, 6).map((c, i) => ({
    case_id: c.id, title: ['Chase English test results', 'Confirm skills assessment lodged', 'Call client re: work references', 'Send consultation summary', 'Review draft application', 'Check submission acknowledgement'][i],
    due_at: new Date(Date.now() + (i - 2) * 864e5).toISOString(), assigned_to: i % 2 ? ids.c2 : ids.c1, created_by: ids.cm,
  }))), 'followups');

  const enq = await must(ins('enquiries', [
    { full_name: 'Hannah Becker', email: 'hannah.becker@example.com', phone: '+10000000101', country_code: 'DE', visa_category: 'job_seeker', profession: 'Software developer', message: 'I have a computer science degree and 4 years of experience. Interested in the Opportunity Card.', source: 'contact', whatsapp_opt_in: true },
    { full_name: 'Samuel Adeyemi', email: 'samuel.adeyemi@example.com', phone: '+10000000102', country_code: 'CA', visa_category: 'permanent_residency', profession: 'Accountant', message: 'Would like to understand Express Entry options for my family.', source: 'contact' },
    { full_name: 'Yuki Tanaka', email: 'yuki.tanaka@example.com', country_code: 'AU', visa_category: 'study', profession: 'Graduate', message: 'Looking at a master’s program in Melbourne.', source: 'contact' },
    { full_name: 'Carlos Ruiz', email: 'carlos.ruiz@example.com', phone: '+10000000104', country_code: 'AU', visa_category: 'permanent_residency', profession: 'Civil Engineer', source: 'assessment' },
  ]).select('id'), 'enquiries');
  await must(db.from('enquiries').update({ status: 'contacted', assigned_to: ids.support }).eq('id', enq[1].id), 'enq upd');

  await must(ins('appointments', [
    { client_id: clients[3].id, case_id: cases[3].id, consultant_id: ids.c2, starts_at: new Date(Date.now() + 2 * 864e5).toISOString(), mode: 'video', status: 'confirmed', notes: 'Discuss points breakdown' },
    { enquiry_id: enq[0].id, starts_at: new Date(Date.now() + 3 * 864e5).toISOString(), mode: 'whatsapp', status: 'requested', notes: 'Requested via contact form' },
    { client_id: clients[0].id, case_id: cases[0].id, consultant_id: ids.c1, starts_at: new Date(Date.now() + 5 * 864e5).toISOString(), mode: 'phone', status: 'confirmed' },
  ]), 'appointments');

  const convs = await must(ins('conversations', [
    { client_id: clients[0].id, case_id: cases[0].id, channel: 'portal', subject: 'Skills assessment documents', assigned_to: ids.c1 },
    { client_id: clients[1].id, case_id: cases[1].id, channel: 'whatsapp', contact_handle: '+10000000001', subject: 'WhatsApp', assigned_to: ids.c1 },
    { client_id: clients[2].id, case_id: cases[2].id, channel: 'email', contact_handle: 'tomasz.nowak@example.com', subject: 'Recognition of engineering degree', assigned_to: ids.c2 },
    { client_id: clients[10].id, case_id: cases[10].id, channel: 'whatsapp', contact_handle: '+10000000010', subject: 'WhatsApp', assigned_to: null },
  ]).select('id'), 'convs');
  const msg = (c: number, direction: string, body: string, mins: number, sender?: string) => ({
    conversation_id: convs[c].id, direction, body, sender_id: sender ?? null, delivery_status: direction === 'inbound' ? 'received' : 'recorded',
    created_at: new Date(Date.now() - mins * 60e3).toISOString(),
  });
  await must(ins('messages', [
    msg(0, 'outbound', 'Hi Ravi, please upload your passport bio page and English results when ready.', 2900, ids.c1),
    msg(0, 'inbound', 'Thanks! I will upload the passport today. My test is next week.', 2800, ids.client),
    msg(0, 'note', 'Client booked test for next week; set reminder.', 2790, ids.c1),
    msg(1, 'inbound', 'Hello, is there any update on my file?', 400),
    msg(1, 'outbound', 'Hi Meera, your file is under review. We will update you by Friday.', 380, ids.c1),
    msg(2, 'inbound', 'Attached is the curriculum from my university. Does it help with recognition?', 1500),
    msg(3, 'inbound', 'Hi, we got married last month. What documents do we need for sponsorship?', 45),
  ]), 'messages');

  await must(ins('saved_items', [
    { user_id: ids.client, item_type: 'service', item_id: svc['australia-pr'], collection: 'My pathways' },
  ]), 'saved');

  await must(ins('support_requests', [
    { name: 'Ravi Menon (dev client)', email: 'client@example.com', user_id: ids.client, subject: 'Cannot find where to upload references', body: 'Where do I upload my employment references?', category: 'Portal' },
  ]), 'support');

  console.log(`Seeded. Dev logins (password ${PASSWORD}):`);
  for (const s of staff) console.log(`  ${s.role.padEnd(16)} ${s.email}`);
}
main();
