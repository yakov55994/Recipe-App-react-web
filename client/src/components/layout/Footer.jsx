const Footer = () => (
  <footer className="bg-ink text-white">
    <div className="shell flex flex-col gap-2 py-8 sm:flex-row sm:justify-between">
      <p>כל הזכויות שמורות © {new Date().getFullYear()} Food-Recipes</p>
      <p>
        נבנה על ידי{" "}
        <a href="https://yc-dev.pages.dev/" className="font-semibold text-yolk hover:underline">
          Yakov Cohen
        </a>
      </p>
    </div>
  </footer>
);

export default Footer;
