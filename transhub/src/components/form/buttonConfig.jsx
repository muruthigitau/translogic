import {
  faChevronLeft,
  faChevronRight,
  faClone,
  faEnvelope,
  faPlus,
  faPrint,
  faRefresh,
  faSms,
  faTrash,
} from "@fortawesome/free-solid-svg-icons";
import { handleDeleteAction } from "./actions/handleDeleteAction";
import { handleDuplicate } from "./actions/handleDuplicate";
import { handleEmail } from "./actions/handleEmail";
import { handleNew } from "./actions/handleNew";
import { handleNext } from "./actions/handleNext";
import { handlePrevious } from "./actions/handlePrevious";
import { handlePrint } from "./actions/handlePrint";
import { handleReload } from "./actions/handleReload";
import { handleSendSMS } from "./actions/handleSendSMS";

export const defaultButtons = [
  {
    type: "primary",
    text: "Send SMS",
    action: (props) => handleSendSMS(props),
    icon: faSms,
    group: "Common",
  },
  {
    type: "primary",
    text: "Send Email",
    action: (props) => handleEmail(props),
    icon: faEnvelope,
    group: "Common",
  },
  {
    type: "primary",
    text: "Duplicate",
    action: (props) => handleDuplicate(props),
    icon: faClone,
    group: "Common",
  },
  {
    type: "primary",
    text: "New Entry",
    action: (props) => handleNew(props),
    icon: faPlus,
    group: "Common",
  },
  {
    type: "primary",
    text: "Delete",
    action: (props) => handleDeleteAction(props),
    icon: faTrash,
    group: "Common",
  },
  {
    type: "custom",
    action: (props) => handleReload(props),
    icon: faRefresh,
    toooltip: "Reload Document",
  },
  {
    type: "custom",
    action: (props) => handlePrevious(props),
    disabled: (props) => !props.data?._prev,
    icon: faChevronLeft,
    toooltip: "Previous Document",
  },
  {
    type: "custom",
    action: (props) => handleNext(props),
    disabled: (props) => !props.data?._next,
    icon: faChevronRight,
    toooltip: "Next Document",
  },
  {
    type: "custom",
    toooltip: "Print",
    action: (props) => handlePrint(props),
    icon: faPrint,
    className: "!text-green-700 !border-green-500",
  },
];
