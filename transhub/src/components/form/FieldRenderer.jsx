import {
  faBoxOpen,
  faCalendar,
  faCheckSquare,
  faClock,
  faCode,
  faDollarSign,
  faExclamationCircle,
  faEye,
  faFileAlt,
  faFileCode,
  faFileImage,
  faFileUpload,
  faHeading,
  faImage,
  faLink,
  faLiraSign,
  faMapMarkerAlt,
  faPaintBrush,
  faPercentage,
  faPhone,
  faSearch,
  faSignature,
  faStar,
  faTable,
  faTextWidth,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import AttachField from "@/components/fields/AttachField";
import BarcodeField from "@/components/fields/BarcodeField";
import ButtonField from "@/components/fields/ButtonField";
import CheckField from "@/components/fields/CheckField";
import ColorField from "@/components/fields/ColorField";
import ConnectionField from "@/components/fields/ConnectionField";
import DateField from "@/components/fields/DateField";
import DatetimeField from "@/components/fields/DatetimeField";
import DurationField from "@/components/fields/DurationField";
import GeolocationField from "@/components/fields/GeolocationField";
import HtmlField from "@/components/fields/HtmlField";
import JsonField from "@/components/fields/JsonField";
import LinkField from "@/components/fields/LinkField";
import MultiSelectField from "@/components/fields/MultiSelectField";
import PasswordField from "@/components/fields/PasswordField";
import QRCodeField from "@/components/fields/QRCodeField";
import ReadOnlyField from "@/components/fields/ReadOnlyField";
import SelectField from "@/components/fields/SelectField";
import SignatureField from "@/components/fields/SignatureField";
import TableField from "@/components/fields/TableField";
import TableMultiSelectField from "@/components/fields/TableMultiSelectField";
import TextAreaField from "@/components/fields/TextAreaField";
import TextField from "@/components/fields/TextField";
import TimeField from "@/components/fields/TimeField";
import { useConfig } from "@/contexts/ConfigContext";

const FieldRenderer = ({
  fieldtype,
  item,
  value,
  handleInputChange,
  label,
  minimal = false,
}) => {
  const { configData, doctypeMeta } = useConfig();

  const fieldTypeMapping = {
    Text: { type: "text", icon: faTextWidth },
    Data: { type: "text", icon: faFileAlt },
    "Small Text": { type: "textarea", icon: faTextWidth },
    "Long Text": { type: "textarea", icon: faFileAlt },
    Password: { type: "password", icon: faEye },
    "HTML Editor": { type: "textarea", icon: faCode },
    "Markdown Editor": { type: "textarea", icon: faCode },
    "Text Editor": { type: "textarea", icon: faFileCode },
    Code: { type: "textarea", icon: faCode },
    Select: { type: "select", icon: faBoxOpen },
    Autocomplete: { type: "autocomplete", icon: faSearch },
    "Table MultiSelect": { type: "tablemultiselect", icon: faTable },
    MultiSelect: { type: "multiselect", icon: faTable },
    Date: { type: "date", icon: faCalendar },
    Datetime: { type: "datetime-local", icon: faClock },
    Time: { type: "time", icon: faClock },
    Duration: { type: "duration", icon: faClock },
    Int: { type: "number", icon: faFileAlt },
    Float: { type: "number", icon: faFileAlt },
    Currency: { type: "number", icon: faDollarSign },
    Percent: { type: "number", icon: faPercentage },
    Rating: { type: "rating", icon: faStar },
    Attach: { type: "file", icon: faFileUpload },
    "Attach Image": { type: "image", icon: faFileImage },
    Check: { type: "checkbox", icon: faCheckSquare },
    Color: { type: "color", icon: faPaintBrush },
    Link: { type: "link", icon: faLink },
    "Dynamic Link": { type: "link", icon: faLink },
    Geolocation: { type: "geolocation", icon: faMapMarkerAlt },
    Signature: { type: "signature", icon: faSignature },
    "Read Only": { type: "text", icon: faEye },
    Button: { type: "button", icon: faCheckSquare },
    Barcode: { type: "barcode", icon: faFileAlt },
    "QR Code": { type: "qr_code", icon: faFileAlt },
    Icon: { type: "icon", icon: faPaintBrush },
    Heading: { type: "heading", icon: faHeading },
    HTML: { type: "html", icon: faCode },
    Image: { type: "image", icon: faImage },
    JSON: { type: "json", icon: faFileAlt },
    Table: { type: "table", icon: faTable },
    Connection: { type: "connection", icon: faLiraSign },
    Phone: { type: "tel", icon: faPhone },
  };

  const fieldInfo = fieldTypeMapping[fieldtype] || {
    type: "unsupported",
    icon: faExclamationCircle,
  };
  const { type: generalType, icon } = fieldInfo;

  const renderLabel = () => {
    if (minimal || !label) return null;

    const cleanLabel = typeof label === "string" ? label.trim() : String(label);
    const isRequired = item?.reqd === 1 || item?.reqd === true;

    if (
      generalType === "checkbox" ||
      generalType === "table" ||
      generalType === "multiselect"
    ) {
      return (
        <div
          className={`mb-1 ${
            generalType === "table" ? "mb-1" : "flex items-center"
          }`}
        >
          <span>{cleanLabel}</span>
          {isRequired && <span className="text-red-600 ml-0.5">*</span>}
        </div>
      );
    }

    return (
      <div className="text-xs -mt-2 px-1 mx-1 bg-white rounded-md mb-1 w-fit text-gray-600 font-medium">
        <span>{cleanLabel}</span>
        {isRequired && <span className="text-red-600 ml-0.5">*</span>}
      </div>
    );
  };

  const renderIcon = () => {
    if (minimal) return null;
    return (
      <div className="px-1 text-right flex justify-end">
        <div className="flex items-center justify-center w-5 h-5 text-center rounded-md bg-gradient-to-tl from-purple-700 to-pink-500">
          <FontAwesomeIcon icon={icon} className="h-3 w-3 text-white" />
        </div>
      </div>
    );
  };

  switch (generalType) {
    case "text":
    case "number":
    case "tel":
      return (
        <>
          {renderLabel()}
          <div className="text-right flex justify-between w-full">
            <TextField
              field={item}
              type={generalType}
              value={value}
              onChange={(e) => handleInputChange(item, e.target.value)}
              readOnly={item?.read_only}
              hidden={item?.hidden}
              required={item?.reqd}
            />
            {renderIcon()}
          </div>
        </>
      );
    case "password":
      return (
        <>
          {renderLabel()}
          <div className="text-right flex justify-between w-full">
            <PasswordField
              field={item}
              type={generalType}
              value={value}
              onChange={(e) => handleInputChange(item, e.target.value)}
              readOnly={item?.read_only}
              hidden={item?.hidden}
            />
          </div>
        </>
      );
    case "duration":
      return (
        <>
          {renderLabel()}
          <div className="text-right flex justify-between w-full">
            <DurationField
              field={item}
              type={generalType}
              value={value}
              onChange={(e) => handleInputChange(item, e)}
              readOnly={item?.read_only}
              hidden={item?.hidden}
            />
            {renderIcon()}
          </div>
        </>
      );
    case "textarea":
      return (
        <>
          {renderLabel()}
          <div className="text-right flex justify-between w-full">
            <TextAreaField
              field={item}
              value={value}
              onChange={(e) => handleInputChange(item, e.target.value)}
              rows={4}
              readOnly={item?.read_only}
              hidden={item?.hidden}
            />
            {renderIcon()}
          </div>
        </>
      );
    case "select":
      return (
        <>
          {renderLabel()}
          <div className="text-right flex justify-between items-center w-full">
            <SelectField
              field={item}
              value={value}
              onChange={(e) => handleInputChange(item, e)}
              options={item.options ? item.options.split("\n") : []}
              multiple={false}
              readOnly={item?.read_only}
              hidden={item?.hidden}
            />
            {renderIcon()}
          </div>
        </>
      );
    case "multiselect":
      return (
        <>
          {renderLabel()}
          <div className="text-right flex justify-between w-full">
            <MultiSelectField
              value={value}
              onChange={(e) => handleInputChange(item, e)}
              options={item.options ? item.options.split("\n") : []}
              docTypeMeta={doctypeMeta}
            />
          </div>
        </>
      );
    case "autocomplete":
      return (
        <>
          {renderLabel()}
          <div className="text-right flex justify-between w-full">
            <SelectField
              field={item}
              value={value}
              onChange={(e) => handleInputChange(item, e.target.value)}
              options={item.options ? item.options.split("\n") : []}
              autocomplete={true}
              readOnly={item?.read_only}
              hidden={item?.hidden}
            />
            {renderIcon()}
          </div>
        </>
      );
    case "tablemultiselect":
      return (
        <>
          {renderLabel()}
          <div className="text-right flex justify-between w-full">
            <TableMultiSelectField
              field={item}
              value={value}
              handleInputChange={(e) => handleInputChange(item, e)}
              options={item.options ? item.options.split("\n") : []}
              multiple={true}
              docTypeMeta={doctypeMeta}
            />
          </div>
        </>
      );
    case "connection":
      return (
        <>
          {renderLabel()}
          <div className="text-right flex justify-between w-full">
            <ConnectionField field={item} readOnly={item?.read_only} />
          </div>
        </>
      );
    case "date":
      return (
        <>
          {renderLabel()}
          <div className="text-right flex justify-between w-full">
            <DateField
              field={item}
              value={value}
              onChange={(e) => {
                handleInputChange(item, e);
              }}
              readOnly={item?.read_only}
              hidden={item?.hidden}
            />
          </div>
        </>
      );
    case "datetime-local":
      return (
        <>
          {renderLabel()}
          <div className="text-right flex justify-between w-full">
            <DatetimeField
              field={item}
              value={value}
              onChange={(e) => {
                handleInputChange(item, e);
              }}
              readOnly={item?.read_only}
              hidden={item?.hidden}
            />
            {renderIcon()}
          </div>
        </>
      );
    case "time":
      return (
        <>
          {renderLabel()}
          <div className="text-right flex justify-between w-full">
            <TimeField
              field={item}
              value={value}
              onChange={(e) => {
                handleInputChange(item, e);
              }}
              readOnly={item?.read_only}
              hidden={item?.hidden}
            />
          </div>
        </>
      );
    case "file":
    case "image":
      return (
        <>
          {renderLabel()}
          <div className="text-right flex justify-between w-full">
            <AttachField
              field={item}
              onChange={(e) => handleInputChange(item, e.target.files[0])}
              readOnly={item?.read_only}
              hidden={item?.hidden}
            />
            {renderIcon()}
          </div>
        </>
      );
    case "barcode":
      return (
        <>
          {renderLabel()}
          <div className="text-right flex justify-between w-full">
            <BarcodeField
              field={item}
              value={value}
              onChange={(e) => handleInputChange(item, e.target.files[0])}
              readOnly={true}
              hidden={item?.hidden}
            />
          </div>
        </>
      );
    case "qr_code":
      return (
        <>
          {renderLabel()}
          <div className="text-right flex justify-between w-full">
            <QRCodeField
              field={item}
              value={value}
              onChange={(e) => handleInputChange(item, e.target.files[0])}
              readOnly={true}
              hidden={item?.hidden}
            />
          </div>
        </>
      );
    case "checkbox":
      return (
        <div className="flex items-center -my-1">
          <CheckField
            field={item}
            checked={value}
            onChange={(e) => handleInputChange(item, e.target.checked)}
            readOnly={item?.read_only}
            hidden={item?.hidden}
          />
          <span className="ml-2">{label}</span>
        </div>
      );
    case "button":
      return (
        <>
          <ButtonField
            field={item}
            label={item.label}
            onClick={() => handleInputChange(item, null)}
            readOnly={item?.read_only}
            hidden={item?.hidden}
          />
        </>
      );
    case "readOnly":
      return (
        <>
          {renderLabel()}
          <div className="text-right flex justify-between w-full">
            <ReadOnlyField
              field={item}
              value={value}
              readOnly={item?.read_only}
              hidden={item?.hidden}
            />
            {renderIcon()}
          </div>
        </>
      );
    case "link":
      return (
        <>
          {renderLabel()}
          <div className="text-right flex justify-between w-full">
            <LinkField
              field={item}
              value={value}
              onChange={(e) => handleInputChange(item, e)}
              readOnly={item?.read_only}
              hidden={item?.hidden}
            />
            {renderIcon()}
          </div>
        </>
      );
    case "geolocation":
      return (
        <>
          {renderLabel()}
          <div className="text-right flex justify-between w-full">
            <GeolocationField
              field={item}
              value={value}
              onChange={(location) => handleInputChange(item, location)}
              readOnly={item?.read_only}
              hidden={item?.hidden}
            />
            {renderIcon()}
          </div>
        </>
      );
    case "html":
      return (
        <>
          {renderLabel()}
          <div className="text-right flex justify-between w-full">
            <HtmlField
              field={item}
              value={value}
              onChange={(content) => handleInputChange(item, content)}
              readOnly={item?.read_only}
              hidden={item?.hidden}
            />
            {renderIcon()}
          </div>
        </>
      );
    case "table":
      return (
        <>
          {renderLabel()}
          <TableField
            field={item}
            value={value}
            handleInputChange={(items) => handleInputChange(item, items)}
            options={item.options ? item.options.split("\n") : []}
            multiple={true}
            configData={configData}
            docTypeMeta={doctypeMeta}
          />
        </>
      );
    case "color":
      return (
        <>
          {renderLabel()}
          <div className="text-right flex justify-between w-full">
            <ColorField
              field={item}
              value={value}
              onChange={(color) => handleInputChange(item, color)}
              readOnly={item?.read_only}
              hidden={item?.hidden}
            />
            {renderIcon()}
          </div>
        </>
      );
    case "json":
      return (
        <>
          <div className="text-right flex justify-between w-full">
            <JsonField
              value={value}
              onChange={(json) => handleInputChange(item, json)}
              readOnly={item?.read_only}
              hidden={item?.hidden}
            />
          </div>
        </>
      );
    case "signature":
      return (
        <>
          {renderLabel()}
          <div className="text-right flex justify-between w-full">
            <SignatureField
              field={item}
              value={value}
              onChange={(signature) => handleInputChange(item, signature)}
              readOnly={item?.read_only}
              hidden={item?.hidden}
            />
            {renderIcon()}
          </div>
        </>
      );
    case "unsupported":
    default:
      return (
        <>
          {renderLabel()}
          <div className="text-red-500">
            Unsupported field type: {fieldtype}
          </div>
        </>
      );
  }
};

export default FieldRenderer;
