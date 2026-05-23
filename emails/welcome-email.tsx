import {
  Body, Container, Head, Heading, Html, Link, Preview, Section, Text,
} from "@react-email/components";

interface WelcomeEmailProps {
  name: string;
  email: string;
  tempPassword: string;
  loginUrl: string;
}

export function WelcomeEmail({ name, email, tempPassword, loginUrl }: WelcomeEmailProps) {
  return (
    <Html>
      <Head />
      <Preview>Welcome to Mitsumi Sales — your account is ready</Preview>
      <Body style={{ backgroundColor: "#f7f9f3", fontFamily: "DM Sans, sans-serif" }}>
        <Container style={{ maxWidth: 600, margin: "0 auto", backgroundColor: "#ffffff", border: "1px solid #000" }}>
          <Section style={{ padding: "32px 40px", borderBottom: "1px solid #000" }}>
            <Heading style={{ fontSize: 24, fontWeight: 700, margin: 0 }}>Mitsumi Sales</Heading>
          </Section>
          <Section style={{ padding: "32px 40px" }}>
            <Text style={{ fontSize: 16 }}>Hi {name},</Text>
            <Text>Your sales dashboard account has been created. Sign in with the credentials below:</Text>
            <Text><strong>Email:</strong> {email}</Text>
            <Text><strong>Temporary password:</strong></Text>
            <Text style={{ display: "block", padding: "12px 16px", background: "#f0f0f0", border: "1px solid #000", fontFamily: "monospace", fontSize: 16, letterSpacing: 2 }}>
              {tempPassword}
            </Text>
            <Text>You will be asked to set a new password on your first login.</Text>
            <Link href={loginUrl} style={{ display: "inline-block", marginTop: 16, padding: "10px 24px", backgroundColor: "#4C57E6", color: "#fff", textDecoration: "none", fontWeight: 600, border: "1px solid #000" }}>
              Sign In
            </Link>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}
