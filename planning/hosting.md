# BandLords free-tier hosting plan

**Confirmed launch direction** Operate BandLords as a personal, non-commercial project at launch. Use Vercel Hobby for the frontend and its assigned `.vercel.app` URL for the public site. The commercial product remains the longer-term plan. Plan details reviewed December 12, 2026.

## Frontend and public URL

- Vercel assigns a `.vercel.app` URL. The exact project address is assigned at deployment. A custom web domain is not required for this plan. [Vercel deployment domains](https://vercel.com/docs/domains/working-with-domains)
- Vercel Hobby is limited to personal or non-commercial use. Before adding commercial features or operating the deployment commercially, review the hosting plan and choose a tier or provider that supports that use. [Vercel Hobby terms](https://vercel.com/legal/terms) · [Vercel pricing](https://vercel.com/pricing)
- The approved launch flow is a browsable catalogue with a standard link to the band’s merch website or a BandLords **Coming Soon** page. Buy buttons and BandLords checkout are deferred. Check the final external-link presentation against Hobby terms before publishing.
- The Vercel project address is the website address. Resend requires a domain or subdomain controlled by BandLords for sender verification. Public email codes still need a sender decision, which can be separate from the web address. [Resend sender requirements](https://resend.com/docs/dashboard/domains/introduction)

| Layer | Launch candidate | Limits to plan around |
| --- | --- | --- |
| Next.js frontend fallback | Netlify Free | The Next.js adapter supports server rendering and revalidation. The Free plan has a 300-credit monthly hard limit and pauses projects when credits run out. Estimate build, compute, and bandwidth usage. [Next.js support](https://docs.netlify.com/build/frameworks/framework-setup-guides/nextjs/overview/) · [Credit rules](https://docs.netlify.com/manage/billing/billing-for-credit-based-plans/how-credits-work/) |
| Express API | Render Free web service | The service sleeps after 15 idle minutes and can take about a minute to wake. Test what that does to public page rendering and the first signed-in request. Render describes free instances as intended for exploring and previewing. [Render Free limits](https://render.com/docs/free) |
| PostgreSQL, authentication, and images | Supabase Free | The free plan lists a 500 MB database, 1 GB of file storage, and automatic pauses after a week of inactivity. Evaluate a database export and restore process and check media and data transfer usage. [Supabase pricing](https://supabase.com/pricing) |
| Transactional email | Resend Free via Supabase custom SMTP | Supabase's built-in SMTP serves pre-authorised addresses only. Use custom SMTP for public email codes. Resend’s free plan has a 100-email daily cap and requires control of a verified sending domain. [Supabase SMTP](https://supabase.com/docs/guides/auth/auth-smtp) · [Resend pricing](https://resend.com/pricing) · [Sender domains](https://resend.com/docs/dashboard/domains/introduction) |
| Domain-free transactional email candidate | Brevo Free with Supabase custom SMTP | Brevo documents a temporary shared sender address for transactional email from an unauthenticated domain. Its free tier allows 300 sends per day. Validate eligibility and delivery to real inboxes before selecting it. [Brevo sender rules](https://help.brevo.com/hc/en-us/articles/14925263522578-Comply-with-Gmail-Yahoo-and-Microsoft-s-requirements-for-email-senders) · [Brevo free plan](https://help.brevo.com/hc/en-us/articles/208580669-FAQs-What-are-the-limits-of-the-Free-plan) |

## Launch checks

- Measure public archive performance with the API warm and after inactivity. Evaluate caching public archive pages and refreshing them after editorial changes.
- Evaluate Brevo’s temporary shared sender before assuming the team needs a separate domain. Exercise both email codes and Google sign-in before release.
- Estimate peak email demand, database and media growth, and frontend credits against the launch catalogue and expected traffic. Identify the service that would hit its limit first and the upgrade option.
- Keep new vendor subscriptions and purchases pending approval. No provider accounts or deployments are required during planning.
