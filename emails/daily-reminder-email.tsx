import {
  Body, Container, Head, Heading, Html, Link, Preview, Section, Text,
} from "@react-email/components";

interface DailyReminderEmailProps {
  name: string;
  date: string;
  logUrl: string;
}

export function DailyReminderEmail({ name, date, logUrl }: DailyReminderEmailProps) {
  return (
    <Html>
      <Head />
      <Preview>You haven&apos;t logged today yet</Preview>
      <Body style={{ backgroundColor: "#f7f9f3", fontFamily: "DM Sans, sans-serif" }}>
        <Container style={{ maxWidth: 600, margin: "0 auto", backgroundColor: "#ffffff", border: "1px solid #000" }}>
          <Section style={{ padding: "32px 40px", borderBottom: "1px solid #000" }}>
            <Heading style={{ fontSize: 24, fontWeight: 700, margin: 0 }}>Mitsumi Sales</Heading>
          </Section>
          <Section style={{ padding: "32px 40px" }}>
            <Text>Hi {name},</Text>
            <Text>You haven&apos;t logged your activity for <strong>{date}</strong> yet. It only takes a minute.</Text>
            <Link href={logUrl} style={{ display: "inline-block", marginTop: 16, padding: "10px 24px", backgroundColor: "#4C57E6", color: "#fff", textDecoration: "none", fontWeight: 600, border: "1px solid #000" }}>
              Log Now
            </Link>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}
