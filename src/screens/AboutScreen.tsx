import { useState, type ReactNode } from 'react';
import { PageBody, PageHero } from '@/components/PageHero';

const EMAIL = 'support.uroapp@gmail.com';
const LINKEDIN = 'https://www.linkedin.com/in/ghaleb-al-mekhlafi-219675178';

const EDUCATION = [
  { degree: 'MBBS, Second Honors', place: 'Fakeeh College for Medical Sciences', year: '2023' },
  {
    degree: 'BSc Applied Medical Sciences (Anesthesia Technology)',
    place: 'Umm Al-Qura University',
    year: '2016',
  },
];

const linkButton =
  'flex min-h-[44px] flex-1 items-center justify-center rounded-[10px] border border-line bg-navy text-[14px] font-medium text-ink transition-colors hover:border-violet';

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-[16px] border border-line bg-navy-2 p-5">
      <h3 className="mb-2 text-[15px] font-medium">{title}</h3>
      <div className="space-y-3 text-[14px] leading-relaxed text-muted">{children}</div>
    </section>
  );
}

/** The address in full with a Copy button: "Email" does nothing on a phone with no mail app. */
function EmailAddress() {
  const [note, setNote] = useState('');
  async function copy() {
    try {
      await navigator.clipboard.writeText(EMAIL);
      setNote('Copied');
    } catch {
      setNote('Press and hold the address to copy it');
    }
  }
  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <span className="min-w-0 select-text break-all text-ink">{EMAIL}</span>
        <button
          type="button"
          onClick={() => void copy()}
          className="-mr-2 min-h-[44px] shrink-0 px-2 text-[14px] font-medium text-violet"
        >
          Copy
        </button>
      </div>
      <p role="status" className="text-[12px] text-muted-2">{note}</p>
    </div>
  );
}

/** Home and More → About: who made UroApp and why. The wording is the owner's own (2026-12-13). */
export function AboutScreen() {
  return (
    <>
      <PageHero
        eyebrow="About"
        title="Dr. Ghaleb Al-Mekhlafi"
        lede="Urology Resident (R3) · Dr. Soliman Fakeeh Hospital, Jeddah"
      />
      <PageBody narrow>
        <Section title="Why UroApp">
          <p>
            UroApp was built with one goal: to give back to the urology community. It is designed for medical
            students who are curious about urology and want to discover the beauty of this specialty, for my
            fellow residents across the Kingdom of Saudi Arabia, and for consultants who want a trusted
            reference in their pocket. Wherever you are (in the operating room, on the ward, or on call), UroApp
            aims to deliver reliable, evidence-based answers at the point of care.
          </p>
        </Section>

        <Section title="About me">
          <p>
            My path to urology took twelve years. I began as an anesthesia technologist in the operating rooms
            of Dr. Soliman Fakeeh Hospital, then returned to study medicine and graduated with second honors in
            2023. I learned early that setbacks are part of the road. In my father’s words, “even the best of
            horses stumbles.”
          </p>
          <p>
            Today, as a urology resident, I am driven by research and by the belief that better questions and
            curiosity lead to better patient care. My interests lie in surgical innovation, robotic urology, and
            the role of artificial intelligence in clinical practice. And as I continue this journey, I hold on
            to one conviction: my sky has no limits.
          </p>
        </Section>

        <Section title="Patent">
          <p className="font-mono text-[13px] text-ink">Saudi Patent SA 1020256791 B1</p>
          <p>An AI-guided chemotactic microrobotic approach to kidney stone management</p>
        </Section>

        <Section title="Education">
          <ul className="divide-y divide-line">
            {EDUCATION.map((e) => (
              <li key={e.degree} className="py-3 first:pt-0 last:pb-0">
                <p className="text-ink">{e.degree}</p>
                <p className="text-[13px]">
                  {e.place} · <span className="font-mono">{e.year}</span>
                </p>
              </li>
            ))}
          </ul>
        </Section>

        <Section title="Acknowledgements">
          <p>
            I am deeply grateful to my mentors at Dr. Soliman Fakeeh Hospital: my Program Director, Dr. Ahmed
            Abdulsalam, for his guidance and support, and for teaching me that compassion, patient safety, and
            quality of care must always come first; and Professor Raed Anwar Azhar, for his teaching and for
            inspiring me personally. My sincere thanks also go to the other urology consultants and specialists
            and to my fellow residents, whose daily example continues to shape my training. Thank you.
          </p>
          <p className="text-ink">
            A special thank you to my family, and especially to my little brother, Shaker Al-Mekhlafi, my
            backbone, who has always been there for me.
          </p>
        </Section>

        <Section title="Contact">
          <EmailAddress />
          <div className="flex gap-2">
            <a href={`mailto:${EMAIL}`} className={linkButton}>
              Email
            </a>
            <a href={LINKEDIN} target="_blank" rel="noopener noreferrer" className={linkButton}>
              LinkedIn
            </a>
          </div>
        </Section>

        <p className="text-[12px] text-muted-2">
          UroApp supports clinical decision-making and does not replace clinical judgment, institutional
          protocols, or current EAU/AUA guidelines.
        </p>
      </PageBody>
    </>
  );
}
