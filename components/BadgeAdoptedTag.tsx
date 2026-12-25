import { CheckCircle } from "@phosphor-icons/react";

export function BadgeAdoptedTag() {
  return (
    <>
      {/* A space, as in HostPill. */}{" "}
      <span
        title="This repo shows its Agent Friendly Code badge in its README"
        className="chip eyebrow border-ok/40 bg-ok/10 text-ok"
      >
        <CheckCircle size={12} weight="fill" aria-hidden="true" />
        Badge
      </span>
    </>
  );
}
