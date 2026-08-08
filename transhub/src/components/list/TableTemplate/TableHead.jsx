const TableHead = ({
  updatedFields,
  data,
  handleSelectAll,
  selectedRows,
  isSubmittable,
}) => {
  const hasCreation = !!data[0]?.creation;
  const hasModified = !!data[0]?.modified;

  const getStatusColor = (docstatus) => {
    if (docstatus === 0) return "bg-yellow-100 text-yellow-800";
    if (docstatus === 1) return "bg-green-100 text-green-800";
    if (docstatus === 2) return "bg-red-100 text-red-800";
    return "bg-gray-100 text-gray-800";
  };

  const getStatusLabel = (docstatus) => {
    if (docstatus === 0) return "Draft";
    if (docstatus === 1) return "Submitted";
    if (docstatus === 2) return "Cancelled";
    return "";
  };

  return (
    <thead className="bg-150 bg-x-25 leading-pro bg-gradient-to-tl from-purple-800 to-purple-700 shadow-sm z-[4] sticky top-0 w-full">
      <tr>
        <th className="p-2 items-start text-left sticky left-0 top-0 z-[5] bg-purple-800 min-w-[40px]">
          <input
            type="checkbox"
            onChange={handleSelectAll}
            checked={data.length > 0 && selectedRows.length === data.length}
          />
        </th>
        {updatedFields?.map((field, index) => (
          <th
            key={index}
            className="px-2 py-1 font-bold text-left uppercase align-middle text-xs tracking-none text-slate-100 opacity-100 whitespace-nowrap min-w-[150px] sticky top-0 z-[4] bg-purple-800"
          >
            {field.label || field.name}
          </th>
        ))}
        <th className="p-0 sticky right-[120px] top-0 z-[4] min-w-[1px] max-w-[1px] bg-purple-800">
          <div className="w-full h-9 border-l border-slate-100"></div>
        </th>
        {hasCreation && (
          <th className="px-1 py-1 font-bold text-center uppercase align-middle text-[10px] tracking-none text-slate-100 opacity-100 sticky right-[90px] top-0 z-[4] whitespace-nowrap min-w-[30px] max-w-[30px] bg-purple-800">
            CRT
          </th>
        )}
        {hasModified && (
          <th className="px-1 py-1 font-bold text-center uppercase align-middle text-[10px] tracking-none text-slate-100 opacity-100 sticky right-[60px] top-0 z-[4] whitespace-nowrap min-w-[30px] max-w-[30px] bg-purple-800">
            MOD
          </th>
        )}
        <th className="px-1 py-1 font-semibold text-center capitalize align-middle tracking-none text-slate-100 opacity-100 sticky right-[30px] top-0 z-[4] whitespace-nowrap min-w-[30px] max-w-[30px] bg-purple-800">
          E
        </th>
        <th className="px-1 py-1 font-semibold text-center capitalize align-middle tracking-none text-slate-100 opacity-100 sticky right-0 top-0 z-[4] whitespace-nowrap min-w-[30px] max-w-[30px] bg-purple-800">
          D
        </th>
      </tr>
    </thead>
  );
};

export default TableHead;
