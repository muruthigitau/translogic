import { useData } from "@/contexts/DataContext";

const Tab = ({ tab, isActive, onTabSelect }) => {
  const { setSelectedItem } = useData();

  const handleClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setSelectedItem(tab);
    onTabSelect(tab);
  };

  return (
    <div>
      <a
        onClick={handleClick}
        className={`flex items-center font-medium text-base cursor-pointer ${
          isActive
            ? "border-b-[1px] border-slate-800 text-purple-700"
            : "text-slate-900"
        }`}
      >
        {tab.label}
      </a>
    </div>
  );
};

export default Tab;
