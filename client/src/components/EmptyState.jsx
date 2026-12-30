import { CookingPot } from "lucide-react";

const EmptyState = ({ title, children }) => (
  <div className="flex flex-col items-center gap-4 rounded-3xl bg-yolk-soft px-6 py-16 text-center">
    <CookingPot size={56} strokeWidth={1.5} aria-hidden="true" />
    <h2 className="text-2xl font-bold">{title}</h2>
    {children}
  </div>
);

export default EmptyState;
