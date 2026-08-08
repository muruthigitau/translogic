import CustomButton from "@/components/common/buttons/Custom";
import DeleteButton from "@/components/common/buttons/Delete";
import PrimaryButton1 from "@/components/common/buttons/Primary1";
import { faRefresh } from "@fortawesome/free-solid-svg-icons";

const TableHeader = ({
  title,
  onPrint,
  onImport,
  onExport,
  onDelete,
  handleAddButtonClick,
  tableConfig,
  refresh,
}) => {
  return (
    <div className="flex flex-row justify-end w-full px-4 py-1 mb-2 bg-white border-b-0 border-b-solid rounded-t-2xl border-b-transparent">
      {/* <h1 className="text-xl font-semibold">{toTitleCase(title)}</h1> */}
      <div className="text-right flex items-center justify-end space-x-4">
        <CustomButton
          className={"!items-center py-1"}
          icon={faRefresh}
          onClick={refresh}
        />

        <button type="button" onClick={onDelete}>
          <DeleteButton />
        </button>
        <button type="button" onClick={handleAddButtonClick}>
          <PrimaryButton1 text={`+ Add ${title || tableConfig.name}`} />
        </button>
      </div>
    </div>
  );
};

export default TableHeader;
