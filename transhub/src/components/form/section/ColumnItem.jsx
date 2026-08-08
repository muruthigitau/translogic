import clsx from "clsx";
import { Suspense } from "react";
import FieldItem from "../FieldItem";

const ColumnItem = ({ column }) => {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <div className={clsx("flex-1 rounded-md")}>
        {column?.label && (
          <div className="flex flex-row w-full h-fit justify-between">
            <h5 className="text-md font-semibold p-2">{column.label}</h5>
          </div>
        )}

        {column?.fields?.map((item) => (
          <Suspense fallback={<div>Loading...</div>} key={item.fieldname}>
            <FieldItem item={item} />
          </Suspense>
        ))}
      </div>
    </Suspense>
  );
};

export default ColumnItem;
