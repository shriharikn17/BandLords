import Link from "next/link";
import { notFound } from "next/navigation";
import { identityName } from "@/preview/model";
import { AccessLink, Field, MutationForm, Notice, PageIntro, previewMetadata, previewPage, type Search } from "../../../preview-ui";

export const metadata = previewMetadata("Recruitment listing");

export default async function ListingPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Search }) {
  const { state, viewer } = await previewPage();
  const { id } = await params;
  const item = state.listings.find((listing) => listing.id === id);
  if (!item) notFound();
  const path = `/musicians/listings/${item.id}`;
  const owner = viewer?.id === item.owner;
  const applications = viewer ? state.applications.filter((entry) => entry.listing === id && (owner || entry.applicant === viewer.id)) : [];

  return <>
    <Link className="back-link" href="/musicians">← Musicians</Link>
    <PageIntro title={item.title}>{item.kind} · {item.city} · {item.genre} · {item.closed ? "Closed" : "Open"}</PageIntro>
    <Notice value={(await searchParams).notice} />
    <div className="browse-section workspace-stack">
      <section className="workspace-panel"><h2>Opportunity</h2><p className="workspace-text">{item.details}</p>
        {item.band && <p><Link className="inline-link" href={`/bands/${item.band}`}>View the band</Link></p>}
        {!item.closed && (owner ? <div className="workspace-actions">
          <MutationForm command="close-listing" fields={{ id }} path={path} button="Close listing" />
        </div> : !viewer ? <p><AccessLink path={path} /> to apply.</p> : applications.length === 0 &&
          <MutationForm command="apply" fields={{ id }} path={path} button="Send application">
            <Field label="Introduce yourself" name="note" type="textarea" max={1200} required />
          </MutationForm>)}
      </section>
      {applications.length > 0 && viewer && <section className="workspace-panel"><h2>{owner ? "Applications" : "Your application"}</h2>
        {applications.map((application) => {
          const ownContact = owner ? application.ownerContact : application.applicantContact;
          const otherContact = owner ? application.applicantContact : application.ownerContact;
          return <article className="workspace-row" key={application.id}>
            {owner && <h3>{state.profiles.find(({ owner }) => owner === application.applicant)?.name ?? identityName(application.applicant)}</h3>}
            <p>{application.shortlisted ? "Shortlisted" : "Applied"}</p>
            <p className="workspace-text">{application.note}</p>
            {owner && !application.shortlisted && <div className="workspace-actions"><MutationForm command="shortlist" path={path}
              fields={{ id: application.id }} button="Shortlist applicant" /></div>}
            {application.shortlisted && <>
              <p>{ownContact && otherContact ? `Shared contact · ${otherContact}`
                : ownContact ? "Waiting for the other participant to opt in." : "Enter the contact you want to share. Both participants must opt in."}</p>
              <MutationForm command="consent" fields={{ id: application.id }} path={path} button={ownContact ? "Update shared contact" : "Opt in to contact exchange"}>
                <Field label="Your contact" name="contact" value={ownContact} required max={150} />
              </MutationForm>
              {ownContact && <MutationForm command="consent" fields={{ id: application.id }} path={path} button="Withdraw contact sharing" />}
            </>}
          </article>;
        })}
      </section>}
    </div>
  </>;
}
