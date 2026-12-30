import { cn } from "../../lib/utils.js";

const PageTitle = ({ children, className }) => (
  <div className={cn("mb-8 bg-yolk text-ink", className)}>
    <h1 className="shell py-8 text-4xl font-extrabold sm:py-12 sm:text-5xl">{children}</h1>
  </div>
);

export default PageTitle;
