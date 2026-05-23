import {
  Body, Container, Head, Heading, Html, Link, Preview, Section, Text,
} from "@react-email/components";

interface PasswordResetEmailProps {
  name: string;
  resetUrl: string;
}

export function PasswordResetEmail({ name, resetUrl }: PasswordResetEmailProps) {
  return (
    <Html>
      <Head />
      <Preview>Reset your Mitsumi Sales password</Preview>
      <Body style={{ backgroundColor: "#f7f9f3", fontFamily: "DM Sans, sans-serif" }}>
        <Container style={{ maxWidth: 600, margin: "0 auto", backgroundColor: "#ffffff", border: "1px solid #000" }}>
          <Section style={{ padding: "32px 40px", borderBottom: "1px solid #000" }}>
            <Heading style={{ fontSize: 24, fontWeight: 700, margin: 0 }}>Mitsumi Sales</Heading>
          </Section>
          <Section style={{ padding: "32px 40px" }}>
            <Text>Hi {name},</Text>
            <Text>We received a request to reset your password. Click the button below — this link expires in 1 hour.</Text>
            <Link href={resetUrl} style={{ display: "inline-block", marginTop: 16, padding: "10px 24px", backgroundColor: "#4C57E6", color: "#fff", textDecoration: "none", fontWeight: 600, border: "1px solid #000" }}>
              Reset Password
            </Link>
            <Text style={{ marginTop: 24, fontSize: 13, color: "#555" }}>If you did not request this, you can safely ignore this email.</Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}
