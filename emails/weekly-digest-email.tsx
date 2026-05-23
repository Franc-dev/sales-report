import {
  Body, Container, Head, Heading, Html, Link, Preview, Section, Text,
} from "@react-email/components";

interface RepSummary {
  name: string;
  callsMade: number;
  meetingsHeld: number;
  newLeads: number;
  proposalsSent: number;
  dealsClosedCount: number;
  revenueClosed: number;
}

interface BlockerItem {
  repName: string;
  date: string;
  text: string;
}

interface WeeklyDigestEmailProps {
  weekEnding: string;
  reps: RepSummary[];
  blockers: BlockerItem[];
  dashboardUrl: string;
}

export function WeeklyDigestEmail({ weekEnding, reps, blockers, dashboardUrl }: WeeklyDigestEmailProps) {
  return (
    <Html>
      <Head />
      <Preview>Weekly sales digest — {weekEnding}</Preview>
      <Body style={{ backgroundColor: "#f7f9f3", fontFamily: "DM Sans, sans-serif" }}>
        <Container style={{ maxWidth: 600, margin: "0 auto", backgroundColor: "#ffffff", border: "1px solid #000" }}>
          <Section style={{ padding: "32px 40px", borderBottom: "1px solid #000" }}>
            <Heading style={{ fontSize: 24, fontWeight: 700, margin: 0 }}>Weekly Digest — {weekEnding}</Heading>
          </Section>
          <Section style={{ padding: "32px 40px" }}>
            <Heading as="h2" style={{ fontSize: 16, fontWeight: 600 }}>Team Activity</Heading>
            <table style={{ width: "100%", borderCollapse: "collapse", fontFamily: "monospace", fontSize: 13 }}>
              <thead>
                <tr style={{ background: "#f0f0f0", borderBottom: "1px solid #000" }}>
                  <th style={{ textAlign: "left", padding: "6px 8px" }}>Rep</th>
                  <th style={{ textAlign: "right", padding: "6px 8px" }}>Calls</th>
                  <th style={{ textAlign: "right", padding: "6px 8px" }}>Meetings</th>
                  <th style={{ textAlign: "right", padding: "6px 8px" }}>Closed</th>
                  <th style={{ textAlign: "right", padding: "6px 8px" }}>Revenue</th>
                </tr>
              </thead>
              <tbody>
                {reps.map((rep, i) => (
                  <tr key={i} style={{ borderBottom: "1px solid #ddd" }}>
                    <td style={{ padding: "6px 8px" }}>{rep.name}</td>
                    <td style={{ textAlign: "right", padding: "6px 8px" }}>{rep.callsMade}</td>
                    <td style={{ textAlign: "right", padding: "6px 8px" }}>{rep.meetingsHeld}</td>
                    <td style={{ textAlign: "right", padding: "6px 8px" }}>{rep.dealsClosedCount}</td>
                    <td style={{ textAlign: "right", padding: "6px 8px" }}>{rep.revenueClosed.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {blockers.length > 0 && (
              <>
                <Heading as="h2" style={{ fontSize: 16, fontWeight: 600, marginTop: 24 }}>Blockers</Heading>
                {blockers.map((b, i) => (
                  <div key={i} style={{ borderLeft: "3px solid #F59E0B", paddingLeft: 12, marginBottom: 12 }}>
                    <Text style={{ margin: 0, fontWeight: 600 }}>{b.repName} — {b.date}</Text>
                    <Text style={{ margin: 0, color: "#333" }}>{b.text}</Text>
                  </div>
                ))}
              </>
            )}

            <Link href={dashboardUrl} style={{ display: "inline-block", marginTop: 24, padding: "10px 24px", backgroundColor: "#4C57E6", color: "#fff", textDecoration: "none", fontWeight: 600, border: "1px solid #000" }}>
              View Dashboard
            </Link>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}
