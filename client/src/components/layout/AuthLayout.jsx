import heroSoup from "../../assets/images/hero-soup.webp";

const AuthLayout = ({ title, children }) => (
  <div className="grid md:min-h-[70vh] md:grid-cols-2">
    <div className="mx-auto w-full max-w-lg px-4 py-12 sm:px-8 md:self-center">
      <h1 className="mb-8 text-4xl font-extrabold sm:text-5xl">{title}</h1>
      {children}
    </div>
    <div className="relative hidden overflow-hidden bg-yolk md:block">
      <img
        src={heroSoup}
        alt=""
        className="absolute left-1/2 top-1/2 w-[34rem] max-w-none -translate-x-1/2 -translate-y-1/2 drop-shadow-2xl"
      />
    </div>
  </div>
);

export default AuthLayout;
