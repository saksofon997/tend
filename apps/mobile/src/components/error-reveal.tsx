import { Reveal } from "@components/reveal";
import { useReducedMotion } from "@hooks/useReducedMotion";
import { type ReactNode, useRef } from "react";

interface ErrorRevealProps {
  message: string | null | undefined;
  children: (message: string) => ReactNode;
}

export function ErrorReveal({ message, children }: ErrorRevealProps) {
  const reduceMotion = useReducedMotion();
  const lastMessage = useRef(message);
  if (message) lastMessage.current = message;

  return (
    <Reveal shown={Boolean(message)} animate={!reduceMotion}>
      {lastMessage.current ? children(lastMessage.current) : null}
    </Reveal>
  );
}
