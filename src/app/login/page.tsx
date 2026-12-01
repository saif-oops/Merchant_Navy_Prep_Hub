import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthForm } from "@/components/auth/AuthForm";
import { CapsuleCollage, CapsuleStrip } from "@/components/auth/CapsuleCollage";
import { Container } from "@/components/ui/primitives";

export const metadata: Metadata = {
  title: "Log in or register",
  description: "Log in or register with your mobile number and an OTP to take mock tests and buy test series.",
};

function FormFallback() {
  return <div className="h-[420px] animate-pulse rounded-2xl bg-ice/70" aria-busy="true" aria-label="Loading form" />;
}

export default function LoginPage() {
  return (
    <div className="relative overflow-hidden bg-[#f3f7fb]">
      {/* Soft blurred colour blobs in the logo blues */}
      <div className="pointer-events-none absolute inset-0" aria-hidden>
        <div className="absolute -top-32 -left-24 size-[34rem] rounded-full bg-sky/45 blur-[110px]" />
        <div className="absolute top-1/3 -right-32 size-[30rem] rounded-full bg-brand/25 blur-[120px]" />
        <div className="absolute -bottom-40 left-1/4 size-[32rem] rounded-full bg-steel/20 blur-[120px]" />
        <div className="absolute top-10 left-1/2 size-[20rem] rounded-full bg-ice blur-[80px]" />
      </div>

      <Container className="relative pt-32 pb-20 sm:pt-36 lg:pt-52 lg:pb-40">
        {/* Fixed height on large screens, tall enough for Register, so the card and collage look the same on both tabs */}
        <div className="glass relative grid rounded-[2.5rem] lg:h-[730px] lg:grid-cols-[minmax(0,480px)_1fr]">
          {/* Form */}
          <div className="relative z-10 p-6 sm:p-10 lg:flex lg:flex-col lg:justify-center lg:px-12 lg:py-10">
            <div className="mb-8 lg:hidden">
              <CapsuleStrip />
            </div>
            <h1 className="font-display text-[2.2rem] leading-tight font-bold tracking-tight text-ink sm:text-[2.6rem]">
              Welcome aboard
            </h1>
            <p className="mt-2 mb-5 text-[17px] text-ink/75">
              Log in or register with your mobile number.
            </p>
            <Suspense fallback={<FormFallback />}>
              <AuthForm />
            </Suspense>
          </div>

          {/* Capsule photos, spilling above and below the card like the reference */}
          <div className="relative hidden lg:block">
            {/* Anchored to the card top: middle column rises above the card, outer columns run past the bottom */}
            <div className="absolute inset-x-0 -top-[84px]">
              <CapsuleCollage />
            </div>
          </div>
        </div>
      </Container>
    </div>
  );
}
