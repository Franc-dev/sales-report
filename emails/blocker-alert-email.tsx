import {
  Body, Container, Head, Heading, Html, Link, Preview, Section, Text,
} from "@react-email/components";

interface BlockerAlertEmailProps {
  repName: string;
  date: string;
  blockerText: string;
  logUrl: string;
}

export function BlockerAlertEmail({ repName, date, blockerText, logUrl }: BlockerAlertEmailProps) {
  return (
    <Html>
      <Head />
      <Preview>Blocker reported by {repName}</Preview>
      <Body style={{ backgroundColor: "#f7f9f3", fontFamily: "DM Sans, sans-serif" }}>
        <Container style={{ maxWidth: 600, margin: "0 auto", backgroundColor: "#ffffff", border: "1px solid #000" }}>
          <Section style={{ padding: "32px 40px", borderBottom: "1px solid #000" }}>
            <Heading style={{ fontSize: 24, fontWeight: 700, margin: 0 }}>Blocker Alert</Heading>
          </Section>
          <Section style={{ padding: "32px 40px" }}>
            <Text><strong>{repName}</strong> reported a blocker on <strong>{date}</strong>:</Text>
            <div style={{ borderLeft: "4px solid #F59E0B", paddingLeft: 16, margin: "16px 0", background: "#fefce8" }}>
              <Text style={{ margin: 0 }}>{blockerText}</Text>
            </div>
            <Link href={logUrl} style={{ display: "inline-block", marginTop: 16, padding: "10px 24px", backgroundColor: "#4C57E6", color: "#fff", textDecoration: "none", fontWeight: 600, border: "1px solid #000" }}>
              View Log
            </Link>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}
