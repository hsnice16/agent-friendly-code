import { hostLabel } from "@/lib/utils/format";

export function HostPill({ host }: { host: string }) {
  return (
    <>
      {/* A space, not a margin, so a chip that wraps starts at the line's edge. */}{" "}
      <span className="chip eyebrow host-pill">{hostLabel(host)}</span>
    </>
  );
}
