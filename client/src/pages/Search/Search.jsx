import { useState } from "react";
import { API_SERVER_URL } from "../../api/api.js";
import axios from "axios";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import { Search as SearchIcon } from "lucide-react";
import { cn } from "../../lib/utils.js";

const Search = ({ large = false, className }) => {
  const [query, setQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const navigate = useNavigate();

  const handleSearch = async (e) => {
    e.preventDefault();
    const term = query.trim();
    if (term === "") {
      toast.error("הכנס שם מתכון לחיפוש");
      return;
    }

    setIsSearching(true);
    try {
      const response = await axios.get(`${API_SERVER_URL}/search`, {
        params: { query: term },
      });
      navigate("/SearchResult", { state: { data: response.data, query: term } });
      setQuery("");
    } catch (err) {
      console.error("Search failed:", err.message);
      toast.error("החיפוש נכשל. נסו שוב בעוד רגע.");
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <form role="search" onSubmit={handleSearch} className={cn("relative w-full", className)}>
      <input
        type="search"
        enterKeyHint="search"
        aria-label="חיפוש מתכון"
        placeholder="חיפוש מתכון"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className={cn("field pe-14", large && "min-h-14 border-ink text-lg")}
      />
      <button
        type="submit"
        disabled={isSearching}
        aria-label="חפש"
        className={cn(
          "absolute inset-y-1 end-1 flex w-11 items-center justify-center rounded-lg disabled:opacity-50",
          large ? "bg-ink text-white" : "hover:bg-wash"
        )}
      >
        <SearchIcon size={20} className={cn(isSearching && "animate-pulse")} />
      </button>
    </form>
  );
};

export default Search;
