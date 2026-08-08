import { faPlus, faTags, faTimes } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useFrappeGetCall, useFrappePostCall } from "frappe-react-sdk";
import { useEffect, useRef, useState } from "react";

const TagSection = ({
  currentDoctype,
  currentName,
  initialTags,
  reloadData,
}) => {
  const [tags, setTags] = useState([]);
  const [isTagInputOpen, setIsTagInputOpen] = useState(false);
  const [newTag, setNewTag] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const containerRef = useRef(null);

  const { call: addTagCall } = useFrappePostCall(
    "frappe.desk.doctype.tag.tag.add_tag",
  );
  const { call: removeTagCall } = useFrappePostCall(
    "frappe.desk.doctype.tag.tag.remove_tag",
  );

  const { data: suggestionData } = useFrappeGetCall(
    isTagInputOpen && currentDoctype
      ? "frappe.desk.doctype.tag.tag.get_tags"
      : null,
    isTagInputOpen && currentDoctype
      ? { doctype: currentDoctype, txt: "" }
      : null,
  );

  useEffect(() => {
    setTags(initialTags || []);
  }, [initialTags]);

  useEffect(() => {
    if (isTagInputOpen && suggestionData?.message) {
      setSuggestions(suggestionData.message);
    } else if (!isTagInputOpen) {
      setSuggestions([]);
    }
  }, [suggestionData, isTagInputOpen]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target)
      ) {
        if (isTagInputOpen) {
          handleSaveTag();
        }
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isTagInputOpen, newTag]);

  const handleSaveTag = async (tagValue = newTag) => {
    const cleanedTag = tagValue.trim();
    if (!cleanedTag || !currentDoctype || !currentName) {
      setIsTagInputOpen(false);
      setNewTag("");
      return;
    }

    if (tags.includes(cleanedTag)) {
      setIsTagInputOpen(false);
      setNewTag("");
      return;
    }

    try {
      await addTagCall({
        tag: cleanedTag,
        dt: currentDoctype,
        dn: currentName,
      });
      setTags((prev) => [...new Set([...prev, cleanedTag])]);
      setNewTag("");
      setIsTagInputOpen(false);
      if (reloadData) reloadData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleRemoveTag = async (tagToRemove) => {
    if (!currentDoctype || !currentName) return;
    try {
      await removeTagCall({
        tag: tagToRemove,
        dt: currentDoctype,
        dn: currentName,
      });
      setTags((prev) => prev.filter((t) => t !== tagToRemove));
      if (reloadData) reloadData();
    } catch (err) {
      console.error(err);
    }
  };

  const filteredSuggestions = suggestions.filter(
    (s) => s.toLowerCase().includes(newTag.toLowerCase()) && !tags.includes(s),
  );

  const showCustomOption =
    newTag.trim() &&
    !tags.includes(newTag.trim()) &&
    !suggestions.some((s) => s.toLowerCase() === newTag.trim().toLowerCase());

  return (
    <div ref={containerRef} className="relative">
      <div className="flex items-center justify-between text-slate-400 py-1">
        <span className="flex items-center gap-2 font-medium">
          <FontAwesomeIcon icon={faTags} className="w-3.5 text-center" /> Tags
        </span>
        <button
          onClick={() => setIsTagInputOpen(!isTagInputOpen)}
          className="hover:text-slate-700 p-0.5"
        >
          <FontAwesomeIcon icon={faPlus} />
        </button>
      </div>

      {isTagInputOpen && (
        <div className="mt-2 relative z-10">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSaveTag();
            }}
            className="flex gap-1.5"
          >
            <input
              type="text"
              value={newTag}
              onChange={(e) => setNewTag(e.target.value)}
              placeholder="Add or search tag..."
              className="flex-1 p-1 px-2 border border-slate-200 rounded focus:outline-none focus:ring-1 focus:ring-indigo-500 text-[11px]"
              autoFocus
            />
          </form>

          {(filteredSuggestions.length > 0 || showCustomOption) && (
            <div className="absolute left-0 right-0 mt-1 max-h-32 overflow-y-auto bg-white border border-slate-200 rounded shadow-lg custom-scrollbar">
              {filteredSuggestions.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => handleSaveTag(suggestion)}
                  className="w-full text-left px-2 py-1 text-[11px] text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  {suggestion}
                </button>
              ))}
              {showCustomOption && (
                <button
                  type="button"
                  onClick={() => handleSaveTag(newTag)}
                  className="w-full text-left px-2 py-1 text-[11px] text-indigo-600 font-medium hover:bg-indigo-50 transition-colors border-t border-slate-100"
                >
                  Add &quot;{newTag.trim()}&quot;
                </button>
              )}
            </div>
          )}
        </div>
      )}

      <div className="mt-2 flex flex-wrap gap-1.5">
        {tags.map((tag) => {
          const bgColors = [
            "bg-emerald-50 text-emerald-700 border-emerald-100",
            "bg-purple-50 text-purple-700 border-purple-100",
            "bg-orange-50 text-orange-700 border-orange-100",
          ];
          const pickedColor =
            bgColors[Math.abs(tag.charCodeAt(0) || 0) % bgColors.length];
          return (
            <span
              key={tag}
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[11px] font-medium ${pickedColor}`}
            >
              {tag}
              <button
                onClick={() => handleRemoveTag(tag)}
                className="hover:opacity-70 text-[9px] mt-0.5"
              >
                <FontAwesomeIcon icon={faTimes} />
              </button>
            </span>
          );
        })}
      </div>
    </div>
  );
};

export default TagSection;
