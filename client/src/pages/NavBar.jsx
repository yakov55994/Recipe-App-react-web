import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { ChevronDown, CookingPot, Heart, LogOut, Menu, Plus, User, X } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import Search from "./Search/Search.jsx";
import ConfirmDialog from "../components/ConfirmDialog.jsx";
import { MAIN_CATEGORIES } from "../lib/recipeLabels.js";
import { cn } from "../lib/utils.js";

const linkClass = ({ isActive }) =>
  cn(
    "flex min-h-11 items-center gap-2 rounded-xl px-3 font-medium transition-colors",
    isActive ? "bg-yolk" : "hover:bg-wash"
  );

const NavLinks = () => (
  <>
    <NavLink to="/AllRecipes" className={linkClass}>
      כל המתכונים
    </NavLink>
    {Object.values(MAIN_CATEGORIES).map(({ label, url, bg }) => (
      <NavLink key={url} to={url} className={linkClass}>
        <span aria-hidden="true" className={cn("size-2.5 rounded-full", bg)} />
        {label}
      </NavLink>
    ))}
  </>
);

export default function NavBar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isUserOpen, setIsUserOpen] = useState(false);
  const [isConfirmingLogout, setIsConfirmingLogout] = useState(false);
  const userRef = useRef(null);

  // סגירת התפריטים במעבר בין עמודים
  useEffect(() => {
    setIsMenuOpen(false);
    setIsUserOpen(false);
    window.scrollTo(0, 0);
  }, [pathname]);

  useEffect(() => {
    if (!isUserOpen) return;
    const close = (e) => {
      if (e.key === "Escape" || (e.type === "pointerdown" && !userRef.current?.contains(e.target))) {
        setIsUserOpen(false);
      }
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
    };
  }, [isUserOpen]);

  const goToCreate = () => {
    if (!user) {
      toast.error("כדי ליצור מתכון יש להיכנס לחשבון!");
      navigate("/login");
      return;
    }
    navigate("/CreateRecipe");
  };

  const handleLogout = () => {
    logout();
    setIsConfirmingLogout(false);
    toast.success("התנתקת בהצלחה!");
    navigate("/login");
  };

  const userItem = "flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-start font-medium hover:bg-wash";

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white">
      <div className="shell flex h-16 items-center gap-2 sm:gap-4">
        <Link to="/" className="flex shrink-0 items-center gap-2 text-lg font-extrabold sm:text-xl">
          <span className="flex size-10 items-center justify-center rounded-xl bg-yolk">
            <CookingPot size={24} aria-hidden="true" />
          </span>
          <span dir="ltr" className="max-[380px]:sr-only">Food-Recipes</span>
        </Link>

        <nav aria-label="ראשי" className="hidden items-center gap-1 lg:flex">
          <NavLinks />
        </nav>

        <div className="ms-auto flex items-center gap-2">
          <button type="button" onClick={goToCreate} className="btn btn-primary hidden px-4 sm:inline-flex">
            <Plus size={18} aria-hidden="true" /> מתכון חדש
          </button>

          {user ? (
            <div ref={userRef} className="relative">
              <button
                type="button"
                aria-expanded={isUserOpen}
                onClick={() => setIsUserOpen((open) => !open)}
                className="btn btn-plain max-w-40 px-3"
              >
                <User size={18} className="shrink-0" aria-hidden="true" />
                <span className="truncate">{user.firstName || "החשבון שלי"}</span>
                <ChevronDown size={16} className="shrink-0" aria-hidden="true" />
              </button>
              {isUserOpen && (
                <div className="absolute end-0 top-full z-20 mt-2 w-56 rounded-2xl border border-line bg-white p-2 shadow-xl">
                  <Link to="/PersonalArea" className={userItem}>
                    <User size={18} aria-hidden="true" /> אזור אישי
                  </Link>
                  <Link to="/productsIliked" className={userItem}>
                    <Heart size={18} aria-hidden="true" /> מתכונים שאהבתי
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setIsUserOpen(false);
                      setIsConfirmingLogout(true);
                    }}
                    className={cn(userItem, "text-meat")}
                  >
                    <LogOut size={18} aria-hidden="true" /> התנתקות
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link to="/login" className="btn btn-plain px-4">
              <User size={18} aria-hidden="true" /> התחברות
            </Link>
          )}

          <button
            type="button"
            aria-expanded={isMenuOpen}
            aria-label={isMenuOpen ? "סגירת תפריט" : "פתיחת תפריט"}
            onClick={() => setIsMenuOpen((open) => !open)}
            className="flex size-11 items-center justify-center rounded-xl hover:bg-wash lg:hidden"
          >
            {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {isMenuOpen && (
        <nav aria-label="תפריט נייד" className="shell flex flex-col gap-1 border-t border-line py-3 lg:hidden">
          <NavLinks />
          <button type="button" onClick={goToCreate} className="btn btn-primary mt-2 sm:hidden">
            <Plus size={18} aria-hidden="true" /> מתכון חדש
          </button>
        </nav>
      )}

      {pathname !== "/" && (
        <div className="border-t border-line bg-white">
          <div className="shell py-2">
            <Search className="max-w-xl" />
          </div>
        </div>
      )}

      {isConfirmingLogout && (
        <ConfirmDialog
          title="להתנתק מהחשבון?"
          confirmLabel="התנתקות"
          onConfirm={handleLogout}
          onCancel={() => setIsConfirmingLogout(false)}
        />
      )}
    </header>
  );
}
