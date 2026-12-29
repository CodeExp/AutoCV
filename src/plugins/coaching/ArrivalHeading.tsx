import { type ReactNode, useEffect, useRef } from 'react';

/** Title of a screen that replaces another one: the page goes back to the top and the focus follows. */
export function ArrivalHeading({ className, children }: { className?: string; children: ReactNode }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
    ref.current?.closest('.coaching')?.scrollIntoView();
  }, []);
  return <h3 ref={ref} tabIndex={-1} className={className}>{children}</h3>;
}
