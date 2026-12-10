import {
  Body,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Preview,
  Tailwind,
  Text,
} from 'react-email';
import * as React from 'react';

export interface StudentEmailCodeProps {
  code: string;
}

export const StudentEmailCode = ({
  code,
}: StudentEmailCodeProps): React.JSX.Element => (
  <Html>
    <Head />
    <Preview>Your Kvintet student verification code</Preview>
    <Tailwind>
      <Body className="bg-gray-50 font-sans py-10">
        <Container className="bg-white rounded-lg mx-auto p-8 max-w-xl">
          <Heading className="text-2xl font-bold text-gray-900 m-0">
            Confirm your university e-mail
          </Heading>
          <Text className="text-gray-700 text-base leading-6 mt-4">
            Enter this code on your Kvintet profile to confirm you are a
            student. It is valid for 10 minutes.
          </Text>
          <Text className="text-gray-900 text-3xl font-bold tracking-widest text-center my-8">
            {code}
          </Text>
          <Hr className="border-gray-200 my-6" />
          <Text className="text-gray-400 text-xs">
            If you didn&apos;t ask for this, you can safely ignore this email.
          </Text>
        </Container>
      </Body>
    </Tailwind>
  </Html>
);

export default StudentEmailCode;
