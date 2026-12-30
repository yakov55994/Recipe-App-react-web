import { useEffect, useState } from "react";

const Loader = () => {
  const [isSlow, setIsSlow] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setIsSlow(true), 5000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="shell py-8" role="status">
      <p className="mb-6 text-soft">
        {isSlow ? "עוד רגע, הטעינה לוקחת קצת יותר זמן מהרגיל…" : "טוען…"}
      </p>
      <div aria-hidden="true" className="grid animate-pulse gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i}>
            <div className="aspect-[4/3] rounded-2xl bg-line" />
            <div className="mt-4 h-5 w-2/3 rounded bg-line" />
            <div className="mt-3 h-4 w-full rounded bg-wash" />
          </div>
        ))}
      </div>
    </div>
  );
};

export default Loader;
